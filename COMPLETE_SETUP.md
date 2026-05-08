# Complete Setup Guide

## Step 1: Database Setup

```bash
# Create database (if not exists)
createdb ecommerce_db

# Setup all tables
npm run setup-database

# Create admin account
npm run seed-admin
```

## Step 2: Admin Account

**Default Admin Credentials:**
- Email: `admin@example.com`
- Password: `admin123`

⚠️ **Change password after first login!**

## Step 3: Start Backend

```bash
npm run dev:all
```

## Step 4: Login as Admin

1. Go to http://localhost:3000
2. Login with admin credentials
3. Go to Admin Dashboard
4. Click "Create Seller" tab
5. Create seller accounts

## Important Notes

✅ **Buyers** can register themselves (public registration)
❌ **Sellers** must be created by admin (no public registration)
🔐 **Admins** are created via seed script only

## All Available Commands

```bash
# Database
npm run cleanup-database    # Drop all tables
npm run setup-database      # Create all tables
npm run seed-admin          # Create admin account
npm run reset-database      # Clean + Setup
npm run full-setup          # Setup + Seed admin

# Development
npm run dev                 # Next.js only
npm run dev:ws              # WebSocket only
npm run dev:all             # Both servers
```

## Quick Start (All-in-One)

```bash
# 1. Setup database
npm run full-setup

# 2. Start backend
npm run dev:all

# 3. Login as admin
# Email: admin@example.com
# Password: admin123

# 4. Create seller accounts from Admin Dashboard
```
