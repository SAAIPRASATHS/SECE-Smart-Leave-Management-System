import { useState, useRef } from 'react';
import { FiX, FiSend, FiUpload, FiFile, FiImage, FiTrash2 } from 'react-icons/fi';

const ODRequestForm = ({ onSubmit, onClose, isSubmitting = false }) => {
    const [formData, setFormData] = useState({
        eventName: '',
        startDate: '',
        endDate: '',
        venue: '',
        purpose: ''
    });
    const [file, setFile] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const [fileError, setFileError] = useState('');
    const fileInputRef = useRef(null);

    const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/jpg',
        'image/png'
    ];
    const maxFileSize = 500 * 1024; // 500KB for free Firestore storage

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const validateFile = (file) => {
        if (!allowedTypes.includes(file.type)) {
            setFileError('Only PDF, Word documents, and images (JPG, PNG) are allowed');
            return false;
        }
        if (file.size > maxFileSize) {
            setFileError('File size must be less than 500KB (free plan limit)');
            return false;
        }
        setFileError('');
        return true;
    };

    const handleFileSelect = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile && validateFile(selectedFile)) {
            setFile(selectedFile);
        }
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const droppedFile = e.dataTransfer.files[0];
            if (validateFile(droppedFile)) {
                setFile(droppedFile);
            }
        }
    };

    const removeFile = () => {
        setFile(null);
        setFileError('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const getFileIcon = () => {
        if (!file) return <FiUpload size={32} />;
        if (file.type.startsWith('image/')) return <FiImage size={32} />;
        return <FiFile size={32} />;
    };

    const formatFileSize = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // File is optional - submit with or without file
        onSubmit({ ...formData, file: file || null });
    };

    const today = new Date().toISOString().split('T')[0];

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '550px' }}>
                <div className="modal-header">
                    <h2 className="modal-title">📋 Request OD Letter</h2>
                    <button className="modal-close" onClick={onClose}>
                        <FiX />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                        <div className="form-group">
                            <label className="form-label">Event/Activity Name</label>
                            <input
                                type="text"
                                name="eventName"
                                value={formData.eventName}
                                onChange={handleChange}
                                className="form-input"
                                placeholder="e.g., Tech Symposium 2026"
                                required
                            />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div className="form-group">
                                <label className="form-label">Start Date</label>
                                <input
                                    type="date"
                                    name="startDate"
                                    value={formData.startDate}
                                    onChange={handleChange}
                                    className="form-input"
                                    min={today}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">End Date</label>
                                <input
                                    type="date"
                                    name="endDate"
                                    value={formData.endDate}
                                    onChange={handleChange}
                                    className="form-input"
                                    min={formData.startDate || today}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Venue/Location</label>
                            <input
                                type="text"
                                name="venue"
                                value={formData.venue}
                                onChange={handleChange}
                                className="form-input"
                                placeholder="e.g., Anna University, Chennai"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Purpose/Description</label>
                            <textarea
                                name="purpose"
                                value={formData.purpose}
                                onChange={handleChange}
                                className="form-textarea"
                                placeholder="Describe the purpose of your OD request..."
                                rows={3}
                                maxLength={500}
                                required
                            />
                            <small style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
                                {formData.purpose.length}/500 characters
                            </small>
                        </div>

                        <div className="form-group">
                            <label className="form-label">OD Letter Document (Optional)</label>
                            <div
                                className={`file-upload-area ${dragActive ? 'drag-active' : ''} ${file ? 'has-file' : ''}`}
                                onDragEnter={handleDrag}
                                onDragLeave={handleDrag}
                                onDragOver={handleDrag}
                                onDrop={handleDrop}
                                onClick={() => !file && fileInputRef.current?.click()}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                    onChange={handleFileSelect}
                                    style={{ display: 'none' }}
                                />

                                {file ? (
                                    <div className="file-preview">
                                        <div className="file-icon">{getFileIcon()}</div>
                                        <div className="file-info">
                                            <span className="file-name">{file.name}</span>
                                            <span className="file-size">{formatFileSize(file.size)}</span>
                                        </div>
                                        <button
                                            type="button"
                                            className="file-remove"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeFile();
                                            }}
                                        >
                                            <FiTrash2 />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="file-upload-prompt">
                                        <FiUpload size={32} />
                                        <p>Drag & drop or click to upload</p>
                                        <small>PDF, Word, JPG, PNG (max 500KB)</small>
                                    </div>
                                )}
                            </div>
                            {fileError && (
                                <small style={{ color: 'var(--color-error)', fontSize: '0.8rem', marginTop: '8px', display: 'block' }}>
                                    {fileError}
                                </small>
                            )}
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={isSubmitting || !formData.eventName || !formData.startDate || !formData.endDate || !formData.venue || !formData.purpose}
                        >
                            <FiSend />
                            {isSubmitting ? 'Submitting...' : 'Submit OD Request'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ODRequestForm;
