#!/bin/bash
# deploy.sh

echo "🚀 Starting deployment..."

# 1. Pull latest code
echo "📥 Pulling latest changes from git..."
git pull origin main

# 2. Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# 3. Build/Setup (if needed)
# In this case, we use tsx so no build is strictly required, 
# but we ensure the DB is up to date.
echo "⚙️  Syncing database..."
pnpm leads setup

echo "✅ Deployment finished successfully!"
