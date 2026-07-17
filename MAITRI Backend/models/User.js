const { fallbackQuery } = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  static async create(userData) {
    const { name, email, password, age } = userData;
    
    try {
      console.log('🔧 User.create called with:', { name, email, age: age || 'not provided' });
      
      // Hash password
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      console.log('✅ Password hashed successfully');
      
      // Insert user into database - use 'USER' role (uppercase) to match existing data
      const insertQuery = `
        INSERT INTO users (full_name, email, password, age, role, is_active, created_at, updated_at, is_google_user)
        VALUES ($1, $2, $3, $4, 'USER', true, NOW(), NOW(), false)
        RETURNING id, full_name as name, email, created_at;
      `;
      
      console.log('📝 Executing query:', insertQuery.replace(/\s+/g, ' ').trim());
      console.log('📝 With parameters:', [name, email, '[HIDDEN]', age || null]);
      
      const result = await fallbackQuery(insertQuery, [name, email, hashedPassword, age || null]);
      console.log('✅ Query result:', result.rows[0]);
      
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in User.create:', error.message);
      throw error;
    }
  }

  // Admin-only function to create admin accounts
  static async createAdmin(userData) {
    const { name, email, password, age } = userData;
    
    try {
      console.log('🔧 User.createAdmin called with:', { name, email, age: age || 'not provided' });
      
      // Hash password
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      console.log('✅ Password hashed successfully');
      
      // Insert admin into database - use 'ADMIN' role (uppercase) to match existing convention
      const insertQuery = `
        INSERT INTO users (full_name, email, password, age, role, is_active, created_at, updated_at, is_google_user)
        VALUES ($1, $2, $3, $4, 'ADMIN', true, NOW(), NOW(), false)
        RETURNING id, full_name as name, email, created_at;
      `;
      
      console.log('📝 Executing admin creation query:', insertQuery.replace(/\s+/g, ' ').trim());
      console.log('📝 With parameters:', [name, email, '[HIDDEN]', age || null]);
      
      const result = await fallbackQuery(insertQuery, [name, email, hashedPassword, age || null]);
      console.log('✅ Admin created:', result.rows[0]);
      
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in User.createAdmin:', error.message);
      throw error;
    }
  }
  
  static async findByEmail(email) {
    try {
      const query = 'SELECT id, full_name as name, email, password, age, role, is_active, is_banned, created_at, updated_at, is_google_user FROM users WHERE email = $1';
      const result = await fallbackQuery(query, [email]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }
  
  static async findById(id) {
    try {
      const query = 'SELECT id, full_name as name, email, age, role, is_active, is_banned, created_at, updated_at, is_google_user FROM users WHERE id = $1';
      const result = await fallbackQuery(query, [id]);
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  }
  
  static async validatePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }
  
  static async updateById(id, updateData) {
    try {
      const { name, age } = updateData;
      
      console.log('🔧 User.updateById called with:', { id, name, age });
      
      // Build dynamic query based on provided fields
      const fields = [];
      const values = [];
      let paramCount = 1;
      
      if (name !== undefined) {
        fields.push(`full_name = $${paramCount}`);
        values.push(name);
        paramCount++;
      }
      
      if (age !== undefined) {
        fields.push(`age = $${paramCount}`);
        values.push(age);
        paramCount++;
      }
      
      if (fields.length === 0) {
        throw new Error('No fields to update');
      }
      
      // Add updated_at timestamp
      fields.push(`updated_at = NOW()`);
      
      // Add user id as last parameter
      values.push(id);
      
      const updateQuery = `
        UPDATE users 
        SET ${fields.join(', ')}
        WHERE id = $${paramCount}
        RETURNING id, full_name as name, email, age, updated_at;
      `;
      
      console.log('📝 Executing update query:', updateQuery.replace(/\s+/g, ' ').trim());
      console.log('📝 With parameters:', values);
      
      const result = await fallbackQuery(updateQuery, values);
      
      if (result.rows.length === 0) {
        throw new Error('User not found');
      }
      
      console.log('✅ User updated successfully:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in User.updateById:', error.message);
      throw error;
    }
  }
}

module.exports = User;
