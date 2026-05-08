# Fresh Start - Complete Setup Guide

## Step 1: Clean Up Existing Database (if needed)

If you have tables that were created incorrectly, clean them up:

```bash
npm run cleanup-database
```

Or do it all at once (cleanup + setup):

```bash
npm run reset-database
```

## Step 2: Make Sure Database Exists

In pgAdmin:
1. Check if `ecommerce_db` exists
2. If not, create it: Right-click "Databases" → Create → Database → Name: `ecommerce_db`

Or via command line:
```bash
createdb ecommerce_db
```

## Step 3: Setup Database Tables

Run this command to create all tables:

```bash
npm run setup-database
```

This will:
- ✅ Create all tables (users, products, orders, etc.)
- ✅ Create indexes
- ✅ Add payment_info columns

## Step 4: Verify Setup

In pgAdmin, check:
1. Expand `ecommerce_db` → Schemas → public → Tables
2. You should see:
   - users
   - seller_profiles
   - products
   - cart_items
   - orders
   - chat_messages
   - receipts
   - admin_logs

## Step 5: Start Backend

```bash
npm run dev:all
```

This starts:
- Next.js on http://localhost:3000
- WebSocket server on ws://localhost:3001

---

## Complete Command Sequence

```bash
# 1. Clean up (if needed)
npm run cleanup-database

# 2. Setup database
npm run setup-database

# 3. Start backend
npm run dev:all
```

Or use the reset command:

```bash
# Clean and setup in one command
npm run reset-database

# Then start backend
npm run dev:all
```

---

## Troubleshooting

**If cleanup fails:**
- Tables might not exist (that's okay, just continue)
- Or run manually in pgAdmin Query Tool:
  ```sql
  DROP TABLE IF EXISTS 
    chat_messages, receipts, orders, cart_items, 
    products, seller_profiles, users, admin_logs 
  CASCADE;
  ```

**If setup fails:**
- Check database exists: `psql -l | grep ecommerce_db`
- Check PostgreSQL is running
- Check `.env.local` has correct DATABASE_URL
