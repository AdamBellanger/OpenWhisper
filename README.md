# 🎙️ OpenWhisper

Application web de transcription audio (speech-to-text) propulsée par
[Whisper](https://github.com/openai/whisper) (OpenAI, open-source).
Interface dark minimaliste façon glassmorphism, **100 % dockerisée** — rien n'est
installé sur le host.

![Stack](https://img.shields.io/badge/stack-React%20%2B%20Express%20%2B%20Whisper-7c3aed)

## ✨ Fonctionnalités

- Drag & drop ou clic pour uploader un fichier audio (WAV, MP3, M4A, OGG, FLAC)
- Sélecteur de langue : Français, English, Détection auto
- Sélecteur de modèle Whisper : small, medium, large
- Indicateur de progression pendant la transcription
- Résultat avec bouton « Copier »
- Historique des 5 dernières transcriptions (localStorage)

## 🏗️ Architecture

```
┌──────────┐      ┌──────────┐      ┌──────────────────┐
│ frontend │ ───► │ backend  │ ───► │ whisper-service  │
│  nginx   │ /api │ Express  │ http │ Flask + Whisper  │
│  (:80)   │      │ (:3001)  │      │     (:5000)      │
└──────────┘      └──────────┘      └──────────────────┘
     ▲
     │  exposé via Nginx Proxy Manager (réseau services_default)
```

| Service           | Rôle                                              | Port (interne) |
| ----------------- | ------------------------------------------------- | -------------- |
| `frontend`        | UI React buildée, servie par nginx + reverse proxy `/api` | 80     |
| `backend`         | Passerelle Express (upload multer, forward HTTP)  | 3001           |
| `whisper-service` | API Flask interne, transcription Whisper + ffmpeg | 5000           |

Seul `frontend:80` est exposé (via Nginx Proxy Manager). Backend et
whisper-service ne sont **jamais** accessibles depuis l'extérieur.

## 📦 Prérequis

- [Docker](https://docs.docker.com/get-docker/) + plugin Docker Compose v2
- [Git](https://git-scm.com/)
- Un [Nginx Proxy Manager](https://nginxproxymanager.com/) existant exposant un
  réseau Docker `services_default` (pour le reverse proxy public)

## 🚀 Déploiement

### 1. Cloner le dépôt

```bash
git clone https://github.com/AdamBellanger/OpenWhisper.git
cd OpenWhisper
```

### 2. Configurer l'environnement

```bash
cp .env.example .env
```

Éditez `.env` si besoin. Valeurs par défaut recommandées :

```env
WHISPER_MODEL=small
WHISPER_SERVICE_URL=http://whisper-service:5000
VITE_API_URL=
```

> **Important :** laissez `VITE_API_URL` **vide** en production. Le frontend
> appelle `/api` en relatif et nginx proxifie vers le backend. Pas besoin
> d'exposer le backend publiquement.

### 3. Lancer la stack

```bash
docker compose up -d --build
```

> ⏱️ Le **premier build** télécharge le modèle Whisper (`small` ≈ 460 Mo) et
> `torch` : comptez plusieurs minutes. Le modèle est ensuite *baked* dans
> l'image — pas de cold start au démarrage.

Vérifiez que tout tourne :

```bash
docker compose ps
docker compose logs -f whisper-service   # attendez "Chargement du modèle..."
```

### 4. Configurer Nginx Proxy Manager

Le réseau `services_default` étant partagé, NPM peut joindre le frontend par son
nom de service Docker.

1. **Proxy Hosts → Add Proxy Host**
2. **Domain Names** : `whisper.votredomaine.com`
3. **Scheme** : `http`
4. **Forward Hostname / IP** : `frontend` (nom du service)
5. **Forward Port** : `80`
6. Onglet **SSL** : demandez un certificat Let's Encrypt + *Force SSL*

> Si NPM tourne dans une autre stack, vérifiez le nom exact du réseau partagé
> avec `docker network ls` et ajustez `services_default` dans
> `docker-compose.yml` (clé `networks.services_default.name`).

### 5. Tester en local (sans NPM)

Décommentez le bloc `ports` du service `frontend` dans `docker-compose.yml` :

```yaml
ports:
  - "3000:80"
```

Puis ouvrez http://localhost:3000.

## 🔄 Mise à jour

```bash
cd OpenWhisper
git pull
docker compose up -d --build
```

Les modèles téléchargés sont conservés dans le volume `whisper_cache`.

## 🧪 Développement local (hors Docker)

```bash
# Service Whisper
cd whisper-service
pip install -r requirements.txt
python app.py            # :5000

# Backend
cd ../backend
npm install
WHISPER_SERVICE_URL=http://localhost:5000 npm run dev   # :3001

# Frontend
cd ../frontend
npm install
npm run dev              # :5173 (proxy /api -> :3001)
```

## ⚙️ Variables d'environnement

| Variable              | Défaut                          | Description                                   |
| --------------------- | ------------------------------- | --------------------------------------------- |
| `WHISPER_MODEL`       | `small`                         | Modèle baked au build (`small/medium/large`)  |
| `WHISPER_SERVICE_URL` | `http://whisper-service:5000`   | URL interne du service Whisper                |
| `MAX_UPLOAD_MB`       | `1024`                          | Taille max d'upload en Mo (1024 = 1 Go)       |
| `VITE_API_URL`        | *(vide)*                        | Base d'API du frontend (vide = relatif `/api`)|

## 🔒 Confidentialité

- L'audio/vidéo uploadé n'est **jamais conservé** : le fichier temporaire est
  supprimé immédiatement après transcription (et un balayage nettoie les
  orphelins d'uploads interrompus toutes les 10 min).
- Le navigateur ne stocke que le **texte** des 5 dernières transcriptions
  (localStorage), jamais l'audio.

## 📝 Notes

- Limite d'upload : **1 Go** par défaut (`MAX_UPLOAD_MB`), alignée entre multer
  et nginx. ⚠️ **Nginx Proxy Manager** impose aussi sa propre limite : dans
  l'onglet **Advanced** du Proxy Host, ajoute `client_max_body_size 1024M;`
  sinon les gros fichiers seront rejetés (erreur 413).
- Audio **et vidéo** acceptés (MP3, WAV, M4A, FLAC, MP4, MOV, WebM, MKV…) :
  ffmpeg extrait la piste audio côté `whisper-service`.
- Un fichier de 1 Go = transcription **très longue** sur CPU ; privilégie un
  modèle léger (`tiny`/`base`/`small`) pour les gros fichiers.
- `medium` et `large` sont plus précis mais nettement plus lents sur CPU ; le
  premier appel télécharge le modèle (mis en cache dans `whisper_cache`).

## 📄 Licence

MIT
