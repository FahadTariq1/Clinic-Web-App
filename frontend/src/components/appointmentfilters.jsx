
function AppointmentFilters({
    filters,
    setFilters,
    doctors,
    onClear,
  }) {
    const updateFilter = (key, value) => {
      setFilters(previous => ({
        ...previous,
        [key]: value,
      }))
    }
  
    return (
      <div className="appointment-filters">
        <div className="filter-group">
          <label>Search Patient</label>
          <input
            type="text"
            placeholder="Patient name or phone number"
            value={filters.search || ''}
            onChange={e => updateFilter('search', e.target.value)}
          />
        </div>
  
        <div className="filter-group">
          <label>Doctor</label>
          <select
            value={filters.doctor}
            onChange={e => updateFilter('doctor', e.target.value)}
          >
            <option value="">All Doctors</option>
            {doctors.map(doctor => (
              <option key={doctor.value} value={doctor.value}>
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
            onChange={e => updateFilter('date', e.target.value)}
          />
        </div>
  
        <div className="filter-group">
          <label>Status</label>
          <select
            value={filters.status}
            onChange={e => updateFilter('status', e.target.value)}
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
  