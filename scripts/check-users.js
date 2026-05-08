#!/usr/bin/env node

/**
 * Check if users exist in database
 */

const { execSync } = require('child_process');

const DB_NAME = process.env.DB_NAME || 'ecommerce_db';
const DB_USER = process.env.DB_USER || '';
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || '5432';

try {
  let command;
  if (DB_USER) {
    command = `psql -U ${DB_USER} -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -c "SELECT email, role, full_name FROM users;"`;
  } else {
    command = `psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -c "SELECT email, role, full_name FROM users;"`;
  }
  
  console.log('📋 Checking users in database...\n');
  execSync(command, { stdio: 'inherit' });
  
  console.log('\n💡 If no users found, run: npm run seed-admin');
} catch (error) {
  console.error('❌ Error:', error.message);
  console.log('\n💡 Make sure database is set up: npm run setup-database');
}
