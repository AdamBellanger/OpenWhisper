const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const os = require("os");

const app = express();

const PORT = process.env.PORT || 3001;
const WHISPER_SERVICE_URL =
  process.env.WHISPER_SERVICE_URL || "http://whisper-service:5000";
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB) || 1024; // 1 Go par défaut

app.use(cors());

// Stockage temporaire des uploads dans un dossier dédié.
const uploadDir = path.join(os.tmpdir(), "openwhisper-uploads");
fs.mkdirSync(uploadDir, { recursive: true });

// Confidentialité : on ne conserve JAMAIS l'audio. Le fichier est supprimé
// juste après transcription (bloc finally), et ce balayage nettoie les
// orphelins (uploads interrompus si le client quitte le site en plein envoi).
function purgeUploads(maxAgeMs = 0) {
  let files;
  try {
    files = fs.readdirSync(uploadDir);
  } catch {
    return;
  }
  const now = Date.now();
  for (const f of files) {
    const p = path.join(uploadDir, f);
    try {
      if (now - fs.statSync(p).mtimeMs >= maxAgeMs) fs.unlinkSync(p);
    } catch {
      /* ignore */
    }
  }
}

purgeUploads(0); // purge totale au démarrage
// Toutes les 10 min, supprime les fichiers de plus de 30 min (orphelins).
setInterval(() => purgeUploads(30 * 60 * 1000), 10 * 60 * 1000).unref();

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024 },
});

app.get("/api/health", async (_req, res) => {
  try {
    const r = await fetch(`${WHISPER_SERVICE_URL}/health`);
    const whisper = await r.json();
    res.json({ status: "ok", whisper });
  } catch (err) {
    res
      .status(503)
      .json({ status: "degraded", error: "whisper-service injoignable" });
  }
});

app.post("/api/transcribe", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Aucun fichier audio fourni." });
  }

  const filePath = req.file.path;
  const language = req.body.language || "auto";
  const model = req.body.model || "small";

  try {
    // Forward du fichier au service Whisper interne via multipart/form-data.
    // openAsBlob lit le fichier en streaming → pas de chargement de 1 Go en RAM.
    const form = new FormData();
    const blob = await fs.openAsBlob(filePath);
    form.append("file", blob, req.file.originalname);
    form.append("language", language);
    form.append("model", model);

    const response = await fetch(`${WHISPER_SERVICE_URL}/transcribe`, {
      method: "POST",
      body: form,
    });

    const data = await response.json();
    if (!response.ok) {
      return res
        .status(response.status)
        .json({ error: data.error || "Transcription échouée." });
    }

    res.json(data);
  } catch (err) {
    console.error("Erreur transcription:", err);
    res.status(500).json({ error: "Erreur interne lors de la transcription." });
  } finally {
    // Suppression du fichier temporaire dans tous les cas.
    fs.promises.unlink(filePath).catch(() => {});
  }
});

// Gestion des erreurs multer (ex : fichier trop volumineux).
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      const label =
        MAX_UPLOAD_MB >= 1024
          ? `${(MAX_UPLOAD_MB / 1024).toFixed(MAX_UPLOAD_MB % 1024 ? 1 : 0)} Go`
          : `${MAX_UPLOAD_MB} Mo`;
      return res
        .status(413)
        .json({ error: `Fichier trop volumineux (max ${label}).` });
    }
    return res.status(400).json({ error: err.message });
  }
  return res.status(500).json({ error: "Erreur serveur." });
});

app.listen(PORT, () => {
  console.log(`Backend OpenWhisper à l'écoute sur le port ${PORT}`);
  console.log(`Whisper service : ${WHISPER_SERVICE_URL}`);
});
