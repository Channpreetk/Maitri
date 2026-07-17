import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../../App.css'

const AdminLogin = () => {
  const navigate = useNavigate()
  const [credentials, setCredentials] = useState({
    email: '',
    password: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch('http://localhost:8080/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(credentials)
      })

      const data = await response.json()

      if (response.ok) {
        // Store admin token and info
        localStorage.setItem('adminToken', data.token)
        localStorage.setItem('adminInfo', JSON.stringify(data.admin))
        navigate('/admin/dashboard')
      } else {
        setError(data.message || 'Invalid credentials')
      }
    } catch (err) {
      console.error('Admin login error:', err)
      setError('Unable to connect to server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-5 col-lg-4">
            <div className="card shadow-lg border-0" style={{ borderRadius: '15px' }}>
              <div className="card-body p-5">
                {/* Logo/Title */}
                <div className="text-center mb-4">
                  <div className="mb-3">
                    <i className="fas fa-shield-alt" style={{ fontSize: '48px', color: '#e91e63' }}></i>
                  </div>
                  <h3 className="fw-bold" style={{ color: '#2c3e50' }}>Admin Portal</h3>
                  <p className="text-muted small">MAITRI Healthcare Management</p>
                </div>

                {/* Error Alert */}
                {error && (
                  <div className="alert alert-danger alert-dismissible fade show" role="alert">
                    <i className="fas fa-exclamation-circle me-2"></i>
                    {error}
                    <button 
                      type="button" 
                      className="btn-close" 
                      onClick={() => setError('')}
                    ></button>
                  </div>
                )}

                {/* Login Form */}
                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label text-muted small fw-semibold">
                      <i className="fas fa-envelope me-2"></i>Admin Email
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="admin@maitri.com"
                      value={credentials.email}
                      onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                      required
                      disabled={loading}
                      style={{ borderRadius: '8px', padding: '12px' }}
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label text-muted small fw-semibold">
                      <i className="fas fa-lock me-2"></i>Password
                    </label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Enter your password"
                      value={credentials.password}
                      onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                      required
                      disabled={loading}
                      style={{ borderRadius: '8px', padding: '12px' }}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn w-100 text-white fw-semibold"
                    disabled={loading}
                    style={{
                      background: 'linear-gradient(135deg, #e91e63 0%, #c2185b 100%)',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '12px',
                      fontSize: '16px',
                      transition: 'transform 0.2s'
                    }}
                    onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                    onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Authenticating...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-sign-in-alt me-2"></i>
                        Sign In
                      </>
                    )}
                  </button>
                </form>

                {/* Back to Home */}
                <div className="text-center mt-4">
                  <button
                    className="btn btn-link text-muted small text-decoration-none"
                    onClick={() => navigate('/')}
                  >
                    <i className="fas fa-arrow-left me-2"></i>
                    Back to Home
                  </button>
                </div>
              </div>
            </div>

            {/* Security Notice */}
            <div className="text-center mt-3">
              <p className="text-white small">
                <i className="fas fa-lock me-2"></i>
                Secure admin access only
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminLogin
