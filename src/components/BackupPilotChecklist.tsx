import type { Locale } from "@/data/catalog";
import { BACKUP_PILOT_CHECKS, DLP_PILOT_CHECKS, EDR_PILOT_CHECKS, EMAIL_PILOT_CHECKS } from "@/data/migration-checklist";
import { decideBackupPilot, EMPTY_PILOT_RESULT, type BackupDecision, type PilotResult, type TestResult } from "@/lib/backup-pilot";

const labels: Record<TestResult, Record<Locale, string>> = {
  untested: { tr: "Test edilmedi", en: "Not tested" },
  pass: { tr: "Geçti", en: "Passed" },
  fail: { tr: "Kaldı", en: "Failed" },
};

const decisions: Record<BackupDecision, Record<Locale, string>> = {
  pending: { tr: "Karar bekliyor: zorunlu ölçütleri seçip eksik PoC sonuçlarını girin.", en: "Decision pending: select mandatory checks and enter the missing PoC results." },
  migrate: { tr: "Geçiş adayı: Microsoft seçilen zorunlu testlerin tamamını geçti.", en: "Migration candidate: Microsoft passed all selected mandatory checks." },
  keep: { tr: "Mevcut ürünü koru: zorunlu testlerin tamamını mevcut ürün geçti, Microsoft en az birini karşılamadı.", en: "Keep the incumbent: it passed all mandatory checks and Microsoft failed at least one." },
  coexist: { tr: "Birlikte kullanım adayı: her ürün farklı bir zorunlu testi karşılıyor. Birleşik tasarımı ayrıca doğrulayın.", en: "Coexistence candidate: each product covers a different mandatory check. Validate the combined design separately." },
  unmet: { tr: "Zorunlu gereksinim açık: iki ürün de en az bir aynı zorunlu testte kaldı.", en: "Mandatory requirement unmet: both products failed at least one common mandatory check." },
};

type PilotKind = keyof typeof pilotConfig;
const pilotConfig = {
  backup: { checks: BACKUP_PILOT_CHECKS, target: "Microsoft 365 Backup", tr: "Backup PoC kararı", en: "Backup PoC decision" },
  edr: { checks: EDR_PILOT_CHECKS, target: "Microsoft Defender for Endpoint", tr: "EDR/XDR PoC kararı", en: "EDR/XDR PoC decision" },
  dlp: { checks: DLP_PILOT_CHECKS, target: "Microsoft Purview Endpoint DLP", tr: "Endpoint DLP PoC kararı", en: "Endpoint DLP PoC decision" },
  email: { checks: EMAIL_PILOT_CHECKS, target: "Microsoft Defender for Office 365", tr: "Email Security / BEC PoC kararı", en: "Email Security / BEC PoC decision" },
} as const;

const emailScope = {
  tr: "Karar yalnızca seçilen güvenlik kontrolleri içindir. Posta sürekliliği, arşiv veya Microsoft 365 dışındaki posta kutuları gerekiyorsa bunları ayrıca doğrulayın.",
  en: "This decision covers only the selected security checks. Validate continuity, archiving or mailboxes outside Microsoft 365 separately if required.",
} as const;

type Results = Record<string, PilotResult>;

export function backupPilotBriefLines(results: Results, locale: Locale, kind: PilotKind) {
  return [
    decisions[decideBackupPilot(Object.values(results))][locale],
    ...(kind === "email" ? [emailScope[locale]] : []),
    ...pilotConfig[kind].checks.flatMap((check) => {
      const result = results[check.id];
      return result?.required ? [`${check.name[locale]}: Microsoft ${labels[result.microsoft][locale]} · ${locale === "tr" ? "Mevcut ürün" : "Incumbent"} ${labels[result.incumbent][locale]}. ${check.criterion[locale]}`] : [];
    }),
  ];
}

export default function BackupPilotChecklist({ results, onChange, locale, kind }: {
  kind: PilotKind;
  results: Results;
  onChange: (checkId: string, result: PilotResult) => void;
  locale: Locale;
}) {
  const tr = locale === "tr";
  const pilot = pilotConfig[kind];
  return <div className="backup-pilot-checklist">
    <h4>{pilot[locale]}</h4>
    <p>{tr ? "Bu PoC isteğe bağlıdır. Yalnızca kendi ortamınızda gözlemlediğiniz sonuçları girin; sonuçlar bu oturumda kalır." : "This PoC is optional. Enter only outcomes observed in your environment; results stay in this session."}</p>
    {kind === "email" && <p>{emailScope[locale]}</p>}
    {pilot.checks.map((check) => {
      const result = results[check.id] ?? EMPTY_PILOT_RESULT;
      return <fieldset key={check.id}>
        <legend>{check.name[locale]}</legend>
        <p>{check.criterion[locale]}</p>
        <label><input type="checkbox" checked={result.required} onChange={(e) => onChange(check.id, { ...result, required: e.target.checked })} /> {tr ? "Bizim için zorunlu" : "Mandatory for us"}</label>
        {result.required && <div className="backup-pilot-inputs">
          {(["microsoft", "incumbent"] as const).map((side) => <label key={side}>
            {side === "microsoft" ? pilot.target : (tr ? "Mevcut ürün" : "Incumbent")}
            <select value={result[side]} onChange={(e) => onChange(check.id, { ...result, [side]: e.target.value as TestResult })}>
              {(Object.keys(labels) as TestResult[]).map((value) => <option key={value} value={value}>{labels[value][locale]}</option>)}
            </select>
          </label>)}
        </div>}
      </fieldset>;
    })}
    <p aria-live="polite"><strong>{decisions[decideBackupPilot(Object.values(results))][locale]}</strong></p>
  </div>;
}
