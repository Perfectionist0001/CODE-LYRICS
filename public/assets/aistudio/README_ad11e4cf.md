# CODE//LYRICS — Matrix Music Visualizer

A local web app that transcribes an uploaded song with Faster-Whisper and turns each detected lyric segment into code-inspired lines synchronized to playback.

## Requirements

- Windows 10/11, macOS or Linux
- Python 3.10–3.12 recommended
- Internet connection for the first model download
- FFmpeg installed and available on PATH (required by the audio decoder)

## 1. Install FFmpeg

**Windows (winget):**
```powershell
winget install Gyan.FFmpeg
```
Close and reopen your terminal after installation. Check:
```powershell
ffmpeg -version
```

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt update && sudo apt install ffmpeg
```

## 2. Create a virtual environment

Open this project folder in VS Code, then open its terminal.

**Windows PowerShell:**
```powershell
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

If PowerShell blocks activation, use Command Prompt:
```cmd
.venv\Scripts\activate.bat
```

**macOS/Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## 3. Run the app

```bash
python app.py
```

Open **http://127.0.0.1:5000** in your browser.

Choose an audio file, click **ANALYZE TRACK**, wait for transcription, then press play. The first run downloads the selected Whisper model and can take several minutes.

## Model options

The default is `small`, which is a practical balance for a laptop. You can change it before starting the app.

**PowerShell:**
```powershell
$env:WHISPER_MODEL="base"
python app.py
```

**macOS/Linux:**
```bash
WHISPER_MODEL=base python app.py
```

Available model names include `tiny`, `base`, `small`, `medium`, and `large-v3`. Larger models generally take more memory and time. For a stronger model, try `medium` if your computer has sufficient RAM.

## How it works

1. The browser uploads the selected audio to the local Flask server.
2. Faster-Whisper detects speech/lyrics and returns timestamped segments.
3. The app converts each recognized segment into a code-inspired visual line.
4. The browser compares the audio playback time with the segment timestamps and highlights the matching line.
5. Web Audio API frequency data drives the audio bars.

## Accuracy notes

Automatic song transcription is not guaranteed to be word-perfect. Singing, instrumental backing, effects, overlapping vocals and low-quality audio can reduce accuracy. This project uses speech recognition, not a dedicated commercial lyric-alignment service. If a line is missed or mistimed, you can improve the result by trying a clearer audio file or a larger model.

The code-like output is a creative formatting of recognized text; it is not executable code and does not claim to preserve the exact meaning of every lyric.

## Privacy

The audio is sent only to the Flask server running on your own computer. The app does not upload tracks to a hosted service. The uploaded temporary file is deleted after transcription. Do not expose this development server publicly without adding authentication, upload limits appropriate to your needs, and other security controls.

## Troubleshooting

- **`ffmpeg was not found`:** install FFmpeg, reopen the terminal and confirm `ffmpeg -version` works.
- **Model download is slow:** the first run downloads model files; keep the terminal open.
- **Out of memory / slow transcription:** set `WHISPER_MODEL=base` or `tiny`.
- **No lyrics detected:** try a clearer vocal mix, a different language/model, or a larger model.
- **Port 5000 is busy:** change `port=5000` near the bottom of `app.py` to another free port, such as `5001`, then open that address.
