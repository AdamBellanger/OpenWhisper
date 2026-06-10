import os
import tempfile
import time

import whisper
from flask import Flask, jsonify, request

app = Flask(__name__)

# Modèle chargé une seule fois au démarrage (baked dans l'image au build).
DEFAULT_MODEL = os.environ.get("WHISPER_MODEL", "small")
ALLOWED_MODELS = {"tiny", "base", "small", "medium", "large"}

# Cache des modèles chargés en mémoire pour éviter de recharger à chaque requête.
_loaded_models = {}


def get_model(name: str):
    if name not in ALLOWED_MODELS:
        name = DEFAULT_MODEL
    if name not in _loaded_models:
        app.logger.info("Chargement du modèle Whisper '%s'...", name)
        _loaded_models[name] = whisper.load_model(name)
    return _loaded_models[name]


@app.route("/health", methods=["GET"])
def health():
    return jsonify(
        {
            "status": "ok",
            "default_model": DEFAULT_MODEL,
            "loaded_models": list(_loaded_models.keys()),
        }
    )


@app.route("/transcribe", methods=["POST"])
def transcribe():
    if "file" not in request.files:
        return jsonify({"error": "Aucun fichier audio fourni (champ 'file')."}), 400

    audio = request.files["file"]
    if audio.filename == "":
        return jsonify({"error": "Nom de fichier vide."}), 400

    language = request.form.get("language", "auto")
    model_name = request.form.get("model", DEFAULT_MODEL)

    # Whisper attend None pour la détection automatique.
    whisper_language = None if language in ("auto", "", None) else language

    suffix = os.path.splitext(audio.filename)[1] or ".audio"
    tmp_fd, tmp_path = tempfile.mkstemp(suffix=suffix)
    os.close(tmp_fd)

    try:
        audio.save(tmp_path)

        model = get_model(model_name)

        started = time.time()
        result = model.transcribe(
            tmp_path,
            language=whisper_language,
            fp16=False,  # CPU : fp16 non supporté.
        )
        duration = round(time.time() - started, 2)

        return jsonify(
            {
                "text": result.get("text", "").strip(),
                "language": result.get("language", language),
                "duration": duration,
                "model": model_name if model_name in ALLOWED_MODELS else DEFAULT_MODEL,
            }
        )
    except Exception as exc:  # noqa: BLE001
        app.logger.exception("Erreur de transcription")
        return jsonify({"error": f"Transcription échouée : {exc}"}), 500
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


# Préchargement du modèle par défaut au démarrage (gunicorn --preload ou exécution
# directe) pour réduire le cold start de la première transcription.
get_model(DEFAULT_MODEL)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
