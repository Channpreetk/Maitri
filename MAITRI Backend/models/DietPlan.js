const { pool } = require('../config/database');

class DietPlan {
  // Cache the schema to avoid repeated queries
  static schemaCache = null;

  // Detect what columns exist in the diet_plans table
  static async detectSchema() {
    if (this.schemaCache) {
      return this.schemaCache;
    }

    try {
      const result = await pool.query(`
        SELECT column_name, is_nullable, data_type
        FROM information_schema.columns
        WHERE table_name = 'diet_plans'
        ORDER BY ordinal_position
      `);
      
      this.schemaCache = {
        columns: result.rows.map(row => row.column_name),
        nullable: result.rows
          .filter(row => row.is_nullable === 'NO')
          .map(row => row.column_name)
      };
      
      console.log('📊 Detected diet_plans schema:', this.schemaCache);
      return this.schemaCache;
    } catch (error) {
      console.error('❌ Error detecting schema:', error);
      // Fallback to basic schema
      return {
        columns: ['id', 'user_id', 'plan_data', 'created_at', 'updated_at'],
        nullable: ['user_id', 'created_at', 'updated_at']
      };
    }
  }

  // Save or update a diet plan for a user
  static async saveOrUpdate(userId, dietPlanData) {
    try {
      console.log('📝 DietPlan.saveOrUpdate called');
      console.log('User ID:', userId);
      
      // Detect schema first
      const schema = await this.detectSchema();
      
      // Prepare safe data with all possible fields
      const safeData = {
        user_name: String(dietPlanData.userName || dietPlanData.user_name || 'User').trim(),
        age: Math.max(1, parseInt(dietPlanData.age) || 25),
        weight: Math.max(1.0, parseFloat(dietPlanData.weight) || 70.0),
        height: Math.max(1.0, parseFloat(dietPlanData.height) || 170.0),
        activity_level: String(dietPlanData.activityLevel || dietPlanData.activity_level || 'moderate').trim(),
        symptoms: JSON.stringify(Array.isArray(dietPlanData.symptoms) ? dietPlanData.symptoms : []),
        health_goals: JSON.stringify(Array.isArray(dietPlanData.healthGoals) ? dietPlanData.healthGoals : []),
        allergies: String(dietPlanData.allergies || '').trim(),
        dietary_preferences: String(dietPlanData.dietaryPreferences || '').trim(),
        calories_per_day: Math.max(1, parseInt(dietPlanData.dailyCalories) || 2000),
        plan_content: JSON.stringify({
          dailyCalories: Math.max(1, parseInt(dietPlanData.dailyCalories) || 2000),
          mealPlan: (dietPlanData.mealPlan && typeof dietPlanData.mealPlan === 'object') ? dietPlanData.mealPlan : {},
          supplements: Array.isArray(dietPlanData.supplements) ? dietPlanData.supplements : [],
          recommendations: Array.isArray(dietPlanData.recommendations) ? dietPlanData.recommendations : []
        }),
        plan_data: JSON.stringify({
          ...dietPlanData,
          savedAt: new Date().toISOString()
        })
      };
      
      console.log('✅ Safe data prepared');

      // Check if user already has a diet plan
      const checkResult = await pool.query(
        'SELECT id FROM diet_plans WHERE user_id = $1',
        [userId]
      );

      let result;
      if (checkResult.rows.length > 0) {
        // UPDATE existing plan
        console.log('Updating existing plan...');
        
        // Build UPDATE query dynamically based on schema
        const updateFields = [];
        const updateValues = [];
        let paramIndex = 1;
        
        Object.keys(safeData).forEach(key => {
          if (schema.columns.includes(key)) {
            updateFields.push(`${key} = $${paramIndex}`);
            updateValues.push(safeData[key]);
            paramIndex++;
          }
        });
        
        if (schema.columns.includes('updated_at')) {
          updateFields.push('updated_at = CURRENT_TIMESTAMP');
        }
        
        updateValues.push(userId); // WHERE clause parameter
        
        const updateQuery = `
          UPDATE diet_plans 
          SET ${updateFields.join(', ')}
          WHERE user_id = $${paramIndex}
          RETURNING *
        `;
        
        result = await pool.query(updateQuery, updateValues);
        console.log('✅ Plan updated successfully');
        
      } else {
        // INSERT new plan
        console.log('Inserting new plan...');
        
        // Build INSERT query dynamically based on schema
        const insertFields = ['user_id'];
        const insertValues = [userId];
        const placeholders = ['$1'];
        let paramIndex = 2;
        
        Object.keys(safeData).forEach(key => {
          if (schema.columns.includes(key)) {
            insertFields.push(key);
            insertValues.push(safeData[key]);
            placeholders.push(`$${paramIndex}`);
            paramIndex++;
          }
        });
        
        // Add timestamps if they exist in schema
        if (schema.columns.includes('created_at')) {
          insertFields.push('created_at');
          placeholders.push('CURRENT_TIMESTAMP');
        }
        if (schema.columns.includes('updated_at')) {
          insertFields.push('updated_at');
          placeholders.push('CURRENT_TIMESTAMP');
        }
        
        const insertQuery = `
          INSERT INTO diet_plans (${insertFields.join(', ')})
          VALUES (${placeholders.join(', ')})
          RETURNING *
        `;
        
        result = await pool.query(insertQuery, insertValues);
        console.log('✅ Plan inserted successfully');
      }

      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in saveOrUpdate:', error);
      console.error('Error details:', error.message);
      console.error('Error stack:', error.stack);
      throw error;
    }
  }

  // Get the latest diet plan for a user
  static async getByUserId(userId) {
    try {
      const result = await pool.query(
        `SELECT * FROM diet_plans 
         WHERE user_id = $1 
         ORDER BY updated_at DESC, created_at DESC
         LIMIT 1`,
        [userId]
      );

      if (result.rows.length > 0) {
        const plan = result.rows[0];
        
        // Return the raw plan with all database columns
        // The frontend will handle the transformation
        return {
          id: plan.id,
          user_id: plan.user_id,
          age: plan.age,
          weight: plan.weight,
          height: plan.height,
          activity_level: plan.activity_level,
          symptoms: plan.symptoms,
          health_goals: plan.health_goals,
          allergies: plan.allergies,
          dietary_preferences: plan.dietary_preferences,
          calories_per_day: plan.calories_per_day,
          plan_content: plan.plan_content,
          plan_data: plan.plan_data,
          created_at: plan.created_at,
          updated_at: plan.updated_at
        };
      }

      return null;
    } catch (error) {
      console.error('Error fetching diet plan:', error);
      throw error;
    }
  }

  // Delete diet plan
  static async delete(userId) {
    try {
      const result = await pool.query(
        'DELETE FROM diet_plans WHERE user_id = $1 RETURNING *',
        [userId]
      );
      return result.rows[0];
    } catch (error) {
      console.error('Error deleting diet plan:', error);
      throw error;
    }
  }
}

module.exports = DietPlan;
