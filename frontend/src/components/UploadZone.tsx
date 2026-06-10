import { useRef, useState } from "react";

const ACCEPTED = [
  ".wav",
  ".mp3",
  ".m4a",
  ".ogg",
  ".flac",
  ".aac",
  ".opus",
  ".mp4",
  ".mov",
  ".webm",
  ".mkv",
];
const ACCEPT_ATTR = "audio/*,video/*," + ACCEPTED.join(",");

interface Props {
  file: File | null;
  onSelect: (file: File) => void;
  disabled?: boolean;
}

export default function UploadZone({ file, onSelect, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleFiles(files: FileList | null) {
    if (files && files.length > 0) {
      onSelect(files[0]);
    }
  }

  return (
    <div
      className={`upload glass ${dragging ? "upload--drag" : ""}`}
      onClick={() => !disabled && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (!disabled) handleFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        hidden
        disabled={disabled}
        onChange={(e) => handleFiles(e.target.files)}
      />

      <svg
        className="upload__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 16V4" />
        <path d="m6 10 6-6 6 6" />
        <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
      </svg>

      <div className="upload__title">
        {file ? "Changer de fichier" : "Glissez un fichier audio ici"}
      </div>
      <div className="upload__hint">
        ou cliquez pour parcourir · audio &amp; vidéo (MP3, WAV, M4A, MP4, MOV…)
        · max 1 Go
      </div>

      {file && <div className="upload__file">{file.name}</div>}
    </div>
  );
}
