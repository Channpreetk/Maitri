const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { verifyToken } = require('../middleware/auth');
const { pool } = require('../config/database');

// Admin credentials (hardcoded for security)
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@maitri.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin@maitri.com';

// Admin login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('🔐 Admin login attempt:', email);

    // Check credentials
    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      console.log('❌ Invalid admin credentials');
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    // Create JWT token with admin role
    const token = jwt.sign(
      { 
        email: ADMIN_EMAIL,
        role: 'admin'
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log('✅ Admin login successful');

    res.json({
      success: true,
      token,
      admin: {
        email: ADMIN_EMAIL,
        role: 'admin'
      }
    });
  } catch (error) {
    console.error('❌ Admin login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// Middleware to verify admin
const verifyAdmin = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check for both 'admin' and 'ADMIN' roles
    const userRole = decoded.role?.toUpperCase();
    if (userRole !== 'ADMIN') {
      console.log('❌ Access denied. Role:', decoded.role, 'Expected: ADMIN');
      return res.status(403).json({ message: 'Access denied. Admin only.' });
    }

    req.admin = decoded;
    next();
  } catch (error) {
    console.error('Admin verification error:', error);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// Get dashboard stats
router.get('/stats', verifyAdmin, async (req, res) => {
  try {
    console.log('📊 Fetching admin stats...');

    // Get total users
    const usersResult = await pool.query('SELECT COUNT(*) as count FROM users');
    const totalUsers = parseInt(usersResult.rows[0].count);

    // Get users registered today
    const todayUsersResult = await pool.query(
      `SELECT COUNT(*) as count FROM users WHERE DATE(created_at) = CURRENT_DATE`
    );
    const usersToday = parseInt(todayUsersResult.rows[0].count);

    // Get total appointments
    const appointmentsResult = await pool.query('SELECT COUNT(*) as count FROM bookings');
    const totalAppointments = parseInt(appointmentsResult.rows[0].count);

    // Get appointments today
    const todayAppointmentsResult = await pool.query(
      `SELECT COUNT(*) as count FROM bookings WHERE DATE(created_at) = CURRENT_DATE`
    );
    const appointmentsToday = parseInt(todayAppointmentsResult.rows[0].count);

    // Get total diet plans
    const dietPlansResult = await pool.query('SELECT COUNT(*) as count FROM diet_plans');
    const totalDietPlans = parseInt(dietPlansResult.rows[0].count);

    // Get total community posts
    const postsResult = await pool.query('SELECT COUNT(*) as count FROM community_posts');
    const totalPosts = parseInt(postsResult.rows[0].count);

    // Get appointment status breakdown
    const statusResult = await pool.query(`
      SELECT 
        status,
        COUNT(*) as count
      FROM bookings
      GROUP BY status
    `);

    const appointmentStats = {
      pending: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0
    };

    statusResult.rows.forEach(row => {
      const status = row.status.toLowerCase();
      if (appointmentStats.hasOwnProperty(status)) {
        appointmentStats[status] = parseInt(row.count);
      }
    });

    // Get recent users
    const recentUsersResult = await pool.query(`
      SELECT id, full_name, email, created_at
      FROM users
      ORDER BY created_at DESC
      LIMIT 10
    `);

    console.log('✅ Stats fetched successfully');

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalAppointments,
        totalDietPlans,
        totalPosts,
        usersToday,
        appointmentsToday
      },
      appointmentStats,
      recentUsers: recentUsersResult.rows
    });
  } catch (error) {
    console.error('❌ Error fetching stats:', error);
    res.status(500).json({ message: 'Error fetching dashboard stats' });
  }
});

