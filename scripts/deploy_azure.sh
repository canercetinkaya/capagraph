#!/usr/bin/env bash
# ==============================================================================
# Capagraph One-Command Unattended Azure Deployment (scripts/deploy_azure.sh)
# Provisions PostgreSQL 16 (AGE + pgvector), Private Evidence Vault & Container App,
# syncs explicit ACA outbound IPs to PostgreSQL firewall, and deploys Next.js 16.
# ==============================================================================
set -euo pipefail

RESOURCE_GROUP="${RESOURCE_GROUP:-rg-capagraph-dev}"
LOCATION="${LOCATION:-westeurope}"
ENV_TYPE="${ENV_TYPE:-dev}"
PG_PASSWORD="${POSTGRES_ADMIN_PASSWORD:-}"
PG_APP_PASSWORD="${POSTGRES_APP_PASSWORD:-}"

if [[ -z "${PG_PASSWORD}" ]]; then
  echo "ERROR: Export POSTGRES_ADMIN_PASSWORD='<StrongPassword>' before running."
  exit 1
fi

echo "[1/4] Creating Resource Group ${RESOURCE_GROUP} (${LOCATION})..."
az group create --name "${RESOURCE_GROUP}" --location "${LOCATION}" --output none

echo "[2/4] Deploying Bicep Infrastructure via restricted parameters file..."
TMP_PARAMS=$(mktemp)
chmod 600 "${TMP_PARAMS}"
trap 'rm -f "${TMP_PARAMS}"' EXIT

jq -n \
  --arg env "${ENV_TYPE}" \
  --arg pgAdmin "${PG_PASSWORD}" \
  --arg pgApp "${PG_APP_PASSWORD}" \
  '{
    "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentParameters.json#",
    "contentVersion": "1.0.0.0",
    "parameters": {
      "environmentType": { "value": $env },
      "postgresAdminPassword": { "value": $pgAdmin },
      "postgresAppPassword": { "value": $pgApp }
    }
  }' > "${TMP_PARAMS}"

DEPLOY_OUT=$(az deployment group create \
  --resource-group "${RESOURCE_GROUP}" \
  --template-file infra/main.bicep \
  --parameters @"${TMP_PARAMS}" \
  --query "properties.outputs" -o json)

rm -f "${TMP_PARAMS}"

APP_URL=$(echo "${DEPLOY_OUT}" | jq -r '.capagraphAppUrl.value')
PG_SERVER=$(echo "${DEPLOY_OUT}" | jq -r '.postgresServerName.value')
PG_FQDN=$(echo "${DEPLOY_OUT}" | jq -r '.postgresFqdn.value')

echo "[3/4] Scoping PostgreSQL Firewall Strictly to Container App Outbound IPs..."
az postgres flexible-server firewall-rule delete \
  --resource-group "${RESOURCE_GROUP}" \
  --server-name "${PG_SERVER}" \
  --name "AllowAllAzureServicesAndResourcesWithinAzureIps" \
  --yes --output none 2>/dev/null || true

IDX=0
for IP in $(echo "${DEPLOY_OUT}" | jq -r '.containerAppOutboundIps.value[]?'); do
  if [[ "${IP}" =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]]; then
    az postgres flexible-server firewall-rule create \
      --resource-group "${RESOURCE_GROUP}" \
      --server-name "${PG_SERVER}" \
      --name "aca-outbound-${IDX}" \
      --start-ip-address "${IP}" \
      --end-ip-address "${IP}" \
      --output none
    IDX=$((IDX + 1))
  fi
done

echo "[4/4] Building & Deploying Capagraph Container Source to Azure Container Apps..."
az containerapp up \
  --name "capagraph-app-${ENV_TYPE}" \
  --resource-group "${RESOURCE_GROUP}" \
  --source .

echo "✅ CAPAGRAPH DEPLOYED: ${APP_URL} (PostgreSQL: ${PG_FQDN})"
