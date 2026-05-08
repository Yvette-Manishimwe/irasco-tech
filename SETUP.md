# Setup Guide - E-Commerce Platform

## Quick Start

### 1. Database Setup

```bash
# Create database
createdb ecommerce_db

# Run schema
psql ecommerce_db < scripts/init_database.sql

# Run migration
psql ecommerce_db < scripts/migrate_orders_payment.sql
```

### 2. Environment Setup

Create `.env.local`:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/ecommerce_db
JWT_SECRET=your-secret-key-change-this
NEXT_PUBLIC_WS_URL=ws://localhost:4000
WS_PORT=4000
```

### 3. Install & Run

```bash
npm install
npm run dev:all
```

This starts:
- Next.js on http://localhost:3000
- WebSocket server on ws://localhost:4000

## Key Features Implemented

✅ **Backend API**
- RESTful API routes for auth, products, cart, orders, chat
- PostgreSQL database with proper schema
- JWT authentication

✅ **Real-Time Chat**
- WebSocket server for real-time messaging
- Buyer-seller negotiation
- Order-based chat rooms

✅ **Guest Cart Support**
- Non-logged-in users can add to cart (sessionStorage)
- Cart automatically migrates to user account on login
- Seamless experience

✅ **Payment & Receipts**
- Payment method selection
- Amount paid tracking
- Proof of payment upload
- Delivery charges
- Receipt generation

## Testing the System

1. **Register/Login**: Create buyer and seller accounts
2. **Browse Products**: View products (no login required)
3. **Add to Cart**: Add items as guest user
4. **Login**: Cart migrates automatically
5. **Purchase**: Click purchase → redirected to login if needed
6. **Chat**: Real-time negotiation with seller
7. **Order**: Create order after negotiation
8. **Payment**: Confirm payment with proof upload
9. **Receipt**: Generate and download receipt

## Database Schema

- `users` - User accounts
- `seller_profiles` - Seller information
- `products` - Product catalog
- `cart_items` - Shopping cart
- `orders` - Orders with payment_info (JSONB)
- `chat_messages` - Chat messages
- `receipts` - Receipts/invoices

## API Endpoints

All endpoints are under `/api`:
- `/auth/login`, `/auth/register`, `/auth/me`, `/auth/logout`
- `/products`, `/products/[id]`
- `/cart` (GET, POST, DELETE)
- `/orders`, `/orders/[id]`
- `/chat/[orderId]` (GET, POST)

## WebSocket

Connect to `ws://localhost:4000` (or `NEXT_PUBLIC_WS_URL`).

See `hooks/useWebSocket.ts` for React hook usage.

## Notes

- Guest cart uses `sessionStorage` (cleared on browser close)
- User cart uses database (persistent)
- WebSocket requires authentication token
- All API calls include JWT in cookies or Authorization header
