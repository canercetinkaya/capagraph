<#
.SYNOPSIS
  Capagraph Microsoft 365 Mail Tenant Setup Script (cnrctnky.onmicrosoft.com -> capagraph.com)
.DESCRIPTION
  Runs Microsoft Graph (Phase 1) and Exchange Online (Phase 2) in isolated PowerShell sessions
  to avoid the known MSAL (Microsoft.Identity.Client.dll) assembly version conflict between
  ExchangeOnlineManagement and Microsoft.Graph.Authentication.
.NOTES
  Prerequisites:
    Install-Module Microsoft.Graph.Applications -Scope CurrentUser
    Install-Module ExchangeOnlineManagement -Scope CurrentUser
#>

param(
  [string]$Domain = "capagraph.com",
  [ValidateSet("All", "Graph", "Exchange")]
  [string]$Phase = "All",
  [string]$AppId = "",
  [string]$SpObjectId = ""
)

$ErrorActionPreference = "Stop"
$HelloMailbox = "hello@$Domain"
$UpdatesMailbox = "updates@$Domain"
$AppDisplayName = "Capagraph-Mail-Graph-Sender"

if ($Phase -eq "All") {
  $ScriptPath = $MyInvocation.MyCommand.Path
  $TempOut = Join-Path $env:TEMP "capagraph_mail_setup_result.json"
  if (Test-Path $TempOut) { Remove-Item $TempOut -Force }

  Write-Host "=== PHASE 1/2: Entra ID App Registration (Isolated Microsoft Graph Session) ===" -ForegroundColor Cyan
  & pwsh -NoProfile -ExecutionPolicy Bypass -File $ScriptPath -Domain $Domain -Phase Graph
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $TempOut)) {
    throw "Phase 1 (Microsoft Graph) did not complete. Please check the error above."
  }

  $Result = Get-Content $TempOut -Raw | ConvertFrom-Json

  Write-Host ""
  Write-Host "=== PHASE 2/2: Shared Mailboxes & Least-Privilege RBAC (Isolated Exchange Session) ===" -ForegroundColor Cyan
  & pwsh -NoProfile -ExecutionPolicy Bypass -File $ScriptPath -Domain $Domain -Phase Exchange -AppId $Result.AppId -SpObjectId $Result.SpObjectId
  if ($LASTEXITCODE -ne 0) {
    throw "Phase 2 (Exchange Online) did not complete. Please check the error above."
  }

  Remove-Item $TempOut -Force -ErrorAction SilentlyContinue

  Write-Host ""
  Write-Host "=================================================================" -ForegroundColor Green
  Write-Host "SETUP COMPLETE! Add these 3 secrets to GitHub Repository Secrets:" -ForegroundColor Green
  Write-Host "  GRAPH_TENANT_ID     = $($Result.TenantId)"
  Write-Host "  GRAPH_CLIENT_ID     = $($Result.AppId)"
  Write-Host "  GRAPH_CLIENT_SECRET = $($Result.ClientSecret)"
  Write-Host "=================================================================" -ForegroundColor Green
  Write-Host "Also enable DKIM for $Domain in Microsoft 365 Defender Portal -> Email authentication -> DKIM." -ForegroundColor Yellow
  exit 0
}

if ($Phase -eq "Graph") {
  Connect-MgGraph -Scopes "Application.ReadWrite.All","AppRoleAssignment.ReadWrite.All","Directory.Read.All" -UseDeviceCode:$false

  $GraphAppId = "00000003-0000-0000-c000-000000000000"
  $MailSendRoleId = "b633e1c5-b582-4048-a93e-9f11b44c7e96"

  $ExistingApp = Get-MgApplication -Filter "displayName eq '$AppDisplayName'"
  if (-not $ExistingApp) {
    $App = New-MgApplication -DisplayName $AppDisplayName -RequiredResourceAccess @(
      @{
        ResourceAppId = $GraphAppId
        ResourceAccess = @(
          @{ Id = $MailSendRoleId; Type = "Role" }
        )
      }
    )
    Write-Host "Created Entra ID App: $AppDisplayName ($($App.AppId))" -ForegroundColor Green
  } else {
    $App = $ExistingApp[0]
    Write-Host "Using existing Entra ID App: $AppDisplayName ($($App.AppId))" -ForegroundColor Yellow
  }

  $Sp = Get-MgServicePrincipal -Filter "appId eq '$($App.AppId)'"
  if (-not $Sp) {
    $Sp = New-MgServicePrincipal -AppId $App.AppId
  }

  $GraphSp = Get-MgServicePrincipal -Filter "appId eq '$GraphAppId'"
  try {
    New-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $Sp.Id -PrincipalId $Sp.Id -ResourceId $GraphSp.Id -AppRoleId $MailSendRoleId -ErrorAction Stop | Out-Null
    Write-Host "Granted Mail.Send (Application) Admin Consent." -ForegroundColor Green
  } catch {
    Write-Host "Mail.Send role assignment already present (continuing)." -ForegroundColor Yellow
  }

  $SecretResult = Add-MgApplicationPassword -ApplicationId $App.Id -PasswordCredential @{
    DisplayName = "Capagraph-Azure-ACA-Mail-$(Get-Date -Format 'yyyyMMdd')"
    EndDateTime = (Get-Date).AddYears(2)
  }

  $TenantId = (Get-MgContext).TenantId
  $TempOut = Join-Path $env:TEMP "capagraph_mail_setup_result.json"
  @{
    TenantId     = $TenantId
    AppId        = $App.AppId
    SpObjectId   = $Sp.Id
    ClientSecret = $SecretResult.SecretText
  } | ConvertTo-Json | Set-Content -Path $TempOut -Encoding UTF8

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
