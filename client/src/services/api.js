import {
    collection,
    doc,
    addDoc,
    getDoc,
    getDocs,
    updateDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp
} from 'firebase/firestore';
import { db } from '../lib/firebase';

// ========== Leave Request Services ==========

export const leaveService = {
    // Create a new leave request (Student)
    createRequest: async (studentId, data) => {
        const leaveData = {
            studentId,
            startDate: data.startDate,
            endDate: data.endDate,
            reason: data.reason,
            status: 'pending_parent',
            parentApproval: null,
            teacherApproval: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };

        const docRef = await addDoc(collection(db, 'leaveRequests'), leaveData);
        return { id: docRef.id, ...leaveData };
    },

    // Get student's own requests
    getStudentRequests: (studentId, callback) => {
        const q = query(
            collection(db, 'leaveRequests'),
            where('studentId', '==', studentId),
            orderBy('createdAt', 'desc')
        );

        return onSnapshot(q, (snapshot) => {
            const requests = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            callback(requests);
        });
    },

    // Get child's requests (Parent) - simplified approach
    getChildRequests: async (parentId, callback) => {
        try {
            // First get all students for this parent (simpler query without composite index)
            const usersRef = collection(db, 'users');
            const studentsSnapshot = await getDocs(usersRef);

            // Filter students that belong to this parent
            const studentIds = [];
            studentsSnapshot.docs.forEach(docSnap => {
                const data = docSnap.data();
                if (data.role === 'student' && data.parentId === parentId) {
                    studentIds.push(docSnap.id);
                }
            });

            console.log('Parent ID:', parentId);
            console.log('Found student IDs:', studentIds);

            if (studentIds.length === 0) {
                console.log('No students found for this parent');
                callback([]);
                return () => { };
            }

            // Subscribe to ALL leave requests and filter client-side
            // This avoids the complex 'in' query with orderBy that requires composite index
            const q = query(collection(db, 'leaveRequests'));

            return onSnapshot(q, async (snapshot) => {
                const allRequests = snapshot.docs.map(docSnap => ({
                    id: docSnap.id,
                    ...docSnap.data()
                }));

                // Filter requests for this parent's students
                const filteredRequests = allRequests.filter(req =>
                    studentIds.includes(req.studentId)
                );

                // Sort by createdAt descending
                filteredRequests.sort((a, b) => {
                    const aTime = a.createdAt?.toDate?.() || new Date(0);
                    const bTime = b.createdAt?.toDate?.() || new Date(0);
                    return bTime - aTime;
                });

                // Add student info
                const requestsWithInfo = await Promise.all(filteredRequests.map(async (req) => {
                    const studentDoc = await getDoc(doc(db, 'users', req.studentId));
                    return {
                        ...req,
                        studentInfo: studentDoc.exists() ? studentDoc.data() : null
                    };
                }));

                console.log('Requests for parent:', requestsWithInfo);
                callback(requestsWithInfo);
            });
        } catch (error) {
            console.error('Error in getChildRequests:', error);
            callback([]);
            return () => { };
        }
    },

    // Parent approval
    parentApproval: async (requestId, approved, remarks = '') => {
        const requestRef = doc(db, 'leaveRequests', requestId);

        await updateDoc(requestRef, {
            parentApproval: {
                approved,
                remarks,
                timestamp: new Date().toISOString()
            },
            status: approved ? 'pending_teacher' : 'rejected',
            updatedAt: serverTimestamp()
        });
    },

    // Get pending requests for teacher (after parent approval)
    getPendingTeacherApproval: (callback) => {
        const q = query(
            collection(db, 'leaveRequests'),
            where('status', '==', 'pending_teacher'),
            orderBy('createdAt', 'desc')
        );

        return onSnapshot(q, async (snapshot) => {
            const requests = await Promise.all(snapshot.docs.map(async (docSnap) => {
                const data = docSnap.data();
                // Get student info with attendance
                const studentDoc = await getDoc(doc(db, 'users', data.studentId));
                const studentData = studentDoc.exists() ? studentDoc.data() : null;

                // Calculate attendance
                const attendance = studentData
                    ? Math.round((studentData.attendedClasses / studentData.totalClasses) * 100)
                    : 0;

                return {
                    id: docSnap.id,
                    ...data,
                    studentInfo: studentData,
                    studentAttendance: attendance,
                    attendanceWarning: attendance < 75
                };
            }));
            callback(requests);
        });
    },

    // Teacher approval
    teacherApproval: async (requestId, approved, remarks = '') => {
        const requestRef = doc(db, 'leaveRequests', requestId);

        await updateDoc(requestRef, {
            teacherApproval: {
                approved,
                remarks,
                timestamp: new Date().toISOString()
            },
            status: approved ? 'approved' : 'rejected',
            updatedAt: serverTimestamp()
        });
    },

    // Get all requests (for history view)
    getAllRequests: (callback) => {
        const q = query(
            collection(db, 'leaveRequests'),
            orderBy('createdAt', 'desc')
        );

        return onSnapshot(q, async (snapshot) => {
            const requests = await Promise.all(snapshot.docs.map(async (docSnap) => {
                const data = docSnap.data();
                const studentDoc = await getDoc(doc(db, 'users', data.studentId));
                return {
                    id: docSnap.id,
                    ...data,
                    studentInfo: studentDoc.exists() ? studentDoc.data() : null
                };
            }));
            callback(requests);
        });
    }
};

