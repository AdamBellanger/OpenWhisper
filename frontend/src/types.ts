// Code langue ISO (ou "auto" pour la détection). Liste dans LanguageSelector.
export type Language = string;
export type WhisperModel = "tiny" | "base" | "small" | "medium" | "large";

export interface TranscriptionResult {
  text: string;
  language: string;
  duration: number;
  model: string;
}

export interface HistoryEntry extends TranscriptionResult {
  id: string;
  fileName: string;
  createdAt: number;
}
