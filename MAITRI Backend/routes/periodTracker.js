const express = require('express');
const router = express.Router();
const PeriodTracker = require('../models/PeriodTracker');
const { verifyToken } = require('../middleware/auth');

// All routes require authentication
router.use(verifyToken);

// Create a new period cycle
router.post('/cycles', async (req, res) => {
  try {
    console.log('🔍 DEBUG req.user:', JSON.stringify(req.user, null, 2));
    const userId = req.user.userId;
    const cycleData = req.body;
    
    console.log('📝 POST /cycles - User ID:', userId, 'Data:', cycleData);
    
    // Validate required fields
    if (!cycleData.start_date) {
      return res.status(400).json({
        success: false,
        message: 'Start date is required'
      });
    }
    
    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(cycleData.start_date)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid start date format. Use YYYY-MM-DD'
      });
    }
    
    if (cycleData.end_date && !dateRegex.test(cycleData.end_date)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid end date format. Use YYYY-MM-DD'
      });
    }
    
    // Validate end date is after start date
    if (cycleData.end_date) {
      const start = new Date(cycleData.start_date);
      const end = new Date(cycleData.end_date);
      if (end < start) {
        return res.status(400).json({
          success: false,
          message: 'End date must be after or equal to start date'
        });
      }
    }
    
    const cycle = await PeriodTracker.createCycle(userId, cycleData);
    
    res.status(201).json({
      success: true,
      message: 'Period cycle created successfully',
      data: cycle
    });
  } catch (error) {
    console.error('Error creating period cycle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create period cycle',
      error: error.message
    });
  }
});

// Get all cycles for the authenticated user
router.get('/cycles', async (req, res) => {
  try {
    const userId = req.user.userId;
    const limit = parseInt(req.query.limit) || 50;
    
    console.log('📋 GET /cycles - User ID:', userId, 'Limit:', limit);
    
    const cycles = await PeriodTracker.getUserCycles(userId, limit);
    
    console.log('📋 Returning cycles:', cycles.length, 'cycles');
    
    res.json({
      success: true,
      data: cycles,
      count: cycles.length
    });
  } catch (error) {
    console.error('Error fetching cycles:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cycles',
      error: error.message
    });
  }
});

// Get a specific cycle by ID
router.get('/cycles/:id', async (req, res) => {
  try {
    const userId = req.user.userId;
    const cycleId = req.params.id;
    
    const cycle = await PeriodTracker.getCycleById(cycleId, userId);
    
    if (!cycle) {
      return res.status(404).json({
        success: false,
        message: 'Cycle not found'
      });
    }
    
    res.json({
      success: true,
      data: cycle
    });
  } catch (error) {
    console.error('Error fetching cycle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cycle',
      error: error.message
    });
  }
});

// Update a cycle
router.put('/cycles/:id', async (req, res) => {
  try {
    const userId = req.user.userId;
    const cycleId = req.params.id;
    const updateData = req.body;
    
    // Validate dates if provided
    if (updateData.end_date && updateData.start_date) {
      const start = new Date(updateData.start_date);
      const end = new Date(updateData.end_date);
      if (end < start) {
        return res.status(400).json({
          success: false,
          message: 'End date must be after or equal to start date'
        });
      }
    }
    
    const cycle = await PeriodTracker.updateCycle(cycleId, userId, updateData);
    
    if (!cycle) {
      return res.status(404).json({
        success: false,
        message: 'Cycle not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Period cycle updated successfully',
      data: cycle
    });
  } catch (error) {
    console.error('Error updating cycle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update cycle',
      error: error.message
    });
  }
});

// Delete a cycle
router.delete('/cycles/:id', async (req, res) => {
  try {
    const userId = req.user.userId;
    const cycleId = req.params.id;
    
    const cycle = await PeriodTracker.deleteCycle(cycleId, userId);
    
    if (!cycle) {
      return res.status(404).json({
        success: false,
        message: 'Cycle not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Period cycle deleted successfully',
      data: cycle
    });
  } catch (error) {
    console.error('Error deleting cycle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete cycle',
      error: error.message
    });
  }
});

// Get cycle statistics
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const stats = await PeriodTracker.getCycleStats(userId);
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
});

// Get prediction for next period
router.get('/prediction', async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const prediction = await PeriodTracker.getPrediction(userId);
    
    if (!prediction) {
      return res.json({
        success: true,
        message: 'Not enough data for prediction. Track at least 2 complete cycles.',
        data: null
      });
    }
    
    res.json({
      success: true,
      data: prediction
    });
  } catch (error) {
    console.error('Error generating prediction:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate prediction',
      error: error.message
    });
  }
});

module.exports = router;
