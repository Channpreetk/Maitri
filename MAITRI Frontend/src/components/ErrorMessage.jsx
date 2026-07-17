import React, { useState, useEffect } from 'react';
import './ErrorMessage.css';

const ErrorMessage = ({ 
  message, 
  type = 'error', 
  autoLogout = false, 
  onClose, 
  duration = 5000 
}) => {
  const [show, setShow] = useState(true);

  useEffect(() => {
    // Only auto-close if duration is greater than 0 AND not a token expiration message
    if (duration > 0 && type !== 'token-expired') {
      const timer = setTimeout(() => {
        handleClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, type]);

  const handleClose = () => {
    setShow(false);
    if (onClose) {
      onClose();
    }
    if (autoLogout) {
      // Clear auth data and redirect to login
      localStorage.removeItem('maitriToken');
      localStorage.removeItem('user');
      setTimeout(() => {
        window.location.href = '/login';
      }, 500);
    }
  };

  if (!show) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return '✅';
      case 'warning':
        return '⚠️';
      case 'info':
        return 'ℹ️';
      case 'token-expired':
        return '🔐';
      default:
        return '❌';
    }
  };

  const getClassName = () => {
    const baseClass = 'error-message';
    switch (type) {
      case 'success':
        return `${baseClass} error-message-success`;
      case 'warning':
        return `${baseClass} error-message-warning`;
      case 'info':
        return `${baseClass} error-message-info`;
      case 'token-expired':
        return `${baseClass} error-message-token-expired`;
      default:
        return `${baseClass} error-message-error`;
    }
  };

  return (
    <div className="error-message-overlay">
      <div className={getClassName()}>
        <div className="error-message-header">
          <span className="error-message-icon">{getIcon()}</span>
          <span className="error-message-title">
            {type === 'token-expired' ? 'Session Expired' : 
             type === 'success' ? 'Success' :
             type === 'warning' ? 'Warning' :
             type === 'info' ? 'Information' : 'Error'}
          </span>
          {type !== 'token-expired' && (
            <button 
              className="error-message-close-btn"
              onClick={handleClose}
              aria-label="Close"
            >
              ×
            </button>
          )}
        </div>
        <div className="error-message-content">
          <p>{message}</p>
          {autoLogout && (
            <p className="error-message-logout-note">
              Click OK to return to login page.
            </p>
          )}
        </div>
        <div className="error-message-footer">
          <button 
            className="error-message-ok-btn"
            onClick={handleClose}
          >
            {autoLogout ? 'OK - Logout' : 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ErrorMessage;