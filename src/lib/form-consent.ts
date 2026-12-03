import { policyVersion } from "../../config/legal_jurisdictions.json";

export const FORM_CONSENT_POLICY_VERSION = policyVersion;

export function getFormConsentError(
  body: { consentAccepted?: unknown; policyVersion?: unknown } | null,
  locale: "tr" | "en"
): string | null {
  if (body?.consentAccepted !== true) {
    return locale === "tr"
      ? "Devam etmek için gizlilik onayını işaretleyin."
      : "Accept the privacy notice to continue.";
  }
  if (body.policyVersion !== FORM_CONSENT_POLICY_VERSION) {
    return locale === "tr"
      ? "Gizlilik politikası sürümü güncel değil. Sayfayı yenileyip tekrar onay verin."
      : "The privacy policy version is out of date. Refresh the page and confirm your consent again.";
  }
  return null;
}
