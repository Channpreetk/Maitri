const { Pool } = require('pg');
require('dotenv').config();

// In-memory storage as fallback
let inMemoryUsers = [];

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: {
    rejectUnauthorized: false,
  },
});

let dbConnected = false;

// Test the connection with promise-based approach
const testConnection = async () => {
  try {
    const client = await pool.connect();
    console.log('✅ Connected to PostgreSQL database');
    dbConnected = true;
    client.release();
    return true;
  } catch (err) {
    console.error('❌ Error connecting to PostgreSQL database:', err.message);
    console.log('⚠️  Falling back to in-memory storage for development');
    dbConnected = false;
    return false;
  }
};

// Initialize connection and export promise
const connectionPromise = testConnection().then(() => {
  if (dbConnected) {
    createTables();
  }
});

// Create all required tables
const createTables = async () => {
  if (!dbConnected) return;
  
  try {
    // Create users table with proper role constraint (uppercase to match existing data)
    const createUsersTable = `
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        full_name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        age INTEGER,
        role VARCHAR(20) DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_google_user BOOLEAN DEFAULT false
      );
    `;
    
    await pool.query(createUsersTable);
    console.log('✅ Users table ready');

    // Note: Bookings table is created by Appointment model, not here

    // Create communities table
    const createCommunitiesTable = `
      CREATE TABLE IF NOT EXISTS communities (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    
    await pool.query(createCommunitiesTable);
    console.log('✅ Communities table ready');

    // Create community posts table
    const createCommunityPostsTable = `
      CREATE TABLE IF NOT EXISTS community_posts (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        community_id INTEGER REFERENCES communities(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    
    await pool.query(createCommunityPostsTable);
    
    // Add missing columns for community posts
    const addCommunityPostColumns = `
      ALTER TABLE community_posts 
      ADD COLUMN IF NOT EXISTS category VARCHAR(100),
      ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]'::jsonb;
    `;
    
    try {
      await pool.query(addCommunityPostColumns);
      console.log('✅ Community posts table ready with all columns');
    } catch (err) {
      console.log('⚠️  Some community post columns may already exist:', err.message);
    }

    // Create community_likes table
    const createCommunityLikesTable = `
      CREATE TABLE IF NOT EXISTS community_likes (
        id SERIAL PRIMARY KEY,
        community_id INTEGER,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        post_id INTEGER REFERENCES community_posts(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await pool.query(createCommunityLikesTable);
    console.log('✅ Community likes table ready');

    // Create community_comments table
    const createCommunityCommentsTable = `
      CREATE TABLE IF NOT EXISTS community_comments (
        id SERIAL PRIMARY KEY,
        post_id INTEGER REFERENCES community_posts(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await pool.query(createCommunityCommentsTable);
    console.log('✅ Community comments table ready');

    // Create diet plans table or modify existing one
    // First, create basic table if it doesn't exist
    const createDietPlansTable = `
      CREATE TABLE IF NOT EXISTS diet_plans (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    
    await pool.query(createDietPlansTable);
    console.log('✅ Diet plans table created/verified');

    // Add all possible columns that might be missing
    const addDietPlanColumns = `
      ALTER TABLE diet_plans 
      ADD COLUMN IF NOT EXISTS plan_data JSONB,
      ADD COLUMN IF NOT EXISTS age INTEGER,
      ADD COLUMN IF NOT EXISTS weight DECIMAL,
      ADD COLUMN IF NOT EXISTS height DECIMAL,
      ADD COLUMN IF NOT EXISTS activity_level VARCHAR(50),
      ADD COLUMN IF NOT EXISTS symptoms TEXT,
      ADD COLUMN IF NOT EXISTS health_goals TEXT,
      ADD COLUMN IF NOT EXISTS allergies TEXT,
      ADD COLUMN IF NOT EXISTS dietary_preferences VARCHAR(100),
      ADD COLUMN IF NOT EXISTS calories_per_day INTEGER,
      ADD COLUMN IF NOT EXISTS plan_content JSONB,
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
    `;
    
    try {
      await pool.query(addDietPlanColumns);
      console.log('✅ Diet plan columns added/verified');
    } catch (err) {
      console.log('Note: Diet plan column modification:', err.message);
    }

    // Add missing columns to existing users table if they don't exist
    const addMissingColumns = `
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS is_google_user BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
      ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user',
      ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT false;
    `;
    
    await pool.query(addMissingColumns);
    console.log('✅ Users table updated with missing columns');

  } catch (err) {
    console.error('Error creating tables:', err.message);
    dbConnected = false;
  }
};

// No longer call createTables() here since it's now called after connection
// createTables();

// Query function that properly handles database vs in-memory storage
const fallbackQuery = async (query, params = []) => {
  if (dbConnected) {
    try {
      console.log('🔄 Executing query on PostgreSQL database:', query.replace(/\s+/g, ' ').trim());
      const result = await pool.query(query, params);
      console.log('✅ PostgreSQL query successful, rows affected:', result.rows.length);
      return result;
    } catch (err) {
      console.error('❌ PostgreSQL query failed:', err.message);
      console.log('⚠️  Falling back to in-memory storage for this operation');
      // Don't set dbConnected = false here, just fall through to in-memory for this specific query
    }
  }
  
  console.log('⚠️  Using in-memory storage');
  
  // In-memory implementation
  if (query.includes('INSERT INTO users')) {
    const [name, email, password, age] = params;
    const newUser = {
      id: inMemoryUsers.length + 1,
      name,
      email,
      password,
      age: age || null,
      created_at: new Date(),
      updated_at: new Date(),
      is_google_user: false
    };
    
    // Check if email already exists
    if (inMemoryUsers.find(user => user.email === email)) {
      throw new Error('User with this email already exists');
    }
    
    inMemoryUsers.push(newUser);
    console.log('📝 User saved to in-memory storage:', { id: newUser.id, name: newUser.name, email: newUser.email });
    return { rows: [newUser] };
  } else if (query.includes('UPDATE users')) {
    // Handle UPDATE queries for profile updates
    const userId = params[params.length - 1]; // Last parameter is always the user ID
    const userIndex = inMemoryUsers.findIndex(user => user.id === parseInt(userId));
    
    if (userIndex === -1) {
      throw new Error('User not found');
    }
    
    const user = { ...inMemoryUsers[userIndex] };
    
    // Parse the query to extract field updates
    if (query.includes('full_name') && params.length >= 1) {
      user.name = params[0];
    }
    if (query.includes('age') && params.length >= 2) {
      user.age = params[1];
    }
    
    user.updated_at = new Date();
    inMemoryUsers[userIndex] = user;
    
    console.log('📝 User updated in in-memory storage:', { id: user.id, name: user.name, email: user.email, age: user.age });
    return { rows: [user] };
  } else if (query.includes('SELECT') && query.includes('email')) {
    const email = params[0];
    const user = inMemoryUsers.find(user => user.email === email);
    return { rows: user ? [user] : [] };
  } else if (query.includes('SELECT') && query.includes('id')) {
    const id = params[0];
    const user = inMemoryUsers.find(user => user.id === parseInt(id));
    return { rows: user ? [user] : [] };
  }
  
  return { rows: [] };
};

module.exports = { pool, fallbackQuery, isConnected: () => dbConnected, connectionPromise };
