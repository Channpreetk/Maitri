const API_BASE_URL = 'http://localhost:8080/api/period-tracker';

// Error callback for token expiration
let tokenExpirationCallback = null;

// Set token expiration callback
export const setTokenExpirationCallback = (callback) => {
  tokenExpirationCallback = callback;
};

// Handle token expiration
const handleTokenExpiration = (error) => {
  if (error.message && (
    error.message.includes('Token has expired') || 
    error.message.includes('Unauthorized') ||
    error.message.includes('jwt expired') ||
    error.message.includes('session has expired')
  )) {
    console.log('🔐 Token expired, triggering callback...');
    if (tokenExpirationCallback) {
      tokenExpirationCallback('Your session has expired. Please log in again to continue.');
    } else {
      // Fallback if no callback is set
      localStorage.removeItem('maitriToken');
      localStorage.removeItem('maitriUser');
      window.location.href = '/login';
    }
    return true;
  }
  return false;
};

// Helper function to make authenticated requests
const makeAuthRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem('maitriToken');
  
  if (!token) {
    throw new Error('No authentication token found. Please log in.');
  }

  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers
    },
    ...options
  };

  console.log('Making period tracker API request to:', url);

  try {
    const response = await fetch(url, defaultOptions);
    const data = await response.json();
    
    if (!response.ok) {
      if (response.status === 401) {
        handleTokenExpiration(new Error(data.message || 'Unauthorized'));
      }
      throw new Error(data.message || `HTTP error! status: ${response.status}`);
    }
    
    return data;
  } catch (error) {
    console.error('Period Tracker API error:', error);
    handleTokenExpiration(error);
    throw error;
  }
};

// Create a new period cycle
export const createCycle = async (cycleData) => {
  return await makeAuthRequest('/cycles', {
    method: 'POST',
    body: JSON.stringify(cycleData)
  });
};

// Get all cycles for the authenticated user
export const getCycles = async (limit = 50) => {
  return await makeAuthRequest(`/cycles?limit=${limit}`, {
    method: 'GET'
  });
};

// Get a specific cycle by ID
export const getCycleById = async (cycleId) => {
  return await makeAuthRequest(`/cycles/${cycleId}`, {
    method: 'GET'
  });
};

// Update a cycle
export const updateCycle = async (cycleId, updateData) => {
  return await makeAuthRequest(`/cycles/${cycleId}`, {
    method: 'PUT',
    body: JSON.stringify(updateData)
  });
};

// Delete a cycle
export const deleteCycle = async (cycleId) => {
  return await makeAuthRequest(`/cycles/${cycleId}`, {
    method: 'DELETE'
  });
};

// Get cycle statistics
export const getCycleStats = async () => {
  return await makeAuthRequest('/stats', {
    method: 'GET'
  });
};

// Get prediction for next period
export const getPrediction = async () => {
  return await makeAuthRequest('/prediction', {
    method: 'GET'
  });
};
