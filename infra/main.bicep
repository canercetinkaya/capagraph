// ============================================================================
// Capagraph (capagraph.com) — Azure Production & MCT Dev/Test IaC (Bicep v2.0)
// Includes:
//   1. Azure Container Apps (Consumption Plan: Scales to 0 in dev = ~$0 idle!)
//   2. Azure Database for PostgreSQL 16 Flexible Server (Apache AGE + pgvector)
//   3. Private Internal Evidence Vault (Blob Storage, publicAccess = None)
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
@description('PostgreSQL administrator password')
param postgresAdminPassword string

@description('Container image to deploy (built via ACR or GHCR)')
param containerImage string = 'mcr.microsoft.com/k8se/quickstart:latest'

var uniqueSuffix = uniqueString(resourceGroup().id)
var pgServerName = '${projectPrefix}-pg-${environmentType}-${uniqueSuffix}'
var acaEnvName = '${projectPrefix}-env-${environmentType}-${uniqueSuffix}'
var acaAppName = '${projectPrefix}-app-${environmentType}'
var logAnalyticsName = '${projectPrefix}-logs-${environmentType}-${uniqueSuffix}'
var evidenceStorageName = take('${projectPrefix}evid${environmentType}${uniqueSuffix}', 24)

var pgSkuName = environmentType == 'dev' ? 'Standard_B1ms' : 'Standard_D2ds_v5'
var pgSkuTier = environmentType == 'dev' ? 'Burstable' : 'GeneralPurpose'

// 1. Log Analytics Workspace (Required for Container Apps Environment)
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

// 2. Azure Database for PostgreSQL Flexible Server (Relational + Apache AGE Graph + pgvector)
resource postgresServer 'Microsoft.DBforPostgreSQL/flexibleServers@2023-12-01-preview' = {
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

resource pgExtensionsConfig 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2023-12-01-preview' = {
  parent: postgresServer
  name: 'azure.extensions'
  properties: {
    value: 'AGE,VECTOR,UUID-OSSP'
    source: 'user-override'
  }
}

resource pgPreloadLibraries 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2023-12-01-preview' = {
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

resource appDatabase 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2023-12-01-preview' = {
  parent: postgresServer
  name: 'capability_graph_db'
  properties: {
    charset: 'UTF8'
    collation: 'en_US.utf8'
  }
}

// 3. Private Internal Evidence Archive (Blob Storage — Never publicly exposed)
resource evidenceStorage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: evidenceStorageName
  location: location
  sku: {
    name: environmentType == 'dev' ? 'Standard_LRS' : 'Standard_ZRS'
  }
  kind: 'StorageV2'
  properties: {
    allowBlobPublicAccess: false
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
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

// 4. Azure Container Apps Environment & Scale-to-Zero Web/API/MCP Server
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

resource capagraphApp 'Microsoft.App/containerApps@2024-03-01' = {
  name: acaAppName
  location: location
  properties: {
    managedEnvironmentId: containerAppEnv.id
    configuration: {
      ingress: {
        external: true
        targetPort: 3000
        transport: 'auto'
      }
      secrets: [
        {
          name: 'database-url'
          value: 'postgresql://graphadmin:${uriComponent(postgresAdminPassword)}@${postgresServer.properties.fullyQualifiedDomainName}:5432/capability_graph_db?sslmode=require'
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

output postgresFqdn string = postgresServer.properties.fullyQualifiedDomainName
output evidenceStorageAccount string = evidenceStorage.name
output capagraphAppUrl string = 'https://${capagraphApp.properties.configuration.ingress.fqdn}'
