import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import ParentDashboard from './pages/ParentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';

function App() {
    const { user, userProfile, loading } = useAuth();

    if (loading) {
        return (
            <div className="loading-spinner" style={{ minHeight: '100vh' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    // Determine where to redirect based on role
    const getDefaultRoute = () => {
        if (!user || !userProfile) return '/login';
        switch (userProfile.role) {
            case 'student': return '/student';
            case 'parent': return '/parent';
            case 'teacher': return '/teacher';
            default: return '/login';
        }
    };

    return (
        <div className="app-container">
            {user && <Navbar />}

            <Routes>
                {/* Public routes */}
                <Route
                    path="/login"
                    element={user ? <Navigate to={getDefaultRoute()} replace /> : <Login />}
                />
                <Route
                    path="/register"
                    element={user ? <Navigate to={getDefaultRoute()} replace /> : <Register />}
                />

                {/* Protected routes */}
                <Route
                    path="/student"
                    element={
                        <ProtectedRoute allowedRoles={['student']}>
                            <StudentDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/parent"
                    element={
                        <ProtectedRoute allowedRoles={['parent']}>
                            <ParentDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/teacher"
                    element={
                        <ProtectedRoute allowedRoles={['teacher']}>
                            <TeacherDashboard />
                        </ProtectedRoute>
                    }
                />

                {/* Default redirect */}
                <Route path="/" element={<Navigate to={getDefaultRoute()} replace />} />
                <Route path="*" element={<Navigate to={getDefaultRoute()} replace />} />
            </Routes>
        </div>
    );
}

export default App;
