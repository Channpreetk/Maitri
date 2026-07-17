const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const { verifyToken } = require('../middleware/auth');

// Initialize appointments table on first use
let tableInitialized = false;
const ensureTableExists = async () => {
  if (!tableInitialized) {
    await Appointment.createTable();
    tableInitialized = true;
  }
};

// Book a new appointment
router.post('/book', verifyToken, async (req, res) => {
  try {
    // Ensure table exists
    await ensureTableExists();
    
    const {
      doctorId,
      doctorName,
      doctorSpecialization,
      doctorLocation,
      doctorPrice,
      appointmentDate,
      timeSlot,
      consultationType,
      symptoms,
      additionalNotes
    } = req.body;

    // Validation
    if (!doctorId || !doctorName || !appointmentDate || !timeSlot || !consultationType || !symptoms) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Validate consultation type
    if (!['video', 'person'].includes(consultationType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid consultation type'
      });
    }

    // Validate date (should be today or future)
    const selectedDate = new Date(appointmentDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Cannot book appointment for past dates'
      });
    }

    // Check if the time slot is available for this doctor on this date
    const isSlotAvailable = await Appointment.isSlotAvailable(doctorId, appointmentDate, timeSlot);
    
    if (!isSlotAvailable) {
      return res.status(409).json({
        success: false,
        message: `This time slot (${timeSlot}) is already booked for ${doctorName} on ${appointmentDate}. Please select a different time slot.`,
        error: 'SLOT_UNAVAILABLE'
      });
    }

    // Create appointment object
    const appointmentData = {
      userId: req.user.userId,
      doctorId: parseInt(doctorId),
      doctorName,
      doctorSpecialization,
      doctorLocation,
      doctorPrice,
      appointmentDate,
      timeSlot,
      consultationType,
      symptoms,
      additionalNotes: additionalNotes || null,
      status: 'scheduled'
    };

    const appointment = new Appointment(appointmentData);
    const savedAppointment = await appointment.save();

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      appointment: savedAppointment
    });

  } catch (error) {
    console.error('❌ Error booking appointment:', error);
    console.error('❌ Error stack:', error.stack);
    console.error('❌ Request body:', req.body);
    console.error('❌ User ID:', req.user ? req.user.userId : 'No user');
    res.status(500).json({
      success: false,
      message: 'Failed to book appointment',
      error: error.message
    });
  }
});

// Get all appointments for the logged-in user
router.get('/my-appointments', verifyToken, async (req, res) => {
  try {
    const appointments = await Appointment.findByUserId(req.user.userId);
    
    res.json({
      success: true,
      appointments: appointments || []
    });

  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
      error: error.message
    });
  }
});

// Get upcoming appointments for the logged-in user
router.get('/upcoming', verifyToken, async (req, res) => {
  try {
    const appointments = await Appointment.getUpcomingAppointments(req.user.userId);
    
    res.json({
      success: true,
      appointments: appointments || []
    });

  } catch (error) {
    console.error('Error fetching upcoming appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch upcoming appointments',
      error: error.message
    });
  }
});

// Get appointment history for the logged-in user
router.get('/history', verifyToken, async (req, res) => {
  try {
    const appointments = await Appointment.getAppointmentHistory(req.user.userId);
    
    res.json({
      success: true,
      appointments: appointments || []
    });

  } catch (error) {
    console.error('Error fetching appointment history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointment history',
      error: error.message
    });
  }
});

// Get specific appointment by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Check if appointment belongs to the logged-in user (convert both to integers)
    // Database uses patient_id column, not user_id
    if (parseInt(appointment.patient_id) !== parseInt(req.user.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      appointment
    });

  } catch (error) {
    console.error('Error fetching appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointment',
      error: error.message
    });
  }
});

