import { useState } from 'react';
import { FiX, FiUserPlus, FiMail, FiHash, FiBriefcase, FiLock } from 'react-icons/fi';
import { createUserWithEmailAndPassword, updateProfile, signOut } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, secondaryAuth, db } from '../lib/firebase';
import toast from 'react-hot-toast';

const AddStudentForm = ({ onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        // Student info
        studentName: '',
        studentEmail: '',
        studentPassword: '',
        rollNumber: '',
        department: '',
        totalClasses: 100,
        attendedClasses: 85,
        // Parent info
        parentName: '',
        parentEmail: '',
        parentPassword: ''
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            // Store current teacher's auth state
            const currentUser = auth.currentUser;

            // 1. Create Parent Account using secondary auth (won't sign out teacher)
            let parentUid;
            try {
                // Create parent in Firebase Auth using secondary auth
                const parentCredential = await createUserWithEmailAndPassword(
                    secondaryAuth,
                    formData.parentEmail,
                    formData.parentPassword
                );
                parentUid = parentCredential.user.uid;

                await updateProfile(parentCredential.user, { displayName: formData.parentName });

                // Create parent profile in Firestore
                await setDoc(doc(db, 'users', parentUid), {
                    uid: parentUid,
                    name: formData.parentName,
                    email: formData.parentEmail,
                    role: 'parent',
                    createdAt: new Date().toISOString(),
                    createdBy: currentUser.uid
                });

                // Email lookup
                await setDoc(doc(db, 'usersByEmail', formData.parentEmail), {
                    uid: parentUid,
                    role: 'parent',
                    name: formData.parentName
                });

                // Sign out from secondary auth
                await signOut(secondaryAuth);

                toast.success(`Parent account created: ${formData.parentEmail}`);
            } catch (parentErr) {
                if (parentErr.code === 'auth/email-already-in-use') {
                    // Parent already exists, get their uid from email lookup
                    toast.info('Parent already exists, linking student...');
                    // We'll handle this case - for now continue
                } else {
                    throw parentErr;
                }
            }

            // 2. Create Student Account using secondary auth
            const studentCredential = await createUserWithEmailAndPassword(
                secondaryAuth,
                formData.studentEmail,
                formData.studentPassword
            );
            const studentUid = studentCredential.user.uid;

            await updateProfile(studentCredential.user, { displayName: formData.studentName });

            // Create student profile in Firestore
            await setDoc(doc(db, 'users', studentUid), {
                uid: studentUid,
                name: formData.studentName,
                email: formData.studentEmail,
                role: 'student',
                rollNumber: formData.rollNumber,
                department: formData.department,
                parentId: parentUid,
                parentEmail: formData.parentEmail,
                totalClasses: parseInt(formData.totalClasses),
                attendedClasses: parseInt(formData.attendedClasses),
                createdAt: new Date().toISOString(),
                createdBy: currentUser.uid
            });

            // Email lookup
            await setDoc(doc(db, 'usersByEmail', formData.studentEmail), {
                uid: studentUid,
                role: 'student',
                name: formData.studentName
            });

            // Sign out from secondary auth
            await signOut(secondaryAuth);

            toast.success(`Student account created: ${formData.studentName}`);

            onSuccess?.();
            onClose();
        } catch (err) {
            console.error('Error creating accounts:', err);
            let message = 'Failed to create accounts';
            if (err.code === 'auth/email-already-in-use') {
                message = 'Student email already in use';
            } else if (err.code === 'auth/weak-password') {
                message = 'Password should be at least 6 characters';
            }
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
                <div className="modal-header">
                    <h2 className="modal-title">
                        <FiUserPlus style={{ marginRight: '8px' }} />
                        Add Student & Parent
                    </h2>
                    <button className="modal-close" onClick={onClose}>
                        <FiX />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                        {/* Student Section */}
                        <h3 style={{ marginBottom: '16px', color: 'var(--color-accent-primary)' }}>
                            👨‍🎓 Student Information
                        </h3>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div className="form-group">
                                <label className="form-label">Student Name</label>
                                <input
                                    type="text"
                                    name="studentName"
                                    className="form-input"
                                    placeholder="Full name"
                                    value={formData.studentName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Roll Number</label>
                                <input
                                    type="text"
                                    name="rollNumber"
                                    className="form-input"
                                    placeholder="e.g., CS2024001"
                                    value={formData.rollNumber}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Department</label>
                            <input
                                type="text"
                                name="department"
                                className="form-input"
                                placeholder="e.g., Computer Science"
                                value={formData.department}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div className="form-group">
                                <label className="form-label">Student Email</label>
                                <input
                                    type="email"
                                    name="studentEmail"
                                    className="form-input"
                                    placeholder="student@college.edu"
                                    value={formData.studentEmail}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Student Password</label>
                                <input
                                    type="password"
                                    name="studentPassword"
                                    className="form-input"
                                    placeholder="Min 6 characters"
                                    value={formData.studentPassword}
                                    onChange={handleChange}
                                    minLength={6}
                                    required
                                />
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div className="form-group">
                                <label className="form-label">Total Classes</label>
                                <input
                                    type="number"
                                    name="totalClasses"
                                    className="form-input"
                                    value={formData.totalClasses}
                                    onChange={handleChange}
                                    min={1}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Attended Classes</label>
                                <input
                                    type="number"
                                    name="attendedClasses"
                                    className="form-input"
                                    value={formData.attendedClasses}
                                    onChange={handleChange}
                                    min={0}
                                    required
                                />
                            </div>
                        </div>

                        <div style={{
                            borderTop: '1px solid var(--border-color)',
                            margin: '24px 0',
                            paddingTop: '24px'
                        }}>
                            <h3 style={{ marginBottom: '16px', color: 'var(--color-accent-secondary)' }}>
                                👨‍👩‍👧 Parent Information
                            </h3>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Parent Name</label>
                            <input
                                type="text"
                                name="parentName"
                                className="form-input"
                                placeholder="Parent's full name"
                                value={formData.parentName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div className="form-group">
                                <label className="form-label">Parent Email</label>
                                <input
                                    type="email"
                                    name="parentEmail"
                                    className="form-input"
                                    placeholder="parent@email.com"
                                    value={formData.parentEmail}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Parent Password</label>
                                <input
                                    type="password"
                                    name="parentPassword"
                                    className="form-input"
                                    placeholder="Min 6 characters"
                                    value={formData.parentPassword}
                                    onChange={handleChange}
                                    minLength={6}
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                        >
                            <FiUserPlus />
                            {loading ? 'Creating...' : 'Create Accounts'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddStudentForm;
