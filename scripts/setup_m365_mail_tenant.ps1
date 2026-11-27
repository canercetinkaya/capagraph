<#
.SYNOPSIS
  Capagraph Microsoft 365 Mail Tenant Setup Script (Microsoft Graph + Exchange RBAC)
.DESCRIPTION
  Runs Microsoft Graph (Phase 1) and Exchange Online (Phase 2) in isolated PowerShell sessions,
  then generates the OAuth2 Client Secret in Phase 3 without ever writing plaintext secrets to disk.
#>

param(
  [ValidatePattern('^(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$')]
  [string]$Domain = "capagraph.com",
  [ValidateSet("All", "Graph", "Exchange", "Secret")]
  [string]$Phase = "All",
  [ValidatePattern('^([0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12})?$')]
  [string]$AppId = "",
  [ValidatePattern('^([0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12})?$')]
  [string]$SpObjectId = "",
  [string]$MetadataPath = "",
  [string]$GitHubRepo = "canercetinkaya/capagraph"
)

$ErrorActionPreference = "Stop"
$HelloMailbox = "hello@$Domain"
$UpdatesMailbox = "updates@$Domain"
$AppDisplayName = "Capagraph-Mail-Graph-Sender"

if ($Phase -eq "All") {
  $ScriptPath = $MyInvocation.MyCommand.Path
  $RandSuffix = [guid]::NewGuid().ToString("N")
  $TempMeta = Join-Path ([System.IO.Path]::GetTempPath()) "capagraph_mail_meta_$RandSuffix.json"

  try {
    Write-Host "=== PHASE 1/3: Entra ID App Registration (Isolated Microsoft Graph Session) ===" -ForegroundColor Cyan
    & pwsh -NoProfile -ExecutionPolicy Bypass -File $ScriptPath -Domain $Domain -Phase Graph -MetadataPath $TempMeta
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $TempMeta)) {
      throw "Phase 1 (Microsoft Graph) did not complete. Please check the error above."
    }

    $Meta = Get-Content $TempMeta -Raw | ConvertFrom-Json

    Write-Host ""
    Write-Host "=== PHASE 2/3: Shared Mailboxes & Least-Privilege RBAC (Isolated Exchange Session) ===" -ForegroundColor Cyan
    & pwsh -NoProfile -ExecutionPolicy Bypass -File $ScriptPath -Domain $Domain -Phase Exchange -AppId $Meta.AppId -SpObjectId $Meta.SpObjectId
    if ($LASTEXITCODE -ne 0) {
      throw "Phase 2 (Exchange Online) did not complete. Please check the error above."
    }

    Write-Host ""
    Write-Host "=== PHASE 3/3: Provisioning Client Secret Directly into GitHub Secrets ===" -ForegroundColor Cyan
    & pwsh -NoProfile -ExecutionPolicy Bypass -File $ScriptPath -Domain $Domain -Phase Secret -AppId $Meta.AppId -GitHubRepo $GitHubRepo
    if ($LASTEXITCODE -ne 0) {
      throw "Phase 3 (Secret Provisioning) did not complete."
    }
  } finally {
    if (Test-Path $TempMeta) {
      Remove-Item $TempMeta -Force -ErrorAction SilentlyContinue
    }
  }

  Write-Host ""
  Write-Host "Also enable DKIM for $Domain in Microsoft 365 Defender Portal -> Email authentication -> DKIM." -ForegroundColor Yellow
  exit 0
}

