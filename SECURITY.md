# Security Policy

## Supported Versions

Capagraph runs continuously from the `main` branch in production (`https://capagraph.com`). Security patches are applied directly to `main`.

| Version | Supported |
| :--- | :---: |
| `main` (live production) | ✅ |

## Security Architecture Highlights

- **Zero-PII Client-Side Processing:** Tenant CSV / Graph SKU uploads (`TenantCsvAuditPanel`) strip and block user emails/UPNs client-side before evaluation.
- **SSRF & Publisher Boundary Guard (`scripts/lib/safe_http.py`):** Autonomous crawlers block non-HTTPS schemes, loopback/RFC1918/link-local/metadata IP ranges, and cross-publisher redirects, while honoring live `robots.txt` rules.
- **Strict Content-Security-Policy (`next.config.ts`):** Enforces `object-src 'none'`, `frame-ancestors 'self'` (except explicit `/embed/*` widgets), HSTS preload, and `nosniff`.
- **Parameterized SQL Only:** Database seeding and API queries use strictly parameterized `pg` statements.

## Reporting a Vulnerability

Please **do not** open public GitHub issues for suspected security vulnerabilities.

Instead, report security findings privately via:
- **Email:** `hello@capagraph.com` (Subject: `[SECURITY] Capagraph Vulnerability Report`)
- **GitHub Private Vulnerability Reporting:** Use the **Security → Report a vulnerability** tab on this repository.

We acknowledge receipt within **48 hours** and aim to ship verified remediations within **7 days**.
