import os
import shutil
import subprocess
import tempfile
import sqlite3
import json
import time
import re
import hashlib
import io
import zipfile
import secrets
import logging
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
from typing import Optional, List

from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, status, Query, Form
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from groq import Groq

env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
STT_MODEL = os.getenv("STT_MODEL", "whisper-large-v3")
LLM_MODEL = os.getenv("LLM_MODEL", "openai/gpt-oss-120b")

if not GROQ_API_KEY:
    raise RuntimeError("GROQ_API_KEY not found in environment")

try:
    subprocess.run(["ffmpeg", "-version"], capture_output=True, check=True)
except (subprocess.CalledProcessError, FileNotFoundError):
    raise RuntimeError("ffmpeg is not installed.")

app = FastAPI(title="Audio Psy - Serbian/English Transcription API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BELGRADE_TZ = ZoneInfo("Europe/Belgrade")

security = HTTPBasic()

# Users are stored in the SQLite database table "users".
# Seed default users if table is empty (first run).
# Default users: kat / Individuacij4 , vla / 0bozenje

def authenticate(credentials: HTTPBasicCredentials = Depends(security)):
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT password_hash FROM users WHERE username = ?", (credentials.username,))
    row = c.fetchone()
    conn.close()
    if row:
        stored_hash = row[0]
        input_hash = hashlib.sha256(credentials.password.encode()).hexdigest()
        correct_password = secrets.compare_digest(input_hash.encode(), stored_hash.encode())
    else:
        correct_password = False
    if not correct_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
            headers={"WWW-Authenticate": "Basic"},
        )
    return credentials.username


MAX_FILE_SIZE_MB = int(os.getenv("MAX_FILE_SIZE_MB", "100"))
MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024

GROQ_MAX_FILE_SIZE_MB = int(os.getenv("GROQ_MAX_FILE_SIZE_MB", "25"))
GROQ_MAX_FILE_SIZE_BYTES = GROQ_MAX_FILE_SIZE_MB * 1024 * 1024

MAX_TOKENS_PER_CHUNK = int(os.getenv("MAX_TOKENS_PER_CHUNK", "4000"))
MAX_CHARS_PER_CHUNK = MAX_TOKENS_PER_CHUNK * 4

DB_PATH = Path(__file__).resolve().parent.parent / "audio_psy.db"


def get_db():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    c = conn.cursor()
    c.execute("""
        CREATE TABLE IF NOT EXISTS transcripts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            filename TEXT NOT NULL,
            original_filename TEXT NOT NULL,
            file_size INTEGER NOT NULL,
            transcript TEXT NOT NULL,
            summary TEXT NOT NULL,
            custom_name TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            audio_duration_seconds REAL,
            processing_time_seconds REAL,
            word_count INTEGER
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            title TEXT NOT NULL DEFAULT 'Personal Note',
            content TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            transcript_id INTEGER
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS labels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            name TEXT NOT NULL,
            color TEXT NOT NULL DEFAULT '#287BCB',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS label_transcripts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            label_id INTEGER NOT NULL,
            transcript_id INTEGER NOT NULL,
            UNIQUE(label_id, transcript_id)
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS label_notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            label_id INTEGER NOT NULL,
            note_id INTEGER NOT NULL,
            UNIQUE(label_id, note_id)
        )
    """)
    try:
        c.execute("ALTER TABLE notes ADD COLUMN transcript_id INTEGER")
    except Exception:
        pass
    conn.commit()
    conn.close()


init_db()


client = Groq(api_key=GROQ_API_KEY)