// Update appointment status
router.patch('/:id/status', verifyToken, async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!['scheduled', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    // First check if appointment exists and belongs to user
    const appointment = await Appointment.findById(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Compare user IDs (convert both to integers to handle type mismatch)
    // Database uses patient_id column, not user_id
    if (parseInt(appointment.patient_id) !== parseInt(req.user.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const updatedAppointment = await Appointment.updateStatus(req.params.id, status);

    res.json({
      success: true,
      message: 'Appointment status updated successfully',
      appointment: updatedAppointment
    });

  } catch (error) {
    console.error('Error updating appointment status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update appointment status',
      error: error.message
    });
  }
});

// Cancel appointment (soft delete by changing status)
router.patch('/:id/cancel', verifyToken, async (req, res) => {
  try {
    // First check if appointment exists and belongs to user
    const appointment = await Appointment.findById(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Debug logging
    console.log('🔍 Cancel appointment check:', {
      appointmentPatientId: appointment.patient_id,
      appointmentPatientIdType: typeof appointment.patient_id,
      tokenUserId: req.user.userId,
      tokenUserIdType: typeof req.user.userId,
      match: parseInt(appointment.patient_id) === parseInt(req.user.userId)
    });

    // Compare user IDs (convert both to integers to handle type mismatch)
    // Database uses patient_id column, not user_id
    if (parseInt(appointment.patient_id) !== parseInt(req.user.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if appointment can be cancelled (not already completed or cancelled)
    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Appointment is already cancelled'
      });
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel completed appointment'
      });
    }

    const updatedAppointment = await Appointment.updateStatus(req.params.id, 'cancelled');

    res.json({
      success: true,
      message: 'Appointment cancelled successfully',
      appointment: updatedAppointment
    });

  } catch (error) {
    console.error('Error cancelling appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel appointment',
      error: error.message
    });
  }
});

// Delete appointment (hard delete)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    // First check if appointment exists and belongs to user
    const appointment = await Appointment.findById(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Compare user IDs (convert both to integers to handle type mismatch)
    // Database uses patient_id column, not user_id
    if (parseInt(appointment.patient_id) !== parseInt(req.user.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const deletedAppointment = await Appointment.delete(req.params.id);

    res.json({
      success: true,
      message: 'Appointment deleted successfully',
      appointment: deletedAppointment
    });

  } catch (error) {
    console.error('Error deleting appointment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete appointment',
      error: error.message
    });
  }
});

// Get booked slots for a doctor on a specific date
router.get('/doctor/:doctorId/booked-slots', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Date parameter is required'
      });
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD'
      });
    }

    const bookedSlots = await Appointment.getBookedSlots(doctorId, date);
    
    res.json({
      success: true,
      doctorId: parseInt(doctorId),
      date,
      bookedSlots: bookedSlots || [],
      message: `Found ${bookedSlots.length} booked slot(s)`
    });

  } catch (error) {
    console.error('Error fetching booked slots:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch booked slots',
      error: error.message
    });
  }
});

// Get available slots for a doctor on a specific date (excludes past times and booked slots)
router.get('/doctor/:doctorId/available-slots', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Date parameter is required'
      });
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD'
      });
    }

    const availableSlots = await Appointment.getAvailableSlots(doctorId, date);
    
    res.json({
      success: true,
      doctorId: parseInt(doctorId),
      date,
      availableSlots: availableSlots || [],
      message: `Found ${availableSlots.length} available slot(s)`
    });

  } catch (error) {
    console.error('Error fetching available slots:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch available slots',
      error: error.message
    });
  }
});

// Check if a specific time slot is available
router.get('/doctor/:doctorId/check-availability', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date, timeSlot } = req.query;

    if (!date || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'Date and timeSlot parameters are required'
      });
    }

    const isAvailable = await Appointment.isSlotAvailable(doctorId, date, timeSlot);
    
    res.json({
      success: true,
      doctorId: parseInt(doctorId),
      date,
      timeSlot,
      isAvailable,
      message: isAvailable 
        ? 'Time slot is available' 
        : 'Time slot is already booked'
    });

  } catch (error) {
    console.error('Error checking slot availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check slot availability',
      error: error.message
    });
  }
});

module.exports = router;