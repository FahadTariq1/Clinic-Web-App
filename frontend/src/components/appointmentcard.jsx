
import {
    CalendarDays,
    Clock,
    CheckCircle2,
    XCircle,
    Pencil,
  } from 'lucide-react'
  
  function AppointmentCard({
    appointment,
    onAction,
    onEdit,
    formatDate,
    updatingId,
  }) {
    return (
      <div className="appointment-card">
  
        <div className="appointment-card-top">
  
          <div className="patient-avatar">
            {appointment.patient_name
              ?.charAt(0)
              .toUpperCase()}
          </div>
  
          <div className="patient-details">
            <strong>{appointment.patient_name}</strong>
  
            <span>
              {appointment.doctor_display || appointment.doctor}
            </span>
          </div>
  
          <span className={`status-badge ${appointment.status}`}>
            {appointment.status_display || appointment.status}
          </span>
  
        </div>
  
        <div className="appointment-meta">
  
          <span>
            <CalendarDays size={15} />
            {formatDate(appointment.date)}
          </span>
  
          <span>
            <Clock size={15} />
            {appointment.time?.slice(0, 5)}
          </span>
  
        </div>
  
        {appointment.reason && (
          <p className="appointment-reason">
            {appointment.reason}
          </p>
        )}
  
        <div className="appointment-actions">
  
          <button
            type="button"
            className="edit-button"
            onClick={() => onEdit(appointment)}
            disabled={updatingId === appointment.id}
          >
            <Pencil size={15} />
            Edit Appointment
          </button>
  
          {appointment.status === 'booked' && (
            <>
              <button
                type="button"
                className="complete-button"
                onClick={() => onAction(appointment, 'complete')}
                disabled={updatingId === appointment.id}
              >
                <CheckCircle2 size={15} />
                Mark Completed
              </button>
  
              <button
                type="button"
                className="cancel-button"
                onClick={() => onAction(appointment, 'cancel')}
                disabled={updatingId === appointment.id}
              >
                <XCircle size={15} />
                Cancel Appointment
              </button>
            </>
          )}
  
        </div>
  
      </div>
    )
  }
  
  export default AppointmentCard
  