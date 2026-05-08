# Admin Setup Guide

## Creating Admin Account

After setting up the database, create the admin account:

```bash
npm run seed-admin
```

**Default Admin Credentials:**
- Email: `admin@example.com`
- Password: `admin123`

⚠️ **Change the password after first login!**

## Custom Admin Credentials

You can set custom credentials via environment variables:

```bash
ADMIN_EMAIL=myadmin@example.com \
ADMIN_PASSWORD=mypassword \
ADMIN_NAME="My Admin Name" \
npm run seed-admin
```

Or add to `.env.local`:
```env
ADMIN_EMAIL=myadmin@example.com
ADMIN_PASSWORD=mypassword
ADMIN_NAME=My Admin Name
```

## Admin Features

1. **Create Seller Accounts** - Only admins can create seller accounts
2. **View All Users** - See all buyers and sellers
3. **View All Orders** - Monitor all platform orders
4. **Approve/Reject Sellers** - Manage seller profiles

## Creating Seller Accounts

1. Login as admin
2. Go to Admin Dashboard
3. Click "Create Seller" tab
4. Fill in seller details:
   - Email
   - Password
   - Full Name
   - Phone (optional)
   - Store Name
   - Description (optional)
5. Click "Create Seller Account"

The seller account will be created with "approved" status and can immediately start selling.

## Registration Restrictions

- **Buyers**: Can register themselves (public registration)
- **Sellers**: Must be created by admin (no public registration)
- **Admins**: Created via seed script only
