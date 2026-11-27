// ============================================================================
// Capagraph (capagraph.com) — Hardened Azure Production & MCT Dev/Test IaC (Bicep v2.2)
// Includes:
//   1. Azure Container Registry (ACR, adminUserEnabled = false) + Managed Identity Pull
//   2. Azure Container Apps (Consumption Plan: Scales to 0 in dev, allowInsecure = false)
//   3. Azure Database for PostgreSQL 16 Flexible Server (GA API, TLS 1.2+, explicit egress IPs)
//   4. Private Internal Evidence Vault (Blob Storage, SharedKey disabled, defaultAction = Deny)
// ============================================================================

@description('Deployment environment: dev (MCT Dev/Test credit ~$15-$25/mo) or prod (Commercial / Startups Founders Hub)')
@allowed([
  'dev'
  'prod'
])
param environmentType string = 'dev'

@description('Primary Azure region')
param location string = resourceGroup().location

@description('Brand prefix')
param projectPrefix string = 'capagraph'

@secure()
@description('PostgreSQL administrator password (used for schema migration & seeding)')
param postgresAdminPassword string

@secure()
@description('Optional least-privilege PostgreSQL runtime password for role capagraph_app')
param postgresAppPassword string = ''

@description('Explicit outbound IPv4 addresses permitted to reach PostgreSQL 5432 (replaces global 0.0.0.0 rule)')
param allowedPostgresIps array = []

@description('Emergency fallback only: allow Azure global 0.0.0.0 rule when outbound IPs are not yet synced (default false)')
param allowAzureServicesFirewallFallback bool = false

@description('Container image to deploy (defaults to bootstrap image on first provision; CI/CD updates to ACR image)')
param containerImage string = 'mcr.microsoft.com/k8se/quickstart:latest'

var uniqueSuffix = uniqueString(resourceGroup().id)
var acrName = take('${projectPrefix}acr${environmentType}${uniqueSuffix}', 32)
var pgServerName = '${projectPrefix}-pg-${environmentType}-${uniqueSuffix}'
var acaEnvName = '${projectPrefix}-env-${environmentType}-${uniqueSuffix}'
var acaAppName = '${projectPrefix}-app-${environmentType}'
var uamiName = '${projectPrefix}-id-${environmentType}-${uniqueSuffix}'
var logAnalyticsName = '${projectPrefix}-logs-${environmentType}-${uniqueSuffix}'
var evidenceStorageName = take('${projectPrefix}evid${environmentType}${uniqueSuffix}', 24)

var pgSkuName = environmentType == 'dev' ? 'Standard_B1ms' : 'Standard_D2ds_v5'
var pgSkuTier = environmentType == 'dev' ? 'Burstable' : 'GeneralPurpose'
var useDedicatedAppRole = !empty(postgresAppPassword)
var runtimeDbUser = useDedicatedAppRole ? 'capagraph_app' : 'graphadmin'
var runtimeDbPass = useDedicatedAppRole ? postgresAppPassword : postgresAdminPassword

// 1. User-Assigned Managed Identity + Azure Container Registry (Zero Admin Passwords!)
resource appIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: uamiName
  location: location
}

resource containerRegistry 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: acrName
  location: location
  sku: {
    name: environmentType == 'dev' ? 'Basic' : 'Standard'
  }
  properties: {
    adminUserEnabled: false
    publicNetworkAccess: 'Enabled'
  }
}

// AcrPull built-in role: 7f951dda-4ed3-4680-a7ca-43fe172d538d
resource acrPullRoleAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(containerRegistry.id, appIdentity.id, '7f951dda-4ed3-4680-a7ca-43fe172d538d')
  scope: containerRegistry
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '7f951dda-4ed3-4680-a7ca-43fe172d538d')
    principalId: appIdentity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

// 2. Log Analytics Workspace
resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2022-10-01' = {
  name: logAnalyticsName
  location: location
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
  }
}

// 3. Azure Database for PostgreSQL Flexible Server (GA API + Enforced TLS 1.2+)
resource postgresServer 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: pgServerName
  location: location
  sku: {
    name: pgSkuName
    tier: pgSkuTier
  }
  properties: {
    version: '16'
    administratorLogin: 'graphadmin'
    administratorLoginPassword: postgresAdminPassword
    authConfig: {
      activeDirectoryAuth: 'Enabled'
      passwordAuth: 'Enabled'
    }
    storage: {
      storageSizeGB: 32
      autoGrow: 'Enabled'
    }
    backup: {
      backupRetentionDays: environmentType == 'dev' ? 7 : 35
      geoRedundantBackup: environmentType == 'dev' ? 'Disabled' : 'Enabled'
    }
    highAvailability: {
      mode: environmentType == 'dev' ? 'Disabled' : 'ZoneRedundant'
    }
  }
}

