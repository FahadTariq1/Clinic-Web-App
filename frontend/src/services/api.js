
const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const errorMessage =
      data.error?.message ||
      data.detail ||
      data.date?.[0] ||
      data.time?.[0] ||
      data.non_field_errors?.[0] ||
      (typeof data.error === 'string' ? data.error : null) ||
      `API request failed (${response.status})`

    throw new Error(errorMessage)
  }

  return data
}

// Get appointments with optional filters
export function getAppointments(filters = {}) {
  const params = new URLSearchParams()

  Object.entries(filters).forEach(([key, value]) => {
    if (value) {
      params.append(key, value)
    }
  })

  const query = params.toString()

  return request(
    `/api/appointments/${query ? `?${query}` : ''}`
  )
}

// Create appointment
export function createAppointment(data) {
  return request('/api/appointments/', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// Get available slots
export function getAvailableSlots(doctor, date) {
  const params = new URLSearchParams({ doctor, date })

  return request(`/api/appointments/available-slots/?${params}`)
}

// Cancel appointment using PATCH
export function cancelAppointment(id) {
  return request(`/api/appointments/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: 'cancelled',
    }),
  })
}

// Mark appointment as completed using PATCH
export function markAppointmentCompleted(id) {
  return request(`/api/appointments/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: 'completed',
    }),
  })
}

export function updateAppointment(id, data) {
    return request(`/api/appointments/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
}


