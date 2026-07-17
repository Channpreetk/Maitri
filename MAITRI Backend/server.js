const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { connectionPromise } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://maitri-ruby.vercel.app'
  ],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/chatbot', require('./routes/chatbot'));
app.use('/api/diet-planner', require('./routes/dietPlanner'));
app.use('/api/appointments', require('./routes/appointment'));
app.use('/api/community', require('./routes/community'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/period-tracker', require('./routes/periodTracker'));

// Test route
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'MAITRI Backend Server is running!',
    timestamp: new Date().toISOString()
  });
});

// Root route
app.get('/', (req, res) => {
  res.json({ 
    message: 'Welcome to MAITRI Backend API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        profile: 'GET /api/auth/profile'
      }
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Start server after database connection is established
async function startServer() {
  try {
    // Wait for database connection
    await connectionPromise;
    
    app.listen(PORT, () => {
      console.log(`🚀 MAITRI Backend Server running on http://localhost:${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔐 JWT Secret: ${process.env.JWT_SECRET ? '✅ Configured' : '❌ NOT CONFIGURED'}`);
      console.log(`📡 CORS enabled for: http://localhost:5173, http://127.0.0.1:5173`);
      console.log(`\n📋 Available endpoints:`);
      console.log(`   - POST /api/auth/register`);
      console.log(`   - POST /api/auth/login`);
      console.log(`   - GET  /api/auth/profile`);
      console.log(`   - POST /api/appointments/book`);
      console.log(`   - GET  /api/appointments/my-appointments`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

// Start the server
startServer();

module.exports = app;
