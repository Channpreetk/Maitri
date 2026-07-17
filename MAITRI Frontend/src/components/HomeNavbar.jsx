import { Link } from 'react-router-dom'
import { useUser } from '../context/UserContext'

const HomeNavbar = () => {
  const { user, isAuthenticated, logout } = useUser()

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout()
    }
  }

  return (
    <nav className="navbar navbar-expand-lg fixed-top transparent-navbar">
      <div className="container-fluid" style={{ 
        paddingLeft: '30px', 
        paddingRight: '30px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <Link className="navbar-brand" to="/" style={{ margin: 0 }}>
          <i className="fas fa-heart text-pink"></i> Maitri
        </Link>
        
        <div style={{ margin: 0 }}>
          {isAuthenticated ? (
            <Link 
              to="/profile"
              className="d-flex align-items-center"
              style={{ textDecoration: 'none' }}
            >
              <div 
                className="user-avatar"
                style={{
                  width: '35px',
                  height: '35px',
                  borderRadius: '50%',
                  backgroundColor: '#ffc0cb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '14px',
                  marginRight: '10px'
                }}
              >
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <span className="text-white fw-bold">{user?.name || 'User'}</span>
            </Link>
          ) : (
            <Link className="profile-icon" to="/profile" style={{ display: 'inline-block' }}>
              <i className="fas fa-user-circle fa-2x text-pink"></i>
            </Link>
          )}
        </div>
      </div>
    </nav>
  )
}

export default HomeNavbar
