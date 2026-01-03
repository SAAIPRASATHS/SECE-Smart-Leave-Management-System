import { useState, useEffect } from 'react';
import { FiPlus, FiCalendar, FiClock, FiCheckCircle, FiXCircle, FiPercent, FiFileText } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { leaveService, odService } from '../services/api';
import LeaveRequestCard from '../components/LeaveRequestCard';
import LeaveRequestForm from '../components/LeaveRequestForm';
import ODRequestCard from '../components/ODRequestCard';
import ODRequestForm from '../components/ODRequestForm';
import LeaveCalendar from '../components/LeaveCalendar';
import toast from 'react-hot-toast';

const StudentDashboard = () => {
    const { user, userProfile } = useAuth();
    const [leaveRequests, setLeaveRequests] = useState([]);
    const [odRequests, setOdRequests] = useState([]);
    const [showLeaveForm, setShowLeaveForm] = useState(false);
    const [showODForm, setShowODForm] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('leave');

    useEffect(() => {
        if (!user) return;

        // Subscribe to leave requests
        const unsubscribeLeave = leaveService.getStudentRequests(user.uid, (data) => {
            setLeaveRequests(data);
            setLoading(false);
        });

        // Subscribe to OD requests
        const unsubscribeOD = odService.getStudentRequests(user.uid, (data) => {
            setOdRequests(data);
        });

        return () => {
            unsubscribeLeave();
            unsubscribeOD();
        };
    }, [user]);

    const handleLeaveSubmit = async (formData) => {
        setIsSubmitting(true);
        try {
            await leaveService.createRequest(user.uid, formData);
            toast.success('Leave request submitted successfully!');
            setShowLeaveForm(false);
        } catch (err) {
            console.error('Error submitting request:', err);
            toast.error('Failed to submit leave request');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleODSubmit = async (formData) => {
        setIsSubmitting(true);
        try {
            await odService.createRequest(user.uid, formData);
            toast.success('OD request submitted successfully!');
            setShowODForm(false);
        } catch (err) {
            console.error('Error submitting OD request:', err);
            toast.error('Failed to submit OD request');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Calculate stats
    const leaveStats = {
        total: leaveRequests.length,
        pending: leaveRequests.filter(r => r.status.startsWith('pending')).length,
        approved: leaveRequests.filter(r => r.status === 'approved').length
    };

    const odStats = {
        total: odRequests.length,
        pending: odRequests.filter(r => r.status.startsWith('pending')).length,
        approved: odRequests.filter(r => r.status === 'approved').length
    };

    const attendance = userProfile
        ? Math.round((userProfile.attendedClasses / userProfile.totalClasses) * 100)
        : 0;

    const currentRequests = activeTab === 'leave' ? leaveRequests : odRequests;

    return (
        <div className="main-content">
            <div className="dashboard-header">
                <div>
                    <h1 className="dashboard-title">Student Dashboard</h1>
                    <p className="dashboard-subtitle">
                        Welcome back, {userProfile?.name || 'Student'}
                        {userProfile?.department && ` • ${userProfile.department}`}
                    </p>
                </div>
                <div className="dashboard-actions">
                    <button className="btn btn-primary" onClick={() => setShowLeaveForm(true)}>
                        <FiPlus /> Leave Request
                    </button>
                    <button className="btn btn-od" onClick={() => setShowODForm(true)}>
                        <FiFileText /> OD Request
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="dashboard-stats">
                <div className="stat-card">
                    <div className="stat-icon primary">
                        <FiCalendar />
                    </div>
                    <div className="stat-content">
                        <h3>{leaveStats.total + odStats.total}</h3>
                        <p>Total Requests</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon warning">
                        <FiClock />
                    </div>
                    <div className="stat-content">
                        <h3>{leaveStats.pending + odStats.pending}</h3>
                        <p>Pending</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon success">
                        <FiCheckCircle />
                    </div>
                    <div className="stat-content">
                        <h3>{leaveStats.approved + odStats.approved}</h3>
                        <p>Approved</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon" style={{ background: attendance >= 75 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)', color: attendance >= 75 ? 'var(--color-success)' : 'var(--color-error)' }}>
                        <FiPercent />
                    </div>
                    <div className="stat-content">
                        <h3>{attendance}%</h3>
                        <p>Attendance</p>
                    </div>
                </div>
            </div>

            {/* Requests Section */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">My Requests</h2>
                </div>

                {/* Tabs */}
                <div className="request-tabs">
                    <button
                        className={`tab-btn ${activeTab === 'leave' ? 'active' : ''}`}
                        onClick={() => setActiveTab('leave')}
                    >
                        📅 Leave Requests
                        <span className="tab-count">{leaveRequests.length}</span>
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'od' ? 'active' : ''}`}
                        onClick={() => setActiveTab('od')}
                    >
                        📋 OD Requests
                        <span className="tab-count">{odRequests.length}</span>
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'calendar' ? 'active' : ''}`}
                        onClick={() => setActiveTab('calendar')}
                    >
                        🗓️ Calendar View
                    </button>
                </div>

                {/* Calendar View */}
                {activeTab === 'calendar' ? (
                    <LeaveCalendar
                        leaveRequests={leaveRequests}
                        odRequests={odRequests}
                    />
                ) : loading ? (
                    <div className="loading-spinner">
                        <div className="spinner"></div>
                    </div>
                ) : currentRequests.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">{activeTab === 'leave' ? '📋' : '📄'}</div>
                        <h3 className="empty-state-title">No {activeTab === 'leave' ? 'Leave' : 'OD'} Requests</h3>
                        <p>You haven't submitted any {activeTab === 'leave' ? 'leave' : 'OD'} requests yet.</p>
                        <button
                            className={`btn ${activeTab === 'leave' ? 'btn-primary' : 'btn-od'}`}
                            style={{ marginTop: '16px' }}
                            onClick={() => activeTab === 'leave' ? setShowLeaveForm(true) : setShowODForm(true)}
                        >
                            <FiPlus /> Create Your First Request
                        </button>
                    </div>
                ) : (
                    <div className="leave-requests-grid">
                        {activeTab === 'leave'
                            ? leaveRequests.map(request => (
                                <LeaveRequestCard key={request.id} request={request} />
                            ))
                            : odRequests.map(request => (
                                <ODRequestCard key={request.id} request={request} />
                            ))
                        }
                    </div>
                )}
            </div>

            {/* Leave Request Form Modal */}
            {showLeaveForm && (
                <LeaveRequestForm
                    onSubmit={handleLeaveSubmit}
                    onClose={() => setShowLeaveForm(false)}
                    isSubmitting={isSubmitting}
                />
            )}

            {/* OD Request Form Modal */}
            {showODForm && (
                <ODRequestForm
                    onSubmit={handleODSubmit}
                    onClose={() => setShowODForm(false)}
                    isSubmitting={isSubmitting}
                />
            )}
        </div>
    );
};

export default StudentDashboard;
