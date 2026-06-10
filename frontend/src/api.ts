import type { Language, TranscriptionResult, WhisperModel } from "./types";

// Base d'API : vide par défaut → appels relatifs (/api/...) servis via le reverse
// proxy nginx en production. Surchargeable avec VITE_API_URL si besoin.
const API_BASE = import.meta.env.VITE_API_URL ?? "";

export function transcribe(
  file: File,
  language: Language,
  model: WhisperModel,
  onUploadProgress?: (percent: number) => void
): Promise<TranscriptionResult> {
  // XMLHttpRequest (et non fetch) pour suivre la progression de l'upload.
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    form.append("language", language);
    form.append("model", model);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/api/transcribe`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onUploadProgress) {
        onUploadProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      let data: { error?: string } & Partial<TranscriptionResult> = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* réponse non-JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data as TranscriptionResult);
      } else {
        reject(new Error(data.error || "La transcription a échoué."));
      }
    };

    xhr.onerror = () => reject(new Error("Erreur réseau pendant l'envoi."));
    xhr.ontimeout = () => reject(new Error("Délai d'attente dépassé."));

    xhr.send(form);
  });
}
