const { pool, fallbackQuery, isConnected } = require('../config/database');

class Appointment {
  constructor(appointment) {
    this.userId = appointment.userId;
    this.doctorId = appointment.doctorId;
    this.doctorName = appointment.doctorName;
    this.doctorSpecialization = appointment.doctorSpecialization;
    this.doctorLocation = appointment.doctorLocation;
    this.doctorPrice = appointment.doctorPrice;
    this.appointmentDate = appointment.appointmentDate;
    this.timeSlot = appointment.timeSlot;
    this.consultationType = appointment.consultationType;
    this.symptoms = appointment.symptoms;
    this.additionalNotes = appointment.additionalNotes;
    this.status = appointment.status || 'scheduled'; // scheduled, completed, cancelled
    this.createdAt = appointment.createdAt || new Date();
    this.updatedAt = appointment.updatedAt || new Date();
  }

  // Helper function to convert time format from "9:00 AM - 9:30 AM" to "09:00"
  static convertTimeFormat(timeSlot) {
    // If already in HH:MM format, return as is
    if (/^\d{2}:\d{2}$/.test(timeSlot)) {
      return timeSlot;
    }
    
    // Handle "9:00 AM - 9:30 AM" format - extract start time
    if (timeSlot.includes(' - ')) {
      timeSlot = timeSlot.split(' - ')[0];
    }
    
    // Handle "9:00 AM" format
    if (timeSlot.includes('AM') || timeSlot.includes('PM')) {
      const [time, period] = timeSlot.trim().split(' ');
      let [hours, minutes] = time.split(':');
      hours = parseInt(hours);
      
      if (period === 'PM' && hours !== 12) {
        hours += 12;
      } else if (period === 'AM' && hours === 12) {
        hours = 0;
      }
      
      return `${hours.toString().padStart(2, '0')}:${minutes}`;
    }
    
    // If format not recognized, return as is
    return timeSlot;
  }

  // Helper function to check if a time slot has passed for today
  static isTimeSlotPassed(timeSlot, appointmentDate) {
    const today = new Date().toISOString().split('T')[0];
    
    // If appointment is not today, time hasn't passed
    if (appointmentDate !== today) {
      return false;
    }
    
    // Convert time slot to comparable format
    const convertedTime = this.convertTimeFormat(timeSlot);
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    return convertedTime <= currentTime;
  }

