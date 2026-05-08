#!/usr/bin/env node

/**
 * Database setup script
 * Runs all SQL scripts to initialize the database
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const DB_NAME = process.env.DB_NAME || 'ecommerce_db';
const DB_USER = process.env.DB_USER || '';
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || '5432';

function runSQLFile(filePath) {
  const fullPath = path.join(__dirname, filePath);
  
  if (!fs.existsSync(fullPath)) {
    console.error(`❌ File not found: ${fullPath}`);
    process.exit(1);
  }

  console.log(`📄 Running: ${filePath}...`);
  
  try {
    let command;
    if (DB_USER) {
      command = `psql -U ${DB_USER} -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -f "${fullPath}"`;
    } else {
      command = `psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -f "${fullPath}"`;
    }
    
    execSync(command, { stdio: 'inherit' });
    console.log(`✅ Successfully ran: ${filePath}\n`);
  } catch (error) {
    console.error(`❌ Error running ${filePath}:`, error.message);
    process.exit(1);
  }
}

console.log('🚀 Starting database setup...\n');
console.log(`Database: ${DB_NAME}`);
console.log(`Host: ${DB_HOST}:${DB_PORT}`);
if (DB_USER) console.log(`User: ${DB_USER}`);
console.log('');

// Run schema
runSQLFile('init_database.sql');

// Run migration
runSQLFile('migrate_orders_payment.sql');

console.log('✅ Database setup completed successfully!');
console.log('\nYou can now run: npm run dev:all');
