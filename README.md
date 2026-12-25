# CodeLyrics — Music to Code Visualizer

> Transform songs and voice recordings into synchronized, syntax-highlighted code streams with real-time audio visualization.

**CodeLyrics** is a web application that transforms audio into creative programming-style lyrics. It uses Google's Gemini API to analyze audio, identify lyrics, generate timestamps, and convert recognized lines into code while the music plays.

<p align="center">
  <a href="https://github.com/Perfectionist0001/CODE-LYRICS">GitHub Repository</a> ·
  <a href="https://github.com/Perfectionist0001/CODE-LYRICS/issues">Report a Bug</a> ·
  <a href="https://github.com/Perfectionist0001/CODE-LYRICS/pulls">Contribute</a>
</p>

---

## 📌 Table of Contents

- [Features](#-features)
- [How It Works](#-how-it-works)
- [Supported Audio Formats](#-supported-audio-formats)
- [Supported Programming Languages](#-supported-programming-languages)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Environment Configuration](#-environment-configuration)
- [Running the Application](#-running-the-application)
- [Available Scripts](#-available-scripts)
- [Backend API Documentation](#-backend-api-documentation)
- [Transcription and Synchronization](#-transcription-and-synchronization)
- [Security and Privacy](#-security-and-privacy)
- [Troubleshooting](#-troubleshooting)
- [Limitations](#-limitations)
- [Future Improvements](#-future-improvements)
- [Contributing](#-contributing)
- [License](#-license)
- [Useful Resources](#-useful-resources)

---

## 🚀 Features

### 1. AI-Powered Audio Transcription
- Analyze uploaded audio using Google's Gemini API.
- Identify sung lyrics and spoken phrases.
- Generate timestamped lyric segments.
- Detect language and mood.
- Support streaming transcription results.

### 2. Lyrics to Programming Code
- Transform actual lyrics into programming-style expressions.
- Support multiple programming languages.
- Generate creative code representations.
- Preserve the relationship between original lyrics and generated code.

### 3. Multiple Programming Languages

Choose from:

- TypeScript
- Python
- Rust
- GLSL
- SQL

### 4. Audio Visualization
- Animated audio visualization.
- Synchronization between audio playback and lyric segments.
- Real-time presentation of generated code.
- Visual effects and customizable presentation.

### 5. Streaming Transcription
- Receive transcription metadata and segments progressively.
- Uses Server-Sent Events (SSE).
- Avoids waiting for the entire transcription before receiving the first results.

### 6. Additional Capabilities
- Audio file upload.
- Microphone recording.
- LRC lyric import.
- Session library.
- LRC and SRT export.
- Code-format export.
- Audio playback controls.
- Beat Drop rhythm mini-game.

---

## ⚙️ How It Works

CodeLyrics follows this workflow:

1. **Audio Input:** Upload an audio file or record audio through your microphone.
2. **Audio Processing:** The backend receives and validates the uploaded file.
3. **AI Transcription:** Gemini analyzes the audio and identifies lyrics or spoken words.
4. **Timestamp Generation:** Each recognized lyric is associated with an estimated start and end time.
5. **Code Transformation:** The lyrics are transformed into programming-style expressions.
6. **Synchronization:** The frontend uses timestamps to synchronize lyrics and code with playback.
7. **Visualization:** The application presents the generated code alongside the playing audio.
8. **Export:** Save the resulting lyrics as LRC, SRT, or code files.

---

## 🎵 Supported Audio Formats

The backend supports:

| Format | Extension |
|---|---|
| MPEG Audio | `.mp3` |
| WAV Audio | `.wav` |
| MPEG-4 Audio | `.m4a` |
| AAC Audio | `.aac` |
| FLAC Audio | `.flac` |
| OGG Audio | `.ogg` |
| Opus Audio | `.opus` |
| MP4 Audio/Video | `.mp4` |
| WebM Audio/Video | `.webm` |

**Maximum upload size:** 20 MB.

---

## 💻 Supported Programming Languages

| Programming Language | API Value |
|---|---|
| TypeScript | `typescript` |
| Python | `python` |
| Rust | `rust` |
| GLSL | `glsl` |
| SQL | `sql` |

The generated code is designed for creative visualization and is not necessarily executable source code.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| [React 19](https://react.dev/) | Frontend development |
| [TypeScript](https://www.typescriptlang.org/) | Type-safe development |
| [Vite](https://vite.dev/) | Development server and build tool |
| [Node.js](https://nodejs.org/) | JavaScript runtime |
| [Express.js](https://expressjs.com/) | Backend API |
| [Google Gemini API](https://ai.google.dev/gemini-api/docs) | AI-powered audio transcription and code transformation |
| [Google GenAI SDK](https://github.com/googleapis/js-genai) | Gemini integration |
| [Tailwind CSS 4](https://tailwindcss.com/) | Styling |
| [Multer](https://github.com/expressjs/multer) | Audio file uploads |
| [Lucide React](https://lucide.dev/) | Icons |
| [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) | Browser audio analysis |
| [HTML Audio](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/audio) | Audio playback |

---

## 📁 Project Structure

```text
CODE-LYRICS/
│
├── public/
│   └── Static assets
│
├── src/
│   ├── components/
│   │   └── Application UI components
│   │
│   ├── lib/
│   │   └── Application utilities
│   │
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   └── types.ts
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── server.ts
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### Important Files

- [Frontend Source Code](https://github.com/Perfectionist0001/CODE-LYRICS/tree/main/src)
- [Backend Server](https://github.com/Perfectionist0001/CODE-LYRICS/blob/main/server.ts)
- [Package Configuration](https://github.com/Perfectionist0001/CODE-LYRICS/blob/main/package.json)
- [Environment Configuration](https://github.com/Perfectionist0001/CODE-LYRICS/blob/main/.env.example)
- [Vite Configuration](https://github.com/Perfectionist0001/CODE-LYRICS/blob/main/vite.config.ts)
- [TypeScript Configuration](https://github.com/Perfectionist0001/CODE-LYRICS/blob/main/tsconfig.json)

---

## 📋 Prerequisites

Before installing CodeLyrics, ensure you have:

1. [Node.js](https://nodejs.org/en/download)
2. [npm](https://docs.npmjs.com/)
3. [Google AI Studio API Key](https://aistudio.google.com/app/apikey)
4. A modern web browser.
5. Internet connectivity for Gemini API access.

Alternatively, you can use [Bun](https://bun.sh/docs/installation).

---

## 📥 Installation

### Step 1: Clone the Repository

```bash
git clone https://github.com/Perfectionist0001/CODE-LYRICS.git
```

### Step 2: Navigate to the Project

```bash
cd CODE-LYRICS
```

### Step 3: Install Dependencies

Using npm:

```bash
npm install
```

Using Bun:

```bash
bun install
```

### Step 4: Configure Environment Variables

Create a `.env` file in the root directory.

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

Generate your API key here:

[Google AI Studio – Get API Key](https://aistudio.google.com/app/apikey)

### Step 5: Start the Application

```bash
npm run dev
```

Open your browser and navigate to:

```text
http://localhost:3000
```

---

## 🔐 Environment Configuration

| Variable | Description | Required |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini API authentication key | Yes, for AI features |
| `APP_URL` | Application URL | Hosting-dependent |
| `PORT` | Backend server port; defaults to 3000 | No |

**Important:** Never expose your Gemini API key in frontend code or commit your `.env` file to GitHub.

---

## 📦 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Builds the frontend |
| `npm run start` | Starts the server entry point |
| `npm run preview` | Previews the production frontend build |
| `npm run lint` | Runs TypeScript checking |
| `npm run clean` | Removes generated build files |

---

## 🔌 Backend API Documentation

The backend is implemented using Express.js in `server.ts`.

### 1. Health Check

**Endpoint:**

```http
GET /api/health
```

Checks whether the backend is running.

Example response:

```json
{
  "status": "ok",
  "maxUploadMb": 20
}
```

### 2. Audio Transcription

**Endpoint:**

```http
POST /api/transcribe
```

**Content-Type:** `multipart/form-data`

| Parameter | Type | Description |
|---|---|---|
| `audio` | File | Audio file to analyze |
| `codeLanguage` | String | Target programming language |
| `duration` | Number | Optional audio duration |

The response contains track metadata and timestamped lyric segments.

### 3. Streaming Audio Transcription

**Endpoint:**

```http
POST /api/transcribe-stream
```

Uses Server-Sent Events (SSE) to stream transcription results.

Supported events:

| Event | Description |
|---|---|
| `meta` | Track metadata |
| `segment` | Individual lyric segment |
| `done` | Completed transcription |
| `error` | Processing error |

### 4. Lyrics to Code Transformation

**Endpoint:**

```http
POST /api/transform
```

**Content-Type:** `application/json`

Example request:

```json
{
  "codeLanguage": "python",
  "mood": "dreamy",
  "segments": [
    {
      "id": "seg-1",
      "text": "An example lyric line"
    }
  ]
}
```

Supported languages:

- TypeScript
- Python
- Rust
- GLSL
- SQL

You can test these endpoints using [Postman](https://www.postman.com/).

---

## ⏱️ Transcription and Synchronization

Each lyric segment follows this general structure:

```typescript
interface LyricSegment {
  id: string;
  start: number;
  end: number;
  text: string;
  code: string;
  annotation?: string;
}
```

| Property | Description |
|---|---|
| `id` | Unique segment identifier |
| `start` | Starting timestamp in seconds |
| `end` | Ending timestamp in seconds |
| `text` | Original recognized lyric |
| `code` | Generated programming-style representation |
| `annotation` | Optional explanation |

The frontend uses timestamps to identify the active lyric segment during playback.

AI-generated timestamps may require manual adjustment.

---

## 🔒 Security and Privacy

- API keys are handled by the backend.
- Uploaded audio is temporarily held in server memory during processing.
- Audio is sent to Google's Gemini API for analysis.
- Microphone access requires browser permission.
- Do not upload private or sensitive recordings without reviewing applicable data-handling policies.
- Add authentication, rate limiting, and request validation before exposing the API publicly.

Useful documentation:

- [Google AI Terms](https://ai.google.dev/gemini-api/terms)
- [Google Privacy Policy](https://policies.google.com/privacy)
- [Gemini API Security](https://ai.google.dev/gemini-api/docs/api-key)

---

## 🐛 Troubleshooting

### Gemini API Key Error

Verify your `.env` file and ensure that `GEMINI_API_KEY` is configured correctly.

[Generate a Gemini API Key](https://aistudio.google.com/app/apikey)

### API Quota Exceeded

Check your API usage and limits:

[Gemini API Rate Limits](https://ai.google.dev/gemini-api/docs/rate-limits)

### Unsupported Audio Format

Use one of the supported audio formats and ensure the file is below 20 MB.

### No Lyrics Detected

Try an audio file with clearer vocals and less background noise.

### Port Already in Use

Change the `PORT` variable in your `.env` file or stop the process occupying the configured port.

---

## ⚠️ Limitations

- AI transcription may not always recognize lyrics correctly.
- Timestamp accuracy depends on the audio and model response.
- Maximum audio upload size is 20 MB.
- AI features require a valid Gemini API key.
- Generated code is intended for creative visualization, not guaranteed execution.
- Production deployment should verify TypeScript runtime support and server configuration.

---

## 🔮 Future Improvements

Potential enhancements include:

- More accurate lyric synchronization.
- Editable timestamps and manual lyric correction.
- Additional programming languages.
- More visualizer themes and animation effects.
- Playlist and batch audio processing.
- Automated testing.
- Production deployment documentation.
- Optional cloud-based session synchronization.

---

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome.

1. Fork the [CodeLyrics Repository](https://github.com/Perfectionist0001/CODE-LYRICS).
2. Create a new branch.
3. Make your changes.
4. Test your implementation.
5. Submit a [Pull Request](https://github.com/Perfectionist0001/CODE-LYRICS/pulls).

For bugs and feature requests:

[Open a GitHub Issue](https://github.com/Perfectionist0001/CODE-LYRICS/issues)

---

## 📄 License

The repository currently does not contain a `LICENSE` file. Until a license is added, the project should be treated as all rights reserved.

---

## 🔗 Useful Resources

### Project Links

- [GitHub Repository](https://github.com/Perfectionist0001/CODE-LYRICS)
- [Source Code](https://github.com/Perfectionist0001/CODE-LYRICS/tree/main/src)
- [Backend Server](https://github.com/Perfectionist0001/CODE-LYRICS/blob/main/server.ts)
- [Package Configuration](https://github.com/Perfectionist0001/CODE-LYRICS/blob/main/package.json)
- [Environment Template](https://github.com/Perfectionist0001/CODE-LYRICS/blob/main/.env.example)
- [Report Issues](https://github.com/Perfectionist0001/CODE-LYRICS/issues)
- [Pull Requests](https://github.com/Perfectionist0001/CODE-LYRICS/pulls)

### AI and Backend

- [Google AI Studio](https://aistudio.google.com/)
- [Gemini API Documentation](https://ai.google.dev/gemini-api/docs)
- [Gemini Audio Understanding](https://ai.google.dev/gemini-api/docs/audio)
- [Google GenAI JavaScript SDK](https://github.com/googleapis/js-genai)
- [Node.js](https://nodejs.org/)
- [Express.js](https://expressjs.com/)
- [Multer](https://github.com/expressjs/multer)

### Frontend Development

- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/docs/)
- [Vite](https://vite.dev/guide/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Lucide Icons](https://lucide.dev/)
- [MDN Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

### Development Tools

- [Git](https://git-scm.com/doc)
- [GitHub](https://docs.github.com/)
- [Postman](https://learning.postman.com/)
- [Visual Studio Code](https://code.visualstudio.com/docs)
- [Bun](https://bun.sh/docs)

---

<p align="center">
  <strong>CodeLyrics — Where Music Meets Code.</strong>
  <br>
  Turning every lyric into a line of code. 🎵💻
  <br><br>
  Made with ❤️ and creativity.
</p>
