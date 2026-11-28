
import {
    ChevronLeft,
    ChevronRight,
  } from 'lucide-react'
  
  function AppointmentPagination({
    currentPage,
    totalPages,
    totalAppointments,
    pageSize,
    loading,
    onPrevious,
    onNext,
  }) {
    if (totalAppointments === 0) {
      return null
    }
  
    const start = (currentPage - 1) * pageSize + 1
  
    const end = Math.min(
      currentPage * pageSize,
      totalAppointments
    )
  
    return (
      <div className="pagination">
  
        <span className="pagination-info">
          Showing {start}–{end} of {totalAppointments} appointments
        </span>
  
        <div className="pagination-controls">
  
          <button
            type="button"
            onClick={onPrevious}
            disabled={currentPage === 1 || loading}
          >
            <ChevronLeft size={16} />
            Previous
          </button>
  
          <span className="pagination-page">
            Page {currentPage} of {totalPages}
          </span>
  
          <button
            type="button"
            onClick={onNext}
            disabled={currentPage >= totalPages || loading}
          >
            Next
            <ChevronRight size={16} />
          </button>
  
        </div>
  
      </div>
    )
  }
  
  export default AppointmentPagination
  