# Capagraph social operations handoff

**Safe initial state:** the daily evidence workflow produces a GitHub artifact, not a post. The older twice-weekly internal preview email stays; the legacy workflow is no longer an automatic publisher. Do not run the legacy Python entry point with `--publish`. No credential is required for previews. The first sample is a dated English Teams restore brief; days without a reviewed topic are skipped.

## Content and measurement

- Schedule no more than one approved editorial topic a day. Link to an exact Capagraph comparison when available. Cite current official material and distinguish documented, unverified and lab-tested; prohibit unverified licensing, scores and marketing absolutes. Put English narration and Turkish subtitles on the newsletter's separate weekly 9:16 video.
- Add channel-specific UTM links, verify canonical landing pages, and measure actual referred visits plus comparison-to-Planner actions. For YouTube Shorts, use a tracked channel profile link (description/comment URLs are not clickable). Post impressions are not website visits. Reassess after four weeks rather than interpreting a day of organic-search fluctuation.
- Use Capagraph editorial records as the source, not vendor slogans or auto-generated newsletter output. If the source row changes, the pipeline blocks. Add future scheduled entries only after editorial review; do not use the daily date as an excuse to repeat a topic.

## Connect the right accounts

Use a dedicated protected GitHub Actions environment such as `social-production`. A channel owner grants access in the provider console and adds values directly in GitHub Actions Secrets or an approved vault. Never put credentials in chat, a pull request, or a browser automation log. GitHub Secrets are good for service credentials; use secure mutable storage (for example Key Vault with workload identity) for refresh tokens that rotate. Do not assume existing secrets work.

| Channel | Next step | Verify before live |
| --- | --- | --- |
| X @capagraph | Official X API user authorization, app costs/limits and write scope; store client secrets securely. | Authorized identity resolves to @capagraph, official app approved, rotating refresh token retained. No browser scripting or DM/reply automation. |
| LinkedIn | Use a real admin's OAuth authorization for a Capagraph Company Page, not the supplied /in/ profile. | Page organization URN, role, current Posts API version and organization write scope; don't connect the personal profile as the brand. |
| YouTube @Capagraph | Authorize the account that actually manages the Capagraph channel in Google Cloud; validate channel identity before any upload. | Expected channel identity; upload one test with `status.privacyStatus=private` set explicitly first and verify the EN audio and TR captions, not the personal channel. Check current API and any project restrictions. |
| Instagram @capagraph | Verify the account is eligible for Meta's Instagram professional publishing API, grant only the required scope, and prepare a safe asset upload. | Exact account ID and handle, upload/processing status, only then permit a Reel or post. |
| Reddit u/capagraph | Draft only. | A human checks each community's rules and posts if appropriate. No repeated cross-posts, voting, replies or unsolicited outreach. |

## Public release gate (not enabled in this PR)

Build and verify a provider-specific adapter against mock fixtures first. Bind the final approved account ID and content digest. Store a durable claim keyed by topic + date + channel and the returned post ID; an ambiguous timeout requires reconciliation, not a blind retry. Start with one reviewed channel and one approved pilot. Activate recurring public publication only after the right account, format, tariff, publishing scope and stop switch are verified. No scheduled public writes are enabled here.

## X activation checklist

The X publisher is installed separately from the no-send preview. Leave the repository variable `SOCIAL_X_ENABLED` unset until the Capagraph owner verifies API billing/quota, channel identity and provider authorization. Restrict the protected `social-production` environment to main; do not add a recurring required reviewer once the initial activation is approved. In the X Developer Console authorize the app with PKCE scopes `tweet.read tweet.write users.read offline.access`. Capture the exact @capagraph user ID, not just a display name. Use a confidential-client credential (Basic authorization on refresh).

Configure environment secrets `X_SOCIAL_CLIENT_ID`, `X_SOCIAL_CLIENT_SECRET`, `SOCIAL_AZURE_CLIENT_ID`, `SOCIAL_AZURE_TENANT_ID`, and `SOCIAL_AZURE_SUBSCRIPTION_ID`; configure repo variables `X_SOCIAL_ACCOUNT_ID`, `X_SOCIAL_KEY_VAULT`, and `X_SOCIAL_REFRESH_SECRET_NAME`. Configure short-scope Azure federated identity (GitHub environment subject) and grant only get/set for the dedicated refresh token secret in the chosen vault. The initial token goes to that vault directly. A returned replacement token is stored before publishing. No token is printed, written to an artifact, added to code, or transmitted in chat.

Only explicitly queued `publishX=true` records may publish. Dates are in Istanbul time. The runner validates official-source metadata and @capagraph's ID and username before permanently reserving a day and a topic under GitHub refs. No forced retry: reconcile any uncertain outcome on X before allowing future edits. GitHub run output includes only status and the returned public post link. Turn off immediately by unsetting `SOCIAL_X_ENABLED`. If costs/permissions aren't approved or there is no eligible topic, maintain the no-send state.
