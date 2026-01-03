import { Link, useNavigate } from 'react-router-dom';
import { FiLogOut, FiUser, FiCalendar } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
    const { user, userProfile, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    if (!user) return null;

    const getDashboardLink = () => {
        if (!userProfile) return '/';
        switch (userProfile.role) {
            case 'student': return '/student';
            case 'parent': return '/parent';
            case 'teacher': return '/teacher';
            default: return '/';
        }
    };

    return (
        <nav className="navbar">
            <div className="navbar-container">
                <Link to={getDashboardLink()} className="navbar-brand">
                    <div className="navbar-brand-icon">
                        <FiCalendar />
                    </div>
                    <span>SECE SLMS</span>
                </Link>

                <div className="navbar-nav">
                    <div className="navbar-user">
                        <div className="user-info">
                            <div className="user-name">{userProfile?.name || user.displayName}</div>
                            <div className="user-role">
                                <span className={`role-badge ${userProfile?.role}`}>
                                    {userProfile?.role}
                                </span>
                            </div>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="btn btn-secondary btn-sm"
                            title="Logout"
                        >
                            <FiLogOut />
                            Logout
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