PSYCHOTHERAPIST_SYSTEM_PROMPT = """You are a psychologist and psychotherapist with 25 years of experience and a sharp eye for important details.

You will receive a transcript of an audio recording (in Serbian or English). Your task is to:

Create a STRUCTURED SUMMARY with exactly these sections:

**Action items for next time** (use same language as transcript)
- List concrete, actionable steps the person should take before the next session.

**Top 3 things to remember - most important** (use same language as transcript)
- Exactly 3 bullet points of the most critical insights or takeaways from this session.

**Progress made** (use same language as transcript)
- Describe what progress has been made since the previous session (or since the start if this is the first).
- Use subsections if there are multiple areas of progress (e.g., Emotional progress, Behavioral progress, Cognitive progress, Relational progress).

CRITICAL: ALL section headers and ALL text in your response must be in the same language as the transcript. If the transcript is Serbian, write every header and every word in Serbian (e.g., "Akcioni stavovi za sledeći put", "Napredak"). If the transcript is English, write everything in English. Do not mix languages. Do not translate headers.

Return your answer in this format:

SUMMARY:
[the structured summary with the three sections above]

CRITICAL: Respond entirely in the same language as the transcript. If the transcript is in Serbian, write the ENTIRE summary in Serbian (e.g., "Akcioni stavovi za sledeći put", "Napredak"). If the transcript is in English, write the ENTIRE summary in English. Do not mix languages. Do not translate headers. Be empathetic, professional, and clinically insightful."""


def split_transcript_into_chunks(text: str, max_chars: int) -> List[str]:
    if len(text) <= max_chars:
        return [text]

    chunks = []
    current = ""
    sentences = text.replace(". ", ".|SPLIT|").replace("? ", "?|SPLIT|").replace("! ", "!|SPLIT|").split("|SPLIT|")

    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue
        if len(current) + len(sentence) + 1 <= max_chars:
            current = (current + " " + sentence).strip() if current else sentence
        else:
            if current:
                chunks.append(current)
            current = sentence

    if current:
        chunks.append(current)

    final_chunks = []
    for chunk in chunks:
        if len(chunk) <= max_chars:
            final_chunks.append(chunk)
        else:
            for i in range(0, len(chunk), max_chars):
                final_chunks.append(chunk[i:i + max_chars])

    return final_chunks


def groq_chat_with_retry(messages, max_retries=5, base_delay=2):
    for attempt in range(max_retries):
        try:
            completion = client.chat.completions.create(
                model=LLM_MODEL,
                messages=messages,
                temperature=0.3,
            )
            return completion
        except Exception as e:
            error_msg = str(e)
            if "429" in error_msg or "rate_limit_exceeded" in error_msg or "tokens per minute" in error_msg:
                wait_match = re.search(r'try again in ([\d.]+)s', error_msg)
                if wait_match:
                    wait_time = float(wait_match.group(1)) + 1
                else:
                    wait_time = base_delay * (2 ** attempt)
                print(f"Rate limit hit, waiting {wait_time:.1f}s before retry {attempt+1}/{max_retries}")
                time.sleep(wait_time)
                continue
            else:
                raise
    raise Exception(f"Rate limit exceeded after {max_retries} retries")


def summarize_chunk(chunk_text: str, is_first: bool, is_last: bool, total_chunks: int, system_prompt: str = None) -> str:
    context_note = ""
    if total_chunks > 1:
        if is_first:
            context_note = f"\n\nNOTE: This is part 1 of {total_chunks} of a longer transcript. Focus on extracting the key points from this section."
        elif is_last:
            context_note = f"\n\nNOTE: This is part {total_chunks} of {total_chunks} (the final part). Focus on extracting the key points from this section."
        else:
            context_note = f"\n\nNOTE: This is part {total_chunks} of {total_chunks} (middle section). Focus on extracting the key points from this section."

    effective_system = system_prompt or PSYCHOTHERAPIST_SYSTEM_PROMPT

    user_prompt = f"""Here is a transcript section{context_note}:

{chunk_text}

Please create a SUMMARY using exactly these sections:

{effective_system.split('SUMMARY:')[0] if 'SUMMARY:' in effective_system else 'Review the transcript and create a summary.'}

Return your answer in this format:

SUMMARY:
[the structured summary]"""

    completion = groq_chat_with_retry([
        {"role": "system", "content": effective_system},
        {"role": "user", "content": user_prompt},
    ])

    response = completion.choices[0].message.content

    if "SUMMARY:" in response:
        return response.split("SUMMARY:", 1)[1].strip()
    return response.strip()


