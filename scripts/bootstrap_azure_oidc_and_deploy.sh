#!/usr/bin/env bash
# ==============================================================================
# Capagraph — Automatic Azure Entra OIDC + GitHub Secrets Bootstrapper
# (scripts/bootstrap_azure_oidc_and_deploy.sh)
#
# Creates a passwordless Entra ID Federated Identity Credential scoped strictly
# to repo:canercetinkaya/capagraph:ref:refs/heads/main, grants Contributor +
# User Access Administrator on rg-capagraph-dev, wires GitHub Actions secrets,
# and triggers the live Azure deployment!
# ==============================================================================
set -euo pipefail

REPO="canercetinkaya/capagraph"
RG_NAME="${AZURE_RESOURCE_GROUP:-rg-capagraph-dev}"
LOCATION="${AZURE_LOCATION:-swedencentral}"
APP_DISPLAY_NAME="capagraph-github-oidc-deployer"

echo "==> [1/6] Verifying Azure Subscription & Tenant..."
SUB_ID=$(az account show --query id -o tsv)
TENANT_ID=$(az account show --query tenantId -o tsv)
SUB_NAME=$(az account show --query name -o tsv)
echo "    Subscription: ${SUB_NAME} (${SUB_ID}) | Tenant: ${TENANT_ID}"

echo "==> [2/6] Creating Resource Group '${RG_NAME}' in '${LOCATION}'..."
az group create --name "${RG_NAME}" --location "${LOCATION}" --output none
RG_ID=$(az group show --name "${RG_NAME}" --query id -o tsv)

echo "==> [3/6] Creating / Resolving Entra Application & Service Principal '${APP_DISPLAY_NAME}'..."
APP_ID=$(az ad app list --display-name "${APP_DISPLAY_NAME}" --query "[0].appId" -o tsv)
if [[ -z "${APP_ID}" || "${APP_ID}" == "None" ]]; then
  APP_ID=$(az ad app create --display-name "${APP_DISPLAY_NAME}" --query appId -o tsv)
fi
APP_OBJ_ID=$(az ad app show --id "${APP_ID}" --query id -o tsv)

SP_OBJ_ID=$(az ad sp list --filter "appId eq '${APP_ID}'" --query "[0].id" -o tsv)
if [[ -z "${SP_OBJ_ID}" || "${SP_OBJ_ID}" == "None" ]]; then
  SP_OBJ_ID=$(az ad sp create --id "${APP_ID}" --query id -o tsv)
fi

echo "==> [4/6] Configuring Passwordless GitHub OIDC Federated Credential for ${REPO}..."
EXISTING_CRED=$(az ad app federated-credential list --id "${APP_OBJ_ID}" --query "[?name=='github-main-branch'].name | [0]" -o tsv || true)
if [[ -z "${EXISTING_CRED}" ]]; then
  FED_JSON=$(jq -n \
    --arg name "github-main-branch" \
    --arg issuer "https://token.actions.githubusercontent.com" \
    --arg subject "repo:${REPO}:ref:refs/heads/main" \
    --arg desc "Capagraph Zero-Touch CI/CD on main" \
    '{name: $name, issuer: $issuer, subject: $subject, description: $desc, audiences: ["api://AzureADTokenExchange"]}')
  az ad app federated-credential create --id "${APP_OBJ_ID}" --parameters "${FED_JSON}" --output none
fi

echo "==> [5/6] Scoping Least-Privilege RBAC strictly to Resource Group '${RG_NAME}'..."
# Contributor (b24988ac-6180-42a0-ab88-20f7382dd24c)
az role assignment create \
  --assignee-object-id "${SP_OBJ_ID}" \
  --assignee-principal-type ServicePrincipal \
  --role "b24988ac-6180-42a0-ab88-20f7382dd24c" \
  --scope "${RG_ID}" \
  --output none 2>/dev/null || true

# Role Based Access Control Administrator constrained via ABAC strictly to AcrPull (7f951dda-4ed3-4680-a7ca-43fe172d538d)
ABAC_COND="((!(ActionMatches{'Microsoft.Authorization/roleAssignments/write'})) OR (@Request[Microsoft.Authorization/roleAssignments:RoleDefinitionId] ForAnyOfAnyValues:GuidEquals {7f951dda-4ed3-4680-a7ca-43fe172d538d}))"
az role assignment create \
  --assignee-object-id "${SP_OBJ_ID}" \
  --assignee-principal-type ServicePrincipal \
  --role "f58310d9-a9f6-439a-9e8d-f62e7b41a168" \
  --scope "${RG_ID}" \
  --condition "${ABAC_COND}" \
  --condition-version "2.0" \
  --output none 2>/dev/null || true

echo "==> [6/6] Wiring GitHub Secrets/Variables into '${REPO}' & Triggering Cloud Deployment..."
PG_RAND_PASS="CapagraphPg!$(openssl rand -hex 16)9aA"
PG_APP_RAND_PASS="CapagraphApp!$(openssl rand -hex 16)7bB"

printf '%s' "${APP_ID}" | gh secret set AZURE_CLIENT_ID -R "${REPO}"
printf '%s' "${TENANT_ID}" | gh secret set AZURE_TENANT_ID -R "${REPO}"
printf '%s' "${SUB_ID}" | gh secret set AZURE_SUBSCRIPTION_ID -R "${REPO}"
printf '%s' "${PG_RAND_PASS}" | gh secret set POSTGRES_ADMIN_PASSWORD -R "${REPO}"
printf '%s' "${PG_APP_RAND_PASS}" | gh secret set POSTGRES_APP_PASSWORD -R "${REPO}"

gh variable set AZURE_DEPLOY_ENABLED -R "${REPO}" --body "true"
gh variable set AZURE_RESOURCE_GROUP -R "${REPO}" --body "${RG_NAME}"
gh variable set AZURE_LOCATION -R "${REPO}" --body "${LOCATION}"
gh variable set CAPAGRAPH_ENV -R "${REPO}" --body "dev"

echo "✅ OIDC Federation + GitHub Secrets Configured! Triggering capagraph-azure-deploy.yml..."
gh workflow run capagraph-azure-deploy.yml -R "${REPO}" --ref main
