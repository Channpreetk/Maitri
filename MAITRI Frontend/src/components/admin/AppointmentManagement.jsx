import { useState, useEffect } from 'react'

// Add micro-interaction styles
const styles = `
  .appointment-table tbody tr {
    transition: all 0.3s ease;
  }
  
  .appointment-table tbody tr:hover {
    background: linear-gradient(90deg, rgba(233,30,99,0.05), rgba(194,24,91,0.03));
    transform: scale(1.01);
    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  }
  
  .status-badge {
    transition: all 0.3s ease;
    cursor: pointer;
  }
  
  .status-badge:hover {
    transform: scale(1.15);
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  }
  
  .btn-select {
    transition: all 0.3s ease;
  }
  
  .btn-select:hover {
    transform: scale(1.05);
  }
`

const AppointmentManagement = () => {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [updatingStatus, setUpdatingStatus] = useState(null)

  const API_URL = 'http://localhost:8080'

  const fetchAppointments = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('adminToken')
      
      const params = new URLSearchParams({
        page: currentPage,
        limit: 10,
        search: searchTerm,
        status: statusFilter
      })

      const response = await fetch(`${API_URL}/api/admin/appointments?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setAppointments(data.appointments)
        setTotalPages(data.totalPages)
      } else {
        alert('Failed to fetch appointments')
      }
    } catch (error) {
      console.error('Error fetching appointments:', error)
      alert('Failed to fetch appointments')
    } finally {
      setLoading(false)
    }
  }

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput)
      setCurrentPage(1)
    }, 500)

    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    fetchAppointments()
  }, [currentPage, statusFilter, searchTerm])

  const handleSearch = (e) => {
    e.preventDefault()
    setSearchTerm(searchInput)
    setCurrentPage(1)
  }

  const handleStatusChange = async (appointmentId, newStatus) => {
    if (!window.confirm(`Are you sure you want to change status to ${newStatus}?`)) {
      return
    }

    try {
      setUpdatingStatus(appointmentId)
      const token = localStorage.getItem('adminToken')

      const response = await fetch(`${API_URL}/api/admin/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      })

      if (response.ok) {
        alert('Appointment status updated successfully!')
        fetchAppointments()
      } else {
        alert('Failed to update appointment status')
      }
    } catch (error) {
      console.error('Error updating status:', error)
      alert('Failed to update appointment status')
    } finally {
      setUpdatingStatus(null)
    }
  }

  const getStatusBadgeClass = (status) => {
    const statusClasses = {
      pending: 'bg-warning text-dark',
      scheduled: 'bg-info text-white',
      confirmed: 'bg-success text-white',
      completed: 'bg-secondary text-white',
      cancelled: 'bg-danger text-white'
    }
    return statusClasses[status] || 'bg-secondary text-white'
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A'
    // Handle both HH:MM and HH:MM:SS formats
    const [hours, minutes] = timeString.split(':')
    const hour = parseInt(hours)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour)
    return `${displayHour}:${minutes} ${ampm}`
  }

  const renderPagination = () => {
    const pages = []
    const maxVisiblePages = 5
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2))
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1)
    }

    if (startPage > 1) {
      pages.push(
        <button
          key={1}
          onClick={() => setCurrentPage(1)}
          className="btn btn-sm btn-outline-secondary mx-1"
        >
          1
        </button>
      )
      if (startPage > 2) {
        pages.push(<span key="ellipsis1" className="mx-1">...</span>)
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => setCurrentPage(i)}
          className={`btn btn-sm mx-1 ${
            currentPage === i ? 'btn-primary' : 'btn-outline-secondary'
          }`}
          style={currentPage === i ? { backgroundColor: '#e91e63', borderColor: '#e91e63' } : {}}
        >
          {i}
        </button>
      )
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        pages.push(<span key="ellipsis2" className="mx-1">...</span>)
      }
      pages.push(
        <button
          key={totalPages}
          onClick={() => setCurrentPage(totalPages)}
          className="btn btn-sm btn-outline-secondary mx-1"
        >
          {totalPages}
        </button>
      )
    }

    return pages
  }

  if (loading && appointments.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="text-center">
          <div className="spinner-border" style={{ color: '#e91e63' }} role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3 text-muted">Loading appointments...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4">
      <style>{styles}</style>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 style={{ color: '#e91e63', fontWeight: '600' }}>Appointment Management</h2>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="card-body">
          <div className="row g-3">
            {/* Search */}
            <div className="col-md-8">
              <form onSubmit={handleSearch}>
                <div className="input-group">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search by patient name or email..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                  <button 
                    className="btn text-white" 
                    type="submit"
                    style={{ backgroundColor: '#e91e63', borderColor: '#e91e63' }}
                  >
                    <i className="fas fa-search me-2"></i>
                    Search
                  </button>
                </div>
              </form>
            </div>

            {/* Status Filter */}
            <div className="col-md-4">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border" style={{ color: '#e91e63' }} role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="fas fa-calendar-times fa-3x mb-3"></i>
              <p>No appointments found</p>
            </div>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead style={{ backgroundColor: '#f8f9fa' }}>
                    <tr>
                      <th>ID</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Date & Time</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appointment) => (
                      <tr key={appointment.id}>
                        <td className="align-middle">
                          <strong>#{appointment.id}</strong>
                        </td>
                        <td className="align-middle">
                          <div>
                            <strong>{appointment.patient_name}</strong>
                          </div>
                          <small className="text-muted">{appointment.patient_email}</small>
                        </td>
                        <td className="align-middle">{appointment.doctor_name}</td>
                        <td className="align-middle">
                          <div>{formatDate(appointment.booking_date)}</div>
                          <small className="text-muted">{formatTime(appointment.booking_time)}</small>
                        </td>
                        <td className="align-middle text-capitalize">{appointment.consultation_type}</td>
                        <td className="align-middle">
                          <span className={`badge ${getStatusBadgeClass(appointment.status)}`}>
                            {appointment.status}
                          </span>
                        </td>
                        <td className="align-middle">
                          <select
                            className="form-select form-select-sm"
                            value={appointment.status}
                            onChange={(e) => handleStatusChange(appointment.id, e.target.value)}
                            disabled={updatingStatus === appointment.id}
                            style={{ minWidth: '130px' }}
                          >
                            <option value="pending">Pending</option>
                            <option value="scheduled">Scheduled</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="d-flex justify-content-between align-items-center mt-4">
                  <div className="text-muted">
                    Page {currentPage} of {totalPages}
                  </div>
                  <div className="d-flex align-items-center">
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      <i className="fas fa-chevron-left"></i> Previous
                    </button>
                    
                    <div className="mx-2">
                      {renderPagination()}
                    </div>
                    
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next <i className="fas fa-chevron-right"></i>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default AppointmentManagement