// ========== User Services ==========

export const userService = {
    // Get all students (Teacher)
    getAllStudents: async () => {
        const q = query(
            collection(db, 'users'),
            where('role', '==', 'student')
        );

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => {
            const data = doc.data();
            const attendance = Math.round((data.attendedClasses / data.totalClasses) * 100);
            return {
                id: doc.id,
                ...data,
                attendance,
                attendanceWarning: attendance < 75
            };
        });
    },

    // Get user by ID
    getUserById: async (uid) => {
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (userDoc.exists()) {
            const data = userDoc.data();
            if (data.role === 'student') {
                data.attendance = Math.round((data.attendedClasses / data.totalClasses) * 100);
            }
            return { id: userDoc.id, ...data };
        }
        return null;
    },

    // Update student attendance (Teacher)
    updateAttendance: async (studentId, totalClasses, attendedClasses) => {
        const userRef = doc(db, 'users', studentId);
        await updateDoc(userRef, {
            totalClasses,
            attendedClasses
        });
    }
};

// ========== OD Request Services ==========

// Helper function to convert file to base64 (FREE - no Firebase Storage needed!)
const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
};

export const odService = {
    // Convert file to base64 for storage in Firestore (FREE alternative to Firebase Storage)
    processFile: async (file) => {
        if (!file) return null;

        // Limit file size to 500KB for Firestore (1MB doc limit)
        if (file.size > 500 * 1024) {
            throw new Error('File size must be less than 500KB for free storage');
        }

        const base64Data = await fileToBase64(file);

        return {
            fileName: file.name,
            fileData: base64Data, // Store base64 directly in Firestore
            fileType: file.type,
            fileSize: file.size
        };
    },

    // Create a new OD request (Student)
    createRequest: async (studentId, data) => {
        // Process file to base64 (works on FREE plan!)
        let fileData = null;
        if (data.file) {
            try {
                fileData = await odService.processFile(data.file);
            } catch (err) {
                console.warn('File processing failed:', err.message);
                throw err; // Let user know about size limit
            }
        }

        const odData = {
            studentId,
            eventName: data.eventName,
            startDate: data.startDate,
            endDate: data.endDate,
            venue: data.venue,
            purpose: data.purpose,
            fileName: fileData?.fileName || null,
            fileData: fileData?.fileData || null, // base64 encoded file
            fileType: fileData?.fileType || null,
            fileSize: fileData?.fileSize || null,
            status: 'pending_parent',
            parentApproval: null,
            teacherApproval: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };

        const docRef = await addDoc(collection(db, 'odRequests'), odData);
        return { id: docRef.id, ...odData };
    },

    // Get student's own OD requests
    getStudentRequests: (studentId, callback) => {
        const q = query(
            collection(db, 'odRequests'),
            where('studentId', '==', studentId),
            orderBy('createdAt', 'desc')
        );

        return onSnapshot(q, (snapshot) => {
            const requests = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            callback(requests);
        });
    },

    // Get child's OD requests (Parent)
    getChildRequests: async (parentId, callback) => {
        try {
            const usersRef = collection(db, 'users');
            const studentsSnapshot = await getDocs(usersRef);

            const studentIds = [];
            studentsSnapshot.docs.forEach(docSnap => {
                const data = docSnap.data();
                if (data.role === 'student' && data.parentId === parentId) {
                    studentIds.push(docSnap.id);
                }
            });

            if (studentIds.length === 0) {
                callback([]);
                return () => { };
            }

            const q = query(collection(db, 'odRequests'));

            return onSnapshot(q, async (snapshot) => {
                const allRequests = snapshot.docs.map(docSnap => ({
                    id: docSnap.id,
                    ...docSnap.data()
                }));

                const filteredRequests = allRequests.filter(req =>
                    studentIds.includes(req.studentId)
                );

                filteredRequests.sort((a, b) => {
                    const aTime = a.createdAt?.toDate?.() || new Date(0);
                    const bTime = b.createdAt?.toDate?.() || new Date(0);
                    return bTime - aTime;
                });

                const requestsWithInfo = await Promise.all(filteredRequests.map(async (req) => {
                    const studentDoc = await getDoc(doc(db, 'users', req.studentId));
                    return {
                        ...req,
                        studentInfo: studentDoc.exists() ? studentDoc.data() : null
                    };
                }));

                callback(requestsWithInfo);
            });
        } catch (error) {
            console.error('Error in getChildRequests:', error);
            callback([]);
            return () => { };
        }
    },

    // Parent approval
    parentApproval: async (requestId, approved, remarks = '') => {
        const requestRef = doc(db, 'odRequests', requestId);

        await updateDoc(requestRef, {
            parentApproval: {
                approved,
                remarks,
                timestamp: new Date().toISOString()
            },
            status: approved ? 'pending_teacher' : 'rejected',
            updatedAt: serverTimestamp()
        });
    },

    // Get pending OD requests for teacher (after parent approval)
    getPendingTeacherApproval: (callback) => {
        const q = query(
            collection(db, 'odRequests'),
            where('status', '==', 'pending_teacher'),
            orderBy('createdAt', 'desc')
        );

        return onSnapshot(q, async (snapshot) => {
            const requests = await Promise.all(snapshot.docs.map(async (docSnap) => {
                const data = docSnap.data();
                const studentDoc = await getDoc(doc(db, 'users', data.studentId));
                const studentData = studentDoc.exists() ? studentDoc.data() : null;

                const attendance = studentData
                    ? Math.round((studentData.attendedClasses / studentData.totalClasses) * 100)
                    : 0;

                return {
                    id: docSnap.id,
                    ...data,
                    studentInfo: studentData,
                    studentAttendance: attendance,
                    attendanceWarning: attendance < 75
                };
            }));
            callback(requests);
        });
    },

    // Teacher approval
    teacherApproval: async (requestId, approved, remarks = '') => {
        const requestRef = doc(db, 'odRequests', requestId);

        await updateDoc(requestRef, {
            teacherApproval: {
                approved,
                remarks,
                timestamp: new Date().toISOString()
            },
            status: approved ? 'approved' : 'rejected',
            updatedAt: serverTimestamp()
        });
    },

    // Get all OD requests (for history view)
    getAllRequests: (callback) => {
        const q = query(
            collection(db, 'odRequests'),
            orderBy('createdAt', 'desc')
        );

        return onSnapshot(q, async (snapshot) => {
            const requests = await Promise.all(snapshot.docs.map(async (docSnap) => {
                const data = docSnap.data();
                const studentDoc = await getDoc(doc(db, 'users', data.studentId));
                return {
                    id: docSnap.id,
                    ...data,
                    studentInfo: studentDoc.exists() ? studentDoc.data() : null
                };
            }));
            callback(requests);
        });
    }
};
