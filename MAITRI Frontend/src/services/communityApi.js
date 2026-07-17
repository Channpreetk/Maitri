// Base API configuration
const API_BASE_URL = 'http://localhost:8080/api';

// Error callback for token expiration
let tokenExpirationCallback = null;

// Set token expiration callback
export const setTokenExpirationCallback = (callback) => {
  tokenExpirationCallback = callback;
};

// Get token from localStorage
const getToken = () => {
  const token = localStorage.getItem('maitriToken');
  console.log('🔑 Token retrieved:', token ? 'Token exists' : 'No token found');
  return token;
};

// Handle token expiration
const handleTokenExpiration = (error) => {
  if (error.message && (
    error.message.includes('Token has expired') || 
    error.message.includes('Unauthorized') ||
    error.message.includes('jwt expired')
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

// Generic API client
const apiClient = {
  get: async (endpoint) => {
    const token = getToken();
    const url = `${API_BASE_URL}${endpoint}`;
    
    const options = {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, options);
      const data = await response.json();
      
      if (!response.ok) {
        const error = new Error(data.message || `HTTP error! status: ${response.status}`);
        if (handleTokenExpiration(error)) {
          return; // Don't throw error if token expiration was handled
        }
        throw error;
      }
      
      return { data };
    } catch (error) {
      console.error('API GET request failed:', error);
      if (handleTokenExpiration(error)) {
        return; // Don't throw error if token expiration was handled
      }
      throw error;
    }
  },

  post: async (endpoint, body) => {
    const token = getToken();
    const url = `${API_BASE_URL}${endpoint}`;
    
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body)
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, options);
      const data = await response.json();
      
      if (!response.ok) {
        const error = new Error(data.message || `HTTP error! status: ${response.status}`);
        if (handleTokenExpiration(error)) {
          return; // Don't throw error if token expiration was handled
        }
        throw error;
      }
      
      return { data };
    } catch (error) {
      console.error('API POST request failed:', error);
      if (handleTokenExpiration(error)) {
        return; // Don't throw error if token expiration was handled
      }
      throw error;
    }
  },

  delete: async (endpoint) => {
    const token = getToken();
    const url = `${API_BASE_URL}${endpoint}`;
    
    const options = {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, options);
      const data = await response.json();
      
      if (!response.ok) {
        const error = new Error(data.message || `HTTP error! status: ${response.status}`);
        if (handleTokenExpiration(error)) {
          return; // Don't throw error if token expiration was handled
        }
        throw error;
      }
      
      return { data };
    } catch (error) {
      console.error('API DELETE request failed:', error);
      if (handleTokenExpiration(error)) {
        return; // Don't throw error if token expiration was handled
      }
      throw error;
    }
  }
};

const CommunityApiService = {
  // Get all posts
  getAllPosts: async () => {
    try {
      const response = await apiClient.get('/community/posts');
      return response.data;
    } catch (error) {
      console.error('Error fetching posts:', error);
      throw error;
    }
  },

  // Create a new post
  createPost: async (postData) => {
    try {
      const response = await apiClient.post('/community/posts', postData);
      return response.data;
    } catch (error) {
      console.error('Error creating post:', error);
      throw error;
    }
  },

  // Toggle like on a post
  toggleLike: async (postId) => {
    try {
      const response = await apiClient.post(`/community/posts/${postId}/like`);
      return response.data;
    } catch (error) {
      console.error('Error toggling like:', error);
      throw error;
    }
  },

  // Get comments for a post
  getComments: async (postId) => {
    try {
      const response = await apiClient.get(`/community/posts/${postId}/comments`);
      return response.data;
    } catch (error) {
      console.error('Error fetching comments:', error);
      throw error;
    }
  },

  // Add a comment to a post
  addComment: async (postId, content) => {
    try {
      const response = await apiClient.post(`/community/posts/${postId}/comments`, { content });
      return response.data;
    } catch (error) {
      console.error('Error adding comment:', error);
      throw error;
    }
  },

  // Delete a post
  deletePost: async (postId) => {
    try {
      const response = await apiClient.delete(`/community/posts/${postId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting post:', error);
      throw error;
    }
  },

  // Get user's liked posts
  getUserLikes: async () => {
    try {
      const response = await apiClient.get('/community/my-likes');
      return response.data;
    } catch (error) {
      console.error('Error fetching user likes:', error);
      throw error;
    }
  }
};

export default CommunityApiService;
