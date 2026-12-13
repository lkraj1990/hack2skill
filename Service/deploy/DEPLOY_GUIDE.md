# Google Cloud Free Tier Git Auto-Deployment Guide

## Overview
- **API (`Service/`)** -> Deployed to **Google Cloud Run** (Always Free tier: 2M requests/month, scale-to-zero `min-instances=0`, `512Mi` RAM) with optional **Google Cloud API Gateway** (`Service/docs/openapi.yaml`).
- **UI (`UI/`)** -> Deployed to **Google App Engine Standard** (`F1` Always Free tier: 28 frontend instance-hours/day, static SPA hosting with HTTPS).

## Local UI development
Configure the API's SQL Server connection and start the API with `dotnet run --project Service\RfpEngine.Api` from the repository root. In another terminal, run `npm install` and `npm run dev` in `UI\`. Vite proxies `/api` requests to the API's HTTPS launch profile on port 51402; restart Vite after changing its configuration.

## One-Time Setup
1. Connect your GitHub repository in **Google Cloud Console -> Cloud Build -> Repositories**.
2. Populate your secrets in **Secret Manager**:
   - `TENDERFORGE_JWT_KEY`: strong random 32+ byte signing secret
   - `TENDERFORGE_SQL_CONN`: SQL connection string
3. Run the trigger setup script:
   ```bash
   export PROJECT_ID="your-gcp-project-id"
   export GITHUB_OWNER="your-github-username"
   export GITHUB_REPO="your-repo-name"
   bash Service/deploy/setup-gcp-git-deploy.sh
   ```

## Automated Workflow on Git Commit & Push
- Changes inside `Service/**` pushed to `main` automatically trigger `Service/deploy/cloudbuild.api.yaml` and roll out a zero-downtime revision to **Cloud Run**.
- Changes inside `UI/**` pushed to `main` automatically trigger `UI/deploy/cloudbuild.ui.yaml`, compile the React + TypeScript + Bootstrap + Redux app, and run `gcloud app deploy UI/app.yaml`.
