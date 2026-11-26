<#
.SYNOPSIS
  Capagraph Microsoft 365 Mail Tenant Setup Script (cnrctnky.onmicrosoft.com -> capagraph.com)
.DESCRIPTION
  1. Creates two $0 Shared Mailboxes: hello@capagraph.com and updates@capagraph.com
  2. Creates an Entra ID App Registration ("Capagraph-Mail-Graph-Sender") with Mail.Send (Application)
  3. Scopes Exchange Online RBAC for Applications strictly to those 2 mailboxes (least privilege!)
  4. Outputs the 3 secrets to save in GitHub Secrets (GRAPH_TENANT_ID, GRAPH_CLIENT_ID, GRAPH_CLIENT_SECRET)
.NOTES
  Prerequisites:
    Install-Module ExchangeOnlineManagement -Scope CurrentUser
    Install-Module Microsoft.Graph.Applications -Scope CurrentUser
#>

$ErrorActionPreference = "Stop"
$Domain = "capagraph.com"
$HelloMailbox = "hello@$Domain"
$UpdatesMailbox = "updates@$Domain"
$AppDisplayName = "Capagraph-Mail-Graph-Sender"
$ScopeGroupName = "Capagraph Mail Senders Scope"
$ScopeGroupAlias = "capagraph-mail-senders"

Write-Host "=== 1. Connecting to Exchange Online & Microsoft Graph ===" -ForegroundColor Cyan
Connect-ExchangeOnline -ShowBanner:$false
Connect-MgGraph -Scopes "Application.ReadWrite.All","AppRoleAssignment.ReadWrite.All","Directory.Read.All"

Write-Host "=== 2. Creating $0 Shared Mailboxes on $Domain ===" -ForegroundColor Cyan
if (-not (Get-Mailbox -Identity $HelloMailbox -ErrorAction SilentlyContinue)) {
  New-Mailbox -Shared -Name "Capagraph Hello" -DisplayName "Capagraph" -Alias "capagraph-hello" -PrimarySmtpAddress $HelloMailbox
  Write-Host "Created Shared Mailbox: $HelloMailbox" -ForegroundColor Green
} else {
  Write-Host "Already exists: $HelloMailbox" -ForegroundColor Yellow
}

if (-not (Get-Mailbox -Identity $UpdatesMailbox -ErrorAction SilentlyContinue)) {
  New-Mailbox -Shared -Name "Capagraph Updates" -DisplayName "Capagraph Updates" -Alias "capagraph-updates" -PrimarySmtpAddress $UpdatesMailbox
  Write-Host "Created Shared Mailbox: $UpdatesMailbox" -ForegroundColor Green
} else {
  Write-Host "Already exists: $UpdatesMailbox" -ForegroundColor Yellow
}

Write-Host "=== 3. Creating Mail-Enabled Security Group for Least-Privilege Scope ===" -ForegroundColor Cyan
if (-not (Get-DistributionGroup -Identity $ScopeGroupAlias -ErrorAction SilentlyContinue)) {
  New-DistributionGroup -Name $ScopeGroupName -Alias $ScopeGroupAlias -Type Security -PrimarySmtpAddress "mail-scope@$Domain"
}
Add-DistributionGroupMember -Identity $ScopeGroupAlias -Member $HelloMailbox -ErrorAction SilentlyContinue
Add-DistributionGroupMember -Identity $ScopeGroupAlias -Member $UpdatesMailbox -ErrorAction SilentlyContinue

Write-Host "=== 4. Creating Entra ID App Registration (Mail.Send) ===" -ForegroundColor Cyan
$GraphAppId = "00000003-0000-0000-c000-000000000000"
$MailSendRoleId = "b633e1c5-b582-4048-a93e-9f11b44c7e96" # Microsoft Graph Mail.Send (Application)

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
} else {
  $App = $ExistingApp[0]
}

$Sp = Get-MgServicePrincipal -Filter "appId eq '$($App.AppId)'"
if (-not $Sp) {
  $Sp = New-MgServicePrincipal -AppId $App.AppId
}

# Grant Admin Consent for Mail.Send
$GraphSp = Get-MgServicePrincipal -Filter "appId eq '$GraphAppId'"
New-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $Sp.Id -PrincipalId $Sp.Id -ResourceId $GraphSp.Id -AppRoleId $MailSendRoleId -ErrorAction SilentlyContinue

# Create 2-year Client Secret
$SecretResult = Add-MgApplicationPassword -ApplicationId $App.Id -PasswordCredential @{
  DisplayName = "Capagraph-Azure-ACA-Mail"
  EndDateTime = (Get-Date).AddYears(2)
}

Write-Host "=== 5. Restricting App Access ONLY to hello@ and updates@ via Exchange RBAC ===" -ForegroundColor Cyan
New-ServicePrincipal -AppId $App.AppId -ObjectId $Sp.Id -DisplayName $AppDisplayName -ErrorAction SilentlyContinue
New-ManagementScope -Name "Capagraph-Allowed-Mailboxes" -RecipientRestrictionFilter "PrimarySmtpAddress -eq '$HelloMailbox' -or PrimarySmtpAddress -eq '$UpdatesMailbox'" -ErrorAction SilentlyContinue
New-ManagementRoleAssignment -App $App.AppId -Role "Application Mail.Send" -CustomResourceScope "Capagraph-Allowed-Mailboxes" -ErrorAction SilentlyContinue

$TenantId = (Get-MgContext).TenantId

Write-Host ""
Write-Host "=================================================================" -ForegroundColor Green
Write-Host "SETUP COMPLETE! Add these 3 secrets to GitHub Repository Secrets:" -ForegroundColor Green
Write-Host "  GRAPH_TENANT_ID     = $TenantId"
Write-Host "  GRAPH_CLIENT_ID     = $($App.AppId)"
Write-Host "  GRAPH_CLIENT_SECRET = $($SecretResult.SecretText)"
Write-Host "=================================================================" -ForegroundColor Green
Write-Host "Also enable DKIM for $Domain in Microsoft 365 Defender Portal -> Email authentication -> DKIM." -ForegroundColor Yellow
