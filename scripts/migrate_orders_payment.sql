-- Add payment_info and delivery_charges columns to orders table
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS payment_info JSONB,
ADD COLUMN IF NOT EXISTS delivery_charges DECIMAL(10,2) DEFAULT 0;

-- Create index for payment_info queries
CREATE INDEX IF NOT EXISTS idx_orders_payment_info ON orders USING GIN (payment_info);
