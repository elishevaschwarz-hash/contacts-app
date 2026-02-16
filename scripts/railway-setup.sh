#!/bin/bash
set -e

echo "========================================="
echo "  Railway Deployment Setup Script"
echo "========================================="

# ---- Prerequisites Check ----
if ! command -v railway &> /dev/null; then
    echo "ERROR: Railway CLI not installed."
    echo "Install with: npm i -g @railway/cli"
    exit 1
fi
echo "Railway CLI found"

# ---- Login ----
echo ""
echo "Logging into Railway..."
railway login

# ---- Link Project ----
echo ""
echo "Linking to Railway project..."
railway link

echo ""
echo "========================================="
echo "  MANUAL STEPS IN RAILWAY DASHBOARD"
echo "========================================="
echo ""
echo "  1. Create two environments:"
echo "     - 'staging'    -> linked to branch 'dev'"
echo "     - 'production' -> linked to branch 'main'"
echo ""
echo "  2. In EACH environment, create two services:"
echo "     - 'backend'  -> root directory: /backend"
echo "     - 'frontend' -> root directory: /frontend"
echo ""
echo "  3. Set environment variables per service:"
echo ""
echo "     BACKEND (staging):"
echo "       FLASK_ENV=staging"
echo "       SECRET_KEY=<random-string>"
echo "       CORS_ORIGINS=https://<staging-frontend>.up.railway.app"
echo ""
echo "     BACKEND (production):"
echo "       FLASK_ENV=production"
echo "       SECRET_KEY=<random-string>"
echo "       CORS_ORIGINS=https://<prod-frontend>.up.railway.app"
echo ""
echo "     FRONTEND (both):"
echo "       BACKEND_URL=backend.railway.internal:<PORT>"
echo ""
echo "  4. Generate domains for each frontend service"
echo ""
echo "========================================="

# ---- Deploy to Staging ----
echo ""
read -p "Deploy to staging? (y/n): " deploy_staging
if [ "$deploy_staging" = "y" ]; then
    echo "Switching to staging environment..."
    railway environment staging

    echo "Deploying backend..."
    railway up --service backend

    echo "Deploying frontend..."
    railway up --service frontend

    echo "Staging deployment complete!"
fi

# ---- Deploy to Production ----
echo ""
read -p "Deploy to production? (y/n): " deploy_prod
if [ "$deploy_prod" = "y" ]; then
    echo "Switching to production environment..."
    railway environment production

    echo "Deploying backend..."
    railway up --service backend

    echo "Deploying frontend..."
    railway up --service frontend

    echo "Production deployment complete!"
fi

echo ""
echo "Done! Check Railway dashboard for deployment status."