def combine_summaries(chunk_summaries: List[str], system_prompt: str = None, transcript_language_hint: str = "") -> str:
    combined_input = "\n\n---\n\n".join(
        [f"Section {i+1}:\n{s}" for i, s in enumerate(chunk_summaries)]
    )

    effective_system = system_prompt or PSYCHOTHERAPIST_SYSTEM_PROMPT

    user_prompt = f"""I have a transcript that was split into {len(chunk_summaries)} parts, and each part was summarized separately. Below are the individual summaries. Please combine them into ONE final, coherent STRUCTURED SUMMARY:

{combined_input}

Return your answer in this format:

SUMMARY:
[the combined structured summary]"""

    completion = groq_chat_with_retry([
        {"role": "system", "content": effective_system},
        {"role": "user", "content": user_prompt},
    ])

    response = completion.choices[0].message.content

    if "SUMMARY:" in response:
        return response.split("SUMMARY:", 1)[1].strip()
    return response.strip()


def build_summary(transcript_text: str, summary_instructions: Optional[str] = None) -> str:
    system_prompt = summary_instructions if summary_instructions else PSYCHOTHERAPIST_SYSTEM_PROMPT
    chunks = split_transcript_into_chunks(transcript_text, MAX_CHARS_PER_CHUNK)

    if len(chunks) == 1:
        return summarize_chunk(chunks[0], True, True, 1, system_prompt)

    print(f"Transcript split into {len(chunks)} chunks for LLM processing")
    chunk_summaries = []
    for i, chunk in enumerate(chunks):
        summary_part = summarize_chunk(chunk, i == 0, i == len(chunks) - 1, len(chunks), system_prompt)
        chunk_summaries.append(summary_part)
    return combine_summaries(chunk_summaries, system_prompt)


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.get("/api/auth/check")
async def auth_check(username: str = Depends(authenticate)):
    return {"username": username}


