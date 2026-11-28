
import { useEffect } from 'react'
import {
  X,
  CheckCircle2,
  XCircle,
  CalendarDays,
  Clock,
  UserRound,
  AlertTriangle,
  Loader2,
} from 'lucide-react'

function AppointmentActionModal({
  appointment,
  action,
  loading,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    if (!appointment) return

    const handleEscape = (event) => {
      if (event.key === 'Escape' && !loading) {
        onClose()
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener('keydown', handleEscape)
    }
  }, [appointment, loading, onClose])

  if (!appointment || !action) return null

  const isCancel = action === 'cancel'

  const title = isCancel
    ? 'Cancel Appointment?'
    : 'Complete Appointment?'

  const description = isCancel
    ? 'Are you sure you want to cancel this appointment? This action will release the selected time slot.'
    : 'Are you sure you want to mark this appointment as completed?'

  const confirmLabel = isCancel
    ? 'Yes, Cancel Appointment'
    : 'Yes, Mark Completed'

  const ActionIcon = isCancel ? XCircle : CheckCircle2

  const formatDate = (date) => {
    if (!date) return ''

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      'en-US',
      {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }
    )
  }

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onClose()
        }
      }}
    >
      <div
        className="appointment-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="appointment-modal-title"
      >
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          disabled={loading}
          aria-label="Close modal"
        >
          <X size={19} />
        </button>

        <div
          className={`modal-icon ${isCancel ? 'cancel' : 'complete'}`}
        >
          <ActionIcon size={27} />
        </div>

        <h2 id="appointment-modal-title">{title}</h2>

        <p className="modal-description">{description}</p>

        <div className="modal-appointment-details">
          <div className="modal-patient">
            <div className="modal-patient-avatar">
              {appointment.patient_name?.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{appointment.patient_name}</strong>
              <span>
                {appointment.doctor_display || appointment.doctor}
              </span>
            </div>
          </div>

          <div className="modal-detail-row">
            <CalendarDays size={16} />
            <span>{formatDate(appointment.date)}</span>
          </div>

          <div className="modal-detail-row">
            <Clock size={16} />
            <span>{appointment.time?.slice(0, 5)}</span>
          </div>
        </div>

        {isCancel && (
          <div className="modal-warning">
            <AlertTriangle size={17} />
            <span>
              The appointment status will be updated to Cancelled.
            </span>
          </div>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="modal-back-button"
            onClick={onClose}
            disabled={loading}
          >
            Go Back
          </button>

          <button
            type="button"
            className={`modal-confirm-button ${
              isCancel ? 'cancel' : 'complete'
            }`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                Updating...
              </>
            ) : (
              <>
                <ActionIcon size={16} />
                {confirmLabel}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default AppointmentActionModal
