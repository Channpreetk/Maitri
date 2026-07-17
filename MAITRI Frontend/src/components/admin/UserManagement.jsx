import { useState, useEffect } from 'react'

// Add micro-interaction styles
const styles = `
  .user-table tbody tr {
    transition: all 0.3s ease;
  }
  
  .user-table tbody tr:hover {
    background: linear-gradient(90deg, rgba(233,30,99,0.05), rgba(194,24,91,0.03));
    transform: scale(1.01);
    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  }
  
  .btn {
    transition: all 0.3s ease;
  }
  
  .btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  }
  
  .btn:active {
    transform: translateY(0);
  }
  
  .search-input {
    transition: all 0.3s ease;
  }
  
  .search-input:focus {
    transform: scale(1.02);
    box-shadow: 0 4px 12px rgba(233,30,99,0.2);
  }
  
  .pagination .page-link {
    transition: all 0.3s ease;
  }
  
  .pagination .page-link:hover {
    transform: scale(1.1);
  }
  
  .badge {
    transition: all 0.3s ease;
  }
  
  .badge:hover {
    transform: scale(1.1);
  }
`

const UserManagement = () => {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalUsers, setTotalUsers] = useState(0)
  const usersPerPage = 10

  useEffect(() => {
    fetchUsers()
  }, [currentPage, searchTerm])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('adminToken')
      
      console.log('🔍 Fetching users... Token:', token ? 'exists' : 'missing')
      
      const params = new URLSearchParams({
        page: currentPage,
        limit: usersPerPage,
        search: searchTerm
      })

      const url = `http://localhost:8080/api/admin/users?${params}`
      console.log('📡 Request URL:', url)

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      console.log('📥 Response status:', response.status)

      if (response.ok) {
        const data = await response.json()
        console.log('✅ Users fetched:', data)
        setUsers(data.users)
        setTotalPages(data.totalPages)
        setTotalUsers(data.total)
      } else {
        const errorData = await response.json()
        console.error('❌ Error response:', errorData)
        alert(`Error: ${errorData.message || 'Failed to fetch users'}`)
      }
    } catch (error) {
      console.error('❌ Error fetching users:', error)
      alert('Failed to fetch users. Please check console for details.')
    } finally {
      setLoading(false)
    }
  }

  const handleBanToggle = async (userId, currentBanStatus) => {
    const action = currentBanStatus ? 'unban' : 'ban'
    
    if (!window.confirm(`Are you sure you want to ${action} this user?`)) {
      return
    }

    try {
      const token = localStorage.getItem('adminToken')
      
      const response = await fetch(`http://localhost:8080/api/admin/users/${userId}/ban`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ banned: !currentBanStatus })
      })

      if (response.ok) {
        // Update local state
        setUsers(users.map(user => 
          user.id === userId 
            ? { ...user, is_banned: !currentBanStatus }
            : user
        ))
        alert(`User ${action}ned successfully!`)
      }
    } catch (error) {
      console.error('Error updating user ban status:', error)
      alert('Failed to update user status. Please try again.')
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setCurrentPage(1)
    fetchUsers()
  }

  if (loading && users.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  return (
    <div>
      <style>{styles}</style>
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">User Management</h2>
          <p className="text-muted">Manage and monitor user accounts</p>
        </div>
        <div className="badge bg-primary" style={{ fontSize: '16px', padding: '10px 15px' }}>
          Total Users: {totalUsers}
        </div>
      </div>

      {/* Search Bar */}
      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: '12px' }}>
        <div className="card-body">
          <form onSubmit={handleSearch}>
            <div className="row align-items-center">
              <div className="col-md-10">
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0">
                    <i className="fas fa-search text-muted"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control border-start-0"
                    placeholder="Search by name or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <div className="col-md-2">
                <button type="submit" className="btn w-100" style={{ background: '#e91e63', color: 'white' }}>
                  <i className="fas fa-search me-2"></i>Search
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Users Table */}
      <div className="card border-0 shadow-sm" style={{ borderRadius: '12px' }}>
        <div className="card-body">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status"></div>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-5">
              <i className="fas fa-users fa-3x text-muted mb-3"></i>
              <p className="text-muted">No users found</p>
            </div>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover align-middle user-table">
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e91e63' }}>
                      <th className="fw-semibold">ID</th>
                      <th className="fw-semibold">Name</th>
                      <th className="fw-semibold">Email</th>
                      <th className="fw-semibold">Age</th>
                      <th className="fw-semibold">Joined</th>
                      <th className="fw-semibold">Status</th>
                      <th className="fw-semibold text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id}>
                        <td className="text-muted">#{user.id}</td>
                        <td>
                          <div className="d-flex align-items-center">
                            <div 
                              className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center me-2"
                              style={{ width: '35px', height: '35px', fontSize: '14px' }}
                            >
                              {user.full_name?.charAt(0) || 'U'}
                            </div>
                            <span className="fw-semibold">{user.full_name || 'N/A'}</span>
                          </div>
                        </td>
                        <td className="text-muted">{user.email}</td>
                        <td>{user.age || 'N/A'}</td>
                        <td className="text-muted small">
                          {new Date(user.created_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                        <td>
                          {user.is_banned ? (
                            <span className="badge bg-danger">
                              <i className="fas fa-ban me-1"></i>Banned
                            </span>
                          ) : (
                            <span className="badge bg-success">
                              <i className="fas fa-check-circle me-1"></i>Active
                            </span>
                          )}
                        </td>
                        <td className="text-center">
                          <button
                            className={`btn btn-sm ${user.is_banned ? 'btn-success' : 'btn-danger'}`}
                            onClick={() => handleBanToggle(user.id, user.is_banned)}
                            title={user.is_banned ? 'Unban user' : 'Ban user'}
                          >
                            <i className={`fas fa-${user.is_banned ? 'user-check' : 'user-slash'} me-1`}></i>
                            {user.is_banned ? 'Unban' : 'Ban'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top">
                  <div className="text-muted small">
                    Showing page {currentPage} of {totalPages}
                  </div>
                  <nav>
                    <ul className="pagination mb-0">
                      <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                        <button 
                          className="page-link"
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                        >
                          <i className="fas fa-chevron-left"></i>
                        </button>
                      </li>
                      
                      {[...Array(totalPages)].map((_, index) => {
                        const pageNum = index + 1
                        // Show first, last, current, and adjacent pages
                        if (
                          pageNum === 1 || 
                          pageNum === totalPages || 
                          (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                        ) {
                          return (
                            <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                              <button 
                                className="page-link"
                                onClick={() => setCurrentPage(pageNum)}
                                style={currentPage === pageNum ? { background: '#e91e63', borderColor: '#e91e63' } : {}}
                              >
                                {pageNum}
                              </button>
                            </li>
                          )
                        } else if (
                          pageNum === currentPage - 2 || 
                          pageNum === currentPage + 2
                        ) {
                          return <li key={pageNum} className="page-item disabled"><span className="page-link">...</span></li>
                        }
                        return null
                      })}
                      
                      <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                        <button 
                          className="page-link"
                          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                        >
                          <i className="fas fa-chevron-right"></i>
                        </button>
                      </li>
                    </ul>
                  </nav>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default UserManagement
