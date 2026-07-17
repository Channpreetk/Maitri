const API_BASE_URL = 'https://maitri-backend-hsan.onrender.com/api/auth';

class ApiService {
  constructor() {
    // No mock database initialization needed for real API
  }

  async makeRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    console.log('Making real API request to:', url);
    console.log('Request options:', defaultOptions);

    try {
      const response = await fetch(url, defaultOptions);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }
      
      console.log('API response:', data);
      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  async login(email, password) {
    return this.makeRequest('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(userData) {
    return this.makeRequest('/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async checkEmail(email) {
    try {
      const users = await this.makeRequest('/check-email', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      return { exists: false, available: true }; // Simplified for now
    } catch (error) {
      return { exists: false, available: true }; // Default to available if check fails
    }
  }

  async healthCheck() {
    return this.makeRequest('/health', {
      method: 'GET',
    });
  }

  async getProfile(token) {
    return this.makeRequest('/profile', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async updateProfile(updateData, token) {
    console.log('=== API SERVICE DEBUG ===');
    console.log('updateData received:', updateData);
    console.log('JSON stringified:', JSON.stringify(updateData));
    console.log('token:', token ? 'Present' : 'Missing');
    console.log('========================');
    
    return this.makeRequest('/profile', {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updateData),
    });
  }
}

export default new ApiService();
