import { useNavigate } from 'react-router-dom'
import './NotFound.css'

const NotFound = () => {
  const navigate = useNavigate()

  const goHome = () => {
    // Check if user is admin
    const adminToken = localStorage.getItem('adminToken')
    const adminInfo = localStorage.getItem('adminInfo')
    
    if (adminToken && adminInfo) {
      // Redirect to admin dashboard
      navigate('/admin/dashboard')
    } else {
      // Redirect to home page
      navigate('/')
    }
  }

  return (
    <div 
      className="not-found-container"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        background: 'linear-gradient(135deg, #fce4ec 0%, #f8bbd9 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        margin: 0,
        zIndex: 1000
      }}
    >
      <div 
        className="not-found-content"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          maxWidth: '500px',
          width: '100%'
        }}
      >
        <div 
          className="character-container"
          style={{
            marginBottom: '30px',
            zIndex: 2
          }}
        >
          <img 
            src="/404-character-unscreen.gif" 
            alt="404 Character Animation" 
            className="character-gif"
            style={{
              width: '350px',
              height: 'auto'
            }}
          />
        </div>
        
        <div 
          className="error-card"
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            borderRadius: '20px',
            padding: '60px 30px 40px 30px',
            textAlign: 'center',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.2)',
            backdropFilter: 'blur(10px)',
            width: '100%',
            maxWidth: '400px',
            marginTop: '-30px'
          }}
        >
          <h1 
            className="error-number"
            style={{
              fontSize: '4rem',
              fontWeight: 800,
              color: '#ad1457',
              margin: '0 0 10px 0',
              lineHeight: 1
            }}
          >404</h1>
          <div 
            className="heart-icon"
            style={{
              fontSize: '1.5rem',
              color: '#e91e63',
              marginBottom: '20px'
            }}
          >♥</div>
          <h2 
            className="error-title"
            style={{
              fontSize: '1.5rem',
              fontWeight: 600,
              color: '#333',
              margin: '0 0 15px 0',
              lineHeight: 1.3
            }}
          >Oops! I couldn't find that page</h2>
          <p 
            className="error-subtitle"
            style={{
              fontSize: '1rem',
              color: '#666',
              lineHeight: 1.5,
              margin: '0 0 30px 0'
            }}
          >
            Let me help you get back on track with your wellness journey!
          </p>
          <button 
            onClick={goHome} 
            className="home-button"
            style={{
              background: 'linear-gradient(45deg, #e91e63, #ad1457)',
              color: 'white',
              border: 'none',
              padding: '12px 30px',
              borderRadius: '25px',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 15px rgba(233, 30, 99, 0.3)'
            }}
          >
            Take me home
          </button>
        </div>
      </div>
    </div>
  )
}

export default NotFound
