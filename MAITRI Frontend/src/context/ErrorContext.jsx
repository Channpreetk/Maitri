import React, { createContext, useContext, useState } from 'react';
import ErrorMessage from '../components/ErrorMessage.jsx';

const ErrorContext = createContext();

export const useError = () => {
  const context = useContext(ErrorContext);
  if (!context) {
    throw new Error('useError must be used within an ErrorProvider');
  }
  return context;
};

export const ErrorProvider = ({ children }) => {
  const [error, setError] = useState(null);

  const showError = (message, type = 'error', autoLogout = false, duration = 5000) => {
    setError({ message, type, autoLogout, duration });
  };

  const showSuccess = (message, duration = 3000) => {
    showError(message, 'success', false, duration);
  };

  const showWarning = (message, duration = 4000) => {
    showError(message, 'warning', false, duration);
  };

  const showInfo = (message, duration = 4000) => {
    showError(message, 'info', false, duration);
  };

  const showTokenExpired = (message = 'Your session has expired. Please log in again.') => {
    showError(message, 'token-expired', true, 0); // No auto-close for token expiration
  };

  const clearError = () => {
    setError(null);
  };

  const value = {
    showError,
    showSuccess,
    showWarning,
    showInfo,
    showTokenExpired,
    clearError
  };

  return (
    <ErrorContext.Provider value={value}>
      {children}
      {error && (
        <ErrorMessage
          message={error.message}
          type={error.type}
          autoLogout={error.autoLogout}
          duration={error.duration}
          onClose={clearError}
        />
      )}
    </ErrorContext.Provider>
  );
};

export default ErrorContext;