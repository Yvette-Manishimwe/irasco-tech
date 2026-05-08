-- Seed admin user
-- Default password: admin123 (change this in production!)
-- Password hash for "admin123" using bcrypt

-- Insert admin user
INSERT INTO users (id, email, password_hash, full_name, role, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'admin@example.com',
  '$2a$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq',
  'Admin User',
  'admin',
  true
)
ON CONFLICT (email) DO NOTHING;

-- Note: The password hash above is a placeholder
-- In production, generate a proper bcrypt hash for your admin password
