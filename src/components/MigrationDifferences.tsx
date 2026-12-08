import type { Locale } from "@/data/catalog";
import type { MicrosoftFit } from "@/data/migration-checklist";
import type { MigrationReview } from "@/lib/migration-differences";

export const migrationTitle = {
  tr: "Geçiş kararını değiştirebilecek farklar",
  en: "Differences that could change the migration decision",
};

export const microsoftFitLabels: Record<MicrosoftFit, Record<Locale, string>> = {
  native: { tr: "Yerleşik", en: "Native" },
  "add-on": { tr: "Ek lisans veya ürünle", en: "Separate license or product" },
  partial: { tr: "Kısmi karşılık", en: "Partial match" },
  "documented-gap": { tr: "İncelenen ürünün belgelenen kapsamı dışında", en: "Outside the compared product’s documented scope" },
  unverified: { tr: "Eşdeğerlik doğrulanamadı", en: "Parity unverified" },
};

const evidenceNote = {
  tr: "Bu karşılaştırma resmî dokümanlara dayanır; Capagraph tarafından laboratuvarda test edildiği anlamına gelmez.",
  en: "This comparison is based on official documentation, not Capagraph lab testing.",
};
const verdict = {
  tr: "İsterseniz Planner’da kendi zorunlu gereksinimlerinizi seçip gözlemlerinizi kaydedin. Test edilmemiş ölçüt, eşdeğerlik kanıtı değildir.",
  en: "Optionally select your mandatory requirements in Planner and record your own observations. An untested requirement does not establish parity.",
};

function Source({ href, children }: { href: string; children: string }) {
  return <a href={href} className="doc-link" target="_blank" rel="noopener noreferrer">{children}</a>;
}

export function MigrationReviewContent({ review, locale }: { review: MigrationReview; locale: Locale }) {
  const tr = locale === "tr";
  return <>
    <p>{evidenceNote[locale]}</p>
    {review.cases.length > 0 && <ul className="migration-review-list">
      {review.cases.map((item) => <li key={item.id}>
        <strong>{item.title[locale]}</strong>
        <p>{item.vendorDetail[locale]} <Source href={item.vendorUrl}>{tr ? "Üretici kaynağı" : "Vendor source"}</Source></p>
        <p><strong>{microsoftFitLabels[item.microsoftFit][locale]}:</strong>{" "}{item.microsoftDetail[locale]}{" "}
          <Source href={item.microsoftUrl}>Microsoft Learn</Source> · <time dateTime={item.reviewedOn}>{item.reviewedOn}</time>
        </p>
        <p><strong>PoC:</strong> {item.test[locale]}</p>
      </li>)}
    </ul>}
    {review.documented.length > 0 && <>
      <p><strong>{tr ? "Üreticide belgelenen, eşdeğerliği test edilecek yetenekler" : "Documented vendor capabilities to test for parity"}</strong></p>
      <ul className="migration-review-list">
        {review.documented.map((item) => <li key={item.id}>
          <strong>{item.title[locale]}</strong>
          {item.level === "partial" && <> · {tr ? "Kısmi üretici desteği" : "Partial vendor support"}</>}
          <p>{item.detail[locale]} <Source href={item.vendorUrl}>{tr ? "Üretici kaynağı" : "Vendor source"}</Source> · <time dateTime={item.reviewedOn}>{item.reviewedOn}</time></p>
          <p>{microsoftFitLabels.unverified[locale]}{item.microsoftReference && <> · <Source href={item.microsoftReference}>{tr ? "Microsoft referansı" : "Microsoft reference"}</Source></>}</p>
          {item.test && <p><strong>PoC:</strong> {item.test[locale]}</p>}
          {item.acceptance && <p><strong>{tr ? "Kabul ölçütü:" : "Acceptance criterion:"}</strong> {item.acceptance[locale]}</p>}
        </li>)}
      </ul>
    </>}
    {review.cases.length === 0 && review.documented.length === 0 && <p>
      {tr ? "Bu inceleme için ürün düzeyinde yeterli kanıt yok. Bu, özelliğin olmadığı anlamına gelmez." : "There is insufficient product evidence for this review. That does not mean a feature is absent."}
    </p>}
    <p><strong>{tr ? "Kategoriye özel pilot soruları" : "Category-specific pilot checks"}</strong></p>
    <ul className="migration-review-list">{review.checklist.map((item) => <li key={item.en}>{item[locale]}</li>)}</ul>
    <p className="migration-review-guidance">{verdict[locale]}</p>
  </>;
}
