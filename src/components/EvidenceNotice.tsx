export default function EvidenceNotice({ conflict, candidateUrl, reviewed, tr }: {
  conflict: boolean;
  candidateUrl?: string;
  reviewed: boolean;
  tr: boolean;
}) {
  if (!candidateUrl || (reviewed && !conflict)) return null;
  return (
    <div className="v9-disclosure">
      {conflict && <strong>{tr ? "Kanıtlar uyuşmuyor. " : "Evidence conflict. "}</strong>}
      {tr ? "Otomatik kayıt puana dahil edilmedi." : "The automated record was excluded from scoring."}
    </div>
  );
}
