import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
    const { user, userProfile, loading } = useAuth();

    if (loading) {
        return (
            <div className="loading-spinner">
                <div className="spinner"></div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // If roles specified, check if user has required role
    if (allowedRoles.length > 0 && userProfile) {
        if (!allowedRoles.includes(userProfile.role)) {
            // Redirect to appropriate dashboard based on role
            const roleRoutes = {
                student: '/student',
                parent: '/parent',
                teacher: '/teacher'
            };
            return <Navigate to={roleRoutes[userProfile.role] || '/login'} replace />;
        }
    }

    return children;
};

export default ProtectedRoute;
