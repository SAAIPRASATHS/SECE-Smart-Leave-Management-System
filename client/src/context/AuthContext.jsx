import { createContext, useContext, useState, useEffect } from 'react';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                setUser(firebaseUser);
                // Fetch user profile from Firestore
                await fetchUserProfile(firebaseUser.uid);
            } else {
                setUser(null);
                setUserProfile(null);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const fetchUserProfile = async (uid) => {
        try {
            const userDoc = await getDoc(doc(db, 'users', uid));
            if (userDoc.exists()) {
                setUserProfile(userDoc.data());
            }
        } catch (err) {
            console.error('Error fetching user profile:', err);
        }
    };

    const register = async (userData) => {
        try {
            const { email, password, name, role, rollNumber, department, parentEmail } = userData;

            // For students, verify parent exists first
            if (role === 'student') {
                const parentQuery = await getDoc(doc(db, 'usersByEmail', parentEmail));
                if (!parentQuery.exists() || parentQuery.data().role !== 'parent') {
                    toast.error('Parent account not found. Parent must register first.');
                    return { success: false, error: 'Parent not found' };
                }
            }

            // Create Firebase auth user
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const firebaseUser = userCredential.user;

            // Update display name
            await updateProfile(firebaseUser, { displayName: name });

            // Create user profile in Firestore
            const profileData = {
                uid: firebaseUser.uid,
                name,
                email,
                role,
                createdAt: new Date().toISOString()
            };

            // Add student-specific fields
            if (role === 'student') {
                const parentDoc = await getDoc(doc(db, 'usersByEmail', parentEmail));
                profileData.rollNumber = rollNumber;
                profileData.department = department;
                profileData.parentId = parentDoc.data().uid;
                profileData.totalClasses = 100;
                profileData.attendedClasses = 85;
            }

            // Save to users collection
            await setDoc(doc(db, 'users', firebaseUser.uid), profileData);

            // Save email lookup for parent search
            await setDoc(doc(db, 'usersByEmail', email), {
                uid: firebaseUser.uid,
                role,
                name
            });

            setUserProfile(profileData);
            toast.success('Registration successful!');
            return { success: true };
        } catch (err) {
            console.error('Registration error:', err);
            let message = 'Registration failed';
            if (err.code === 'auth/email-already-in-use') {
                message = 'Email already in use';
            } else if (err.code === 'auth/weak-password') {
                message = 'Password should be at least 6 characters';
            }
            toast.error(message);
            return { success: false, error: message };
        }
    };

    const login = async (email, password) => {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            await fetchUserProfile(userCredential.user.uid);
            toast.success(`Welcome back!`);
            return { success: true };
        } catch (err) {
            console.error('Login error:', err);
            let message = 'Login failed';
            if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
                message = 'Invalid email or password';
            }
            toast.error(message);
            return { success: false, error: message };
        }
    };

    const logout = async () => {
        try {
            await signOut(auth);
            setUser(null);
            setUserProfile(null);
            toast.success('Logged out successfully');
        } catch (err) {
            console.error('Logout error:', err);
            toast.error('Logout failed');
        }
    };

    const value = {
        user,
        userProfile,
        loading,
        register,
        login,
        logout,
        fetchUserProfile
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export default AuthContext;
