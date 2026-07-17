// Frontend API service for Appointments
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

class AppointmentApiService {
  constructor() {
    this.baseURL = 'http://localhost:8080/api/appointments';
  }

  // Get authorization token from localStorage
  getAuthToken() {
    const token = localStorage.getItem('maitriToken');
    console.log('🔐 Token retrieval:', {
      found: !!token,
      length: token?.length || 0,
      preview: token ? `${token.substring(0, 20)}...` : 'none'
    });
    return token;
  }

  // Get request headers with authorization
  getHeaders() {
    const token = this.getAuthToken();
    if (!token) {
      console.warn('⚠️ No auth token found in localStorage');
      throw new Error('No authentication token found. Please login again.');
    }
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  // Book a new appointment
  async bookAppointment(appointmentData) {
    try {
      console.log('🏥 Booking appointment...');
      console.log('📝 Appointment data:', appointmentData);

      const response = await fetch(`${this.baseURL}/book`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(appointmentData)
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle specific error cases
        if (response.status === 401) {
          // Token expired or invalid
          if (data.error === 'TOKEN_EXPIRED' || data.message.includes('expired')) {
            const error = new Error('Your session has expired. Please login again.');
            handleTokenExpiration(error);
            throw error;
          }
          throw new Error(data.message || 'Authentication failed. Please login again.');
        }
        
        // Handle slot unavailability (409 Conflict)
        if (response.status === 409) {
          throw new Error(data.message || 'Time slot is already booked');
        }
        
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Appointment booked successfully:', data);
      return data;

    } catch (error) {
      console.error('❌ Error booking appointment:', error);
      throw error;
    }
  }

  // Get all appointments for the current user
  async getMyAppointments() {
    try {
      console.log('📋 Fetching user appointments...');

      const response = await fetch(`${this.baseURL}/my-appointments`, {
        method: 'GET',
        headers: this.getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Appointments fetched successfully:', data);
      return data;

    } catch (error) {
      console.error('❌ Error fetching appointments:', error);
      throw error;
    }
  }

  // Get upcoming appointments
  async getUpcomingAppointments() {
    try {
      console.log('📅 Fetching upcoming appointments...');

      const response = await fetch(`${this.baseURL}/upcoming`, {
        method: 'GET',
        headers: this.getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Upcoming appointments fetched:', data);
      return data;

    } catch (error) {
      console.error('❌ Error fetching upcoming appointments:', error);
      throw error;
    }
  }

  // Get appointment history
  async getAppointmentHistory() {
    try {
      console.log('📜 Fetching appointment history...');

      const response = await fetch(`${this.baseURL}/history`, {
        method: 'GET',
        headers: this.getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Appointment history fetched:', data);
      return data;

    } catch (error) {
      console.error('❌ Error fetching appointment history:', error);
      throw error;
    }
  }

  // Get specific appointment by ID
  async getAppointmentById(appointmentId) {
    try {
      console.log(`🔍 Fetching appointment ${appointmentId}...`);

      const response = await fetch(`${this.baseURL}/${appointmentId}`, {
        method: 'GET',
        headers: this.getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Appointment fetched:', data);
      return data;

    } catch (error) {
      console.error('❌ Error fetching appointment:', error);
      throw error;
    }
  }

  // Update appointment status
  async updateAppointmentStatus(appointmentId, status) {
    try {
      console.log(`🔄 Updating appointment ${appointmentId} status to ${status}...`);

      const response = await fetch(`${this.baseURL}/${appointmentId}/status`, {
        method: 'PATCH',
        headers: this.getHeaders(),
        body: JSON.stringify({ status })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Appointment status updated:', data);
      return data;

    } catch (error) {
      console.error('❌ Error updating appointment status:', error);
      throw error;
    }
  }

  // Cancel appointment
  async cancelAppointment(appointmentId) {
    try {
      console.log(`❌ Cancelling appointment ${appointmentId}...`);

      const response = await fetch(`${this.baseURL}/${appointmentId}/cancel`, {
        method: 'PATCH',
        headers: this.getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Appointment cancelled:', data);
      return data;

    } catch (error) {
      console.error('❌ Error cancelling appointment:', error);
      throw error;
    }
  }

  // Delete appointment
  async deleteAppointment(appointmentId) {
    try {
      console.log(`🗑️ Deleting appointment ${appointmentId}...`);

      const response = await fetch(`${this.baseURL}/${appointmentId}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Appointment deleted:', data);
      return data;

    } catch (error) {
      console.error('❌ Error deleting appointment:', error);
      throw error;
    }
  }

  // Format appointment date for display
  formatAppointmentDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  // Format appointment time for display
  formatAppointmentTime(timeString) {
    // If it's already a formatted time slot, return as is
    if (timeString.includes(' - ') || timeString.includes('AM') || timeString.includes('PM')) {
      return timeString;
    }
    
    // Otherwise, try to format as time
    try {
      const time = new Date(`1970-01-01T${timeString}`);
      return time.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return timeString;
    }
  }

  // Get status badge class for appointment status
  getStatusBadgeClass(status) {
    switch (status) {
      case 'scheduled':
        return 'badge bg-success';
      case 'completed':
        return 'badge bg-primary';
      case 'cancelled':
        return 'badge bg-danger';
      default:
        return 'badge bg-secondary';
    }
  }

  // Get consultation type display text
  getConsultationTypeText(type) {
    switch (type) {
      case 'video':
        return 'Video Call';
      case 'person':
        return 'In-Person';
      default:
        return type;
    }
  }

  // Get consultation type icon
  getConsultationTypeIcon(type) {
    switch (type) {
      case 'video':
        return 'fas fa-video';
      case 'person':
        return 'fas fa-hospital';
      default:
        return 'fas fa-calendar';
    }
  }

  // Get booked slots for a doctor on a specific date
  async getBookedSlots(doctorId, date) {
    try {
      console.log(`🔍 Fetching booked slots for doctor ${doctorId} on ${date}...`);

      const response = await fetch(`${this.baseURL}/doctor/${doctorId}/booked-slots?date=${date}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Booked slots fetched:', data);
      return data;

    } catch (error) {
      console.error('❌ Error fetching booked slots:', error);
      throw error;
    }
  }

  // Check if a specific time slot is available
  async checkSlotAvailability(doctorId, date, timeSlot) {
    try {
      console.log(`🔍 Checking availability for doctor ${doctorId} on ${date} at ${timeSlot}...`);

      const response = await fetch(
        `${this.baseURL}/doctor/${doctorId}/check-availability?date=${date}&timeSlot=${encodeURIComponent(timeSlot)}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Availability checked:', data);
      return data;

    } catch (error) {
      console.error('❌ Error checking slot availability:', error);
      throw error;
    }
  }
}

// Export singleton instance
const appointmentApiService = new AppointmentApiService();
export default appointmentApiService;