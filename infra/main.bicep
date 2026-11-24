// ============================================================================
// Capability Graph Platform — Azure Infrastructure as Code (Bicep)
// Portable Container/SWA + PostgreSQL (Apache AGE + pgvector) + Evidence Blob Archive
// Dev/Test (MCT Credit ~$20-$30/mo) -> Commercial / Startups Founders Hub Prod
// ============================================================================

@description('Deployment environment: dev (MCT Dev/Test credit) or prod (Commercial / Startups Founders Hub)')
@allowed([
  'dev'
  'prod'
])
param environmentType string = 'dev'

@description('Primary Azure region')
param location string = resourceGroup().location

@description('Neutral brand prefix (avoiding vendor trademarks)')
param projectPrefix string = 'capagraph'

@secure()
@description('PostgreSQL administrator password')
param postgresAdminPassword string

var uniqueSuffix = uniqueString(resourceGroup().id)
var pgServerName = '${projectPrefix}-pg-${environmentType}-${uniqueSuffix}'
var swaName = '${projectPrefix}-web-${environmentType}-${uniqueSuffix}'
var evidenceStorageName = take('${projectPrefix}evid${environmentType}${uniqueSuffix}', 24)
var swaLocation = 'westeurope'

var pgSkuName = environmentType == 'dev' ? 'Standard_B1ms' : 'Standard_D2ds_v5'
var pgSkuTier = environmentType == 'dev' ? 'Burstable' : 'GeneralPurpose'

// 1. Azure Database for PostgreSQL Flexible Server (Relational + Apache AGE Graph + pgvector)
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

// Enable Apache AGE (Knowledge Graph), pgvector (Embeddings), and uuid-ossp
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

// 2. Private Internal Evidence Archive (Blob Storage — Never publicly exposed, copyright-safe audit trail)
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

// 3. Web + API + Remote MCP Hosting
resource staticWebApp 'Microsoft.Web/staticSites@2023-12-01' = {
  name: swaName
  location: swaLocation
  sku: {
    name: environmentType == 'dev' ? 'Free' : 'Standard'
    tier: environmentType == 'dev' ? 'Free' : 'Standard'
  }
  properties: {
    stagingEnvironmentPolicy: 'Enabled'
    allowConfigFileUpdates: true
  }
}

output postgresFqdn string = postgresServer.properties.fullyQualifiedDomainName
output evidenceStorageAccount string = evidenceStorage.name
output webHostname string = staticWebApp.properties.defaultHostname