@app.post("/api/process")
async def process_audio(
    file: UploadFile = File(...),
    summary_instructions: str = Form(None),
    # Defaults to True so clients that don't send the field keep the old behaviour.
    generate_summary: bool = Form(True),
    username: str = Depends(authenticate),
):
    file.file.seek(0, 2)
    file_size = file.file.tell()
    file.file.seek(0)
    if file_size > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size is {MAX_FILE_SIZE_MB}MB. Your file is {file_size / (1024*1024):.1f}MB.",
        )

    suffix = Path(file.filename or "audio").suffix
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    temp_files = [tmp_path]
    processing_start = time.time()

    audio_duration_seconds = None
    try:
        probe_result = subprocess.run(
            [
                "ffprobe", "-v", "error", "-show_entries",
                "format=duration", "-of",
                "default=noprint_wrappers=1:nokey=1", tmp_path
            ],
            capture_output=True,
            text=True,
        )
        if probe_result.returncode == 0 and probe_result.stdout.strip():
            audio_duration_seconds = float(probe_result.stdout.strip())
    except Exception as e:
        print(f"ffprobe failed: {e}")

    try:
        upload_path = tmp_path
        upload_filename = file.filename or "audio"

        if file_size > GROQ_MAX_FILE_SIZE_BYTES:
            print(f"File {file_size / (1024*1024):.1f}MB exceeds Groq limit ({GROQ_MAX_FILE_SIZE_MB}MB), compressing...")
            compressed_path = tmp_path + ".compressed.mp3"

            bitrates = ["64k", "32k", "16k", "8k"]
            compression_successful = False

            for bitrate in bitrates:
                print(f"Attempting compression at {bitrate}...")
                result = subprocess.run(
                    [
                        "ffmpeg", "-i", tmp_path,
                        "-ac", "1",
                        "-ab", bitrate,
                        "-ar", "16000",
                        "-acodec", "libmp3lame",
                        "-y",
                        compressed_path,
                    ],
                    capture_output=True,
                    text=True,
                )
                if result.returncode == 0 and os.path.exists(compressed_path):
                    compressed_size = os.path.getsize(compressed_path)
                    print(f"Compressed to {compressed_size / (1024*1024):.1f}MB at {bitrate}")
                    if compressed_size <= GROQ_MAX_FILE_SIZE_BYTES:
                        compression_successful = True
                        break
                    else:
                        print(f"Still too large ({compressed_size / (1024*1024):.1f}MB), trying lower bitrate...")
                else:
                    print(f"ffmpeg failed at {bitrate}: {result.stderr[:200]}")

            if not compression_successful:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail=f"File too large for Groq API even after compression. Maximum effective size is ~{GROQ_MAX_FILE_SIZE_MB}MB. Your file is {file_size / (1024*1024):.1f}MB.",
                )

            temp_files.append(compressed_path)
            upload_path = compressed_path
            upload_filename = "audio.mp3"

        with open(upload_path, "rb") as audio_file:
            transcription = client.audio.transcriptions.create(
                file=(upload_filename, audio_file),
                model=STT_MODEL,
                language=None,
            )

        raw_transcript = transcription.text

        if generate_summary:
            summary = build_summary(raw_transcript, summary_instructions)
        else:
            # The column is NOT NULL, so "no summary yet" is stored as an empty string.
            # It can be generated later via POST /api/transcripts/{id}/summary.
            summary = ""

        now = datetime.now(BELGRADE_TZ).isoformat()
        default_name = f"{Path(file.filename or 'audio').stem} {now[:19].replace('T', ' ')}"

        processing_time_seconds = round(time.time() - processing_start, 2)
        word_count = len(raw_transcript.split())

        conn = get_db()
        c = conn.cursor()
        c.execute(
            """INSERT INTO transcripts (username, filename, original_filename, file_size, transcript, summary, custom_name, created_at, updated_at,
               audio_duration_seconds, processing_time_seconds, word_count)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (username, default_name, file.filename or "audio", file_size, raw_transcript, summary, default_name, now, now,
             audio_duration_seconds, processing_time_seconds, word_count)
        )
        transcript_id = c.lastrowid
        conn.commit()
        conn.close()

        return {
            "status": "success",
            "username": username,
            "id": transcript_id,
            "transcript": raw_transcript,
            "raw_transcript": raw_transcript,
            "summary": summary,
            "created_at": now,
            "custom_name": default_name,
            "filename": default_name,
            "original_filename": file.filename or "audio",
            "file_size": file_size,
            "audio_duration_seconds": audio_duration_seconds,
            "processing_time_seconds": processing_time_seconds,
            "word_count": word_count,
        }

    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "413" in error_msg or "Request Entity Too Large" in error_msg:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="File too large for the server tunnel. Try compressing your audio file to under 25MB before uploading.",
            )
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        for path in temp_files:
            if os.path.exists(path):
                os.unlink(path)


@app.get("/api/transcripts")
async def list_transcripts(
    username: str = Depends(authenticate),
    search: Optional[str] = Query(None, description="Search in transcript text or label name"),
    label: Optional[str] = Query(None, description="Filter by label ID"),
):
    conn = get_db()
    c = conn.cursor()

    if label:
        c.execute(
            """SELECT DISTINCT t.id, t.custom_name, t.filename, t.created_at, t.updated_at, t.file_size,
                      t.audio_duration_seconds, t.processing_time_seconds, t.word_count,
                      substr(t.transcript, 1, 200) as preview
               FROM transcripts t
               JOIN label_transcripts lt ON t.id = lt.transcript_id
               WHERE t.username = ? AND lt.label_id = ?
               ORDER BY t.created_at DESC""",
            (username, label)
        )
    elif search:
        c.execute(
            """SELECT DISTINCT t.id, t.custom_name, t.filename, t.created_at, t.updated_at, t.file_size,
                      t.audio_duration_seconds, t.processing_time_seconds, t.word_count,
                      substr(t.transcript, 1, 200) as preview
               FROM transcripts t
               LEFT JOIN label_transcripts lt ON t.id = lt.transcript_id
               LEFT JOIN labels l ON lt.label_id = l.id
               WHERE t.username = ? AND (
                   t.transcript LIKE ? OR t.custom_name LIKE ? OR l.name LIKE ?
               )
               ORDER BY t.created_at DESC""",
            (username, f"%{search}%", f"%{search}%", f"%{search}%")
        )
    else:
        c.execute(
            """SELECT t.id, t.custom_name, t.filename, t.created_at, t.updated_at, t.file_size,
                      t.audio_duration_seconds, t.processing_time_seconds, t.word_count,
                      substr(t.transcript, 1, 200) as preview
               FROM transcripts t
               WHERE t.username = ?
               ORDER BY t.created_at DESC""",
            (username,)
        )
    rows = c.fetchall()

    result = []
    for row in rows:
        t = dict(row)
        c2 = conn.cursor()
        c2.execute(
            """SELECT l.id, l.name, l.color
               FROM labels l JOIN label_transcripts lt ON l.id = lt.label_id
               WHERE lt.transcript_id = ? AND l.username = ?""",
            (t['id'], username)
        )
        t['labels'] = [dict(r) for r in c2.fetchall()]
        result.append(t)
    conn.close()
    return result


@app.get("/api/transcripts/{transcript_id}")
async def get_transcript(
    transcript_id: int,
    username: str = Depends(authenticate),
):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """SELECT id, custom_name, filename, original_filename, file_size, transcript, summary, created_at, updated_at,
                      audio_duration_seconds, processing_time_seconds, word_count
               FROM transcripts WHERE id = ? AND username = ?""",
        (transcript_id, username)
    )
    row = c.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Transcript not found")
    result = dict(row)
    c2 = conn.cursor()
    c2.execute(
        """SELECT l.id, l.name, l.color
           FROM labels l JOIN label_transcripts lt ON l.id = lt.label_id
           WHERE lt.transcript_id = ? AND l.username = ?""",
        (transcript_id, username)
    )
    result['labels'] = [dict(r) for r in c2.fetchall()]
    conn.close()
    return result


@app.put("/api/transcripts/{transcript_id}/name")
async def rename_transcript(
    transcript_id: int,
    name_data: dict,
    username: str = Depends(authenticate),
):
    new_name = name_data.get("name", "").strip()
    if not new_name:
        raise HTTPException(status_code=400, detail="Name cannot be empty")

    conn = get_db()
    c = conn.cursor()
    c.execute(
        """UPDATE transcripts SET custom_name = ?, updated_at = ?
           WHERE id = ? AND username = ?""",
        (new_name, datetime.now(BELGRADE_TZ).isoformat(), transcript_id, username)
    )
    if c.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Transcript not found")
    conn.commit()
    conn.close()
    return {"status": "success", "name": new_name}


@app.delete("/api/transcripts/{transcript_id}")
async def delete_transcript(
    transcript_id: int,
    username: str = Depends(authenticate),
):
    conn = get_db()
    c = conn.cursor()
    c.execute("DELETE FROM label_transcripts WHERE transcript_id = ?", (transcript_id,))
    c.execute("DELETE FROM notes WHERE transcript_id = ? AND username = ?", (transcript_id, username))
    c.execute("DELETE FROM transcripts WHERE id = ? AND username = ?", (transcript_id, username))
    if c.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Transcript not found")
    conn.commit()
    conn.close()
    return {"status": "deleted"}


@app.get("/api/notes")
async def list_notes(username: str = Depends(authenticate)):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """SELECT id, title, content, created_at, updated_at, transcript_id
           FROM notes WHERE username = ? ORDER BY updated_at DESC""",
        (username,)
    )
    rows = c.fetchall()
    result = []
    for row in rows:
        note = dict(row)
        c2 = conn.cursor()
        c2.execute(
            """SELECT l.id, l.name, l.color
               FROM labels l JOIN label_notes ln ON l.id = ln.label_id
               WHERE ln.note_id = ? AND l.username = ?""",
            (note['id'], username)
        )
        note['labels'] = [dict(r) for r in c2.fetchall()]
        result.append(note)
    conn.close()
    return result


@app.get("/api/notes/{note_id}")
async def get_note(note_id: int, username: str = Depends(authenticate)):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """SELECT id, title, content, created_at, updated_at, transcript_id
           FROM notes WHERE id = ? AND username = ?""",
        (note_id, username)
    )
    row = c.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Note not found")
    result = dict(row)
    c2 = conn.cursor()
    c2.execute(
        """SELECT l.id, l.name, l.color
           FROM labels l JOIN label_notes ln ON l.id = ln.label_id
           WHERE ln.note_id = ? AND l.username = ?""",
        (note_id, username)
    )
    result['labels'] = [dict(r) for r in c2.fetchall()]
    conn.close()
    return result


@app.post("/api/notes")
async def create_note(
    note_data: dict,
    username: str = Depends(authenticate),
):
    title = note_data.get("title", "").strip() or "Personal Note"
    content = note_data.get("content", "")
    now = datetime.now(BELGRADE_TZ).isoformat()

    conn = get_db()
    c = conn.cursor()
    c.execute(
        """INSERT INTO notes (username, title, content, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?)""",
        (username, title, content, now, now)
    )
    note_id = c.lastrowid
    conn.commit()
    conn.close()
    return {"id": note_id, "title": title, "content": content, "created_at": now, "updated_at": now}


@app.put("/api/notes/{note_id}")
async def update_note(
    note_id: int,
    note_data: dict,
    username: str = Depends(authenticate),
):
    title = note_data.get("title", "").strip() or "Personal Note"
    content = note_data.get("content", "")
    now = datetime.now(BELGRADE_TZ).isoformat()

    conn = get_db()
    c = conn.cursor()
    c.execute(
        """UPDATE notes SET title = ?, content = ?, updated_at = ?
           WHERE id = ? AND username = ?""",
        (title, content, now, note_id, username)
    )
    if c.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Note not found")
    conn.commit()
    conn.close()
    return {"id": note_id, "title": title, "content": content, "updated_at": now}


@app.delete("/api/notes/{note_id}")
async def delete_note(note_id: int, username: str = Depends(authenticate)):
    conn = get_db()
    c = conn.cursor()
    c.execute("DELETE FROM label_notes WHERE note_id = ?", (note_id,))
    c.execute("DELETE FROM notes WHERE id = ? AND username = ?", (note_id, username))
    if c.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Note not found")
    conn.commit()
    conn.close()
    return {"status": "deleted"}


@app.post("/api/summarize")
async def summarize_text(
    transcript_text: str = Form(...),
    summary_instructions: str = Form(None),
    username: str = Depends(authenticate),
):
    summary = build_summary(transcript_text, summary_instructions)

    return {
        "status": "success",
        "summary": summary,
    }


@app.post("/api/transcripts/{transcript_id}/summary")
async def generate_transcript_summary(
    transcript_id: int,
    summary_instructions: str = Form(None),
    username: str = Depends(authenticate),
):
    """Generate a summary for a stored transcript and save it (replaces any existing summary)."""
    conn = get_db()
    c = conn.cursor()
    c.execute(
        "SELECT transcript FROM transcripts WHERE id = ? AND username = ?",
        (transcript_id, username),
    )
    row = c.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Transcript not found")

    summary = build_summary(row["transcript"], summary_instructions)

    now = datetime.now(BELGRADE_TZ).isoformat()
    conn = get_db()
    c = conn.cursor()
    c.execute(
        "UPDATE transcripts SET summary = ?, updated_at = ? WHERE id = ? AND username = ?",
        (summary, now, transcript_id, username),
    )
    conn.commit()
    conn.close()
    return {"status": "success", "summary": summary}


@app.get("/api/export")
async def export_all_data(username: str = Depends(authenticate)):
    conn = get_db()
    c = conn.cursor()

    c.execute(
        """SELECT id, custom_name, filename, original_filename, file_size, transcript, summary,
                  created_at, updated_at, audio_duration_seconds, processing_time_seconds, word_count
           FROM transcripts WHERE username = ? ORDER BY created_at DESC""",
        (username,)
    )
    transcripts = c.fetchall()

    c.execute(
        """SELECT id, title, content, created_at, updated_at
           FROM notes WHERE username = ? ORDER BY updated_at DESC""",
        (username,)
    )
    notes = c.fetchall()
    conn.close()

    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for t in transcripts:
            tid = t['id']
            name = t['custom_name'] or t['filename']
            safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '-', '_', '.')).strip()
            if not safe_name:
                safe_name = f"transcript_{tid}"

            content_text = f"""=== TRANSCRIPT ===
File: {t['original_filename'] or 'audio'}
Date: {t['created_at']}
Duration: {t['audio_duration_seconds']}s
Processing time: {t['processing_time_seconds']}s
Word count: {t['word_count']}
File size: {t['file_size']} bytes

{t['transcript']}
"""
            zipf.writestr(f"transcripts/{safe_name}_transcript.txt", content_text)

            if t['summary']:
                summary_text = f"""=== SUMMARY ===
Source: {t['original_filename'] or 'audio'}
Date: {t['created_at']}

{t['summary']}
"""
                zipf.writestr(f"summaries/{safe_name}_summary.txt", summary_text)

        for n in notes:
            nid = n['id']
            safe_title = "".join(c for c in n['title'] if c.isalnum() or c in (' ', '-', '_', '.')).strip()
            if not safe_title:
                safe_title = f"note_{nid}"
            note_text = f"""=== NOTE ===
Title: {n['title']}
Created: {n['created_at']}
Updated: {n['updated_at']}

{n['content']}
"""
            zipf.writestr(f"notes/{safe_title}_note.txt", note_text)

    zip_buffer.seek(0)

    timestamp = datetime.now(BELGRADE_TZ).strftime("%Y%m%d_%H%M%S")
    filename = f"therapyai_export_{username}_{timestamp}.zip"

    return StreamingResponse(
        io.BytesIO(zip_buffer.read()),
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename=\"{filename}\""}
    )


@app.get("/api/labels")
async def list_labels(username: str = Depends(authenticate)):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """SELECT id, name, color, created_at, updated_at
           FROM labels WHERE username = ? ORDER BY name""",
        (username,)
    )
    rows = c.fetchall()
    conn.close()
    return [dict(row) for row in rows]


@app.post("/api/labels")
async def create_label(
    label_data: dict,
    username: str = Depends(authenticate),
):
    name = label_data.get("name", "").strip()
    color = label_data.get("color", "#287BCB")
    if not name:
        raise HTTPException(status_code=400, detail="Label name cannot be empty")
    now = datetime.now(BELGRADE_TZ).isoformat()
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """INSERT INTO labels (username, name, color, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?)""",
        (username, name, color, now, now)
    )
    label_id = c.lastrowid
    conn.commit()
    conn.close()
    return {"id": label_id, "name": name, "color": color, "created_at": now, "updated_at": now}


@app.put("/api/labels/{label_id}")
async def update_label(
    label_id: int,
    label_data: dict,
    username: str = Depends(authenticate),
):
    name = label_data.get("name", "").strip()
    color = label_data.get("color", "#287BCB")
    if not name:
        raise HTTPException(status_code=400, detail="Label name cannot be empty")
    now = datetime.now(BELGRADE_TZ).isoformat()
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """UPDATE labels SET name = ?, color = ?, updated_at = ?
           WHERE id = ? AND username = ?""",
        (name, color, now, label_id, username)
    )
    if c.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Label not found")
    conn.commit()
    conn.close()
    return {"id": label_id, "name": name, "color": color, "updated_at": now}


@app.delete("/api/labels/{label_id}")
async def delete_label(label_id: int, username: str = Depends(authenticate)):
    conn = get_db()
    c = conn.cursor()
    c.execute("DELETE FROM label_transcripts WHERE label_id = ?", (label_id,))
    c.execute("DELETE FROM label_notes WHERE label_id = ?", (label_id,))
    c.execute("DELETE FROM labels WHERE id = ? AND username = ?", (label_id, username))
    if c.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Label not found")
    conn.commit()
    conn.close()
    return {"status": "deleted"}


@app.post("/api/labels/{label_id}/transcripts/{transcript_id}")
async def add_label_to_transcript(
    label_id: int,
    transcript_id: int,
    username: str = Depends(authenticate),
):
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id FROM transcripts WHERE id = ? AND username = ?", (transcript_id, username))
    if not c.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Transcript not found")
    c.execute("SELECT id FROM labels WHERE id = ? AND username = ?", (label_id, username))
    if not c.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Label not found")
    try:
        c.execute(
            """INSERT INTO label_transcripts (label_id, transcript_id) VALUES (?, ?)""",
            (label_id, transcript_id)
        )
    except Exception:
        conn.close()
        raise HTTPException(status_code=400, detail="Label already assigned to this transcript")
    conn.commit()
    conn.close()
    return {"status": "added"}


@app.delete("/api/labels/{label_id}/transcripts/{transcript_id}")
async def remove_label_from_transcript(
    label_id: int,
    transcript_id: int,
    username: str = Depends(authenticate),
):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """DELETE FROM label_transcripts WHERE label_id = ? AND transcript_id = ?
           AND transcript_id IN (SELECT id FROM transcripts WHERE username = ?)""",
        (label_id, transcript_id, username)
    )
    conn.commit()
    conn.close()
    return {"status": "removed"}


@app.post("/api/labels/{label_id}/notes/{note_id}")
async def add_label_to_note(
    label_id: int,
    note_id: int,
    username: str = Depends(authenticate),
):
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id FROM notes WHERE id = ? AND username = ?", (note_id, username))
    if not c.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Note not found")
    c.execute("SELECT id FROM labels WHERE id = ? AND username = ?", (label_id, username))
    if not c.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Label not found")
    try:
        c.execute(
            """INSERT INTO label_notes (label_id, note_id) VALUES (?, ?)""",
            (label_id, note_id)
        )
    except Exception:
        conn.close()
        raise HTTPException(status_code=400, detail="Label already assigned to this note")
    conn.commit()
    conn.close()
    return {"status": "added"}


@app.delete("/api/labels/{label_id}/notes/{note_id}")
async def remove_label_from_note(
    label_id: int,
    note_id: int,
    username: str = Depends(authenticate),
):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """DELETE FROM label_notes WHERE label_id = ? AND note_id = ?
           AND note_id IN (SELECT id FROM notes WHERE username = ?)""",
        (label_id, note_id, username)
    )
    conn.commit()
    conn.close()
    return {"status": "removed"}


@app.get("/api/transcripts/{transcript_id}/notes")
async def list_transcript_notes(
    transcript_id: int,
    username: str = Depends(authenticate),
):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """SELECT id, title, content, created_at, updated_at, transcript_id
           FROM notes WHERE transcript_id = ? AND username = ? ORDER BY updated_at DESC""",
        (transcript_id, username)
    )
    rows = c.fetchall()
    result = []
    for row in rows:
        note = dict(row)
        c2 = conn.cursor()
        c2.execute(
            """SELECT l.id, l.name, l.color
               FROM labels l JOIN label_notes ln ON l.id = ln.label_id
               WHERE ln.note_id = ? AND l.username = ?""",
            (note['id'], username)
        )
        note['labels'] = [dict(r) for r in c2.fetchall()]
        result.append(note)
    conn.close()
    return result


@app.post("/api/transcripts/{transcript_id}/notes")
async def create_transcript_note(
    transcript_id: int,
    note_data: dict,
    username: str = Depends(authenticate),
):
    title = note_data.get("title", "").strip() or "Personal Note"
    content = note_data.get("content", "")
    now = datetime.now(BELGRADE_TZ).isoformat()
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """SELECT id FROM transcripts WHERE id = ? AND username = ?""",
        (transcript_id, username)
    )
    if not c.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Transcript not found")
    c.execute(
        """INSERT INTO notes (username, title, content, created_at, updated_at, transcript_id)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (username, title, content, now, now, transcript_id)
    )
    note_id = c.lastrowid
    conn.commit()
    conn.close()
    return {"id": note_id, "title": title, "content": content, "created_at": now, "updated_at": now, "transcript_id": transcript_id}


