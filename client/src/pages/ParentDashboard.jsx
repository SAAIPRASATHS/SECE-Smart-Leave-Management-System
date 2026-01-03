import { useState, useEffect } from 'react';
import { FiUsers, FiClock, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { leaveService, odService } from '../services/api';
import LeaveRequestCard from '../components/LeaveRequestCard';
import ODRequestCard from '../components/ODRequestCard';
import toast from 'react-hot-toast';

const ParentDashboard = () => {
    const { user, userProfile } = useAuth();
    const [leaveRequests, setLeaveRequests] = useState([]);
    const [odRequests, setOdRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(null);
    const [activeTab, setActiveTab] = useState('leave');

    useEffect(() => {
        if (!user) return;

        let unsubscribeLeave;
        let unsubscribeOD;

        const setupSubscription = async () => {
            unsubscribeLeave = await leaveService.getChildRequests(user.uid, (data) => {
                setLeaveRequests(data);
                setLoading(false);
            });

            unsubscribeOD = await odService.getChildRequests(user.uid, (data) => {
                setOdRequests(data);
            });
        };

        setupSubscription();

        return () => {
            if (unsubscribeLeave) unsubscribeLeave();
            if (unsubscribeOD) unsubscribeOD();
        };
    }, [user]);

    const handleLeaveApproval = async (requestId, approved, remarks = '') => {
        setProcessing(requestId);
        try {
            await leaveService.parentApproval(requestId, approved, remarks);
            toast.success(approved ? 'Leave request approved and sent to teacher' : 'Leave request rejected');
        } catch (err) {
            console.error('Error processing approval:', err);
            toast.error('Failed to process approval');
        } finally {
            setProcessing(null);
        }
    };

    const handleODApproval = async (requestId, approved, remarks = '') => {
        setProcessing(requestId);
        try {
            await odService.parentApproval(requestId, approved, remarks);
            toast.success(approved ? 'OD request approved and sent to teacher' : 'OD request rejected');
        } catch (err) {
            console.error('Error processing OD approval:', err);
            toast.error('Failed to process approval');
        } finally {
            setProcessing(null);
        }
    };

    // Calculate stats
    const pendingLeave = leaveRequests.filter(r => r.status === 'pending_parent');
    const pendingOD = odRequests.filter(r => r.status === 'pending_parent');
    const processedLeave = leaveRequests.filter(r => r.status !== 'pending_parent');
    const processedOD = odRequests.filter(r => r.status !== 'pending_parent');

    const allRequests = [...leaveRequests, ...odRequests];
    const approvedCount = allRequests.filter(r => r.status === 'approved').length;
    const rejectedCount = allRequests.filter(r => r.status === 'rejected').length;

    return (
        <div className="main-content">
            <div className="dashboard-header">
                <div>
                    <h1 className="dashboard-title">Parent Dashboard</h1>
                    <p className="dashboard-subtitle">
                        Welcome back, {userProfile?.name || 'Parent'} • Manage your child's requests
                    </p>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="dashboard-stats">
                <div className="stat-card">
                    <div className="stat-icon primary">
                        <FiUsers />
                    </div>
                    <div className="stat-content">
                        <h3>{allRequests.length}</h3>
                        <p>Total Requests</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon warning">
                        <FiClock />
                    </div>
                    <div className="stat-content">
                        <h3>{pendingLeave.length + pendingOD.length}</h3>
                        <p>Pending Approval</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon success">
                        <FiCheckCircle />
                    </div>
                    <div className="stat-content">
                        <h3>{approvedCount}</h3>
                        <p>Approved</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon error">
                        <FiXCircle />
                    </div>
                    <div className="stat-content">
                        <h3>{rejectedCount}</h3>
                        <p>Rejected</p>
                    </div>
                </div>
            </div>

            {/* Pending Requests Section */}
            {(pendingLeave.length > 0 || pendingOD.length > 0) && (
                <div className="card" style={{ marginBottom: '24px' }}>
                    <div className="card-header">
                        <h2 className="card-title">
                            ⏳ Pending Your Approval ({pendingLeave.length + pendingOD.length})
                        </h2>
                    </div>

                    {/* Tabs for pending */}
                    <div className="request-tabs">
                        <button
                            className={`tab-btn ${activeTab === 'leave' ? 'active' : ''}`}
                            onClick={() => setActiveTab('leave')}
                        >
                            📅 Leave Requests
                            <span className="tab-count">{pendingLeave.length}</span>
                        </button>
                        <button
                            className={`tab-btn ${activeTab === 'od' ? 'active' : ''}`}
                            onClick={() => setActiveTab('od')}
                        >
                            📋 OD Requests
                            <span className="tab-count">{pendingOD.length}</span>
                        </button>
                    </div>

                    <div className="leave-requests-grid">
                        {activeTab === 'leave'
                            ? pendingLeave.map(request => (
                                <LeaveRequestCard
                                    key={request.id}
                                    request={request}
                                    showStudent={true}
                                    showApprovalButtons={true}
                                    onApprove={(id, remarks) => handleLeaveApproval(id, true, remarks)}
                                    onReject={(id, remarks) => handleLeaveApproval(id, false, remarks)}
                                    isProcessing={processing === request.id}
                                />
                            ))
                            : pendingOD.map(request => (
                                <ODRequestCard
                                    key={request.id}
                                    request={request}
                                    showStudent={true}
                                    showApprovalButtons={true}
                                    onApprove={(id, remarks) => handleODApproval(id, true, remarks)}
                                    onReject={(id, remarks) => handleODApproval(id, false, remarks)}
                                    isProcessing={processing === request.id}
                                />
                            ))
                        }
                        {activeTab === 'leave' && pendingLeave.length === 0 && (
                            <div className="empty-state">
                                <p>No pending leave requests</p>
                            </div>
                        )}
                        {activeTab === 'od' && pendingOD.length === 0 && (
                            <div className="empty-state">
                                <p>No pending OD requests</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* All Requests History */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">Request History</h2>
                </div>

                {loading ? (
                    <div className="loading-spinner">
                        <div className="spinner"></div>
                    </div>
                ) : allRequests.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">👨‍👩‍👧</div>
                        <h3 className="empty-state-title">No Requests</h3>
                        <p>Your child hasn't submitted any requests yet.</p>
                    </div>
                ) : (
                    <>
                        {/* Tabs for history */}
                        <div className="request-tabs">
                            <button
                                className={`tab-btn ${activeTab === 'leave' ? 'active' : ''}`}
                                onClick={() => setActiveTab('leave')}
                            >
                                📅 Leave History
                                <span className="tab-count">{processedLeave.length}</span>
                            </button>
                            <button
                                className={`tab-btn ${activeTab === 'od' ? 'active' : ''}`}
                                onClick={() => setActiveTab('od')}
                            >
                                📋 OD History
                                <span className="tab-count">{processedOD.length}</span>
                            </button>
                        </div>

                        <div className="leave-requests-grid">
                            {activeTab === 'leave'
                                ? processedLeave.map(request => (
                                    <LeaveRequestCard
                                        key={request.id}
                                        request={request}
                                        showStudent={true}
                                    />
                                ))
                                : processedOD.map(request => (
                                    <ODRequestCard
                                        key={request.id}
                                        request={request}
                                        showStudent={true}
                                    />
                                ))
                            }
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default ParentDashboard;
