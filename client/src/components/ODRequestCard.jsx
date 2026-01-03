import { useState } from 'react';
import { FiCalendar, FiClock, FiCheckCircle, FiXCircle, FiAlertTriangle, FiMapPin, FiDownload, FiFile, FiImage, FiEye, FiX, FiMessageSquare } from 'react-icons/fi';
import { addToGoogleCalendar } from '../services/calendarService';

const ODRequestCard = ({
    request,
    showStudent = false,
    showApprovalButtons = false,
    onApprove,
    onReject,
    isProcessing = false,
    showAttendance = false
}) => {
    const [showPreview, setShowPreview] = useState(false);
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

    const isImageFile = (fileName) => {
        if (!fileName) return false;
        const ext = fileName.split('.').pop()?.toLowerCase();
        return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext);
    };

    const isPDFFile = (fileName) => {
        if (!fileName) return false;
        const ext = fileName.split('.').pop()?.toLowerCase();
        return ext === 'pdf';
    };

    const getFileIcon = (fileName) => {
        if (!fileName) return <FiFile />;
        if (isImageFile(fileName)) return <FiImage />;
        return <FiFile />;
    };

    const handleDownload = () => {
        // Support both base64 data (free plan) and URL (paid plan)
        if (request.fileData) {
            // Base64 file - create download link
            const link = document.createElement('a');
            link.href = request.fileData;
            link.download = request.fileName || 'od-letter';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } else if (request.fileUrl) {
            // URL-based file (Firebase Storage)
            window.open(request.fileUrl, '_blank');
        }
    };

    const handlePreview = () => {
        if (isImageFile(request.fileName)) {
            setShowPreview(true);
        } else if (isPDFFile(request.fileName) && request.fileData) {
            // Open PDF in new tab
            const pdfWindow = window.open('', '_blank');
            pdfWindow.document.write(`
                <html>
                    <head><title>${request.fileName}</title></head>
                    <body style="margin:0;padding:0;">
                        <embed src="${request.fileData}" type="application/pdf" width="100%" height="100%" />
                    </body>
                </html>
            `);
        } else if (request.fileUrl) {
            window.open(request.fileUrl, '_blank');
        }
    };

    const hasFile = request.fileName && (request.fileData || request.fileUrl);

    return (
        <>
            <div className="leave-card animate-fadeIn od-card">
                <div className="od-badge">
                    <span className="badge badge-od">📋 OD REQUEST</span>
                </div>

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
                        <h4 style={{
                            color: 'var(--color-accent-primary)',
                            fontSize: '1.1rem',
                            marginTop: showStudent ? '8px' : '0',
                            fontWeight: 600
                        }}>
                            🎯 {request.eventName}
                        </h4>
                    </div>
                    {getStatusBadge(request.status)}
                </div>

                <div className="leave-card-dates">
                    <FiCalendar />
                    <span>
                        {formatDate(request.startDate)} - {formatDate(request.endDate)}
                    </span>
                </div>

                <div className="od-venue">
                    <FiMapPin />
                    <span>{request.venue}</span>
                </div>

                {/* Purpose/Description - Enhanced visibility */}
                <div className="od-purpose-section">
                    <div className="od-purpose-header">
                        <strong>📝 Purpose / Description:</strong>
                    </div>
                    <p className="od-purpose-text">{request.purpose}</p>
                </div>

                {/* File Attachment with Preview */}
                {hasFile && (
                    <div className="od-attachment-section">
                        <div className="od-attachment-header">
                            <strong>📎 OD Letter Attachment:</strong>
                        </div>
                        <div className="od-attachment">
                            <div className="od-file-info">
                                {getFileIcon(request.fileName)}
                                <span className="od-file-name">{request.fileName}</span>
                                {request.fileSize && (
                                    <span className="od-file-size">
                                        ({(request.fileSize / 1024).toFixed(1)} KB)
                                    </span>
                                )}
                            </div>
                            <div className="od-file-actions">
                                {(isImageFile(request.fileName) || isPDFFile(request.fileName)) && (
                                    <button
                                        className="btn btn-sm btn-primary"
                                        onClick={handlePreview}
                                        title="Preview attachment"
                                    >
                                        <FiEye /> Preview
                                    </button>
                                )}
                                <button
                                    className="btn btn-sm btn-secondary"
                                    onClick={handleDownload}
                                    title="Download attachment"
                                >
                                    <FiDownload /> Download
                                </button>
                            </div>
                        </div>

                        {/* Inline Image Preview for quick view */}
                        {isImageFile(request.fileName) && request.fileData && (
                            <div className="od-inline-preview" onClick={() => setShowPreview(true)}>
                                <img
                                    src={request.fileData}
                                    alt="OD Letter Preview"
                                    className="od-preview-thumbnail"
                                />
                                <div className="od-preview-overlay">
                                    <FiEye /> Click to enlarge
                                </div>
                            </div>
                        )}
                    </div>
                )}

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
                                    onClick={() => {
                                        onReject(request.id, remarks);
                                        setRemarks('');
                                        setShowRemarksInput(false);
                                    }}
                                    disabled={isProcessing}
                                >
                                    <FiXCircle /> Reject
                                </button>
                                <button
                                    className="btn btn-success btn-sm"
                                    onClick={() => {
                                        onApprove(request.id, remarks);
                                        setRemarks('');
                                        setShowRemarksInput(false);
                                    }}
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
                                onClick={() => addToGoogleCalendar(request, 'od')}
                            >
                                📅 Add to Google Calendar
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Full-size Image Preview Modal */}
            {showPreview && isImageFile(request.fileName) && request.fileData && (
                <div className="preview-modal-overlay" onClick={() => setShowPreview(false)}>
                    <div className="preview-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="preview-modal-header">
                            <h3>📄 OD Letter - {request.fileName}</h3>
                            <button
                                className="preview-close-btn"
                                onClick={() => setShowPreview(false)}
                            >
                                <FiX />
                            </button>
                        </div>
                        <div className="preview-modal-body">
                            <img
                                src={request.fileData}
                                alt="OD Letter"
                                className="preview-full-image"
                            />
                        </div>
                        <div className="preview-modal-footer">
                            <button
                                className="btn btn-secondary"
                                onClick={() => setShowPreview(false)}
                            >
                                Close
                            </button>
                            <button
                                className="btn btn-primary"
                                onClick={handleDownload}
                            >
                                <FiDownload /> Download
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ODRequestCard;
