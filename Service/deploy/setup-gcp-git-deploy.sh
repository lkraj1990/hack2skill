#!/usr/bin/env bash
set -euo pipefail

# One-time setup script for Google Cloud Free Tier Git-triggered CI/CD
# Usage:
#   export PROJECT_ID="your-gcp-project-id"
#   export GITHUB_OWNER="your-github-username"
#   export GITHUB_REPO="your-repo-name"
#   bash Service/deploy/setup-gcp-git-deploy.sh

PROJECT_ID="${PROJECT_ID:?Set PROJECT_ID}"
REGION="${REGION:-us-central1}"
GITHUB_OWNER="${GITHUB_OWNER:?Set GITHUB_OWNER}"
GITHUB_REPO="${GITHUB_REPO:?Set GITHUB_REPO}"

gcloud config set project "$PROJECT_ID"

echo "1. Enabling required Google Cloud APIs..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  appengine.googleapis.com \
  secretmanager.googleapis.com \
  apigateway.googleapis.com

echo "2. Creating Artifact Registry repository (within 0.5 GB free tier)..."
gcloud artifacts repositories create tenderforge-repo \
  --repository-format=docker \
  --location="$REGION" \
  --description="TenderForge .NET 10 API containers" || true

echo "3. Initializing Google App Engine (F1 Free Tier)..."
gcloud app create --region="$REGION" || true

echo "4. Granting Cloud Build permissions for Cloud Run, App Engine, and Secrets..."
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
CB_SA="${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com"

for ROLE in roles/run.admin roles/iam.serviceAccountUser roles/appengine.deployer roles/appengine.serviceAdmin roles/secretmanager.secretAccessor; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:${CB_SA}" \
    --role="$ROLE" >/dev/null
done

echo "5. Creating Secret Manager entries (populate values in GCP Console or CLI)..."
gcloud secrets create TENDERFORGE_JWT_KEY --replication-policy="automatic" || true
gcloud secrets create TENDERFORGE_SQL_CONN --replication-policy="automatic" || true

echo "6. Creating Git push Cloud Build triggers..."
gcloud builds triggers create github \
  --name="deploy-tenderforge-api-on-git-push" \
  --repo-owner="$GITHUB_OWNER" \
  --repo-name="$GITHUB_REPO" \
  --branch-pattern="^main$" \
  --included-files="Service/**" \
  --build-config="Service/deploy/cloudbuild.api.yaml"

gcloud builds triggers create github \
  --name="deploy-tenderforge-ui-on-git-push" \
  --repo-owner="$GITHUB_OWNER" \
  --repo-name="$GITHUB_REPO" \
  --branch-pattern="^main$" \
  --included-files="UI/**" \
  --build-config="UI/deploy/cloudbuild.ui.yaml"

echo "Setup complete! Any commit pushed to main under Service/ or UI/ will auto-deploy."
