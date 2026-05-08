# E-Commerce Platform with Real-Time Chat

E-commerce platform with real-time buyer-seller chat, negotiation, and purchase management.

## Features

- ✅ User authentication (Buyer, Seller, Admin)
- ✅ Product catalog and management
- ✅ Shopping cart (supports guest users)
- ✅ Real-time chat between buyers and sellers
- ✅ Price negotiation
- ✅ Order management
- ✅ Payment confirmation with proof upload
- ✅ Delivery charges
- ✅ Receipt generation
- ✅ Other purchases tracking

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, PostgreSQL
- **Real-time**: WebSocket (ws)
- **Authentication**: JWT
- **Database**: PostgreSQL

## Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- npm or pnpm

## Setup Instructions

### 1. Database Setup

Create a PostgreSQL database:

```bash
createdb ecommerce_db
```

Run the SQL schema:

```bash
psql ecommerce_db < scripts/init_database.sql
```

Run the migration for payment info:

```bash
psql ecommerce_db < scripts/migrate_orders_payment.sql
```

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```env
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/ecommerce_db

# JWT Secret (change this in production!)
JWT_SECRET=your-secret-key-change-this-in-production

# WebSocket Server URL
NEXT_PUBLIC_WS_URL=ws://localhost:4000
WS_PORT=4000
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the Application

#### Development Mode (with WebSocket server):

```bash
npm run dev:all
```

This will start:
- Next.js dev server on `http://localhost:3000`
- WebSocket server on `ws://localhost:4000`

#### Or run separately:

```bash
# Terminal 1: Next.js
npm run dev

# Terminal 2: WebSocket server
npm run dev:ws
```

### 5. Production Build

```bash
npm run build
npm start
```

## Project Structure

```
├── app/
│   ├── api/              # API routes
│   │   ├── auth/         # Authentication endpoints
│   │   ├── products/     # Product endpoints
│   │   ├── cart/         # Cart endpoints
│   │   ├── orders/       # Order endpoints
│   │   └── chat/         # Chat endpoints
│   ├── cart/             # Cart page
│   ├── checkout/         # Checkout page
│   ├── login/             # Login page
│   ├── register/         # Registration page
│   ├── orders/            # Orders pages
│   ├── purchase/          # Purchase/negotiation pages
│   └── ...
├── server/
│   ├── index.ts           # WebSocket server entry
│   └── websocket-server.ts # WebSocket implementation
├── lib/
│   ├── db.ts              # Database connection
│   ├── api.ts             # API client utilities
│   ├── auth-api.ts        # Auth API functions
│   ├── cart-utils.ts      # Cart utilities (guest support)
│   └── jwt.ts             # JWT utilities
├── hooks/
│   └── useWebSocket.ts    # WebSocket React hook
└── scripts/
    ├── init_database.sql  # Database schema
    └── migrate_orders_payment.sql # Migration
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout

### Products
- `GET /api/products` - Get all products
- `GET /api/products/[id]` - Get product by ID

### Cart
- `GET /api/cart` - Get cart items
- `POST /api/cart` - Add to cart
- `DELETE /api/cart?itemId=...` - Remove from cart

### Orders
- `GET /api/orders` - Get orders
- `POST /api/orders` - Create order
- `GET /api/orders/[id]` - Get order by ID
- `PATCH /api/orders/[id]` - Update order

### Chat
- `GET /api/chat/[orderId]` - Get chat messages
- `POST /api/chat/[orderId]` - Send message (fallback)

## WebSocket Protocol

The WebSocket server uses JSON messages:

### Client → Server

**Authenticate:**
```json
{
  "type": "authenticate",
  "token": "jwt-token"
}
```

**Join Order Room:**
```json
{
  "type": "join_order",
  "orderId": "order-id"
}
```

**Send Message:**
```json
{
  "type": "send_message",
  "orderId": "order-id",
  "message": "Hello!"
}
```

### Server → Client

**Authenticated:**
```json
{
  "type": "authenticated",
  "userId": "user-id",
  "clientId": "client-id"
}
```

**New Message:**
```json
{
  "type": "new_message",
  "orderId": "order-id",
  "message": {
    "id": "message-id",
    "sender_id": "user-id",
    "message": "Hello!",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

## Guest Cart Support

The application supports guest users adding items to cart:
- Guest cart is stored in `sessionStorage`
- When user logs in, guest cart is automatically migrated to their account
- Guest users cannot purchase (must login first)

## Development Notes

- The WebSocket server runs on a separate port (4000) from Next.js (3000)
- Use `npm run dev:all` to run both servers concurrently
- Database connection uses connection pooling
- JWT tokens are stored in HTTP-only cookies for security

## Troubleshooting

**Database connection errors:**
- Check `DATABASE_URL` in `.env.local`
- Ensure PostgreSQL is running
- Verify database exists and schema is applied

**WebSocket connection errors:**
- Check `NEXT_PUBLIC_WS_URL` matches WebSocket server port
- Ensure WebSocket server is running (`npm run dev:ws`)
- Check browser console for connection errors

**Authentication issues:**
- Clear cookies and localStorage
- Check JWT_SECRET is set
- Verify database has users table

## License

MIT
