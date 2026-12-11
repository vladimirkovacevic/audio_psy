# Audio Psy

Audio transcription & psychotherapist summary tool for Serbian and English.

## Architecture

- **Backend** (Python + FastAPI) — runs on your server, exposed via Cloudflare tunnel
- **Frontend** (React + Vite + Tailwind) — deployed to Vercel

## Backend

Runs locally and is tunneled via Cloudflare. Transcribes audio using Groq Whisper (`whisper-large-v3-turbo`), then refines the transcript and generates a structured psychotherapist summary using Groq LLM (`llama-3.3-70b-versatile`).

Audio files are processed in a temp file and **deleted immediately** — never saved permanently.

### Login credentials
Set in the backend `.env` as `APP_USERNAME` and `APP_PASSWORD`. The frontend contains no
credentials: the user types them at login and they are verified via `/api/auth/check`.

### Backend env (`.env` — not committed)
```
GROQ_API_KEY=your_groq_api_key
APP_USERNAME=your_username
APP_PASSWORD=your_password
STT_MODEL=whisper-large-v3-turbo
LLM_MODEL=llama-3.3-70b-versatile
```

## Frontend

Deployed to Vercel. Requires one env var:

```
VITE_BACKEND_URL=https://your-tunnel-url.trycloudflare.com
```

## Deployment

1. Backend: run `uvicorn backend.main:app --host 0.0.0.0 --port 8000`
2. Create Cloudflare tunnel: `cloudflared tunnel --url http://localhost:8000`
3. Copy the tunnel URL to Vercel as `VITE_BACKEND_URL`
4. Push to GitHub and connect to Vercel
