import { useState } from "react";
import type { TranscriptionResult } from "../types";

interface Props {
  result: TranscriptionResult;
}

export default function TranscriptResult({ result }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard indisponible */
    }
  }

  return (
    <div className="card glass">
      <div className="result__head">
        <span className="result__title">Transcription</span>
        <button className="btn btn--ghost" onClick={copy}>
          {copied ? "✓ Copié" : "Copier"}
        </button>
      </div>

      <div className="result__meta">
        <span className="chip">Langue : {result.language}</span>
        <span className="chip">Modèle : {result.model}</span>
        <span className="chip">{result.duration}s de traitement</span>
      </div>

      <p className="result__text">{result.text || "(Aucun texte détecté)"}</p>
    </div>
  );
}
