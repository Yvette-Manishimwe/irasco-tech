# Quick Start Commands

## Step 1: Create Database

```bash
# Create PostgreSQL database
createdb ecommerce_db
```

**Or if you need to specify user:**
```bash
createdb -U your_username ecommerce_db
```

## Step 2: Run Database Schema

```bash
# Run the initial schema
psql ecommerce_db < scripts/init_database.sql

# Run the migration for payment info
psql ecommerce_db < scripts/migrate_orders_payment.sql
```

**Or if you need to specify user:**
```bash
psql -U your_username ecommerce_db < scripts/init_database.sql
psql -U your_username ecommerce_db < scripts/migrate_orders_payment.sql
```

## Step 3: Update .env.local

Make sure your `.env.local` file has the correct database credentials:

```env
DATABASE_URL=postgresql://your_username:your_password@localhost:5432/ecommerce_db
JWT_SECRET=your-secret-key-change-this
NEXT_PUBLIC_WS_URL=ws://localhost:4000
WS_PORT=4000
```

## Step 4: Install Dependencies (if not done)

```bash
npm install
```

## Step 5: Run Backend (Both Next.js and WebSocket Server)

```bash
npm run dev:all
```

This will start:
- Next.js server on http://localhost:3000
- WebSocket server on ws://localhost:4000

## Alternative: Run Separately

If you want to run them in separate terminals:

**Terminal 1 (Next.js):**
```bash
npm run dev
```

**Terminal 2 (WebSocket Server):**
```bash
npm run dev:ws
```

## Troubleshooting

**If database doesn't exist:**
```bash
createdb ecommerce_db
```

**If you get permission errors:**
```bash
# Make sure PostgreSQL is running
# On macOS:
brew services start postgresql

# On Linux:
sudo systemctl start postgresql
```

**If you need to check if database exists:**
```bash
psql -l | grep ecommerce_db
```

**If you need to drop and recreate database:**
```bash
dropdb ecommerce_db
createdb ecommerce_db
psql ecommerce_db < scripts/init_database.sql
psql ecommerce_db < scripts/migrate_orders_payment.sql
```
