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
      <a className="doc-link" href={candidateUrl} target="_blank" rel="noopener noreferrer">
        {tr ? "Otomatik kaynak · yeniden kontrol edin ↗" : "Automated source · check scope ↗"}
      </a>
    </div>
  );
}
