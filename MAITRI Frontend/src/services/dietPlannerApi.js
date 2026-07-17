// Backend API service for Diet Planner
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
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return true;
  }
  return false;
};

class DietPlannerApiService {
  constructor() {
    this.baseURL = 'http://localhost:8080/api/diet-planner';
  }

  // Generate diet plan via backend API
  async generateDietPlan(formData) {
    try {
      console.log('🌐 Calling backend API for diet plan generation...');
      console.log('📝 Sending form data:', formData);

      const response = await fetch(`${this.baseURL}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Backend API response received:', data);

      if (!data.success) {
        throw new Error(data.message || 'Failed to generate diet plan');
      }

      return data.data; // Return the diet plan data
    } catch (error) {
      console.error('❌ Backend API call failed:', error);
      throw error;
    }
  }

  // Test backend connectivity
  async testConnectivity() {
    try {
      console.log('🧪 Testing backend API connectivity...');

      const response = await fetch(`${this.baseURL}/test`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Backend connectivity test passed:', data);
      return data;
    } catch (error) {
      console.error('❌ Backend connectivity test failed:', error);
      throw error;
    }
  }

  // Save diet plan to database
  async saveDietPlan(dietPlanData) {
    try {
      console.log('💾 Saving diet plan to database...');
      
      const token = localStorage.getItem('maitriToken');
      if (!token) {
        throw new Error('No authentication token found. Please login again.');
      }

      const response = await fetch(`${this.baseURL}/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(dietPlanData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        const error = new Error(errorData.message || `HTTP error! status: ${response.status}`);
        if (handleTokenExpiration(error)) {
          return; // Don't throw error if token expiration was handled
        }
        throw error;
      }

      const data = await response.json();
      console.log('✅ Diet plan saved successfully:', data);
      return data;
    } catch (error) {
      console.error('❌ Failed to save diet plan:', error);
      if (handleTokenExpiration(error)) {
        return; // Don't throw error if token expiration was handled
      }
      throw error;
    }
  }

  // Get user's diet plan
  async getMyDietPlan() {
    try {
      console.log('📖 Fetching user diet plan from database...');
      
      const token = localStorage.getItem('maitriToken');
      if (!token) {
        throw new Error('No authentication token found. Please login again.');
      }

      const response = await fetch(`${this.baseURL}/my-plan`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          console.log('ℹ️ No diet plan found for user');
          return null;
        }
        const errorData = await response.json();
        const error = new Error(errorData.message || `HTTP error! status: ${response.status}`);
        if (handleTokenExpiration(error)) {
          return; // Don't throw error if token expiration was handled
        }
        throw error;
      }

      const data = await response.json();
      console.log('✅ Diet plan fetched successfully:', data);
      return data.data;
    } catch (error) {
      console.error('❌ Failed to fetch diet plan:', error);
      if (handleTokenExpiration(error)) {
        return; // Don't throw error if token expiration was handled
      }
      throw error;
    }
  }

  // Delete user's diet plan
  async deleteDietPlan() {
    try {
      console.log('🗑️ Deleting diet plan...');
      
      const token = localStorage.getItem('maitriToken');
      if (!token) {
        throw new Error('No authentication token found. Please login again.');
      }

      const response = await fetch(`${this.baseURL}/delete`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        const error = new Error(errorData.message || `HTTP error! status: ${response.status}`);
        if (handleTokenExpiration(error)) {
          return; // Don't throw error if token expiration was handled
        }
        throw error;
      }

      const data = await response.json();
      console.log('✅ Diet plan deleted successfully:', data);
      return data;
    } catch (error) {
      console.error('❌ Failed to delete diet plan:', error);
      if (handleTokenExpiration(error)) {
        return; // Don't throw error if token expiration was handled
      }
      throw error;
    }
  }
}

export default new DietPlannerApiService();