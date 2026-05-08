#!/usr/bin/env node

/**
 * Seed admin user script
 * Creates a default admin account
 */

const { execSync } = require('child_process');
const bcrypt = require('bcryptjs');

const DB_NAME = process.env.DB_NAME || 'ecommerce_db';
const DB_USER = process.env.DB_USER || '';
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || '5432';

// Default admin credentials
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@example.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Admin User';

async function seedAdmin() {
  console.log('🔐 Seeding admin user...\n');
  
  // Hash password
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  
  // Escape single quotes in values
  const escapedEmail = ADMIN_EMAIL.replace(/'/g, "''");
  const escapedName = ADMIN_NAME.replace(/'/g, "''");
  const escapedHash = passwordHash.replace(/'/g, "''");
  
  // Create SQL file content
  const sql = `
INSERT INTO users (email, password_hash, full_name, role, is_active)
VALUES ('${escapedEmail}', '${escapedHash}', '${escapedName}', 'admin', true)
ON CONFLICT (email) DO UPDATE SET
  password_hash = EXCLUDED.password_hash,
  full_name = EXCLUDED.full_name,
  role = 'admin',
  is_active = true;
`;
  
  const fs = require('fs');
  const path = require('path');
  const tempFile = path.join(__dirname, 'temp-admin-seed.sql');
  
  try {
    // Write SQL to temp file
    fs.writeFileSync(tempFile, sql);
    
    // Execute SQL file
    let command;
    if (DB_USER) {
      command = `psql -U ${DB_USER} -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -f "${tempFile}"`;
    } else {
      command = `psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -f "${tempFile}"`;
    }
    
    execSync(command, { stdio: 'inherit' });
    
    // Clean up temp file
    fs.unlinkSync(tempFile);
    
    console.log('\n✅ Admin user created successfully!');
    console.log(`\n📧 Email: ${ADMIN_EMAIL}`);
    console.log(`🔑 Password: ${ADMIN_PASSWORD}`);
    console.log('\n⚠️  Please change the password after first login!');
  } catch (error) {
    // Clean up temp file on error
    if (fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
    console.error('❌ Error creating admin user:', error.message);
    process.exit(1);
  }
}

seedAdmin();
