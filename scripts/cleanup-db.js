#!/usr/bin/env node

/**
 * Database cleanup script
 * Drops all tables to start fresh
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const DB_NAME = process.env.DB_NAME || 'ecommerce_db';
const DB_USER = process.env.DB_USER || '';
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || '5432';

const TABLES = [
  'chat_messages',
  'receipts',
  'orders',
  'cart_items',
  'products',
  'seller_profiles',
  'users',
  'admin_logs'
];

function runSQL(sql) {
  console.log(`📄 Running SQL...`);
  
  try {
    let command;
    if (DB_USER) {
      command = `psql -U ${DB_USER} -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -c "${sql}"`;
    } else {
      command = `psql -h ${DB_HOST} -p ${DB_PORT} -d ${DB_NAME} -c "${sql}"`;
    }
    
    execSync(command, { stdio: 'inherit' });
    console.log(`✅ Successfully executed SQL\n`);
  } catch (error) {
    console.error(`❌ Error:`, error.message);
    // Continue anyway
  }
}

console.log('🧹 Starting database cleanup...\n');
console.log(`Database: ${DB_NAME}`);
console.log(`Host: ${DB_HOST}:${DB_PORT}`);
if (DB_USER) console.log(`User: ${DB_USER}`);
console.log('');

// Drop all tables in reverse order (to handle foreign keys)
const dropSQL = `DROP TABLE IF EXISTS ${TABLES.join(', ')} CASCADE;`;
runSQL(dropSQL);

console.log('✅ Database cleanup completed!');
console.log('\nYou can now run: npm run setup-database');
