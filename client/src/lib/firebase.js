import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../config/firebase.config';

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize secondary app for user creation (to avoid signing out current user)
const secondaryApp = initializeApp(firebaseConfig, 'secondary');

// Initialize Firebase services
export const auth = getAuth(app);
export const secondaryAuth = getAuth(secondaryApp); // For creating new users
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