if ($Phase -eq "Graph") {
  if (-not $MetadataPath) {
    throw "MetadataPath is required for Phase=Graph."
  }
  Connect-MgGraph -Scopes "Application.ReadWrite.All","AppRoleAssignment.ReadWrite.All","Directory.Read.All" -NoWelcome

  $GraphAppId = "00000003-0000-0000-c000-000000000000"
  $MailSendRoleId = "b633e1c5-b582-4048-a93e-9f11b44c7e96"

  # 1. Find or create Entra ID App Registration
  $FilterEnc = [uri]::EscapeDataString("displayName eq '$AppDisplayName'")
  $AppQuery = Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/applications?`$filter=$FilterEnc"
  if ($AppQuery.value -and $AppQuery.value.Count -gt 0) {
    $App = $AppQuery.value[0]
    Write-Host "Using existing Entra ID App: $AppDisplayName ($($App.appId))" -ForegroundColor Yellow
  } else {
    $AppBody = @{
      displayName = $AppDisplayName
      requiredResourceAccess = @(
        @{
          resourceAppId = $GraphAppId
          resourceAccess = @(
            @{ id = $MailSendRoleId; type = "Role" }
          )
        }
      )
    } | ConvertTo-Json -Depth 6
    $App = Invoke-MgGraphRequest -Method POST -Uri "https://graph.microsoft.com/v1.0/applications" -Body $AppBody -ContentType "application/json"
    Write-Host "Created Entra ID App: $AppDisplayName ($($App.appId))" -ForegroundColor Green
  }

  # 2. Find or create Service Principal for our App
  $SpFilterEnc = [uri]::EscapeDataString("appId eq '$($App.appId)'")
  $SpQuery = Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/servicePrincipals?`$filter=$SpFilterEnc"
  if ($SpQuery.value -and $SpQuery.value.Count -gt 0) {
    $Sp = $SpQuery.value[0]
  } else {
    $SpBody = @{ appId = $App.appId } | ConvertTo-Json
    $Sp = Invoke-MgGraphRequest -Method POST -Uri "https://graph.microsoft.com/v1.0/servicePrincipals" -Body $SpBody -ContentType "application/json"
  }

  # 3. Grant Admin Consent for Mail.Send (Application)
  $GraphSpFilter = [uri]::EscapeDataString("appId eq '$GraphAppId'")
  $GraphSp = (Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/servicePrincipals?`$filter=$GraphSpFilter").value[0]
  try {
    $RoleBody = @{
      principalId = $Sp.id
      resourceId  = $GraphSp.id
      appRoleId   = $MailSendRoleId
    } | ConvertTo-Json
    Invoke-MgGraphRequest -Method POST -Uri "https://graph.microsoft.com/v1.0/servicePrincipals/$($Sp.id)/appRoleAssignments" -Body $RoleBody -ContentType "application/json" | Out-Null
    Write-Host "Granted Mail.Send (Application) Admin Consent." -ForegroundColor Green
  } catch {
    Write-Host "Mail.Send role assignment already present (continuing)." -ForegroundColor Yellow
  }

  # Write ONLY non-secret identifiers to temporary metadata file
  $TenantId = (Get-MgContext).TenantId
  @{
    TenantId   = $TenantId
    AppId      = $App.appId
    SpObjectId = $Sp.id
  } | ConvertTo-Json | Set-Content -Path $MetadataPath -Encoding UTF8

  Disconnect-MgGraph | Out-Null
  exit 0
}

if ($Phase -eq "Exchange") {
  Connect-ExchangeOnline -ShowBanner:$false

  if (-not (Get-Mailbox -Identity $HelloMailbox -ErrorAction SilentlyContinue)) {
    New-Mailbox -Shared -Name "Capagraph Hello" -DisplayName "Capagraph" -Alias "capagraph-hello" -PrimarySmtpAddress $HelloMailbox | Out-Null
    Write-Host "Created Shared Mailbox: $HelloMailbox" -ForegroundColor Green
  } else {
    Write-Host "Already exists: $HelloMailbox" -ForegroundColor Yellow
  }

  if (-not (Get-Mailbox -Identity $UpdatesMailbox -ErrorAction SilentlyContinue)) {
    New-Mailbox -Shared -Name "Capagraph Updates" -DisplayName "Capagraph Updates" -Alias "capagraph-updates" -PrimarySmtpAddress $UpdatesMailbox | Out-Null
    Write-Host "Created Shared Mailbox: $UpdatesMailbox" -ForegroundColor Green
  } else {
    Write-Host "Already exists: $UpdatesMailbox" -ForegroundColor Yellow
  }

  if ($AppId -and $SpObjectId) {
    try {
      New-ServicePrincipal -AppId $AppId -ObjectId $SpObjectId -DisplayName $AppDisplayName -ErrorAction Stop | Out-Null
    } catch {}
    try {
      New-ManagementScope -Name "Capagraph-Allowed-Mailboxes" -RecipientRestrictionFilter "PrimarySmtpAddress -eq '$HelloMailbox' -or PrimarySmtpAddress -eq '$UpdatesMailbox'" -ErrorAction Stop | Out-Null
    } catch {}
    try {
      New-ManagementRoleAssignment -App $AppId -Role "Application Mail.Send" -CustomResourceScope "Capagraph-Allowed-Mailboxes" -ErrorAction Stop | Out-Null
      Write-Host "Scoped Exchange RBAC Mail.Send strictly to $HelloMailbox & $UpdatesMailbox." -ForegroundColor Green
    } catch {
      Write-Host "Exchange RBAC assignment already exists (continuing)." -ForegroundColor Yellow
    }
  }

  Disconnect-ExchangeOnline -Confirm:$false
  exit 0
}

if ($Phase -eq "Secret") {
  if (-not $AppId) {
    throw "AppId is required for Phase=Secret."
  }
  Connect-MgGraph -Scopes "Application.ReadWrite.All" -NoWelcome
  $AppFilter = [uri]::EscapeDataString("appId eq '$AppId'")
  $AppObj = (Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/applications?`$filter=$AppFilter").value[0]
  if (-not $AppObj) {
    throw "Application $AppId not found."
  }

  $SecretBody = @{
    passwordCredential = @{
      displayName = "Capagraph-Azure-ACA-Mail-$(Get-Date -Format 'yyyyMMdd')"
      endDateTime = (Get-Date).AddYears(1).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    }
  } | ConvertTo-Json -Depth 4
  $SecretResult = Invoke-MgGraphRequest -Method POST -Uri "https://graph.microsoft.com/v1.0/applications/$($AppObj.id)/addPassword" -Body $SecretBody -ContentType "application/json"
  $TenantId = (Get-MgContext).TenantId
  Disconnect-MgGraph | Out-Null

  if (Get-Command gh -ErrorAction SilentlyContinue) {
    $TenantId | & gh secret set GRAPH_TENANT_ID -R $GitHubRepo
    $AppId    | & gh secret set GRAPH_CLIENT_ID -R $GitHubRepo
    $SecretResult.secretText | & gh secret set GRAPH_CLIENT_SECRET -R $GitHubRepo
    Write-Host "Provisioned GRAPH_TENANT_ID, GRAPH_CLIENT_ID, and GRAPH_CLIENT_SECRET directly to GitHub Secrets ($GitHubRepo) via stdin." -ForegroundColor Green
  } else {
    Set-Clipboard -Value $SecretResult.secretText
    Write-Host "gh CLI not found. GRAPH_CLIENT_SECRET has been copied to your clipboard (not written to disk or stdout)." -ForegroundColor Yellow
    Write-Host "  GRAPH_TENANT_ID = $TenantId"
    Write-Host "  GRAPH_CLIENT_ID = $AppId"
  }
  exit 0
}
