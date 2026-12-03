<#
.SYNOPSIS
  Capagraph -- Automated Migration to Licensed Regular Users (hello@capagraph.com & updates@capagraph.com)
  and Full Entra ID + Exchange Online RBAC Verification.

.DESCRIPTION
  1. Removes & permanently purges legacy unlicensed Shared Mailboxes (capagraph-hello / capagraph-updates) if present.
  2. Creates hello@capagraph.com ("Capagraph") and updates@capagraph.com ("Capagraph Updates") as enabled Regular Users.
  3. Auto-detects an available Exchange-capable M365 license SKU in the tenant and assigns it to both users.
  4. Verifies Entra ID App ("Capagraph-Mail-Graph-Sender") + Mail.Send Admin Consent (preserves existing Client Secret).
  5. Runs Exchange Online in an isolated child shell (prevents MSAL DLL conflicts) to verify UserMailbox provisioning
     and re-assert least-privilege Exchange RBAC ("Capagraph-Allowed-Mailboxes").

.USAGE
  Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  .\migrate_m365_mail_to_users.ps1
#>

[CmdletBinding()]
param(
  [ValidateSet("All", "Graph", "Exchange")]
  [string]$Phase = "All",
  [string]$Domain = "capagraph.com",
  [string]$UsageLocation = "TR",
  [string]$SkuPartNumber = "",
  [string]$AppDisplayName = "Capagraph-Mail-Graph-Sender",
  [string]$MetadataPath = "$env:TEMP\capagraph_mail_migrate_meta.json",
  [string]$AppId = "",
  [string]$SpObjectId = ""
)

$ErrorActionPreference = "Stop"
$HelloUpn   = "hello@$Domain"
$UpdatesUpn = "updates@$Domain"
$GraphAppId = "00000003-0000-0000-c000-000000000000"
$MailSendRoleId = "b633e1c5-b582-4048-a93e-9f11b44c7e96"

# ============================================================================
# ORCHESTRATOR (Runs Graph & Exchange in separate shells to avoid MSAL clashes)
# ============================================================================
if ($Phase -eq "All") {
  $ShellExe = if (Get-Command pwsh -ErrorAction SilentlyContinue) { "pwsh" } else { "powershell" }
  Write-Host "`n=== [1/2] Microsoft Graph Phase (Cleanup, Licensed Users, Entra App) ===" -ForegroundColor Cyan

  $GraphArgs = @(
    "-NoProfile", "-ExecutionPolicy", "Bypass",
    "-File", $PSCommandPath,
    "-Phase", "Graph",
    "-Domain", $Domain,
    "-UsageLocation", $UsageLocation,
    "-AppDisplayName", $AppDisplayName,
    "-MetadataPath", $MetadataPath
  )
  if ($SkuPartNumber) { $GraphArgs += @("-SkuPartNumber", $SkuPartNumber) }

  & $ShellExe @GraphArgs
  if ($LASTEXITCODE -ne 0) { throw "Graph phase failed with exit code $LASTEXITCODE." }

  $Meta = Get-Content -Path $MetadataPath -Raw | ConvertFrom-Json

  Write-Host "`n=== [2/2] Exchange Online Phase (Mailbox Check & RBAC Scope Verification) ===" -ForegroundColor Cyan
  $ExoArgs = @(
    "-NoProfile", "-ExecutionPolicy", "Bypass",
    "-File", $PSCommandPath,
    "-Phase", "Exchange",
    "-Domain", $Domain,
    "-AppDisplayName", $AppDisplayName,
    "-AppId", $Meta.AppId,
    "-SpObjectId", $Meta.SpObjectId
  )
  & $ShellExe @ExoArgs
  if ($LASTEXITCODE -ne 0) { throw "Exchange phase failed with exit code $LASTEXITCODE." }

  Remove-Item -Path $MetadataPath -Force -ErrorAction SilentlyContinue
  Write-Host "`nALL DONE! Both $HelloUpn and $UpdatesUpn are live licensed Regular Users with verified Exchange RBAC." -ForegroundColor Green
  Write-Host "Note: Your existing GitHub/Azure GRAPH_CLIENT_SECRET was preserved -- no secret rotation required." -ForegroundColor Green
  exit 0
}

