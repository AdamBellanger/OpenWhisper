FROM python:3.11-slim

# ffmpeg est requis par Whisper pour décoder l'audio.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# torch est lourd : on installe d'abord les deps pour profiter du cache Docker.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Modèle par défaut téléchargé au build → baked dans l'image (pas de cold start).
ARG WHISPER_MODEL=small
ENV WHISPER_MODEL=${WHISPER_MODEL}
RUN python -c "import whisper; whisper.load_model('${WHISPER_MODEL}')"

COPY app.py .

EXPOSE 5000

# 1 worker : la transcription est CPU-bound, on sérialise les requêtes.
# --timeout 0 : pas de timeout, une transcription peut être longue.
# --preload : charge le modèle dans le master avant le fork.
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "1", "--timeout", "0", "--preload", "app:app"]
