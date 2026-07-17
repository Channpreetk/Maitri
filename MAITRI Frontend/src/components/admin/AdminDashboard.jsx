import { useState, useEffect } from 'react'

// Add styles for micro-interactions
const styles = `
  @keyframes countPulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.05); }
  }
  
  .stat-card:hover .icon-container {
    transform: rotate(10deg) scale(1.1);
  }
  
  .stat-card:hover .icon-container i {
    transform: scale(1.2);
  }
  
  .list-group-item {
    transition: all 0.3s ease;
  }
  
  .list-group-item:hover {
    background-color: rgba(233, 30, 99, 0.05);
    transform: translateX(5px);
  }
  
  .progress-bar {
    transition: width 1s ease-in-out;
  }
  
  .card {
    transition: all 0.3s ease;
  }
`

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalAppointments: 0,
    totalDietPlans: 0,
    totalPosts: 0,
    usersToday: 0,
    appointmentsToday: 0
  })
  const [appointmentStats, setAppointmentStats] = useState({
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0
  })
  const [recentUsers, setRecentUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('adminToken')
      
      // Fetch stats
      const statsResponse = await fetch('http://localhost:8080/api/admin/stats', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      if (statsResponse.ok) {
        const data = await statsResponse.json()
        setStats(data.stats)
        setAppointmentStats(data.appointmentStats)
        setRecentUsers(data.recentUsers || [])
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const StatCard = ({ icon, title, value, subValue, color, trend }) => (
    <div className="col-md-6 col-xl-3 mb-4">
      <div 
        className="card border-0 shadow-sm h-100 stat-card" 
        style={{ 
          borderRadius: '12px',
          transition: 'all 0.3s ease',
          cursor: 'pointer'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-5px)'
          e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.15)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)'
          e.currentTarget.style.boxShadow = ''
        }}
      >
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-start">
            <div>
              <p className="text-muted small mb-1">{title}</p>
              <h3 
                className="fw-bold mb-0" 
                style={{
                  animation: 'countPulse 2s ease-in-out infinite'
                }}
              >{value}</h3>
              {subValue && (
                <small className="text-muted">
                  <i className={`fas fa-${trend || 'arrow-up'} me-1`}></i>
                  {subValue}
                </small>
              )}
            </div>
            <div 
              className="rounded-circle d-flex align-items-center justify-content-center icon-container"
              style={{ 
                width: '50px', 
                height: '50px', 
                background: `${color}20`,
                color: color,
                transition: 'all 0.3s ease'
              }}
            >
              <i className={`fas ${icon} fa-lg`} style={{ transition: 'transform 0.3s ease' }}></i>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const AppointmentStatusBar = ({ status, count, total, color }) => {
    const percentage = total > 0 ? (count / total * 100).toFixed(1) : 0
    return (
      <div className="mb-3">
        <div className="d-flex justify-content-between mb-1">
          <span className="text-capitalize">{status}</span>
          <span className="fw-semibold">{count} ({percentage}%)</span>
        </div>
        <div className="progress" style={{ height: '8px', borderRadius: '4px' }}>
          <div 
            className="progress-bar" 
            style={{ width: `${percentage}%`, backgroundColor: color }}
          ></div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  const totalAppointments = Object.values(appointmentStats).reduce((a, b) => a + b, 0)

  return (
    <div>
      <style>{styles}</style>
      {/* Welcome Section */}
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Dashboard Overview</h2>
        <p className="text-muted">Welcome to MAITRI Admin Panel</p>
      </div>

      {/* Stats Cards */}
      <div className="row">
        <StatCard 
          icon="fa-users"
          title="Total Users"
          value={stats.totalUsers}
          subValue={`${stats.usersToday} today`}
          color="#e91e63"
          trend="arrow-up"
        />
        <StatCard 
          icon="fa-calendar-check"
          title="Appointments"
          value={stats.totalAppointments}
          subValue={`${stats.appointmentsToday} today`}
          color="#2196f3"
          trend="arrow-up"
        />
        <StatCard 
          icon="fa-utensils"
          title="Diet Plans"
          value={stats.totalDietPlans}
          subValue="Active plans"
          color="#ff9800"
        />
        <StatCard 
          icon="fa-comments"
          title="Community Posts"
          value={stats.totalPosts}
          subValue="Total discussions"
          color="#4caf50"
        />
      </div>

      <div className="row mt-4">
        {/* Appointment Status Breakdown */}
        <div className="col-lg-6 mb-4">
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
            <div className="card-body">
              <h5 className="card-title fw-bold mb-4">
                <i className="fas fa-chart-pie me-2" style={{ color: '#e91e63' }}></i>
                Appointment Status
              </h5>
              <AppointmentStatusBar 
                status="pending" 
                count={appointmentStats.pending} 
                total={totalAppointments}
                color="#ff9800"
              />
              <AppointmentStatusBar 
                status="confirmed" 
                count={appointmentStats.confirmed} 
                total={totalAppointments}
                color="#2196f3"
              />
              <AppointmentStatusBar 
                status="completed" 
                count={appointmentStats.completed} 
                total={totalAppointments}
                color="#4caf50"
              />
              <AppointmentStatusBar 
                status="cancelled" 
                count={appointmentStats.cancelled} 
                total={totalAppointments}
                color="#f44336"
              />
            </div>
          </div>
        </div>

        {/* Recent Users */}
        <div className="col-lg-6 mb-4">
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
            <div className="card-body">
              <h5 className="card-title fw-bold mb-4">
                <i className="fas fa-user-plus me-2" style={{ color: '#e91e63' }}></i>
                Recent Users
              </h5>
              {recentUsers.length > 0 ? (
                <div className="list-group list-group-flush">
                  {recentUsers.slice(0, 5).map((user, index) => (
                    <div key={index} className="list-group-item border-0 px-0 py-3">
                      <div className="d-flex align-items-center">
                        <div 
                          className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center me-3"
                          style={{ width: '40px', height: '40px', fontSize: '14px' }}
                        >
                          {user.full_name?.charAt(0) || 'U'}
                        </div>
                        <div className="flex-grow-1">
                          <div className="fw-semibold">{user.full_name || user.email}</div>
                          <small className="text-muted">{user.email}</small>
                        </div>
                        <small className="text-muted">
                          {new Date(user.created_at).toLocaleDateString()}
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted py-4">
                  <i className="fas fa-users fa-2x mb-2"></i>
                  <p>No recent users</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}

export default AdminDashboard
