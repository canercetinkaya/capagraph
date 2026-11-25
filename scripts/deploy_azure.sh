#!/usr/bin/env bash
# ==============================================================================
# Capagraph One-Command Unattended Azure Deployment (scripts/deploy_azure.sh)
# Provisions PostgreSQL 16 (AGE + pgvector), Private Evidence Vault & Container App,
# builds/deploys the Next.js 16 standalone image, and seeds the database.
# ==============================================================================
set -euo pipefail

RESOURCE_GROUP="${RESOURCE_GROUP:-rg-capagraph-dev}"
LOCATION="${LOCATION:-westeurope}"
ENV_TYPE="${ENV_TYPE:-dev}"
PG_PASSWORD="${POSTGRES_ADMIN_PASSWORD:-}"

if [[ -z "${PG_PASSWORD}" ]]; then
  echo "ERROR: Export POSTGRES_ADMIN_PASSWORD='<StrongPassword>' before running."
  exit 1
fi

echo "[1/3] Creating Resource Group ${RESOURCE_GROUP} (${LOCATION})..."
az group create --name "${RESOURCE_GROUP}" --location "${LOCATION}" --output none

echo "[2/3] Deploying Bicep Infrastructure (PostgreSQL 16 AGE/pgvector + Evidence Blob + Container App)..."
DEPLOY_OUT=$(az deployment group create \
  --resource-group "${RESOURCE_GROUP}" \
  --template-file infra/main.bicep \
  --parameters environmentType="${ENV_TYPE}" postgresAdminPassword="${PG_PASSWORD}" \
  --query "properties.outputs" -o json)

APP_URL=$(echo "${DEPLOY_OUT}" | jq -r '.capagraphAppUrl.value')
PG_FQDN=$(echo "${DEPLOY_OUT}" | jq -r '.postgresFqdn.value')

echo "[3/3] Building & Deploying Capagraph Container Source to Azure Container Apps..."
az containerapp up \
  --name "capagraph-app-${ENV_TYPE}" \
  --resource-group "${RESOURCE_GROUP}" \
  --source .

echo "✅ CAPAGRAPH DEPLOYED: ${APP_URL} (PostgreSQL: ${PG_FQDN})"