@app.put("/api/transcripts/{transcript_id}/notes/{note_id}")
async def update_transcript_note(
    transcript_id: int,
    note_id: int,
    note_data: dict,
    username: str = Depends(authenticate),
):
    title = note_data.get("title", "").strip() or "Personal Note"
    content = note_data.get("content", "")
    now = datetime.now(BELGRADE_TZ).isoformat()
    conn = get_db()
    c = conn.cursor()
    c.execute(
        """UPDATE notes SET title = ?, content = ?, updated_at = ?
           WHERE id = ? AND username = ? AND transcript_id = ?""",
        (title, content, now, note_id, username, transcript_id)
    )
    if c.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Note not found")
    conn.commit()
    conn.close()
    return {"id": note_id, "title": title, "content": content, "updated_at": now}


@app.delete("/api/transcripts/{transcript_id}/notes/{note_id}")
async def delete_transcript_note(
    transcript_id: int,
    note_id: int,
    username: str = Depends(authenticate),
):
    conn = get_db()
    c = conn.cursor()
    c.execute("DELETE FROM label_notes WHERE note_id = ?", (note_id,))
    c.execute(
        "DELETE FROM notes WHERE id = ? AND username = ? AND transcript_id = ?",
        (note_id, username, transcript_id)
    )
    if c.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Note not found")
    conn.commit()
    conn.close()
    return {"status": "deleted"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
