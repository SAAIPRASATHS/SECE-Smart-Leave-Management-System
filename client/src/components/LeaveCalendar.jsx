import { useState } from 'react';
import { FiChevronLeft, FiChevronRight, FiCalendar } from 'react-icons/fi';
import { addToGoogleCalendar } from '../services/calendarService';

const LeaveCalendar = ({ leaveRequests = [], odRequests = [] }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedEvent, setSelectedEvent] = useState(null);

    // Get calendar data
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const daysInMonth = lastDayOfMonth.getDate();
    const startingDayOfWeek = firstDayOfMonth.getDay();

    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Navigate months
    const previousMonth = () => {
        setCurrentDate(new Date(year, month - 1, 1));
    };

    const nextMonth = () => {
        setCurrentDate(new Date(year, month + 1, 1));
    };

    const goToToday = () => {
        setCurrentDate(new Date());
    };

    // Check if a date falls within a request's date range
    const getEventsForDate = (day) => {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const checkDate = new Date(dateStr);

        const events = [];

        // Check leave requests
        leaveRequests.forEach(request => {
            const startDate = new Date(request.startDate);
            const endDate = new Date(request.endDate);

            if (checkDate >= startDate && checkDate <= endDate) {
                events.push({ ...request, type: 'leave' });
            }
        });

        // Check OD requests
        odRequests.forEach(request => {
            const startDate = new Date(request.startDate);
            const endDate = new Date(request.endDate);

            if (checkDate >= startDate && checkDate <= endDate) {
                events.push({ ...request, type: 'od' });
            }
        });

        return events;
    };

    // Get status color class
    const getStatusColor = (status, type) => {
        if (status === 'approved') return 'event-approved';
        if (status === 'rejected') return 'event-rejected';
        if (status?.includes('pending')) return 'event-pending';
        return type === 'leave' ? 'event-leave' : 'event-od';
    };

    // Format date for display
    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    // Get status badge text
    const getStatusBadge = (status) => {
        if (status === 'approved') return { text: 'Approved', class: 'status-approved' };
        if (status === 'rejected') return { text: 'Rejected', class: 'status-rejected' };
        if (status === 'pending_parent') return { text: 'Pending Parent', class: 'status-pending' };
        if (status === 'pending_teacher') return { text: 'Pending Teacher', class: 'status-pending' };
        return { text: status, class: 'status-pending' };
    };

    // Generate calendar days
    const calendarDays = [];

    // Empty cells for days before the first day of month
    for (let i = 0; i < startingDayOfWeek; i++) {
        calendarDays.push(null);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        calendarDays.push(day);
    }

    // Check if day is today
    const isToday = (day) => {
        const today = new Date();
        return day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear();
    };

    return (
        <div className="leave-calendar">
            {/* Calendar Header */}
            <div className="calendar-header">
                <div className="calendar-nav">
                    <button className="btn btn-icon" onClick={previousMonth}>
                        <FiChevronLeft />
                    </button>
                    <h3 className="calendar-title">
                        {monthNames[month]} {year}
                    </h3>
                    <button className="btn btn-icon" onClick={nextMonth}>
                        <FiChevronRight />
                    </button>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={goToToday}>
                    Today
                </button>
            </div>

            {/* Legend */}
            <div className="calendar-legend">
                <span className="legend-item">
                    <span className="legend-dot approved"></span> Approved
                </span>
                <span className="legend-item">
                    <span className="legend-dot pending"></span> Pending
                </span>
                <span className="legend-item">
                    <span className="legend-dot rejected"></span> Rejected
                </span>
                <span className="legend-item">
                    <span className="legend-dot leave"></span> Leave
                </span>
                <span className="legend-item">
                    <span className="legend-dot od"></span> OD
                </span>
            </div>

            {/* Day Headers */}
            <div className="calendar-grid">
                {dayNames.map(day => (
                    <div key={day} className="calendar-day-header">
                        {day}
                    </div>
                ))}

                {/* Calendar Days */}
                {calendarDays.map((day, index) => {
                    if (day === null) {
                        return <div key={`empty-${index}`} className="calendar-day empty"></div>;
                    }

                    const events = getEventsForDate(day);
                    const hasEvents = events.length > 0;

                    return (
                        <div
                            key={day}
                            className={`calendar-day ${isToday(day) ? 'today' : ''} ${hasEvents ? 'has-events' : ''}`}
                            onClick={() => hasEvents && setSelectedEvent({ day, events })}
                        >
                            <span className="day-number">{day}</span>
                            {hasEvents && (
                                <div className="event-indicators">
                                    {events.slice(0, 3).map((event, idx) => (
                                        <span
                                            key={idx}
                                            className={`event-dot ${getStatusColor(event.status, event.type)}`}
                                            title={event.type === 'leave' ? event.reason : event.eventName}
                                        ></span>
                                    ))}
                                    {events.length > 3 && (
                                        <span className="event-more">+{events.length - 3}</span>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Event Details Modal */}
            {selectedEvent && (
                <div className="modal-overlay" onClick={() => setSelectedEvent(null)}>
                    <div className="modal calendar-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>
                                <FiCalendar /> Events on {monthNames[month]} {selectedEvent.day}, {year}
                            </h3>
                            <button className="modal-close" onClick={() => setSelectedEvent(null)}>×</button>
                        </div>
                        <div className="modal-body">
                            {selectedEvent.events.map((event, idx) => {
                                const statusBadge = getStatusBadge(event.status);
                                return (
                                    <div key={idx} className={`calendar-event-card ${event.type}`}>
                                        <div className="event-header">
                                            <span className={`event-type-badge ${event.type}`}>
                                                {event.type === 'leave' ? '📅 Leave' : '📋 OD'}
                                            </span>
                                            <span className={`status-badge ${statusBadge.class}`}>
                                                {statusBadge.text}
                                            </span>
                                        </div>
                                        <div className="event-details">
                                            <p className="event-title">
                                                {event.type === 'leave' ? event.reason : event.eventName}
                                            </p>
                                            <p className="event-dates">
                                                {formatDate(event.startDate)} - {formatDate(event.endDate)}
                                            </p>
                                            {event.type === 'od' && event.location && (
                                                <p className="event-location">📍 {event.location}</p>
                                            )}
                                        </div>
                                        {event.status === 'approved' && (
                                            <button
                                                className="btn btn-google-calendar btn-sm"
                                                onClick={() => addToGoogleCalendar(event, event.type)}
                                            >
                                                📅 Add to Google Calendar
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LeaveCalendar;