  // Create bookings table if it doesn't exist (using existing bookings table)
  static async createTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS bookings (
        id BIGSERIAL PRIMARY KEY,
        patient_id BIGINT NOT NULL REFERENCES users(id),
        doctor_id BIGINT NOT NULL,
        doctor_name VARCHAR(255) NOT NULL,
        patient_name VARCHAR(255) NOT NULL,
        patient_email VARCHAR(255) NOT NULL,
        price VARCHAR(50) NOT NULL,
        booking_date DATE NOT NULL,
        booking_time TIME NOT NULL,
        consultation_type VARCHAR(50) NOT NULL,
        symptoms TEXT NOT NULL,
        notes TEXT,
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    // Create partial unique index for slot locking (only for active bookings)
    // This allows multiple cancelled bookings for the same slot
    const indexQuery = `
      CREATE UNIQUE INDEX IF NOT EXISTS unique_active_doctor_slot 
      ON bookings(doctor_id, booking_date, booking_time)
      WHERE status IN ('scheduled', 'pending', 'confirmed', 'completed')
    `;
    
    // Create index for faster queries on doctor bookings
    const performanceIndexQuery = `
      CREATE INDEX IF NOT EXISTS idx_bookings_doctor_date 
      ON bookings(doctor_id, booking_date, status)
    `;
    
    try {
      // Try to create table directly with pool, handle connection issues gracefully
      await pool.query(query);
      await pool.query(indexQuery);
      await pool.query(performanceIndexQuery);
      console.log('✅ Bookings table created successfully with partial unique index');
    } catch (error) {
      if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
        console.log('⚠️  Database not connected, bookings will use in-memory storage');
        console.log('⚠️  NOTE: In-memory bookings will be lost on server restart');
        // Initialize in-memory appointments array if needed
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
      } else {
        console.error('❌ Error creating bookings table:', error.message);
        // Don't throw error, allow server to continue with in-memory storage
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
      }
    }
  }

  // Save appointment to database
  async save() {
    // Get user details for patient_name and patient_email
    let patientName = 'Unknown Patient';
    let patientEmail = 'unknown@email.com';
    
    try {
      if (isConnected()) {
        const userQuery = 'SELECT full_name, email FROM users WHERE id = $1';
        const userResult = await pool.query(userQuery, [this.userId]);
        if (userResult.rows.length > 0) {
          patientName = userResult.rows[0].full_name || 'Unknown Patient';
          patientEmail = userResult.rows[0].email || 'unknown@email.com';
        }
      }
    } catch (error) {
      console.error('Error fetching user details:', error);
      // Continue with default values
    }

    const values = [
      this.userId, // patient_id
      this.doctorId,
      this.doctorName,
      patientName, // patient_name
      patientEmail, // patient_email  
      this.doctorPrice, // price
      this.appointmentDate, // booking_date
      Appointment.convertTimeFormat(this.timeSlot), // booking_time - convert format
      this.consultationType,
      this.symptoms,
      this.additionalNotes, // notes
      this.status,
      this.createdAt,
      this.updatedAt
    ];

    try {
      if (isConnected()) {
        const query = `
          INSERT INTO bookings (
            patient_id, doctor_id, doctor_name, patient_name, 
            patient_email, price, booking_date, booking_time, 
            consultation_type, symptoms, notes, status, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
          RETURNING *
        `;
        const result = await pool.query(query, values);
        return result.rows[0];
      } else {
        // In-memory storage fallback
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
        const appointment = {
          id: global.inMemoryAppointments.length + 1,
          patient_id: this.userId,
          doctor_id: this.doctorId,
          doctor_name: this.doctorName,
          patient_name: patientName,
          patient_email: patientEmail,
          price: this.doctorPrice,
          booking_date: this.appointmentDate,
          booking_time: this.timeSlot,
          consultation_type: this.consultationType,
          symptoms: this.symptoms,
          notes: this.additionalNotes,
          status: this.status,
          created_at: this.createdAt,
          updated_at: this.updatedAt
        };
        global.inMemoryAppointments.push(appointment);
        return appointment;
      }
    } catch (error) {
      console.error('Error saving appointment:', error);
      throw error;
    }
  }

  // Get all appointments for a user
  static async findByUserId(userId) {
    try {
      if (isConnected()) {
        const query = `
          SELECT * FROM bookings 
          WHERE patient_id = $1 
          ORDER BY booking_date ASC, created_at DESC
        `;
        const result = await pool.query(query, [userId]);
        return result.rows;
      } else {
        // In-memory storage fallback
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
        return global.inMemoryAppointments
          .filter(appointment => appointment.patient_id === parseInt(userId))
          .sort((a, b) => {
            const dateA = new Date(a.booking_date);
            const dateB = new Date(b.booking_date);
            if (dateA.getTime() === dateB.getTime()) {
              return new Date(b.created_at) - new Date(a.created_at);
            }
            return dateA - dateB;
          });
      }
    } catch (error) {
      console.error('Error finding bookings by user ID:', error);
      throw error;
    }
  }

  // Get appointment by ID
  static async findById(id) {
    try {
      if (isConnected()) {
        const query = 'SELECT * FROM bookings WHERE id = $1';
        const result = await pool.query(query, [id]);
        return result.rows[0];
      } else {
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
        return global.inMemoryAppointments.find(appointment => appointment.id === parseInt(id));
      }
    } catch (error) {
      console.error('Error finding appointment by ID:', error);
      throw error;
    }
  }

  // Update appointment status
  static async updateStatus(id, status) {
    try {
      if (isConnected()) {
        const query = `
          UPDATE bookings 
          SET status = $1, updated_at = CURRENT_TIMESTAMP 
          WHERE id = $2 
          RETURNING *
        `;
        const result = await pool.query(query, [status, id]);
        return result.rows[0];
      } else {
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
        const appointmentIndex = global.inMemoryAppointments.findIndex(appointment => appointment.id === parseInt(id));
        if (appointmentIndex !== -1) {
          global.inMemoryAppointments[appointmentIndex].status = status;
          global.inMemoryAppointments[appointmentIndex].updated_at = new Date();
          return global.inMemoryAppointments[appointmentIndex];
        }
        return null;
      }
    } catch (error) {
      console.error('Error updating appointment status:', error);
      throw error;
    }
  }

  // Automatically mark past bookings as completed
  static async autoCompletePastBookings() {
    try {
      if (isConnected()) {
        const query = `
          UPDATE bookings 
          SET status = 'completed', updated_at = CURRENT_TIMESTAMP
          WHERE status IN ('scheduled', 'pending', 'confirmed')
          AND (booking_date < CURRENT_DATE 
               OR (booking_date = CURRENT_DATE AND booking_time < CURRENT_TIME))
          RETURNING *
        `;
        const result = await pool.query(query);
        if (result.rows.length > 0) {
          console.log(`✅ Auto-completed ${result.rows.length} past booking(s)`);
        }
        return result.rows;
      } else {
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
        const now = new Date();
        const today = now.toISOString().split('T')[0];
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        
        let completedCount = 0;
        global.inMemoryAppointments = global.inMemoryAppointments.map(appointment => {
          if (['scheduled', 'pending', 'confirmed'].includes(appointment.status)) {
            const isPast = appointment.booking_date < today || 
                          (appointment.booking_date === today && this.convertTimeFormat(appointment.time_slot) < currentTime);
            if (isPast) {
              completedCount++;
              return { ...appointment, status: 'completed', updated_at: new Date() };
            }
          }
          return appointment;
        });
        
        if (completedCount > 0) {
          console.log(`✅ Auto-completed ${completedCount} past booking(s) in memory`);
        }
        return [];
      }
    } catch (error) {
      console.error('Error auto-completing past bookings:', error);
      return [];
    }
  }

  // Get upcoming appointments for a user (limited to 5 most recent)
  static async getUpcomingAppointments(userId) {
    try {
      // First, auto-complete any past bookings
      await this.autoCompletePastBookings();
      
      if (isConnected()) {
        const query = `
          SELECT * FROM bookings 
          WHERE patient_id = $1 
          AND booking_date >= CURRENT_DATE 
          AND status IN ('scheduled', 'pending', 'confirmed')
          ORDER BY booking_date ASC, booking_time ASC
        `;
        const result = await pool.query(query, [userId]);
        return result.rows;
      } else {
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
        const today = new Date().toISOString().split('T')[0];
        return global.inMemoryAppointments
          .filter(appointment => 
            appointment.patient_id === parseInt(userId) &&
            appointment.booking_date >= today &&
            ['scheduled', 'pending', 'confirmed'].includes(appointment.status)
          )
          .sort((a, b) => new Date(a.appointment_date) - new Date(b.appointment_date));
      }
    } catch (error) {
      console.error('Error finding upcoming appointments:', error);
      throw error;
    }
  }

  // Get appointment history for a user (last 4 completed/cancelled bookings)
  static async getAppointmentHistory(userId) {
    try {
      // First, auto-complete any past bookings
      await this.autoCompletePastBookings();
      
      if (isConnected()) {
        const query = `
          SELECT * FROM bookings 
          WHERE patient_id = $1 
          AND status IN ('completed', 'cancelled')
          ORDER BY booking_date DESC, created_at DESC
          LIMIT 4
        `;
        const result = await pool.query(query, [userId]);
        return result.rows;
      } else {
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
        return global.inMemoryAppointments
          .filter(appointment => 
            appointment.patient_id === parseInt(userId) &&
            ['completed', 'cancelled'].includes(appointment.status)
          )
          .sort((a, b) => {
            const dateA = new Date(a.booking_date);
            const dateB = new Date(b.booking_date);
            if (dateA.getTime() === dateB.getTime()) {
              return new Date(b.created_at) - new Date(a.created_at);
            }
            return dateB - dateA;
          })
          .slice(0, 4);
      }
    } catch (error) {
      console.error('Error finding appointment history:', error);
      throw error;
    }
  }

  // Delete appointment
  static async delete(id) {
    try {
      if (isConnected()) {
        const query = 'DELETE FROM bookings WHERE id = $1 RETURNING *';
        const result = await pool.query(query, [id]);
        return result.rows[0];
      } else {
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
        const appointmentIndex = global.inMemoryAppointments.findIndex(appointment => appointment.id === parseInt(id));
        if (appointmentIndex !== -1) {
          const deletedAppointment = global.inMemoryAppointments[appointmentIndex];
          global.inMemoryAppointments.splice(appointmentIndex, 1);
          return deletedAppointment;
        }
        return null;
      }
    } catch (error) {
      console.error('Error deleting appointment:', error);
      throw error;
    }
  }

  // Check if a time slot is available for a doctor on a specific date
  static async isSlotAvailable(doctorId, appointmentDate, timeSlot, excludeAppointmentId = null) {
    try {
      // Convert time format to ensure compatibility
      const convertedTimeSlot = this.convertTimeFormat(timeSlot);
      
      if (isConnected()) {
        let query = `
          SELECT * FROM bookings 
          WHERE doctor_id = $1 
          AND booking_date = $2 
          AND booking_time = $3 
          AND status IN ('scheduled', 'pending', 'confirmed', 'completed')
        `;
        const params = [doctorId, appointmentDate, convertedTimeSlot];
        
        // Exclude specific appointment (useful for updating appointments)
        if (excludeAppointmentId) {
          query += ' AND id != $4';
          params.push(excludeAppointmentId);
        }
        
        const result = await pool.query(query, params);
        
        // Slot is available if no appointments found
        return result.rows.length === 0;
      } else {
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
        
        const existingAppointments = global.inMemoryAppointments.filter(appointment => 
          appointment.doctor_id === parseInt(doctorId) &&
          appointment.booking_date === appointmentDate &&
          this.convertTimeFormat(appointment.booking_time) === convertedTimeSlot &&
          ['scheduled', 'pending', 'confirmed', 'completed'].includes(appointment.status) &&
          (excludeAppointmentId ? appointment.id !== parseInt(excludeAppointmentId) : true)
        );
        
        return existingAppointments.length === 0;
      }
    } catch (error) {
      console.error('Error checking slot availability:', error);
      throw error;
    }
  }

  // Get all booked slots for a doctor on a specific date
  static async getBookedSlots(doctorId, appointmentDate) {
    try {
      if (isConnected()) {
        const query = `
          SELECT TO_CHAR(booking_time, 'HH24:MI') as time_slot, consultation_type 
          FROM bookings 
          WHERE doctor_id = $1 
          AND booking_date = $2 
          AND status IN ('scheduled', 'pending', 'confirmed', 'completed')
          ORDER BY booking_time ASC
        `;
        const result = await pool.query(query, [doctorId, appointmentDate]);
        return result.rows;
      } else {
        if (!global.inMemoryAppointments) {
          global.inMemoryAppointments = [];
        }
        
        return global.inMemoryAppointments
          .filter(appointment => 
            appointment.doctor_id === parseInt(doctorId) &&
            appointment.booking_date === appointmentDate &&
            ['scheduled', 'pending', 'confirmed', 'completed'].includes(appointment.status)
          )
          .map(appointment => ({
            time_slot: appointment.booking_time,
            consultation_type: appointment.consultation_type
          }))
          .sort((a, b) => a.time_slot.localeCompare(b.time_slot));
      }
    } catch (error) {
      console.error('Error getting booked slots:', error);
      throw error;
    }
  }

  // Get available time slots for a doctor on a specific date (excluding past times and booked slots)
  static async getAvailableSlots(doctorId, appointmentDate) {
    try {
      // Check if the date is in the past
      const today = new Date().toISOString().split('T')[0];
      if (appointmentDate < today) {
        return []; // Return empty array for past dates
      }

      // Define all possible time slots (9:00 AM to 5:30 PM with 30-minute intervals)
      const allSlots = [
        '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
        '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
        '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'
      ];

      // Get booked slots (already normalized by TO_CHAR in SQL query)
      const bookedSlots = await this.getBookedSlots(doctorId, appointmentDate);
      const bookedTimes = bookedSlots.map(slot => slot.time_slot);

      // Filter out booked slots and past time slots
      const availableSlots = allSlots.filter(timeSlot => {
        // Check if slot is not booked
        const isNotBooked = !bookedTimes.includes(timeSlot);
        
        // Check if slot hasn't passed (only for today)
        const isNotPassed = !this.isTimeSlotPassed(timeSlot, appointmentDate);
        
        return isNotBooked && isNotPassed;
      });

      return availableSlots;
    } catch (error) {
      console.error('Error getting available slots:', error);
      throw error;
    }
  }
}

module.exports = Appointment;