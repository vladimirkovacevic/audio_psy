import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from groq import Groq

# Load environment variables from .env in the same directory as this file
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
STT_MODEL = os.getenv("STT_MODEL", "whisper-large-v3-turbo")
LLM_MODEL = os.getenv("LLM_MODEL", "llama-3.3-70b-versatile")

if not GROQ_API_KEY:
    raise RuntimeError("GROQ_API_KEY not found in environment")

# Verify ffmpeg is available for audio compression
try:
    subprocess.run(["ffmpeg", "-version"], capture_output=True, check=True)
except (subprocess.CalledProcessError, FileNotFoundError):
    raise RuntimeError("ffmpeg is not installed. It is required for audio compression when files exceed Groq's size limit.")

app = FastAPI(title="Audio Psy - Serbian/English Transcription API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBasic()

# Hardcoded credentials as requested
USERNAME = "kat"
PASSWORD = "Individuacij4"

# Max upload file size in MB (user-facing limit)
MAX_FILE_SIZE_MB = int(os.getenv("MAX_FILE_SIZE_MB", "200"))
MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024

# Groq Whisper API hard limit (~25MB). Files larger than this get compressed.
GROQ_MAX_FILE_SIZE_MB = int(os.getenv("GROQ_MAX_FILE_SIZE_MB", "25"))
GROQ_MAX_FILE_SIZE_BYTES = GROQ_MAX_FILE_SIZE_MB * 1024 * 1024


def authenticate(credentials: HTTPBasicCredentials = Depends(security)):
    correct_username = (credentials.username == USERNAME)
    correct_password = (credentials.password == PASSWORD)
    if not (correct_username and correct_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
            headers={"WWW-Authenticate": "Basic"},
        )
    return credentials.username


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

CRITICAL: ALL section headers and ALL text in your response must be in the same language as the transcript. If the transcript is Serbian, write every header and every word in Serbian (e.g., "Akcioni stavovi za sledeći put", "Top 3 stvari za zapamtiti", "Napredak"). If the transcript is English, write everything in English. Do not mix languages. Do not translate headers.

Return your answer in this format:

SUMMARY:
[the structured summary with the three sections above]

CRITICAL: Respond entirely in the same language as the transcript. If the transcript is in Serbian, write the ENTIRE summary in Serbian (e.g., "Akcioni stavovi za sledeći put", "Napredak"). If the transcript is in English, write the ENTIRE summary in English. Do not mix languages. Do not translate headers. Be empathetic, professional, and clinically insightful."""


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.post("/api/process")
async def process_audio(
    file: UploadFile = File(...),
    username: str = Depends(authenticate),
):
    """
    Upload an audio file -> returns refined transcript + summary.
    The audio file is deleted immediately after processing (not saved permanently).
    """
    # Check file size before saving
    file.file.seek(0, 2)  # seek to end
    file_size = file.file.tell()
    file.file.seek(0)  # seek back to start
    if file_size > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size is {MAX_FILE_SIZE_MB}MB. Your file is {file_size / (1024*1024):.1f}MB.",
        )

    # Save uploaded file to a temporary location
    suffix = Path(file.filename or "audio").suffix
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    # Track temp files for cleanup
    temp_files = [tmp_path]

    try:
        # Step 1: Transcribe with Groq Whisper
        # If file exceeds Groq's limit, compress it first
        upload_path = tmp_path
        upload_filename = file.filename or "audio"

        if file_size > GROQ_MAX_FILE_SIZE_BYTES:
            print(f"File {file_size / (1024*1024):.1f}MB exceeds Groq limit ({GROQ_MAX_FILE_SIZE_MB}MB), compressing...")
            compressed_path = tmp_path + ".compressed.mp3"
            
            # Try multiple bitrates until under Groq limit
            bitrates = ["64k", "32k", "16k", "8k"]
            compression_successful = False
            
            for bitrate in bitrates:
                print(f"Attempting compression at {bitrate}...")
                result = subprocess.run(
                    [
                        "ffmpeg", "-i", tmp_path,
                        "-ac", "1",           # mono
                        "-ab", bitrate,       # bitrate
                        "-ar", "16000",       # 16kHz sample rate (good for speech)
                        "-acodec", "libmp3lame",
                        "-y",                 # overwrite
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
                language=None,  # auto-detect (Serbian or English)
            )

        raw_transcript = transcription.text

        # Step 2: Refine + summarize with Groq LLM
        completion = client.chat.completions.create(
            model=LLM_MODEL,
            messages=[
                {"role": "system", "content": PSYCHOTHERAPIST_SYSTEM_PROMPT},
                {"role": "user", "content": raw_transcript},
            ],
            temperature=0.3,
        )

        llm_response = completion.choices[0].message.content

        # Parse the LLM response to extract summary
        summary = ""

        if "SUMMARY:" in llm_response:
            summary = llm_response.split("SUMMARY:", 1)[1].strip()
        else:
            # Fallback: use the whole response as summary
            summary = llm_response.strip()

        # Transcript is returned IDENTICAL to what Whisper produced - no refinement
        return {
            "status": "success",
            "username": username,
            "transcript": raw_transcript,
            "raw_transcript": raw_transcript,
            "summary": summary,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        # Delete all temp files immediately - never saved permanently
        for path in temp_files:
            if os.path.exists(path):
                os.unlink(path)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
