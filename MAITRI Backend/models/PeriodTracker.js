const { pool, fallbackQuery } = require('../config/database');

class PeriodTracker {
  // Create a new period cycle entry
  static async createCycle(userId, cycleData) {
    const { start_date, end_date, flow_intensity, notes } = cycleData;
    
    try {
      console.log('📝 PeriodTracker.createCycle called for user:', userId);
      
      // Calculate cycle length if end_date is provided
      let cycle_length = null;
      if (end_date) {
        const start = new Date(start_date);
        const end = new Date(end_date);
        cycle_length = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
      }
      
      const insertQuery = `
        INSERT INTO period_cycles 
        (user_id, start_date, end_date, cycle_length, flow_intensity, notes, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
        RETURNING *;
      `;
      
      const result = await fallbackQuery(insertQuery, [
        userId,
        start_date,
        end_date || null,
        cycle_length,
        flow_intensity || null,
        notes || null
      ]);
      
      console.log('✅ Period cycle created:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in PeriodTracker.createCycle:', error.message);
      throw error;
    }
  }

  // Get all cycles for a user
  static async getUserCycles(userId, limit = 50) {
    try {
      console.log('📋 PeriodTracker.getUserCycles called for user:', userId);
      
      const query = `
        SELECT * FROM period_cycles
        WHERE user_id = $1
        ORDER BY start_date DESC
        LIMIT $2;
      `;
      
      const result = await fallbackQuery(query, [userId, limit]);
      console.log(`✅ Found ${result.rows.length} cycles for user ${userId}`);
      return result.rows;
    } catch (error) {
      console.error('❌ Error in PeriodTracker.getUserCycles:', error.message);
      throw error;
    }
  }

  // Get a specific cycle by ID
  static async getCycleById(cycleId, userId) {
    try {
      const query = `
        SELECT * FROM period_cycles
        WHERE id = $1 AND user_id = $2;
      `;
      
      const result = await fallbackQuery(query, [cycleId, userId]);
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in PeriodTracker.getCycleById:', error.message);
      throw error;
    }
  }

  // Update a cycle
  static async updateCycle(cycleId, userId, updateData) {
    const { start_date, end_date, flow_intensity, notes } = updateData;
    
    try {
      console.log('📝 PeriodTracker.updateCycle called');
      
      // Calculate cycle length if dates are provided
      let cycle_length = null;
      if (start_date && end_date) {
        const start = new Date(start_date);
        const end = new Date(end_date);
        cycle_length = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
      }
      
      const updateQuery = `
        UPDATE period_cycles
        SET 
          start_date = COALESCE($1, start_date),
          end_date = COALESCE($2, end_date),
          cycle_length = COALESCE($3, cycle_length),
          flow_intensity = COALESCE($4, flow_intensity),
          notes = COALESCE($5, notes),
          updated_at = NOW()
        WHERE id = $6 AND user_id = $7
        RETURNING *;
      `;
      
      const result = await fallbackQuery(updateQuery, [
        start_date || null,
        end_date || null,
        cycle_length,
        flow_intensity || null,
        notes || null,
        cycleId,
        userId
      ]);
      
      if (result.rows.length === 0) {
        return null;
      }
      
      console.log('✅ Period cycle updated:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in PeriodTracker.updateCycle:', error.message);
      throw error;
    }
  }

  // Delete a cycle
  static async deleteCycle(cycleId, userId) {
    try {
      console.log('🗑️ PeriodTracker.deleteCycle called');
      
      const deleteQuery = `
        DELETE FROM period_cycles
        WHERE id = $1 AND user_id = $2
        RETURNING *;
      `;
      
      const result = await fallbackQuery(deleteQuery, [cycleId, userId]);
      
      if (result.rows.length === 0) {
        return null;
      }
      
      console.log('✅ Period cycle deleted');
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in PeriodTracker.deleteCycle:', error.message);
      throw error;
    }
  }

  // Get cycle statistics for a user
  static async getCycleStats(userId) {
    try {
      console.log('📊 PeriodTracker.getCycleStats called for user:', userId);
      
      const query = `
        SELECT 
          COUNT(*) as total_cycles,
          AVG(cycle_length) as avg_cycle_length,
          MAX(start_date) as last_period_date
        FROM period_cycles
        WHERE user_id = $1 AND cycle_length IS NOT NULL;
      `;
      
      const result = await fallbackQuery(query, [userId]);
      console.log('✅ Cycle stats retrieved:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error in PeriodTracker.getCycleStats:', error.message);
      throw error;
    }
  }

  // Get prediction for next period (simple calculation)
  static async getPrediction(userId) {
    try {
      console.log('🔮 PeriodTracker.getPrediction called for user:', userId);
      
      // Get last 3 cycles with complete data
      const query = `
        SELECT start_date, end_date, cycle_length
        FROM period_cycles
        WHERE user_id = $1 AND cycle_length IS NOT NULL
        ORDER BY start_date DESC
        LIMIT 3;
      `;
      
      const result = await fallbackQuery(query, [userId]);
      
      if (result.rows.length < 2) {
        console.log('⚠️ Not enough data for prediction (need at least 2 cycles)');
        return null;
      }
      
      // Calculate average cycle length
      const cycles = result.rows;
      const avgCycleLength = Math.round(
        cycles.reduce((sum, cycle) => sum + cycle.cycle_length, 0) / cycles.length
      );
      
      // Get the most recent period start date
      const lastPeriodStart = new Date(cycles[0].start_date);
      
      // Predict next period start
      const predictedStart = new Date(lastPeriodStart);
      predictedStart.setDate(predictedStart.getDate() + avgCycleLength);
      
      // Calculate fertile window (ovulation ~14 days before next period)
      const ovulationDate = new Date(predictedStart);
      ovulationDate.setDate(ovulationDate.getDate() - 14);
      
      const fertileStart = new Date(ovulationDate);
      fertileStart.setDate(fertileStart.getDate() - 5);
      
      const fertileEnd = new Date(ovulationDate);
      fertileEnd.setDate(fertileEnd.getDate() + 1);
      
      const prediction = {
        average_cycle_length: avgCycleLength,
        last_period_start: cycles[0].start_date,
        predicted_next_period: predictedStart.toISOString().split('T')[0],
        ovulation_date: ovulationDate.toISOString().split('T')[0],
        fertile_window_start: fertileStart.toISOString().split('T')[0],
        fertile_window_end: fertileEnd.toISOString().split('T')[0],
        confidence: cycles.length >= 3 ? 'high' : 'medium'
      };
      
      console.log('✅ Prediction generated:', prediction);
      return prediction;
    } catch (error) {
      console.error('❌ Error in PeriodTracker.getPrediction:', error.message);
      throw error;
    }
  }
}

module.exports = PeriodTracker;