resource pgAllowExplicitOutboundIps 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = [for (ip, idx) in allowedPostgresIps: {
  parent: postgresServer
  name: 'aca-outbound-${idx}'
  properties: {
    startIpAddress: ip
    endIpAddress: ip
  }
}]

resource pgAllowAzureIpsFallback 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = if (allowAzureServicesFirewallFallback) {
  parent: postgresServer
  name: 'AllowAllAzureServicesAndResourcesWithinAzureIps'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

resource pgRequireSecureTransport 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2024-08-01' = {
  parent: postgresServer
  name: 'require_secure_transport'
  properties: {
    value: 'ON'
    source: 'user-override'
  }
}

resource pgTlsMinVersion 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2024-08-01' = {
  parent: postgresServer
  name: 'ssl_min_protocol_version'
  dependsOn: [
    pgRequireSecureTransport
  ]
  properties: {
    value: 'TLSv1.2'
    source: 'user-override'
  }
}

resource pgExtensionsConfig 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2024-08-01' = {
  parent: postgresServer
  name: 'azure.extensions'
  dependsOn: [
    pgTlsMinVersion
  ]
  properties: {
    value: 'AGE,VECTOR,UUID-OSSP'
    source: 'user-override'
  }
}

resource pgPreloadLibraries 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2024-08-01' = {
  parent: postgresServer
  name: 'shared_preload_libraries'
  dependsOn: [
    pgExtensionsConfig
  ]
  properties: {
    value: 'AGE'
    source: 'user-override'
  }
}

resource appDatabase 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2024-08-01' = {
  parent: postgresServer
  name: 'capability_graph_db'
  properties: {
    charset: 'UTF8'
    collation: 'en_US.utf8'
  }
}

// 4. Private Internal Evidence Archive (Blob Storage — SharedKey disabled, Network default Deny)
resource evidenceStorage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: evidenceStorageName
  location: location
  sku: {
    name: environmentType == 'dev' ? 'Standard_LRS' : 'Standard_ZRS'
  }
  kind: 'StorageV2'
  properties: {
    allowBlobPublicAccess: false
    allowSharedKeyAccess: false
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
    publicNetworkAccess: environmentType == 'prod' ? 'Disabled' : 'Enabled'
    networkAcls: {
      bypass: 'AzureServices'
      defaultAction: 'Deny'
    }
  }
}

resource blobServices 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: evidenceStorage
  name: 'default'
}

resource snapshotsContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobServices
  name: 'internal-dated-source-snapshots'
  properties: {
    publicAccess: 'None'
  }
}

// 5. Azure Container Apps Environment & Scale-to-Zero Web/API/MCP Server
resource containerAppEnv 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: acaEnvName
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logAnalytics.properties.customerId
        sharedKey: logAnalytics.listKeys().primarySharedKey
      }
    }
  }
}

var useCustomRegistry = startsWith(containerImage, containerRegistry.properties.loginServer)

resource capagraphApp 'Microsoft.App/containerApps@2024-03-01' = {
  name: acaAppName
  location: location
  dependsOn: [
    acrPullRoleAssignment
  ]
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${appIdentity.id}': {}
    }
  }
  properties: {
    managedEnvironmentId: containerAppEnv.id
    configuration: {
      ingress: {
        external: true
        allowInsecure: false
        targetPort: 3000
        transport: 'auto'
      }
      registries: useCustomRegistry ? [
        {
          server: containerRegistry.properties.loginServer
          identity: appIdentity.id
        }
      ] : []
      secrets: [
        {
          name: 'database-url'
          value: 'postgresql://${runtimeDbUser}:${uriComponent(runtimeDbPass)}@${postgresServer.properties.fullyQualifiedDomainName}:5432/capability_graph_db?sslmode=require'
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'capagraph-web-mcp'
          image: containerImage
          resources: {
            cpu: json('0.5')
            memory: '1.0Gi'
          }
          env: [
            {
              name: 'NODE_ENV'
              value: 'production'
            }
            {
              name: 'DATABASE_URL'
              secretRef: 'database-url'
            }
          ]
        }
      ]
      scale: {
        minReplicas: environmentType == 'dev' ? 0 : 1
        maxReplicas: environmentType == 'dev' ? 2 : 10
      }
    }
  }
}

output acrName string = containerRegistry.name
output acrLoginServer string = containerRegistry.properties.loginServer
output postgresServerName string = postgresServer.name
output postgresFqdn string = postgresServer.properties.fullyQualifiedDomainName
output evidenceStorageAccount string = evidenceStorage.name
output containerAppName string = capagraphApp.name
output containerAppOutboundIps array = capagraphApp.properties.outboundIpAddresses
output capagraphAppUrl string = 'https://${capagraphApp.properties.configuration.ingress.fqdn}'
