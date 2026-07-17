import React, { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { useNavigate } from 'react-router-dom';

const EditProfile = () => {
  const { user, updateUser, isAuthenticated, token } = useUser();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    email: ''
  });
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    // Initialize form with current user data
    if (user) {
      setFormData({
        name: user.name || '',
        age: user.age || '',
        email: user.email || ''
      });
    }
  }, [isAuthenticated, navigate, user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (formData.age && (isNaN(formData.age) || formData.age < 1 || formData.age > 120)) {
      newErrors.age = 'Please enter a valid age between 1 and 120';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setErrors({});
    setSuccessMessage('');

    try {
      // Import ApiService here to avoid circular dependencies
      const ApiService = (await import('../services/api')).default;
      
      const updateData = {
        name: formData.name.trim(),
        age: formData.age ? parseInt(formData.age) : null
      };

      // Call API to update profile
      const response = await ApiService.updateProfile(updateData, token);
      
      if (response.success) {
        // Update user context with new data
        updateUser(updateData);
        
        setSuccessMessage('Profile updated successfully!');
        
        // Redirect to profile page after 2 seconds
        setTimeout(() => {
          navigate('/profile');
        }, 2000);
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setErrors({ 
        general: error.message || 'Failed to update profile. Please try again.' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/profile');
  };

  return (
    <div className="container" style={{ maxWidth: '600px', paddingTop: '100px' }}>
      <div className="card shadow-sm" style={{ borderRadius: '20px', border: 'none' }}>
        <div className="card-body p-4">
          <div className="text-center mb-4">
            <h2 className="text-primary fw-bold">Edit Profile</h2>
            <p className="text-muted">Update your personal information</p>
          </div>

          {successMessage && (
            <div className="alert alert-success" role="alert">
              <i className="fas fa-check-circle me-2"></i>
              {successMessage}
            </div>
          )}

          {errors.general && (
            <div className="alert alert-danger" role="alert">
              <i className="fas fa-exclamation-circle me-2"></i>
              {errors.general}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Name Field */}
            <div className="mb-3">
              <label htmlFor="name" className="form-label fw-semibold">
                <i className="fas fa-user me-2 text-primary"></i>
                Full Name
              </label>
              <input
                type="text"
                className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter your full name"
                style={{ borderRadius: '10px', padding: '12px' }}
              />
              {errors.name && (
                <div className="invalid-feedback">
                  {errors.name}
                </div>
              )}
            </div>

            {/* Email Field (Read-only) */}
            <div className="mb-3">
              <label htmlFor="email" className="form-label fw-semibold">
                <i className="fas fa-envelope me-2 text-primary"></i>
                Email Address
              </label>
              <input
                type="email"
                className="form-control"
                id="email"
                name="email"
                value={formData.email}
                readOnly
                style={{ 
                  borderRadius: '10px', 
                  padding: '12px',
                  backgroundColor: '#f8f9fa',
                  cursor: 'not-allowed'
                }}
              />
              <small className="text-muted">
                <i className="fas fa-info-circle me-1"></i>
                Email cannot be changed for security reasons
              </small>
            </div>

            {/* Age Field */}
            <div className="mb-4">
              <label htmlFor="age" className="form-label fw-semibold">
                <i className="fas fa-birthday-cake me-2 text-primary"></i>
                Age (Optional)
              </label>
              <input
                type="number"
                className={`form-control ${errors.age ? 'is-invalid' : ''}`}
                id="age"
                name="age"
                value={formData.age}
                onChange={handleInputChange}
                placeholder="Enter your age"
                min="1"
                max="120"
                style={{ borderRadius: '10px', padding: '12px' }}
              />
              {errors.age && (
                <div className="invalid-feedback">
                  {errors.age}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="d-flex gap-3 justify-content-end">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={handleCancel}
                disabled={loading}
                style={{ borderRadius: '10px', padding: '10px 20px' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ borderRadius: '10px', padding: '10px 20px' }}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                    Updating...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save me-2"></i>
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditProfile;