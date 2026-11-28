
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  UserRound,
  Stethoscope,
  Phone,
  Mail,
  ClipboardList,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react'

import {
  getAppointments,
  createAppointment,
  getAvailableSlots,
  cancelAppointment,
  markAppointmentCompleted,
  updateAppointment,
} from './services/api'

import AppointmentActionModal from './components/appointmentmodal'
import AppointmentFilters from './components/appointmentfilters'
import AppointmentCard from './components/appointmentcard'
import AppointmentPagination from './components/appointmentpagination'

import './App.css'

const PAGE_SIZE = 5

const doctors = [
  { value: 'dr_ali', label: 'Dr. Ali', specialty: 'Cardiology' },
  { value: 'dr_sara', label: 'Dr. Sara', specialty: 'General Medicine' },
  { value: 'dr_usman', label: 'Dr. Usman', specialty: 'Pediatrics' },
]

const today = new Date().toLocaleDateString('en-CA')

const initialForm = {
  patient_name: '',
  patient_phone: '',
  patient_email: '',
  doctor: '',
  date: today,
  time: '',
  reason: '',
}

const initialFilters = {
  search: '',
  doctor: '',
  date: '',
  status: '',
}

function App() {
  const [form, setForm] = useState(initialForm)
  const [appointments, setAppointments] = useState([])
  const [slots, setSlots] = useState([])

  const [loading, setLoading] = useState(false)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [listError, setListError] = useState('')
  const [listSuccess, setListSuccess] = useState('')

  const [filters, setFilters] = useState(initialFilters)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [totalAppointments, setTotalAppointments] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  // Confirmation modal state
  const [actionModal, setActionModal] = useState(null)

  // Edit appointment state
  const [editingAppointment, setEditingAppointment] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState('')

  // Load appointments with filters and pagination
  const loadAppointments = async (
    activeFilters = filters,
    page = currentPage
  ) => {
    try {
      setLoading(true)
      setListError('')

      const data = await getAppointments({
        ...activeFilters,
        page,
      })

      if (Array.isArray(data)) {
        setAppointments(data)
        setTotalAppointments(data.length)
        setTotalPages(1)
        setCurrentPage(1)
      } else {
        setAppointments(data.results || [])
        setTotalAppointments(data.count || 0)

        const calculatedPages = Math.max(
          1,
          Math.ceil((data.count || 0) / PAGE_SIZE)
        )

        setTotalPages(calculatedPages)

        if (page > calculatedPages) {
          await loadAppointments(activeFilters, calculatedPages)
          return
        }

        setCurrentPage(page)
      }
    } catch (err) {
      setListError(
        err.message ||
        'Unable to load appointments. Check your backend server.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Load appointments whenever filters change
  useEffect(() => {
    setCurrentPage(1)
    loadAppointments(filters, 1)
  }, [filters])

  // Load available slots when doctor or date changes
  useEffect(() => {
    if (!form.doctor || !form.date) {
      setSlots([])
      return
    }

    let active = true

    const fetchSlots = async () => {
      setSlotsLoading(true)
      setError('')
      setForm(previous => ({ ...previous, time: '' }))

      try {
        const data = await getAvailableSlots(
          form.doctor,
          form.date
        )

        if (active) {
          setSlots(data.times || [])
        }
      } catch (err) {
        if (active) {
          setSlots([])
          setError(
            err.message || 'Unable to fetch available slots.'
          )
        }
      } finally {
        if (active) {
          setSlotsLoading(false)
        }
      }
    }

    fetchSlots()

    return () => {
      active = false
    }
  }, [form.doctor, form.date])

  // Handle booking form changes
  const handleChange = (e) => {
    const { name, value } = e.target

    setForm(previous => ({
      ...previous,
      [name]: value,
      ...(name === 'doctor' || name === 'date'
        ? { time: '' }
        : {}),
    }))

    setError('')
    setSuccess('')
  }

  // Create appointment
  const handleSubmit = async (e) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (!form.time) {
      setError('Please select an available appointment time.')
      return
    }

    setLoading(true)

    try {
      await createAppointment(form)

      setSuccess('Appointment booked successfully!')
      setForm(initialForm)
      setSlots([])

      await loadAppointments(filters, currentPage)
    } catch (err) {
      setError(
        err.message || 'Unable to book appointment. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Refresh available slots
  const refreshSlots = async (appointment) => {
    if (
      appointment.doctor !== form.doctor ||
      appointment.date !== form.date
    ) {
      return
    }

    try {
      const data = await getAvailableSlots(
        form.doctor,
        form.date
      )

      setSlots(data.times || [])
    } catch (err) {
      setError(err.message || 'Unable to refresh available slots.')
    }
  }

  // Open confirmation modal
  const openActionModal = (appointment, action) => {
    setActionModal({
      appointment,
      action,
    })
  }

  // Confirm cancellation or completion
  const confirmAppointmentAction = async () => {
    if (!actionModal) return

    const { appointment, action } = actionModal

    setUpdatingId(appointment.id)
    setListError('')
    setListSuccess('')

    try {
      if (action === 'cancel') {
        await cancelAppointment(appointment.id)
        setListSuccess('Appointment cancelled successfully!')
      } else {
        await markAppointmentCompleted(appointment.id)
        setListSuccess(
          'Appointment marked as completed successfully!'
        )
      }

      setActionModal(null)

      await loadAppointments(filters, currentPage)
      await refreshSlots(appointment)
    } catch (err) {
      setListError(
        err.message || 'Unable to update appointment status.'
      )
    } finally {
      setUpdatingId(null)
    }
  }

  // Close confirmation modal
  const closeActionModal = () => {
    if (updatingId !== null) return
    setActionModal(null)
  }

  // Open edit appointment modal
  const handleEditAppointment = (appointment) => {
    setEditingAppointment(appointment)

    setEditForm({
      patient_name: appointment.patient_name || '',
      patient_phone: appointment.patient_phone || '',
      patient_email: appointment.patient_email || '',
      doctor: appointment.doctor,
      reason: appointment.reason || '',
      status: appointment.status,
    })

    setEditError('')
    setListSuccess('')
  }

  // Handle edit form changes
  const handleEditChange = (e) => {
    const { name, value } = e.target

    setEditForm(previous => ({
      ...previous,
      [name]: value,
    }))

    setEditError('')
  }

  // Save appointment changes
  const handleSaveEdit = async (e) => {
    e.preventDefault()

    if (!editingAppointment) return

    const patientName = editForm.patient_name.trim()
    const patientPhone = editForm.patient_phone.trim()
    const patientEmail = editForm.patient_email.trim()

    // Patient name validation
    if (!patientName) {
      setEditError('Patient name is required.')
      return
    }

    // Phone validation
    if (!/^[0-9]{10,13}$/.test(patientPhone)) {
      setEditError(
        'Phone number must contain 10 to 13 digits only.'
      )
      return
    }

    // Email validation
    if (
      patientEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patientEmail)
    ) {
      setEditError('Please enter a valid email address.')
      return
    }

    if (!editForm.doctor) {
      setEditError('Please select a doctor.')
      return
    }

    setEditLoading(true)
    setEditError('')
    setListError('')
    setListSuccess('')

    try {
      // Date and time are intentionally excluded.
      const updatedData = {
        patient_name: patientName,
        patient_phone: patientPhone,
        patient_email: patientEmail,
        doctor: editForm.doctor,
        reason: editForm.reason.trim(),
        status: editForm.status,
      }

      await updateAppointment(
        editingAppointment.id,
        updatedData
      )

      const updatedAppointment = {
        doctor: editForm.doctor,
        date: editingAppointment.date,
      }

      setEditingAppointment(null)
      setEditForm({})

      setListSuccess('Appointment updated successfully!')

      await loadAppointments(filters, currentPage)
      await refreshSlots(updatedAppointment)

    } catch (err) {
      setEditError(
        err.message || 'Unable to update appointment.'
      )
    } finally {
      setEditLoading(false)
    }
  }

  // Close edit modal
  const closeEditModal = () => {
    if (editLoading) return

    setEditingAppointment(null)
    setEditForm({})
    setEditError('')
  }

  // Clear filters
  const clearFilters = () => {
    setFilters(initialFilters)
  }

  // Pagination handlers
  const handlePreviousPage = () => {
    if (currentPage > 1 && !loading) {
      loadAppointments(filters, currentPage - 1)
    }
  }

  const handleNextPage = () => {
    if (currentPage < totalPages && !loading) {
      loadAppointments(filters, currentPage + 1)
    }
  }

  // Selected doctor details
  const selectedDoctor = doctors.find(
    doctor => doctor.value === form.doctor
  )

  // Format date
  const formatDate = (date) => {
    if (!date) return ''

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      'en-US',
      {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }
    )
  }

  return (
    <div className="app">

      {/* Header */}

      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Stethoscope size={23} />
          </div>

          <div>
            <h2>CarePoint</h2>
            <span>Clinic Management</span>
          </div>
        </div>

        <div className="header-right">
          <span className="online-dot"></span>
          System Online
        </div>
      </header>

      <main className="container">

        {/* Page Heading */}

        <section className="page-heading">
          <div>
            <span className="eyebrow">CLINIC DASHBOARD</span>
            <h1>Appointment Management</h1>
            <p>Book and manage your clinic appointments.</p>
          </div>

          <div className="date-badge">
            <CalendarDays size={17} />
            {formatDate(today)}
          </div>
        </section>

        <section className="dashboard-grid">

          {/* Booking Form */}

          <div className="panel booking-panel">

            <div className="panel-heading">
              <div className="heading-icon">
                <CalendarDays size={20} />
              </div>

              <div>
                <h2>Book an Appointment</h2>
                <p>Enter patient and appointment details</p>
              </div>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="section-label">
                <UserRound size={16} />
                PATIENT INFORMATION
              </div>

              <div className="form-group">
                <label>Patient Name *</label>

                <input
                  name="patient_name"
                  value={form.patient_name}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  maxLength={150}
                  required
                />
              </div>

              <div className="form-row">

                <div className="form-group">
                  <label>Phone Number *</label>

                  <div className="input-icon">
                    <Phone size={16} />

                    <input
                      type="tel"
                      name="patient_phone"
                      value={form.patient_phone}
                      onChange={handleChange}
                      placeholder="03001234567"
                      minLength={10}
                      maxLength={13}
                      pattern="[0-9]{10,13}"
                      title="Phone number must contain 10 to 13 digits."
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Email Address</label>

                  <div className="input-icon">
                    <Mail size={16} />

                    <input
                      type="email"
                      name="patient_email"
                      value={form.patient_email}
                      onChange={handleChange}
                      placeholder="patient@email.com"
                    />
                  </div>
                </div>

              </div>

              <div className="section-label appointment-label">
                <Stethoscope size={16} />
                APPOINTMENT DETAILS
              </div>

              <div className="form-group">
                <label>Select Doctor *</label>

                <select
                  name="doctor"
                  value={form.doctor}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose a doctor</option>

                  {doctors.map(doctor => (
                    <option
                      key={doctor.value}
                      value={doctor.value}
                    >
                      {doctor.label} — {doctor.specialty}
                    </option>
                  ))}
                </select>
              </div>

              {selectedDoctor && (
                <div className="doctor-info">
                  <div className="doctor-avatar">
                    {selectedDoctor.label
                      .split(' ')
                      .map(word => word[0])
                      .join('')}
                  </div>

                  <div>
                    <strong>{selectedDoctor.label}</strong>
                    <span>{selectedDoctor.specialty}</span>
                  </div>

                  <CheckCircle2 size={18} className="verified" />
                </div>
              )}

              <div className="form-group">
                <label>Appointment Date *</label>

                <div className="input-icon">
                  <CalendarDays size={17} />

                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    min={today}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <div className="slot-heading">
                  <label>Available Time Slots *</label>

                  {form.doctor && form.date && (
                    <span>{slots.length} slots available</span>
                  )}
                </div>

                {!form.doctor || !form.date ? (
                  <div className="empty-slots">
                    Select a doctor and date to see available slots.
                  </div>
                ) : slotsLoading ? (
                  <div className="empty-slots">
                    <RefreshCw size={17} className="spin" />
                    Checking availability...
                  </div>
                ) : slots.length === 0 ? (
                  <div className="empty-slots">
                    {error
                      ? 'Unable to load available slots.'
                      : 'No available slots for this date.'}
                  </div>
                ) : (
                  <div className="slots-grid">
                    {slots.map(slot => {
                      const value = typeof slot === 'string'
                        ? slot.slice(0, 5)
                        : slot

                      return (
                        <button
                          type="button"
                          key={value}
                          className={`slot-button ${
                            form.time === value ? 'selected' : ''
                          }`}
                          onClick={() => {
                            setForm(previous => ({
                              ...previous,
                              time: value,
                            }))

                            setError('')
                          }}
                        >
                          {value}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>
                  Reason for Visit{' '}
                  <span className="optional">(Optional)</span>
                </label>

                <textarea
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  placeholder="Briefly describe the reason for your visit..."
                  rows={3}
                />
              </div>

              {error && (
                <div className="alert error-alert">
                  <AlertCircle size={17} />
                  {error}
                </div>
              )}

              {success && (
                <div className="alert success-alert">
                  <CheckCircle2 size={17} />
                  {success}
                </div>
              )}

              <button
                type="submit"
                className="submit-button"
                disabled={loading || slotsLoading}
              >
                {loading
                  ? 'Booking Appointment...'
                  : 'Confirm Appointment'}
              </button>

            </form>
          </div>

          {/* Appointments List */}

          <div className="panel appointments-panel">

            <div className="panel-heading appointments-heading">
              <div className="heading-icon">
                <ClipboardList size={20} />
              </div>

              <div>
                <h2>Appointments</h2>
                <p>Manage and track clinic appointments</p>
              </div>

              <button
                type="button"
                className="refresh-button"
                onClick={() => loadAppointments(filters, currentPage)}
                title="Refresh appointments"
                disabled={loading}
              >
                <RefreshCw
                  size={17}
                  className={loading ? 'spin' : ''}
                />
              </button>
            </div>

            {/* Appointment Filters */}

            <AppointmentFilters
              filters={filters}
              setFilters={setFilters}
              doctors={doctors}
              onClear={clearFilters}
            />

            {/* Appointment Count */}

            <div className="appointment-count">
              <strong>{totalAppointments}</strong>
              <span>Appointments Found</span>
            </div>

            {listError && (
              <div className="alert error-alert">
                <AlertCircle size={17} />
                {listError}
              </div>
            )}

            {listSuccess && (
              <div className="alert success-alert">
                <CheckCircle2 size={17} />
                {listSuccess}
              </div>
            )}

            {loading && appointments.length === 0 ? (
              <div className="empty-appointments">
                <RefreshCw size={24} className="spin" />
                <p>Loading appointments...</p>
              </div>
            ) : appointments.length === 0 ? (
              <div className="empty-appointments">
                <div className="empty-icon">
                  <CalendarDays size={30} />
                </div>

                <h3>No appointments found</h3>

                <p>
                  Try changing your filters or book a new appointment.
                </p>
              </div>
            ) : (
              <div className="appointment-list">

                {appointments.map(appointment => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    formatDate={formatDate}
                    updatingId={updatingId}
                    onAction={openActionModal}
                    onEdit={handleEditAppointment}
                  />
                ))}

              </div>
            )}

            {/* Pagination */}

            <AppointmentPagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalAppointments={totalAppointments}
              pageSize={PAGE_SIZE}
              loading={loading}
              onPrevious={handlePreviousPage}
              onNext={handleNextPage}
            />

          </div>
        </section>

        {/* Footer */}

        <footer>
          <span>CarePoint Clinic Management</span>
          <span>Appointment Booking System</span>
        </footer>

      </main>

      {/* Edit Appointment Modal */}

      {editingAppointment && (
        <div
          className="edit-modal-overlay"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !editLoading
            ) {
              closeEditModal()
            }
          }}
        >
          <div
            className="edit-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-modal-title"
          >

            <div className="edit-modal-header">
              <div>
                <h2 id="edit-modal-title">Edit Appointment</h2>
                <p>Update patient and appointment information.</p>
              </div>

              <button
                type="button"
                onClick={closeEditModal}
                disabled={editLoading}
                aria-label="Close edit modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveEdit}>

              {/* Patient Name */}

              <div className="form-group">
                <label>Patient Name *</label>

                <input
                  name="patient_name"
                  value={editForm.patient_name || ''}
                  onChange={handleEditChange}
                  placeholder="Enter full name"
                  maxLength={150}
                  required
                />
              </div>

              {/* Phone */}

              <div className="form-group">
                <label>Phone Number *</label>

                <input
                  name="patient_phone"
                  type="tel"
                  value={editForm.patient_phone || ''}
                  onChange={handleEditChange}
                  placeholder="03001234567"
                  minLength={10}
                  maxLength={13}
                  pattern="[0-9]{10,13}"
                  title="Phone number must contain 10 to 13 digits."
                  required
                />
              </div>

              {/* Email */}

              <div className="form-group">
                <label>Email Address</label>

                <input
                  name="patient_email"
                  type="email"
                  value={editForm.patient_email || ''}
                  onChange={handleEditChange}
                  placeholder="patient@email.com"
                />
              </div>

              {/* Doctor */}

              <div className="form-group">
                <label>Doctor *</label>

                <select
                  name="doctor"
                  value={editForm.doctor || ''}
                  onChange={handleEditChange}
                  required
                >
                  {doctors.map(doctor => (
                    <option
                      key={doctor.value}
                      value={doctor.value}
                    >
                      {doctor.label} — {doctor.specialty}
                    </option>
                  ))}
                </select>
              </div>

              {/* Read-only Appointment Details */}

              <div className="form-row">

                <div className="form-group">
                  <label>Appointment Date</label>

                  <div className="input-icon">
                    <CalendarDays size={17} />

                    <input
                      type="text"
                      value={formatDate(editingAppointment.date)}
                      readOnly
                      disabled
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Appointment Time</label>

                  <div className="input-icon">
                    <Clock size={17} />

                    <input
                      type="text"
                      value={
                        editingAppointment.time?.slice(0, 5) || ''
                      }
                      readOnly
                      disabled
                    />
                  </div>
                </div>

              </div>

              {/* Reason */}

              <div className="form-group">
                <label>Reason for Visit</label>

                <textarea
                  name="reason"
                  value={editForm.reason || ''}
                  onChange={handleEditChange}
                  placeholder="Enter reason for visit..."
                  rows={3}
                />
              </div>

              {/* Status */}

              <div className="form-group">
                <label>Appointment Status</label>

                <select
                  name="status"
                  value={editForm.status || 'booked'}
                  onChange={handleEditChange}
                >
                  <option value="booked">Booked</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {/* Error */}

              {editError && (
                <div className="alert error-alert">
                  <AlertCircle size={17} />
                  {editError}
                </div>
              )}

              {/* Actions */}

              <div className="edit-modal-actions">

                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={editLoading}
                >
                  Close
                </button>

                <button
                  type="submit"
                  disabled={editLoading}
                >
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

      {/* Appointment Confirmation Modal */}

      <AppointmentActionModal
        appointment={actionModal?.appointment}
        action={actionModal?.action}
        loading={updatingId !== null}
        onConfirm={confirmAppointmentAction}
        onClose={closeActionModal}
      />

    </div>
  )
}

export default App
