from flask import Flask, request, jsonify, send_from_directory
from faster_whisper import WhisperModel
from werkzeug.utils import secure_filename
from pathlib import Path
import os
import uuid

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
ALLOWED_EXTENSIONS = {".mp3", ".wav", ".m4a", ".flac", ".ogg", ".mp4", ".webm"}

app = Flask(__name__, static_folder="static", static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = 100 * 1024 * 1024

_model = None

def get_model():
    """Load Whisper only when the first transcription is requested."""
    global _model
    if _model is None:
        model_size = os.getenv("WHISPER_MODEL", "small")
        # CPU/int8 is the safest default for a typical laptop.
        device = os.getenv("WHISPER_DEVICE", "cpu")
        compute_type = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
        _model = WhisperModel(
            model_size,
            device=device,
            compute_type=compute_type,
        )
    return _model

def to_code_lyric(line, index):
    """
    Turn a recognized lyric line into a code-inspired visual line.
    This is a creative display transformation, not executable source code.
    """
    clean = " ".join((line or "").strip().split())
    if not clean:
        return f"// signal_{index:03d} = silence"

    # Keep the source line recognizable while presenting it as code.
    escaped = clean.replace("\\", "\\\\").replace('"', '\\"')
    templates = [
        f'const memory_{index:03d} = "{escaped}";',
        f'await heart.process("{escaped}");',
        f'if (feeling_{index:03d}) {{ // {clean}',
        f'console.log("{escaped}");',
        f'while (echo_{index:03d}) {{ /* {clean} */ }}',
    ]
    return templates[(index - 1) % len(templates)]

@app.get("/")
def home():
    return send_from_directory("static", "index.html")

@app.post("/api/transcribe")
def transcribe():
    if "audio" not in request.files:
        return jsonify({"error": "Choose an audio file first."}), 400

    audio = request.files["audio"]
    if not audio.filename:
        return jsonify({"error": "The selected file has no name."}), 400

    suffix = Path(secure_filename(audio.filename)).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        return jsonify({"error": "Unsupported file type. Use MP3, WAV, M4A, FLAC, OGG, MP4 or WEBM."}), 400

    file_id = uuid.uuid4().hex
    audio_path = UPLOAD_DIR / f"{file_id}{suffix}"
    audio.save(audio_path)

    try:
        model = get_model()
        segments, info = model.transcribe(
            str(audio_path),
            beam_size=5,
            vad_filter=False,
            word_timestamps=False,
        )

        result = []
        for i, segment in enumerate(segments, start=1):
            text = segment.text.strip()
            if text:
                result.append({
                    "start": round(float(segment.start), 2),
                    "end": round(float(segment.end), 2),
                    "text": text,
                    "code": to_code_lyric(text, i),
                })

        if not result:
            return jsonify({
                "error": "No speech or lyrics were detected. Try a clearer audio file or a different Whisper model."
            }), 422

        return jsonify({
            "language": info.language,
            "language_probability": round(float(info.language_probability), 3),
            "segments": result,
            "notice": "Automatic transcription can be imperfect on music, especially with loud instruments, backing vocals or effects."
        })
    except Exception as exc:
        app.logger.exception("Transcription failed")
        return jsonify({"error": f"Transcription failed: {exc}"}), 500
    finally:
        try:
            audio_path.unlink(missing_ok=True)
        except OSError:
            pass

@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