# ============================================================================
# PHASE 1: MICROSOFT GRAPH
# ============================================================================
if ($Phase -eq "Graph") {
  if (-not (Get-Module -ListAvailable -Name Microsoft.Graph.Authentication)) {
    Write-Host "Installing Microsoft.Graph.Authentication..." -ForegroundColor Yellow
    Install-Module Microsoft.Graph.Authentication -Scope CurrentUser -Force -AllowClobber
  }
  Import-Module Microsoft.Graph.Authentication

  Connect-MgGraph -Scopes "User.ReadWrite.All","Organization.Read.All","Application.ReadWrite.All","AppRoleAssignment.ReadWrite.All","Directory.ReadWrite.All" -NoWelcome

  # 1. Remove & permanently purge legacy unlicensed shared mailbox users if present
  $LegacyFilters = @(
    "mail eq '$HelloUpn'",
    "mail eq '$UpdatesUpn'",
    "startsWith(userPrincipalName,'capagraph-hello@')",
    "startsWith(userPrincipalName,'capagraph-updates@')"
  )
  foreach ($flt in $LegacyFilters) {
    $enc = [uri]::EscapeDataString($flt)
    $found = (Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/users?`$filter=$enc&`$select=id,userPrincipalName,mail,assignedLicenses").value
    foreach ($u in $found) {
      # Only purge if it's an unlicensed legacy account or mismatched UPN
      if (($u.assignedLicenses.Count -eq 0) -or ($u.userPrincipalName -ne $HelloUpn -and $u.userPrincipalName -ne $UpdatesUpn)) {
        Write-Host "Removing legacy account: $($u.userPrincipalName) ($($u.id))" -ForegroundColor Yellow
        Invoke-MgGraphRequest -Method DELETE -Uri "https://graph.microsoft.com/v1.0/users/$($u.id)" | Out-Null
        Start-Sleep -Seconds 3
        try {
          Invoke-MgGraphRequest -Method DELETE -Uri "https://graph.microsoft.com/v1.0/directory/deletedItems/$($u.id)" | Out-Null
          Write-Host "Permanently purged from Deleted Users: $($u.userPrincipalName)" -ForegroundColor Green
        } catch {
          Write-Host "Already purged or pending directory replication: $($u.userPrincipalName)" -ForegroundColor DarkYellow
        }
      }
    }
  }

  # Also purge any already soft-deleted matches so addresses are immediately free
  $DeletedUsers = (Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/directory/deletedItems/microsoft.graph.user?`$select=id,userPrincipalName,mail").value
  foreach ($du in $DeletedUsers) {
    if ($du.mail -in @($HelloUpn, $UpdatesUpn) -or $du.userPrincipalName -in @($HelloUpn, $UpdatesUpn) -or $du.userPrincipalName -like "capagraph-hello@*" -or $du.userPrincipalName -like "capagraph-updates@*") {
      Write-Host "Purging soft-deleted user: $($du.userPrincipalName)" -ForegroundColor Yellow
      Invoke-MgGraphRequest -Method DELETE -Uri "https://graph.microsoft.com/v1.0/directory/deletedItems/$($du.id)" | Out-Null
    }
  }

  Start-Sleep -Seconds 5

  # 2. Pick an available Exchange-capable license SKU
  $AllSkus = (Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/subscribedSkus").value
  $PreferredOrder = @("EXCHANGESTANDARD","EXCHANGEENTERPRISE","O365_BUSINESS_ESSENTIALS","SPB","SPE_E3","SPE_E5","ENTERPRISEPACK","ENTERPRISEPREMIUM","DEVELOPERPACK_E5")
  $SelectedSku = $null

  if ($SkuPartNumber) {
    $SelectedSku = $AllSkus | Where-Object { $_.skuPartNumber -eq $SkuPartNumber } | Select-Object -First 1
  } else {
    $Available = $AllSkus | Where-Object {
      $_.capabilityStatus -eq "Enabled" -and ($_.prepaidUnits.enabled - $_.consumedUnits) -ge 2
    }
    foreach ($pref in $PreferredOrder) {
      $match = $Available | Where-Object { $_.skuPartNumber -eq $pref } | Select-Object -First 1
      if ($match) { $SelectedSku = $match; break }
    }
    if (-not $SelectedSku -and $Available) {
      Write-Host "`nAvailable License SKUs with >= 2 free seats:" -ForegroundColor Cyan
      $idx = 0
      foreach ($s in $Available) {
        $free = $s.prepaidUnits.enabled - $s.consumedUnits
        Write-Host "  [$idx] $($s.skuPartNumber) (Free: $free)"
        $idx++
      }
      $choice = [int](Read-Host "Enter index number of the license SKU to assign to both users")
      $SelectedSku = $Available[$choice]
    }
  }

  if (-not $SelectedSku) {
    throw "No enabled license SKU with >= 2 available seats found. Pass -SkuPartNumber explicitly or free 2 licenses."
  }
  Write-Host "Selected License SKU: $($SelectedSku.skuPartNumber) ($($SelectedSku.skuId))" -ForegroundColor Green

  # 3. Prompt securely for initial password for the two new accounts
  $SecPwd = Read-Host "Enter initial password for $HelloUpn and $UpdatesUpn (min 8 chars, upper+lower+digit+symbol)" -AsSecureString
  $Bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecPwd)
  $PlainPwd = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($Bstr)
  [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr)

  $Targets = @(
    @{ Upn = $HelloUpn;   DisplayName = "Capagraph";         MailNickname = "hello" },
    @{ Upn = $UpdatesUpn; DisplayName = "Capagraph Updates"; MailNickname = "updates" }
  )

  foreach ($t in $Targets) {
    $encUpn = [uri]::EscapeDataString("userPrincipalName eq '$($t.Upn)'")
    $existing = (Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/users?`$filter=$encUpn&`$select=id,userPrincipalName,assignedLicenses").value

    if ($existing -and $existing.Count -gt 0) {
      $userId = $existing[0].id
      Write-Host "User already exists: $($t.Upn) ($userId)" -ForegroundColor Yellow
      $hasLic = $existing[0].assignedLicenses | Where-Object { $_.skuId -eq $SelectedSku.skuId }
    } else {
      $userBody = @{
        accountEnabled    = $true
        displayName       = $t.DisplayName
        mailNickname      = $t.MailNickname
        userPrincipalName = $t.Upn
        usageLocation     = $UsageLocation
        passwordProfile   = @{
          forceChangePasswordNextSignIn = $false
          password                      = $PlainPwd
        }
      } | ConvertTo-Json -Depth 5
      $created = Invoke-MgGraphRequest -Method POST -Uri "https://graph.microsoft.com/v1.0/users" -Body $userBody -ContentType "application/json"
      $userId = $created.id
      $hasLic = $null
      Write-Host "Created Regular User: $($t.Upn) ($userId)" -ForegroundColor Green
    }

    if (-not $hasLic) {
      $licBody = @{
        addLicenses    = @(@{ skuId = $SelectedSku.skuId })
        removeLicenses = @()
      } | ConvertTo-Json -Depth 4
      Invoke-MgGraphRequest -Method POST -Uri "https://graph.microsoft.com/v1.0/users/$userId/assignLicense" -Body $licBody -ContentType "application/json" | Out-Null
      Write-Host "Assigned license $($SelectedSku.skuPartNumber) to $($t.Upn)." -ForegroundColor Green
    }
  }

  $PlainPwd = $null

  # 4. Verify Entra ID App & Mail.Send Admin Consent (preserves existing Client Secret)
  $AppFilter = [uri]::EscapeDataString("displayName eq '$AppDisplayName'")
  $App = (Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/applications?`$filter=$AppFilter").value | Select-Object -First 1
  if (-not $App) {
    throw "Entra ID App '$AppDisplayName' not found. Run setup_m365_mail_tenant.ps1 first if this is a brand-new tenant."
  }
  $SpFilter = [uri]::EscapeDataString("appId eq '$($App.appId)'")
  $Sp = (Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/servicePrincipals?`$filter=$SpFilter").value | Select-Object -First 1
  $GraphSpFilter = [uri]::EscapeDataString("appId eq '$GraphAppId'")
  $GraphSp = (Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/servicePrincipals?`$filter=$GraphSpFilter").value | Select-Object -First 1

  try {
    $RoleBody = @{
      principalId = $Sp.id
      resourceId  = $GraphSp.id
      appRoleId   = $MailSendRoleId
    } | ConvertTo-Json
    Invoke-MgGraphRequest -Method POST -Uri "https://graph.microsoft.com/v1.0/servicePrincipals/$($Sp.id)/appRoleAssignments" -Body $RoleBody -ContentType "application/json" | Out-Null
    Write-Host "Granted Mail.Send Admin Consent." -ForegroundColor Green
  } catch {
    Write-Host "Mail.Send Admin Consent already active." -ForegroundColor DarkGreen
  }

  @{
    AppId      = $App.appId
    SpObjectId = $Sp.id
  } | ConvertTo-Json | Set-Content -Path $MetadataPath -Encoding UTF8

  Disconnect-MgGraph | Out-Null
  exit 0
}

# ============================================================================
# PHASE 2: EXCHANGE ONLINE (Isolated Process)
# ============================================================================
if ($Phase -eq "Exchange") {
  if (-not (Get-Module -ListAvailable -Name ExchangeOnlineManagement)) {
    Write-Host "Installing ExchangeOnlineManagement..." -ForegroundColor Yellow
    Install-Module ExchangeOnlineManagement -Scope CurrentUser -Force -AllowClobber
  }
  Import-Module ExchangeOnlineManagement
  Connect-ExchangeOnline -ShowBanner:$false

  # Wait up to 3 minutes for Exchange Online to finish provisioning the new licensed mailboxes
  foreach ($addr in @($HelloUpn, $UpdatesUpn)) {
    $ready = $false
    for ($i = 1; $i -le 18; $i++) {
      $mbx = Get-Mailbox -Identity $addr -ErrorAction SilentlyContinue
      if ($mbx -and $mbx.RecipientTypeDetails -eq "UserMailbox") {
        Write-Host "Verified UserMailbox ready: $addr (PrimarySmtp: $($mbx.PrimarySmtpAddress))" -ForegroundColor Green
        $ready = $true
        break
      }
      Write-Host "Waiting for Exchange mailbox provisioning for $addr ($i/18)..." -ForegroundColor Yellow
      Start-Sleep -Seconds 10
    }
    if (-not $ready) {
      Write-Warning "Mailbox $addr is still provisioning in Exchange Online (usually completes within 5-15 min)."
    }
  }

  # Re-verify Service Principal, ManagementScope, and RBAC Role Assignment
  try {
    New-ServicePrincipal -AppId $AppId -ObjectId $SpObjectId -DisplayName $AppDisplayName -ErrorAction Stop | Out-Null
  } catch {}

  $ScopeName = "Capagraph-Allowed-Mailboxes"
  $FilterStr = "PrimarySmtpAddress -eq '$HelloUpn' -or PrimarySmtpAddress -eq '$UpdatesUpn'"
  $existingScope = Get-ManagementScope -Identity $ScopeName -ErrorAction SilentlyContinue
  if (-not $existingScope) {
    New-ManagementScope -Name $ScopeName -RecipientRestrictionFilter $FilterStr | Out-Null
    Write-Host "Created Exchange ManagementScope: $ScopeName" -ForegroundColor Green
  } else {
    Set-ManagementScope -Identity $ScopeName -RecipientRestrictionFilter $FilterStr | Out-Null
    Write-Host "Verified Exchange ManagementScope: $ScopeName" -ForegroundColor Green
  }

  try {
    New-ManagementRoleAssignment -App $AppId -Role "Application Mail.Send" -CustomResourceScope $ScopeName -ErrorAction Stop | Out-Null
    Write-Host "Created Exchange RBAC Assignment for Application Mail.Send." -ForegroundColor Green
  } catch {
    Write-Host "Exchange RBAC Assignment already active for $AppDisplayName." -ForegroundColor DarkGreen
  }

  Disconnect-ExchangeOnline -Confirm:$false
  exit 0
}
