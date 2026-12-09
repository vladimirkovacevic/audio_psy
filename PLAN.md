# Audio Psy — Project Plan

## Overview
Web tool for transcribing audio files (Serbian or English) using Groq Whisper, then refining the transcript and generating a structured psychotherapist summary using Groq LLM. Audio files are never saved permanently.

## Repo
- GitHub: `https://github.com/vladimirkovacevic/audio_psy`
- Branch: `main`

## Architecture

### Backend (Python + FastAPI) — runs on this server, exposed via Cloudflare tunnel
- File: `backend/main.py`
- Dependencies: `backend/requirements.txt`
- Env: `backend/.env` (NOT committed — contains real GROQ_API_KEY)
- Env example: `backend/.env.example`
- Endpoint: `POST /api/process` — accepts audio upload
- Auth: username `kat`, password `Individuacij4` (Basic Auth)
- Step 1: Groq Whisper (`whisper-large-v3-turbo`) → full transcript
- Step 2: Groq LLM (`llama-3.3-70b-versatile`) with psychotherapist system prompt → refined transcript + structured summary
- Summary sections:
  - Action items for next time
  - Top 3 things to remember (most important)
  - Progress made (with subsections)
- Temp audio file deleted immediately after processing

### Frontend (React + Vite + Tailwind CSS) — deployed to Vercel
- File structure under `frontend/`
- Login screen: `kat` / `Individuacij4`
- Beautiful glassmorphism dark UI
- Big transcript text area + Copy button
- Smaller summary text area + Copy button
- Env: `VITE_BACKEND_URL` = Cloudflare tunnel URL (set in Vercel)

## System prompt for LLM
"You are psychologist and psychotherapist with 25 years of experience and sharp eye for important details"

## Deployment flow
1. Backend runs locally: `uvicorn backend.main:app --host 0.0.0.0 --port 8000`
2. Cloudflare tunnel: `cloudflared tunnel --url http://localhost:8000`
3. Copy the `https://xxxx.trycloudflare.com` URL
4. In Vercel: create project from `vladimirkovacevic/audio_psy`, add `VITE_BACKEND_URL` env var with tunnel URL, deploy
5. Tunnel URL is temporary — if tunnel stops, restart and update Vercel env var

## GitHub safety
Real `.env` with GROQ_API_KEY is `.gitignore`d and never committed. Only `.env.example` is committed.
