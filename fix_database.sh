#!/bin/bash

# Script to create all database tables

echo "Creating database tables..."

# Check if database exists
if psql -lqt | cut -d \| -f 1 | grep -qw ecommerce_db; then
    echo "✓ Database ecommerce_db exists"
else
    echo "✗ Database ecommerce_db does not exist. Creating..."
    createdb ecommerce_db
fi

# Run schema
echo "Running schema..."
psql ecommerce_db < scripts/init_database.sql

# Run migration
echo "Running migration..."
psql ecommerce_db < scripts/migrate_orders_payment.sql

echo "✓ Done! All tables should be created now."
