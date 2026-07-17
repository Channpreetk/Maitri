-- Migration: Create period_cycles table
-- Description: Stores menstrual cycle tracking data for users
-- Created: 2025-12-07

-- Create period_cycles table
CREATE TABLE IF NOT EXISTS period_cycles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE,
    cycle_length INTEGER,
    flow_intensity VARCHAR(20) CHECK (flow_intensity IN ('Light', 'Medium', 'Heavy')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_period_cycles_user_id ON period_cycles(user_id);
CREATE INDEX IF NOT EXISTS idx_period_cycles_start_date ON period_cycles(start_date DESC);
CREATE INDEX IF NOT EXISTS idx_period_cycles_user_start ON period_cycles(user_id, start_date DESC);

-- Add comment to table
COMMENT ON TABLE period_cycles IS 'Stores menstrual cycle tracking data including period dates, flow intensity, and cycle length';

-- Add comments to columns
COMMENT ON COLUMN period_cycles.id IS 'Primary key';
COMMENT ON COLUMN period_cycles.user_id IS 'Reference to users table';
COMMENT ON COLUMN period_cycles.start_date IS 'First day of period';
COMMENT ON COLUMN period_cycles.end_date IS 'Last day of period (optional)';
COMMENT ON COLUMN period_cycles.cycle_length IS 'Duration of period in days (calculated from start_date to end_date)';
COMMENT ON COLUMN period_cycles.flow_intensity IS 'Flow intensity: Light, Medium, or Heavy';
COMMENT ON COLUMN period_cycles.notes IS 'Additional notes or symptoms';
COMMENT ON COLUMN period_cycles.created_at IS 'Timestamp when record was created';
COMMENT ON COLUMN period_cycles.updated_at IS 'Timestamp when record was last updated';

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_period_cycles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_period_cycles_updated_at
    BEFORE UPDATE ON period_cycles
    FOR EACH ROW
    EXECUTE FUNCTION update_period_cycles_updated_at();

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Successfully created period_cycles table with indexes and triggers';
END $$;
