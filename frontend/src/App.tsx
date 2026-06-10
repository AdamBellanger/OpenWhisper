import { useEffect, useState } from "react";
import Background from "./components/Background";
import BurgerMenu from "./components/BurgerMenu";
import UploadZone from "./components/UploadZone";
import LanguageSelector from "./components/LanguageSelector";
import ModelSelector from "./components/ModelSelector";
import TranscriptResult from "./components/TranscriptResult";
import { transcribe } from "./api";
import type {
  HistoryEntry,
  Language,
  TranscriptionResult,
  WhisperModel,
} from "./types";

const HISTORY_KEY = "openwhisper.history";
const HISTORY_LIMIT = 5;

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<Language>("auto");
  const [model, setModel] = useState<WhisperModel>("small");
  const [loading, setLoading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranscriptionResult | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  function persistHistory(entries: HistoryEntry[]) {
    setHistory(entries);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
  }

  async function handleTranscribe() {
    if (!file || loading) return;
    setLoading(true);
    setUploadPct(0);
    setError(null);
    setResult(null);

    try {
      const res = await transcribe(file, language, model, setUploadPct);
      setResult(res);

      const entry: HistoryEntry = {
        ...res,
        id: crypto.randomUUID(),
        fileName: file.name,
        createdAt: Date.now(),
      };
      persistHistory([entry, ...history].slice(0, HISTORY_LIMIT));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Background />
      <BurgerMenu />
      <div className="app">
        <header className="app__header">
        <div className="app__logo">
          🎙️ <span>OpenWhisper</span>
        </div>
        <p className="app__tagline">
          Transcription audio rapide et privée, propulsée par Whisper.
        </p>
      </header>

      <section className="card glass glass--hover">
        <UploadZone file={file} onSelect={setFile} disabled={loading} />

        <div className="controls" style={{ marginTop: 18 }}>
          <LanguageSelector
            value={language}
            onChange={setLanguage}
            disabled={loading}
          />
        </div>

        <div style={{ marginTop: 14 }}>
          <ModelSelector value={model} onChange={setModel} disabled={loading} />
        </div>

        <div style={{ marginTop: 18 }}>
          {loading ? (
            <div className="progress-box">
              {uploadPct < 100 ? (
                <>
                  <div className="progress-row">
                    <span>Envoi du fichier…</span>
                    <span>{uploadPct}%</span>
                  </div>
                  <div className="bar">
                    <div
                      className="bar__fill"
                      style={{ width: `${uploadPct}%` }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="progress-row">
                    <span className="progress-label">
                      <span className="spinner" /> Transcription en cours…
                    </span>
                  </div>
                  <div className="bar bar--indeterminate">
                    <div className="bar__fill" />
                  </div>
                  <p className="progress-hint">
                    Selon la taille du fichier et le modèle, cela peut prendre
                    plusieurs minutes. Garde l'onglet ouvert.
                  </p>
                </>
              )}
            </div>
          ) : (
            <button
              className="btn"
              onClick={handleTranscribe}
              disabled={!file}
            >
              Transcrire
            </button>
          )}
        </div>

        {error && (
          <div className="error" style={{ marginTop: 18 }}>
            {error}
          </div>
        )}
      </section>

      {result && <TranscriptResult result={result} />}

      {history.length > 0 && (
        <section className="card glass">
          <h2 className="history__title">Transcriptions récentes</h2>
          {history.map((entry) => (
            <div
              key={entry.id}
              className="history__item"
              onClick={() => setResult(entry)}
            >
              <div className="history__item-name">{entry.fileName}</div>
              <div className="history__item-preview">
                {entry.text || "(vide)"}
              </div>
            </div>
          ))}
        </section>
      )}

      </div>

      <footer className="footer">
        <span className="footer__pill glass">OpenWhisper</span>
        <span className="footer__pill glass">Made by Adam Bellanger</span>
        <a
          className="footer__pill glass"
          href="https://github.com/AdamBellanger/OpenWhisper"
          target="_blank"
          rel="noreferrer"
        >
          GitHub
        </a>
      </footer>
    </>
  );
}
