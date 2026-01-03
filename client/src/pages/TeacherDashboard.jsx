import { useState, useEffect } from 'react';
import { FiUsers, FiClock, FiCheckCircle, FiXCircle, FiAlertTriangle, FiUserPlus, FiFilter } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { leaveService, odService, userService } from '../services/api';
import LeaveRequestCard from '../components/LeaveRequestCard';
import ODRequestCard from '../components/ODRequestCard';
import AddStudentForm from '../components/AddStudentForm';
import toast from 'react-hot-toast';

const TeacherDashboard = () => {
    const { user, userProfile } = useAuth();
    const [pendingLeave, setPendingLeave] = useState([]);
    const [pendingOD, setPendingOD] = useState([]);
    const [allLeaveRequests, setAllLeaveRequests] = useState([]);
    const [allODRequests, setAllODRequests] = useState([]);
    const [students, setStudents] = useState([]);
    const [loadingLeave, setLoadingLeave] = useState(true);
    const [loadingOD, setLoadingOD] = useState(true);
    const [processing, setProcessing] = useState(null);
    const [activeTab, setActiveTab] = useState('pending');
    const [requestType, setRequestType] = useState('leave');
    const [showAddStudent, setShowAddStudent] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'approved', 'rejected', 'pending'

    const loadStudents = async () => {
        try {
            const data = await userService.getAllStudents();
            setStudents(data);
        } catch (err) {
            console.error('Error loading students:', err);
        }
    };

    useEffect(() => {
        if (!user) return;

        // Subscribe to pending leave approvals
        const unsubscribePendingLeave = leaveService.getPendingTeacherApproval((data) => {
            setPendingLeave(data);
            setLoadingLeave(false);
        });

        // Subscribe to pending OD approvals
        const unsubscribePendingOD = odService.getPendingTeacherApproval((data) => {
            setPendingOD(data);
            setLoadingOD(false);
        });

        // Subscribe to all leave requests
        const unsubscribeAllLeave = leaveService.getAllRequests((data) => {
            setAllLeaveRequests(data);
        });

        // Subscribe to all OD requests
        const unsubscribeAllOD = odService.getAllRequests((data) => {
            setAllODRequests(data);
        });

        // Load students
        loadStudents();

        return () => {
            unsubscribePendingLeave();
            unsubscribePendingOD();
            unsubscribeAllLeave();
            unsubscribeAllOD();
        };
    }, [user]);

    const handleLeaveApproval = async (requestId, approved, remarks = '') => {
        setProcessing(requestId);
        try {
            await leaveService.teacherApproval(requestId, approved, remarks);
            toast.success(approved ? 'Leave approved' : 'Leave rejected');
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
            await odService.teacherApproval(requestId, approved, remarks);
            toast.success(approved ? 'OD request approved' : 'OD request rejected');
        } catch (err) {
            console.error('Error processing OD approval:', err);
            toast.error('Failed to process approval');
        } finally {
            setProcessing(null);
        }
    };

    const handleStudentAdded = () => {
        loadStudents();
    };

    // Combined stats
    const allRequests = [...allLeaveRequests, ...allODRequests];
    const stats = {
        pending: pendingLeave.length + pendingOD.length,
        approved: allRequests.filter(r => r.status === 'approved').length,
        rejected: allRequests.filter(r => r.status === 'rejected').length,
        totalStudents: students.length
    };

    // Filter requests by status for history view
    const filterByStatus = (requests) => {
        if (statusFilter === 'all') return requests;
        if (statusFilter === 'approved') return requests.filter(r => r.status === 'approved');
        if (statusFilter === 'rejected') return requests.filter(r => r.status === 'rejected');
        if (statusFilter === 'pending') return requests.filter(r => r.status.includes('pending'));
        return requests;
    };

    const filteredLeaveRequests = filterByStatus(allLeaveRequests);
    const filteredODRequests = filterByStatus(allODRequests);

    return (
        <div className="main-content">
            <div className="dashboard-header">
                <div>
                    <h1 className="dashboard-title">Teacher Dashboard</h1>
                    <p className="dashboard-subtitle">
                        Welcome back, {userProfile?.name || 'Teacher'} • Manage students and requests
                    </p>
                </div>
                <button
                    className="btn btn-primary"
                    onClick={() => setShowAddStudent(true)}
                >
                    <FiUserPlus /> Add Student
                </button>
            </div>

            {/* Stats Cards */}
            <div className="dashboard-stats">
                <div className="stat-card">
                    <div className="stat-icon primary">
                        <FiUsers />
                    </div>
                    <div className="stat-content">
                        <h3>{stats.totalStudents}</h3>
                        <p>Total Students</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon warning">
                        <FiClock />
                    </div>
                    <div className="stat-content">
                        <h3>{stats.pending}</h3>
                        <p>Pending Approval</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon success">
                        <FiCheckCircle />
                    </div>
                    <div className="stat-content">
                        <h3>{stats.approved}</h3>
                        <p>Approved</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon error">
                        <FiXCircle />
                    </div>
                    <div className="stat-content">
                        <h3>{stats.rejected}</h3>
                        <p>Rejected</p>
                    </div>
                </div>
            </div>

            {/* Tab Navigation */}
            <div style={{
                display: 'flex',
                gap: '12px',
                marginBottom: '24px'
            }}>
                <button
                    className={`btn ${activeTab === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('pending')}
                >
                    <FiClock /> Pending ({pendingLeave.length + pendingOD.length})
                </button>
                <button
                    className={`btn ${activeTab === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('all')}
                >
                    <FiUsers /> All Requests
                </button>
                <button
                    className={`btn ${activeTab === 'students' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('students')}
                >
                    <FiUsers /> Students ({students.length})
                </button>
            </div>

            {/* Pending Requests */}
            {activeTab === 'pending' && (
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">Pending Teacher Approval</h2>
                    </div>

                    {/* Request type tabs */}
                    <div className="request-tabs">
                        <button
                            className={`tab-btn ${requestType === 'leave' ? 'active' : ''}`}
                            onClick={() => setRequestType('leave')}
                        >
                            📅 Leave Requests
                            <span className="tab-count">{pendingLeave.length}</span>
                        </button>
                        <button
                            className={`tab-btn ${requestType === 'od' ? 'active' : ''}`}
                            onClick={() => setRequestType('od')}
                        >
                            📋 OD Requests
                            <span className="tab-count">{pendingOD.length}</span>
                        </button>
                    </div>

                    {(requestType === 'leave' ? loadingLeave : loadingOD) ? (
                        <div className="loading-spinner">
                            <div className="spinner"></div>
                        </div>
                    ) : (requestType === 'leave' ? pendingLeave : pendingOD).length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">✅</div>
                            <h3 className="empty-state-title">All Caught Up!</h3>
                            <p>No pending {requestType === 'leave' ? 'leave' : 'OD'} requests to review.</p>
                        </div>
                    ) : (
                        <div className="leave-requests-grid">
                            {requestType === 'leave'
                                ? pendingLeave.map(request => (
                                    <LeaveRequestCard
                                        key={request.id}
                                        request={request}
                                        showStudent={true}
                                        showApprovalButtons={true}
                                        showAttendance={true}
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
                                        showAttendance={true}
                                        onApprove={(id, remarks) => handleODApproval(id, true, remarks)}
                                        onReject={(id, remarks) => handleODApproval(id, false, remarks)}
                                        isProcessing={processing === request.id}
                                    />
                                ))
                            }
                        </div>
                    )}
                </div>
            )}

            {/* All Requests */}
            {activeTab === 'all' && (
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">📚 Leave & OD History</h2>
                        {/* Status Filter */}
                        <div className="filter-group">
                            <FiFilter />
                            <select
                                className="form-select filter-select"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="all">All Status</option>
                                <option value="approved">✓ Approved</option>
                                <option value="rejected">✗ Rejected</option>
                                <option value="pending">⏳ Pending</option>
                            </select>
                        </div>
                    </div>

                    {/* Request type tabs */}
                    <div className="request-tabs">
                        <button
                            className={`tab-btn ${requestType === 'leave' ? 'active' : ''}`}
                            onClick={() => setRequestType('leave')}
                        >
                            📅 Leave Requests
                            <span className="tab-count">{filteredLeaveRequests.length}</span>
                        </button>
                        <button
                            className={`tab-btn ${requestType === 'od' ? 'active' : ''}`}
                            onClick={() => setRequestType('od')}
                        >
                            📋 OD Requests
                            <span className="tab-count">{filteredODRequests.length}</span>
                        </button>
                    </div>

                    {(requestType === 'leave' ? filteredLeaveRequests : filteredODRequests).length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">📋</div>
                            <h3 className="empty-state-title">No Requests Found</h3>
                            <p>No {statusFilter === 'all' ? '' : statusFilter} {requestType === 'leave' ? 'leave' : 'OD'} requests.</p>
                        </div>
                    ) : (
                        <div className="leave-requests-grid">
                            {requestType === 'leave'
                                ? filteredLeaveRequests.map(request => (
                                    <LeaveRequestCard
                                        key={request.id}
                                        request={request}
                                        showStudent={true}
                                    />
                                ))
                                : filteredODRequests.map(request => (
                                    <ODRequestCard
                                        key={request.id}
                                        request={request}
                                        showStudent={true}
                                    />
                                ))
                            }
                        </div>
                    )}
                </div>
            )}

            {/* Students Tab */}
            {activeTab === 'students' && (
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">Student & Attendance Overview</h2>
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={() => setShowAddStudent(true)}
                        >
                            <FiUserPlus /> Add New
                        </button>
                    </div>

                    {students.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">🎓</div>
                            <h3 className="empty-state-title">No Students Yet</h3>
                            <p>Add your first student to get started.</p>
                            <button
                                className="btn btn-primary"
                                style={{ marginTop: '16px' }}
                                onClick={() => setShowAddStudent(true)}
                            >
                                <FiUserPlus /> Add Student
                            </button>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: '16px' }}>
                            {students.map(student => (
                                <div key={student.id} className="leave-card">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <h3 style={{ marginBottom: '4px' }}>{student.name}</h3>
                                            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                                                {student.rollNumber} • {student.department}
                                            </p>
                                            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
                                                📧 {student.email}
                                            </p>
                                        </div>
                                        <div className="attendance-display" style={{ margin: 0, padding: '12px' }}>
                                            <div className={`attendance-circle ${student.attendanceWarning ? 'low' : 'high'}`}>
                                                {student.attendance}%
                                            </div>
                                            {student.attendanceWarning && (
                                                <div className="attendance-warning" style={{ marginTop: 0 }}>
                                                    <FiAlertTriangle />
                                                    Below 75%
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Add Student Modal */}
            {showAddStudent && (
                <AddStudentForm
                    onClose={() => setShowAddStudent(false)}
                    onSuccess={handleStudentAdded}
                />
            )}
        </div>
    );
};

export default TeacherDashboard;
