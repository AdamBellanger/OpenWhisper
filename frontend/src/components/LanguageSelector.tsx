import { useEffect, useRef, useState } from "react";
import type { Language } from "../types";

interface Props {
  value: Language;
  onChange: (value: Language) => void;
  disabled?: boolean;
}

export const LANGUAGES: { value: Language; label: string; flag: string }[] = [
  { value: "auto", label: "Détection auto", flag: "🌐" },
  { value: "fr", label: "Français", flag: "🇫🇷" },
  { value: "en", label: "English", flag: "🇬🇧" },
  { value: "es", label: "Español", flag: "🇪🇸" },
  { value: "de", label: "Deutsch", flag: "🇩🇪" },
  { value: "it", label: "Italiano", flag: "🇮🇹" },
  { value: "pt", label: "Português", flag: "🇵🇹" },
  { value: "nl", label: "Nederlands", flag: "🇳🇱" },
  { value: "pl", label: "Polski", flag: "🇵🇱" },
  { value: "sv", label: "Svenska", flag: "🇸🇪" },
  { value: "da", label: "Dansk", flag: "🇩🇰" },
  { value: "fi", label: "Suomi", flag: "🇫🇮" },
  { value: "no", label: "Norsk", flag: "🇳🇴" },
  { value: "el", label: "Ελληνικά", flag: "🇬🇷" },
  { value: "cs", label: "Čeština", flag: "🇨🇿" },
  { value: "ro", label: "Română", flag: "🇷🇴" },
  { value: "hu", label: "Magyar", flag: "🇭🇺" },
  { value: "uk", label: "Українська", flag: "🇺🇦" },
  { value: "ru", label: "Русский", flag: "🇷🇺" },
  { value: "tr", label: "Türkçe", flag: "🇹🇷" },
];

export default function LanguageSelector({ value, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const current =
    LANGUAGES.find((l) => l.value === value) ?? LANGUAGES[0];

  // Fermeture au clic extérieur + touche Échap.
  useEffect(() => {
    if (!open) return;

    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function select(lang: Language) {
    onChange(lang);
    setOpen(false);
  }

  return (
    <div className="field">
      <label className="field__label">Langue</label>
      <div className="dd" ref={ref}>
        <button
          type="button"
          className="dd__button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="dd__current">
            <span className="dd__flag">{current.flag}</span>
            {current.label}
          </span>
          <svg
            className={`dd__chevron ${open ? "is-open" : ""}`}
            viewBox="0 0 12 8"
            aria-hidden="true"
          >
            <path
              d="M1 1.5 6 6.5l5-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {open && (
          <ul className="dd__menu glass" role="listbox">
            {LANGUAGES.map((lang) => (
              <li key={lang.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={lang.value === value}
                  className={`dd__option ${
                    lang.value === value ? "is-selected" : ""
                  }`}
                  onClick={() => select(lang.value)}
                >
                  <span className="dd__flag">{lang.flag}</span>
                  {lang.label}
                  {lang.value === value && (
                    <svg
                      className="dd__check"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 8.5 6.5 12 13 4.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
