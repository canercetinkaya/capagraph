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

## LinkedIn and Instagram activation

Both jobs stay disabled unless the repository owner explicitly sets the corresponding repository variable `SOCIAL_LINKEDIN_ENABLED` or `SOCIAL_INSTAGRAM_ENABLED` to `true`. Separate environment and provider keys, main only; never run against a fork. Confirm the environment's deployment branch rule is `main` before putting any secret in it. GitHub claim refs prevent retries after unclear writes.

- **LinkedIn**, daily 12:00 TRT if an approved topic is available: create/select a real Capagraph Company Page, grant the authorized human Page organic posting access, and use a Community Management app with `w_organization_social` plus the approved organization ACL read scope. In `social-linkedin`, set secret `LINKEDIN_ACCESS_TOKEN` and variables `LINKEDIN_ORGANIZATION_ID`, `LINKEDIN_VERSION`, `LINKEDIN_TOKEN_EXPIRES_ON` (UTC date, YYYY-MM-DD). Use an active API version for the app. The supplied /in/ member account is not a brand publishing target. Queue entries require `publishLinkedin: true` plus reviewed `linkedinText`.
- **Instagram**, Mondays 12:30 TRT if an approved Reel is available: authorize the Professional `@capagraph` account via Meta's Instagram Login. Verify current content publishing scopes with the app. In `social-instagram`, set secret `INSTAGRAM_ACCESS_TOKEN` and variables `INSTAGRAM_ACCOUNT_ID`, `INSTAGRAM_API_VERSION`, `INSTAGRAM_TOKEN_EXPIRES_ON`. Queue entries require `publishInstagram: true` and `instagramClip: {video_url, sha256, caption}`, served directly as `https://capagraph.com/social-assets/<sha256>.mp4`; no expiring or redirected URL. Confirm the profile link before using 'link in bio'. The current queue contains no approved Instagram upload. The runner verifies media and reads the confirmed processing state before posting.
- **Reddit**: [manual draft and platform approval policy](reddit-channel.md). No secret, API or public write configured.

Neither runner renews LinkedIn or Instagram authorization by itself. Renew tokens in the provider console or via a reviewed provider-specific vault flow before `*_TOKEN_EXPIRES_ON`. The workflow stops if fewer than three days remain. Switch off by deleting the respective enable variable. The human account owner must grant OAuth; never put credentials into chat or code.

## Credential preflight: verify without posting

Leave all production enable switches off. In Actions, manually select **Capagraph Social Account Check - No Post** on `main`. The normal publisher workflows' manual buttons are **not** connection tests. This dedicated preflight does not read the queue, reserve any slot, refresh or rotate credentials, create media containers, publish, or write to the repository. A passing result proves identity (Instagram/X) or the configured Company Page role (LinkedIn), not permission to publish or successful upload.

X needs a temporary already-issued user access token in `X_VERIFY_ACCESS_TOKEN` (not a refresh token); X credits must be authorized separately before opting in to the single account lookup. Remove the temporary verify token after the check. For LinkedIn and Instagram, use the same protected environment credentials and IDs as production, without enabling the send flags. No Reddit or YouTube check is added here.
