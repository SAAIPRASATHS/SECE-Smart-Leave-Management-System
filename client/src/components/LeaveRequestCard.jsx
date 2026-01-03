import { useState } from 'react';
import { FiCalendar, FiClock, FiCheckCircle, FiXCircle, FiAlertTriangle, FiMessageSquare } from 'react-icons/fi';
import { addToGoogleCalendar } from '../services/calendarService';

const LeaveRequestCard = ({
    request,
    showStudent = false,
    showApprovalButtons = false,
    onApprove,
    onReject,
    isProcessing = false,
    showAttendance = false
}) => {
    const [remarks, setRemarks] = useState('');
    const [showRemarksInput, setShowRemarksInput] = useState(false);

    const formatDate = (date) => {
        if (!date) return 'N/A';
        try {
            const d = date.toDate ? date.toDate() : new Date(date);
            return d.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
        } catch {
            return 'N/A';
        }
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            pending_parent: { label: 'Pending Parent', class: 'badge-pending', icon: FiClock },
            pending_teacher: { label: 'Pending Teacher', class: 'badge-info', icon: FiClock },
            approved: { label: 'Approved', class: 'badge-approved', icon: FiCheckCircle },
            rejected: { label: 'Rejected', class: 'badge-rejected', icon: FiXCircle }
        };

        const config = statusConfig[status] || statusConfig.pending_parent;
        const Icon = config.icon;

        return (
            <span className={`badge ${config.class}`}>
                <Icon size={12} />
                {config.label}
            </span>
        );
    };

    const handleApprove = () => {
        onApprove(request.id, remarks);
        setRemarks('');
        setShowRemarksInput(false);
    };

    const handleReject = () => {
        onReject(request.id, remarks);
        setRemarks('');
        setShowRemarksInput(false);
    };

    return (
        <div className="leave-card animate-fadeIn">
            <div className="leave-card-header">
                <div>
                    {showStudent && request.studentInfo && (
                        <h3 style={{ marginBottom: '4px' }}>
                            {request.studentInfo.name}
                            {request.studentInfo.rollNumber && (
                                <span style={{
                                    fontSize: '0.85rem',
                                    color: 'var(--color-text-secondary)',
                                    fontWeight: 400,
                                    marginLeft: '8px'
                                }}>
                                    ({request.studentInfo.rollNumber})
                                </span>
                            )}
                        </h3>
                    )}
                </div>
                {getStatusBadge(request.status)}
            </div>

            <div className="leave-card-dates">
                <FiCalendar />
                <span>
                    {formatDate(request.startDate)} - {formatDate(request.endDate)}
                </span>
            </div>

            <p className="leave-card-reason">{request.reason}</p>

            {/* Attendance Display */}
            {showAttendance && request.studentAttendance !== undefined && (
                <div className="attendance-display">
                    <div className={`attendance-circle ${request.attendanceWarning ? 'low' : 'high'}`}>
                        {request.studentAttendance}%
                    </div>
                    <div>
                        <div style={{ fontWeight: 600 }}>Attendance</div>
                        {request.attendanceWarning && (
                            <div className="attendance-warning">
                                <FiAlertTriangle />
                                Below 75% threshold
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Approval Remarks Display */}
            {request.parentApproval?.remarks && (
                <div className="remarks-display parent">
                    <FiMessageSquare />
                    <div>
                        <strong>Parent Remarks:</strong>
                        <p>{request.parentApproval.remarks}</p>
                    </div>
                </div>
            )}

            {request.teacherApproval?.remarks && (
                <div className="remarks-display teacher">
                    <FiMessageSquare />
                    <div>
                        <strong>Teacher Remarks:</strong>
                        <p>{request.teacherApproval.remarks}</p>
                    </div>
                </div>
            )}

            {/* Remarks Input for Approval */}
            {showApprovalButtons && (
                <>
                    {!showRemarksInput ? (
                        <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setShowRemarksInput(true)}
                            style={{ marginBottom: '12px', width: '100%' }}
                        >
                            <FiMessageSquare /> Add Remarks (Optional)
                        </button>
                    ) : (
                        <div className="remarks-input-section">
                            <textarea
                                className="form-textarea"
                                placeholder="Enter your remarks here..."
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                rows={2}
                            />
                        </div>
                    )}

                    <div className="leave-card-footer">
                        <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                            Created: {formatDate(request.createdAt)}
                        </span>
                        <div className="leave-card-actions">
                            <button
                                className="btn btn-danger btn-sm"
                                onClick={handleReject}
                                disabled={isProcessing}
                            >
                                <FiXCircle /> Reject
                            </button>
                            <button
                                className="btn btn-success btn-sm"
                                onClick={handleApprove}
                                disabled={isProcessing}
                            >
                                <FiCheckCircle /> Approve
                            </button>
                        </div>
                    </div>
                </>
            )}

            {!showApprovalButtons && (
                <div className="leave-card-footer">
                    <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                        Created: {formatDate(request.createdAt)}
                    </span>
                    {request.status === 'approved' && (
                        <button
                            className="btn btn-google-calendar btn-sm"
                            onClick={() => addToGoogleCalendar(request, 'leave')}
                        >
                            📅 Add to Google Calendar
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default LeaveRequestCard;
