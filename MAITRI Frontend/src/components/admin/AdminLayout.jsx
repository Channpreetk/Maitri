import { useState, useEffect } from 'react'
import { useNavigate, Outlet, useLocation } from 'react-router-dom'

// Add smooth page transition styles
const styles = `
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  
  .admin-content {
    animation: fadeInUp 0.4s ease-out;
  }
  
  .sidebar-item {
    transition: all 0.3s ease;
  }
  
  .sidebar-item:hover {
    transform: translateX(5px);
  }
`

const AdminLayout = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [adminInfo, setAdminInfo] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    // Check if admin is logged in
    const token = localStorage.getItem('adminToken')
    const admin = localStorage.getItem('adminInfo')
    
    if (!token || !admin) {
      navigate('/login')
      return
    }

    try {
      setAdminInfo(JSON.parse(admin))
    } catch (err) {
      console.error('Error parsing admin info:', err)
      navigate('/login')
    }
  }, [navigate])

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      localStorage.removeItem('adminToken')
      localStorage.removeItem('adminInfo')
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      navigate('/login')
    }
  }

  const menuItems = [
    { path: '/admin/dashboard', icon: 'fa-chart-line', label: 'Dashboard' },
    { path: '/admin/users', icon: 'fa-users', label: 'Users' },
    { path: '/admin/appointments', icon: 'fa-calendar-check', label: 'Appointments' },
    { path: '/admin/community', icon: 'fa-comments', label: 'Community' },
  ]

  if (!adminInfo) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="d-flex" style={{ minHeight: '100vh', background: '#f8f9fa' }}>
      <style>{styles}</style>
      {/* Sidebar */}
      <div 
        className={`bg-white shadow-sm ${sidebarOpen ? '' : 'd-none d-md-block'}`}
        style={{ 
          width: sidebarOpen ? '260px' : '80px',
          transition: 'width 0.3s',
          position: 'fixed',
          height: '100vh',
          overflowY: 'auto',
          zIndex: 1000
        }}
      >
        {/* Logo Section */}
        <div className="p-4 border-bottom">
          <div className="d-flex align-items-center justify-content-between">
            {sidebarOpen && (
              <div>
                <h5 className="mb-0 fw-bold" style={{ color: '#e91e63' }}>
                  <i className="fas fa-heart-pulse me-2"></i>
                  MAITRI
                </h5>
                <small className="text-muted">Admin Panel</small>
              </div>
            )}
            <button 
              className="btn btn-sm btn-outline-secondary d-md-none"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <i className={`fas fa-${sidebarOpen ? 'times' : 'bars'}`}></i>
            </button>
          </div>
        </div>

        {/* Menu Items */}
        <div className="py-3">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`btn w-100 text-start d-flex align-items-center px-4 py-3 border-0 sidebar-item ${
                  isActive ? 'bg-light' : ''
                }`}
                style={{
                  color: isActive ? '#e91e63' : '#6c757d',
                  fontWeight: isActive ? '600' : '400',
                  borderLeft: isActive ? '4px solid #e91e63' : '4px solid transparent',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = '#f8f9fa'
                  }
                }}
                onMouseOut={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent'
                  }
                }}
              >
                <i className={`fas ${item.icon} ${sidebarOpen ? 'me-3' : ''}`} style={{ fontSize: '18px', width: '20px' }}></i>
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            )
          })}
        </div>

        {/* Admin Info & Logout */}
        <div className="position-absolute bottom-0 w-100 border-top p-3">
          {sidebarOpen && (
            <div className="mb-3">
              <div className="d-flex align-items-center mb-2">
                <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center me-2" 
                     style={{ width: '40px', height: '40px', fontSize: '16px' }}>
                  <i className="fas fa-user-shield"></i>
                </div>
                <div>
                  <div className="fw-semibold small">{adminInfo.email?.split('@')[0]}</div>
                  <small className="text-muted">Administrator</small>
                </div>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="btn btn-outline-danger btn-sm w-100"
          >
            <i className="fas fa-sign-out-alt me-2"></i>
            {sidebarOpen && 'Logout'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div 
        className="flex-grow-1" 
        style={{ 
          marginLeft: sidebarOpen ? '260px' : '80px',
          transition: 'margin-left 0.3s'
        }}
      >
        {/* Top Bar */}
        <div className="bg-white shadow-sm p-3 mb-4">
          <div className="container-fluid">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <button 
                  className="btn btn-outline-secondary btn-sm me-3 d-md-none"
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                >
                  <i className="fas fa-bars"></i>
                </button>
                <h5 className="mb-0 d-inline">
                  {menuItems.find(item => item.path === location.pathname)?.label || 'Admin Panel'}
                </h5>
              </div>
              <div className="d-flex align-items-center gap-3">
                <div className="text-end d-none d-md-block">
                  <small className="text-muted d-block">Welcome back,</small>
                  <span className="fw-semibold">Admin</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="container-fluid px-4 pb-4 admin-content">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

export default AdminLayout