// Get all users with pagination
router.get('/users', verifyAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT id, full_name, email, age, created_at, is_banned
      FROM users
    `;
    let countQuery = 'SELECT COUNT(*) as count FROM users';
    const params = [];

    if (search) {
      query += ` WHERE full_name ILIKE $1 OR email ILIKE $1`;
      countQuery += ` WHERE full_name ILIKE $1 OR email ILIKE $1`;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    console.log('👥 Fetching users with query:', req.query);
    console.log('📝 SQL Query:', query);
    console.log('📝 Params:', params);

    const usersResult = await pool.query(query, params);
    const countResult = await pool.query(countQuery, search ? [`%${search}%`] : []);

    console.log(`✅ Found ${usersResult.rows.length} users out of ${countResult.rows[0].count} total`);

    res.json({
      success: true,
      users: usersResult.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
    });
  } catch (error) {
    console.error('❌ Error fetching users:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Error fetching users', error: error.message });
  }
});

// Ban/Unban user
router.patch('/users/:userId/ban', verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { banned } = req.body;

    // Check if is_banned column exists, if not add it
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT false
    `);

    await pool.query(
      'UPDATE users SET is_banned = $1 WHERE id = $2',
      [banned, userId]
    );

    console.log(`✅ User ${userId} ${banned ? 'banned' : 'unbanned'}`);

    res.json({
      success: true,
      message: `User ${banned ? 'banned' : 'unbanned'} successfully`
    });
  } catch (error) {
    console.error('❌ Error updating user ban status:', error);
    res.status(500).json({ message: 'Error updating user status' });
  }
});

// Get all appointments with filters
router.get('/appointments', verifyAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, status = '', search = '' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        b.*,
        u.full_name as patient_name,
        u.email as patient_email
      FROM bookings b
      LEFT JOIN users u ON b.patient_id = u.id
      WHERE 1=1
    `;
    let countQuery = 'SELECT COUNT(*) as count FROM bookings WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (status) {
      query += ` AND b.status = $${paramIndex}`;
      countQuery += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (search) {
      query += ` AND (u.full_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex})`;
      countQuery += ` AND EXISTS (SELECT 1 FROM users WHERE id = patient_id AND (full_name ILIKE $${paramIndex} OR email ILIKE $${paramIndex}))`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    query += ` ORDER BY b.booking_date DESC, b.booking_time DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const appointmentsResult = await pool.query(query, params);
    const countParams = params.slice(0, paramIndex - 1);
    const countResult = await pool.query(countQuery, countParams);

    res.json({
      success: true,
      appointments: appointmentsResult.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
    });
  } catch (error) {
    console.error('❌ Error fetching appointments:', error);
    res.status(500).json({ message: 'Error fetching appointments' });
  }
});

// Update appointment status
router.patch('/appointments/:appointmentId/status', verifyAdmin, async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'scheduled', 'confirmed', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    await pool.query(
      'UPDATE bookings SET status = $1 WHERE id = $2',
      [status, appointmentId]
    );

    console.log(`✅ Appointment ${appointmentId} status updated to ${status}`);

    res.json({
      success: true,
      message: 'Appointment status updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating appointment status:', error);
    res.status(500).json({ message: 'Error updating appointment status' });
  }
});

// Get all community posts with filters
router.get('/community/posts', verifyAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', category = '' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        cp.*,
        u.full_name as author_name,
        u.email as author_email,
        (SELECT COUNT(*) FROM community_likes WHERE post_id = cp.id) as likes_count,
        (SELECT COUNT(*) FROM community_comments WHERE post_id = cp.id) as comments_count
      FROM community_posts cp
      LEFT JOIN users u ON cp.user_id = u.id
      WHERE 1=1
    `;
    let countQuery = 'SELECT COUNT(*) as count FROM community_posts cp LEFT JOIN users u ON cp.user_id = u.id WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (cp.title ILIKE $${paramIndex} OR cp.content ILIKE $${paramIndex} OR u.full_name ILIKE $${paramIndex})`;
      countQuery += ` AND (cp.title ILIKE $${paramIndex} OR cp.content ILIKE $${paramIndex} OR u.full_name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (category) {
      query += ` AND cp.category = $${paramIndex}`;
      countQuery += ` AND cp.category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    query += ` ORDER BY cp.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const postsResult = await pool.query(query, params);
    const countParams = params.slice(0, paramIndex - 1);
    const countResult = await pool.query(countQuery, countParams);

    res.json({
      success: true,
      posts: postsResult.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
    });
  } catch (error) {
    console.error('❌ Error fetching community posts:', error);
    res.status(500).json({ message: 'Error fetching community posts' });
  }
});

// Delete a community post
router.delete('/community/posts/:postId', verifyAdmin, async (req, res) => {
  try {
    const { postId } = req.params;

    await pool.query('DELETE FROM community_posts WHERE id = $1', [postId]);

    console.log(`✅ Post ${postId} deleted by admin`);

    res.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting post:', error);
    res.status(500).json({ message: 'Error deleting post' });
  }
});

module.exports = router;
