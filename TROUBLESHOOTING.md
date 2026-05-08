# Troubleshooting Guide

## Login Error: "Invalid email or password" (401)

**Problem:** No users exist in the database yet.

**Solution:**

### Option 1: Create Admin Account

```bash
npm run seed-admin
```

Then login with:
- Email: `admin@example.com`
- Password: `admin123`

### Option 2: Register as Buyer

1. Go to `/register`
2. Create a buyer account
3. Login with your new credentials

### Option 3: Check Existing Users

```bash
npm run check-users
```

This will show all users in the database.

---

## Database Connection Errors

**Error:** "relation does not exist" or "connection refused"

**Solution:**

1. **Check PostgreSQL is running:**
   ```bash
   # macOS
   brew services list | grep postgresql
   
   # Linux
   sudo systemctl status postgresql
   ```

2. **Check database exists:**
   ```bash
   psql -l | grep ecommerce_db
   ```

3. **Run setup:**
   ```bash
   npm run setup-database
   ```

---

## Cloudinary Upload Errors

**Error:** "Cloudinary config missing"

**Solution:**

1. Check `.env.local` has:
   ```env
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret
   ```

2. Restart server after adding credentials

---

## WebSocket Connection Errors

**Error:** "WebSocket connection failed"

**Solution:**

1. Make sure WebSocket server is running:
   ```bash
   npm run dev:ws
   ```

2. Or run both:
   ```bash
   npm run dev:all
   ```

3. Check `NEXT_PUBLIC_WS_URL` in `.env.local` matches WebSocket port

---

## Common Issues

### No Products Showing

- Products need to be created by sellers
- Admin must create seller accounts first
- Sellers then create products

### Cart Not Working

- Guest users: Cart stored in `sessionStorage`
- Logged-in users: Cart stored in database
- Try logging in/out to sync cart

### Images Not Loading

- Check Cloudinary credentials
- Verify image URLs are valid
- Check browser console for errors

---

## Quick Fixes

```bash
# Reset everything
npm run reset-database
npm run seed-admin
npm run dev:all

# Check database status
npm run check-users

# Full setup from scratch
npm run full-setup
npm run dev:all
```
