# Setting Up Database Using pgAdmin UI

## Step 1: Connect to PostgreSQL Server

1. Open pgAdmin
2. Connect to your PostgreSQL server (usually "PostgreSQL 14" or similar)
3. Expand the server to see databases

## Step 2: Create Database (if not exists)

1. Right-click on "Databases"
2. Select "Create" → "Database..."
3. Enter database name: `ecommerce_db`
4. Click "Save"

## Step 3: Run Schema Script

1. Right-click on `ecommerce_db` database
2. Select "Query Tool" (or click the SQL icon)
3. Open the file: `scripts/init_database.sql`
   - Click "Open File" button (folder icon) in Query Tool
   - Navigate to: `/Users/yvette/Downloads/e-commerce-platform/scripts/init_database.sql`
4. Click "Execute" (▶️) or press F5
5. Wait for "Query returned successfully" message

## Step 4: Run Migration Script

1. In the same Query Tool (or open new one)
2. Open the file: `scripts/migrate_orders_payment.sql`
3. Click "Execute" (▶️) or press F5
4. Wait for "Query returned successfully" message

## Step 5: Verify Tables Created

1. Expand `ecommerce_db` database
2. Expand "Schemas" → "public" → "Tables"
3. You should see these tables:
   - ✅ users
   - ✅ seller_profiles
   - ✅ products
   - ✅ cart_items
   - ✅ orders
   - ✅ chat_messages
   - ✅ receipts
   - ✅ admin_logs

## Troubleshooting

**If you get "relation already exists" error:**
- Some tables might already exist
- You can either:
  1. Drop existing tables first (see below)
  2. Or modify the SQL to use `CREATE TABLE IF NOT EXISTS`

**To drop all tables and start fresh:**
Run this in Query Tool:
```sql
DROP TABLE IF EXISTS 
  chat_messages, 
  receipts, 
  orders, 
  cart_items, 
  products, 
  seller_profiles, 
  users,
  admin_logs
CASCADE;
```

Then run the schema scripts again.

## Quick Copy-Paste Method

Instead of opening files, you can:

1. Open Query Tool
2. Copy the entire content of `scripts/init_database.sql`
3. Paste into Query Tool
4. Execute (F5)
5. Repeat for `scripts/migrate_orders_payment.sql`
