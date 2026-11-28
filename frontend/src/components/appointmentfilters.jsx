
function AppointmentFilters({
    filters,
    setFilters,
    doctors,
    onClear,
  }) {
    return (
      <div className="appointment-filters">
  
        <div className="filter-group">
          <label>Doctor</label>
  
          <select
            value={filters.doctor}
            onChange={(e) =>
              setFilters(previous => ({
                ...previous,
                doctor: e.target.value,
              }))
            }
          >
            <option value="">All Doctors</option>
  
            {doctors.map(doctor => (
              <option
                key={doctor.value}
                value={doctor.value}
              >
                {doctor.label}
              </option>
            ))}
          </select>
        </div>
  
        <div className="filter-group">
          <label>Date</label>
  
          <input
            type="date"
            value={filters.date}
            onChange={(e) =>
              setFilters(previous => ({
                ...previous,
                date: e.target.value,
              }))
            }
          />
        </div>
  
        <div className="filter-group">
          <label>Status</label>
  
          <select
            value={filters.status}
            onChange={(e) =>
              setFilters(previous => ({
                ...previous,
                status: e.target.value,
              }))
            }
          >
            <option value="">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
  
        <button
          type="button"
          className="clear-filters-button"
          onClick={onClear}
        >
          Clear Filters
        </button>
  
      </div>
    )
  }
  
  export default AppointmentFilters
  