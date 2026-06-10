import type { CSSProperties } from "react";
import type { WhisperModel } from "../types";

interface Props {
  value: WhisperModel;
  onChange: (value: WhisperModel) => void;
  disabled?: boolean;
}

const OPTIONS: { value: WhisperModel; label: string }[] = [
  { value: "tiny", label: "Tiny" },
  { value: "base", label: "Base" },
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

export default function ModelSelector({ value, onChange, disabled }: Props) {
  const activeIndex = Math.max(
    0,
    OPTIONS.findIndex((o) => o.value === value)
  );

  const pillStyle = {
    "--count": OPTIONS.length,
    "--index": activeIndex,
  } as CSSProperties;

  return (
    <div className="field">
      <label className="field__label">Modèle Whisper</label>
      <div
        className={`pill ${disabled ? "pill--disabled" : ""}`}
        style={pillStyle}
        role="radiogroup"
        aria-label="Modèle Whisper"
      >
        {/* Indicateur liquid glass qui glisse vers le segment actif */}
        <span className="pill__glass" aria-hidden="true" />

        {OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={opt.value === value}
            className={`pill__seg ${opt.value === value ? "is-active" : ""}`}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
