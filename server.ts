import "dotenv/config";
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_AUDIO_BYTES = 20 * 1024 * 1024; // 20 MB inline limit for reliable Gemini audio calls

const ALLOWED_EXTENSIONS = new Set([
  ".mp3",
  ".wav",
  ".m4a",
  ".aac",
  ".flac",
  ".ogg",
  ".opus",
  ".mp4",
  ".webm",
]);

const EXT_TO_MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".flac": "audio/flac",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".mp4": "audio/mp4",
  ".webm": "audio/webm",
};

const VALID_CODE_LANGUAGES = new Set([
  "typescript",
  "python",
  "rust",
  "glsl",
  "sql",
]);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AUDIO_BYTES },
});

function resolveMimeType(file: Express.Multer.File): string | null {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const declared = (file.mimetype || "").toLowerCase();

  if (ext && !ALLOWED_EXTENSIONS.has(ext) && !declared.startsWith("audio/")) {
    return null;
  }

  if (declared === "audio/mpeg" || declared === "audio/mp3") return "audio/mp3";
  if (declared === "audio/x-wav" || declared === "audio/wave") return "audio/wav";
  if (declared === "audio/x-m4a" || declared === "audio/m4a") return "audio/mp4";
  if (declared.startsWith("audio/")) return declared;
  if (declared === "video/webm") return "audio/webm";
  if (declared === "video/mp4") return "audio/mp4";

  return EXT_TO_MIME[ext] ?? null;
}

function formatFallbackCodeLine(
  line: string,
  index: number,
  language: string
): string {
  const clean = (line || "").replace(/\s+/g, " ").trim();
  const idx = String(index + 1).padStart(3, "0");
  const escaped = clean.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  if (!clean) {
    return language === "python" ? `# silence_${idx}` : `// silence_${idx}`;
  }

  switch (language) {
    case "python": {
      const pyTemplates = [
        `memory_${idx} = "${escaped}"`,
        `await heart.process("${escaped}")`,
        `yield echo("${escaped}")`,
        `signal.emit(${index + 1}, "${escaped}")`,
        `if feeling_${idx}:  # ${clean}`,
      ];
      return pyTemplates[index % pyTemplates.length];
    }
    case "rust": {
      const rsTemplates = [
        `let memory_${idx} = "${escaped}";`,
        `heart.process("${escaped}").await;`,
        `emit!(signal[${index + 1}], "${escaped}");`,
        `// verse_${idx}: ${clean}`,
        `let echo = String::from("${escaped}");`,
      ];
      return rsTemplates[index % rsTemplates.length];
    }
    case "glsl": {
      const glslTemplates = [
        `// [${idx}] ${clean}`,
        `vec3 pulse_${idx} = sampleBeat(${(index * 0.25).toFixed(2)}); // ${clean}`,
        `float echo_${idx} = sin(uTime + ${(index + 1).toFixed(1)}); // ${clean}`,
        `glow += harmony(${index + 1}) * uEnergy; // ${clean}`,
      ];
      return glslTemplates[index % glslTemplates.length];
    }
    case "sql": {
      const sqlEscaped = clean.replace(/'/g, "''");
      const sqlTemplates = [
        `INSERT INTO memories (line_no, lyric) VALUES (${index + 1}, '${sqlEscaped}');`,
        `SELECT '${sqlEscaped}' AS echo_${idx} FROM heartbeat;`,
        `UPDATE signals SET text = '${sqlEscaped}' WHERE step = ${index + 1};`,
        `-- [${idx}] ${clean}`,
      ];
      return sqlTemplates[index % sqlTemplates.length];
    }
    default: {
      const tsTemplates = [
        `const memory_${idx} = "${escaped}";`,
        `await heart.process("${escaped}");`,
        `yield echo("${escaped}");`,
        `console.log("${escaped}");`,
        `if (feeling_${idx}) return "${escaped}";`,
      ];
      return tsTemplates[index % tsTemplates.length];
    }
  }
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusCandidate =
    (err as { status?: number })?.status ??
    (raw.includes("403") || raw.includes("PERMISSION_DENIED")
      ? 403
      : raw.includes("401") || raw.includes("API_KEY_INVALID")
        ? 401
        : raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")
          ? 429
          : raw.includes("404") || raw.includes("NOT_FOUND")
            ? 404
            : 500);

  if (statusCandidate === 401 || statusCandidate === 403) {
    return {
      status: statusCandidate,
      message:
        "API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (statusCandidate === 429) {
    return {
      status: 429,
      message:
        "API quota reached. Please wait a moment or check your key in Settings > Secrets.",
    };
  }
  return {
    status: statusCandidate >= 400 && statusCandidate < 600 ? statusCandidate : 500,
    message: raw || "Audio analysis failed.",
  };
}

function sanitizeJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function safeDuration(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.min(num, 3600) : 0;
}

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    maxUploadMb: MAX_AUDIO_BYTES / (1024 * 1024),
  });
});

function parseStreamTime(raw: string): number {
  const cleaned = raw.trim().replace(/[^0-9:.]/g, "");
  if (!cleaned) return NaN;
  if (cleaned.includes(":")) {
    const parts = cleaned.split(":").map(Number);
    if (parts.some((p) => !Number.isFinite(p))) return NaN;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

app.post("/api/transcribe-stream", (req, res) => {
  upload.single("audio")(req, res, async (uploadErr) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError && uploadErr.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({
          error: `Audio file exceeds the ${MAX_AUDIO_BYTES / (1024 * 1024)} MB limit.`,
        });
        return;
      }
      res.status(400).json({ error: uploadErr.message || "Invalid upload." });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "Select an audio file first." });
      return;
    }

    const mimeType = resolveMimeType(file);
    if (!mimeType) {
      res.status(400).json({
        error: "Unsupported file format. Use MP3, WAV, M4A, AAC, FLAC, OGG, MP4, or WebM.",
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "GEMINI_API_KEY is not configured. Add it in Settings > Secrets.",
      });
      return;
    }

    const requestedLang = String(req.body?.codeLanguage || "typescript").toLowerCase();
    const codeLanguage = VALID_CODE_LANGUAGES.has(requestedLang)
      ? requestedLang
      : "typescript";
    const durationHint = safeDuration(req.body?.duration);
    const titleHint = path.basename(
      file.originalname || "track",
      path.extname(file.originalname || "")
    );

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    let clientClosed = false;
    res.on("close", () => {
      clientClosed = true;
    });

    const sendEvent = (event: string, data: unknown) => {
      if (clientClosed || res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const base64Audio = file.buffer.toString("base64");
    const durationContext =
      durationHint > 0
        ? `Duration ${durationHint.toFixed(1)}s.`
        : "Estimate timestamps accurately in seconds.";

    const systemInstruction = `Transcribe every audible sung lyric or spoken phrase in its original language immediately.
Output ONLY plain lines, NO markdown, NO intro, NO explanations.
First line: META|Language|Mood
Then one lyric per line in exact format: start|end|lyric
Example:
META|English|Dreamy
0.0|3.8|First line heard here
3.9|7.4|Second line heard here
If purely instrumental, output short timed cues like [Synth intro]. Start immediately.`;

    let emittedCount = 0;
    let language = "Unknown";
    let mood = "Synced";
    let lineBuffer = "";
    let lastEnd = 0;
    const allSegments: Array<{
      id: string;
      start: number;
      end: number;
      text: string;
      code: string;
    }> = [];

    const processLine = (rawLine: string) => {
      const line = rawLine.replace(/^```.*$/, "").trim();
      if (!line) return;

      if (line.toUpperCase().startsWith("META|")) {
        const parts = line.split("|");
        if (parts[1]?.trim()) language = parts[1].trim();
        if (parts[2]?.trim()) mood = parts[2].trim();
        sendEvent("meta", { title: titleHint, language, mood });
        return;
      }

      const firstBar = line.indexOf("|");
      const secondBar = firstBar >= 0 ? line.indexOf("|", firstBar + 1) : -1;
      if (firstBar < 0 || secondBar < 0) return;

      let start = parseStreamTime(line.slice(0, firstBar));
      let end = parseStreamTime(line.slice(firstBar + 1, secondBar));
      const text = line.slice(secondBar + 1).trim();
      if (!text) return;

      if (!Number.isFinite(start) || start < 0) start = lastEnd;
      if (!Number.isFinite(end) || end <= start) end = start + 3.0;
      if (durationHint > 0) {
        start = Math.min(start, Math.max(0, durationHint - 0.1));
        end = Math.min(end, durationHint);
        if (end <= start) end = durationHint;
      }
      lastEnd = end;

      const idx = emittedCount++;
      const seg = {
        id: `seg-${idx + 1}-${Math.round(start * 100)}`,
        start: Number(start.toFixed(2)),
        end: Number(end.toFixed(2)),
        text,
        code: formatFallbackCodeLine(text, idx, codeLanguage),
      };
      allSegments.push(seg);
      sendEvent("segment", seg);
    };

    const runStreamWithModel = async (modelName: string) => {
      const stream = await ai.interactions.create({
        model: modelName,
        generation_config: { thinking_level: "minimal" },
        system_instruction: systemInstruction,
        input: [
          {
            type: "audio",
            mime_type: mimeType,
            data: base64Audio,
          },
          {
            type: "text",
            text: `Track: "${titleHint}". ${durationContext}`,
          },
        ],
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (clientClosed) break;
        if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
          lineBuffer += event.delta.text;
          let newlineIdx = lineBuffer.indexOf("\n");
          while (newlineIdx !== -1) {
            const line = lineBuffer.slice(0, newlineIdx);
            lineBuffer = lineBuffer.slice(newlineIdx + 1);
            processLine(line);
            newlineIdx = lineBuffer.indexOf("\n");
          }
        }
      }
      if (lineBuffer.trim()) {
        processLine(lineBuffer);
        lineBuffer = "";
      }
    };

    try {
      try {
        await runStreamWithModel("gemini-3.5-flash-lite");
      } catch (primaryErr) {
        if (emittedCount > 0) throw primaryErr;
        lineBuffer = "";
        await runStreamWithModel("gemini-helium");
      }

      if (allSegments.length === 0) {
        sendEvent("error", {
          error: "No lyrics or musical cues were detected in this audio.",
        });
      } else {
        sendEvent("done", {
          title: titleHint,
          language,
          mood,
          count: allSegments.length,
          segments: allSegments,
        });
      }
    } catch (err) {
      console.error("Stream transcription failed:", err);
      const { message } = extractGeminiError(err);
      sendEvent("error", { error: message });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });
});

app.post("/api/transcribe", (req, res) => {
  upload.single("audio")(req, res, async (uploadErr) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError && uploadErr.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({
          error: `Audio file exceeds the ${MAX_AUDIO_BYTES / (1024 * 1024)} MB limit. Try a compressed MP3, M4A, or shorter clip.`,
        });
        return;
      }
      res.status(400).json({ error: uploadErr.message || "Invalid file upload." });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "Select an audio file first." });
      return;
    }

    const mimeType = resolveMimeType(file);
    if (!mimeType) {
      res.status(400).json({
        error: "Unsupported file format. Use MP3, WAV, M4A, AAC, FLAC, OGG, MP4, or WebM.",
      });
      return;
    }

    const requestedLang = String(req.body?.codeLanguage || "typescript").toLowerCase();
    const codeLanguage = VALID_CODE_LANGUAGES.has(requestedLang)
      ? requestedLang
      : "typescript";
    const durationHint = safeDuration(req.body?.duration);
    const titleHint = path.basename(
      file.originalname || "track",
      path.extname(file.originalname || "")
    );

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "GEMINI_API_KEY is not configured. Add it in Settings > Secrets.",
      });
      return;
    }

    try {
      const base64Audio = file.buffer.toString("base64");
      const durationContext =
        durationHint > 0
          ? `Audio duration is ${durationHint.toFixed(1)}s. Keep all timestamps within 0..${durationHint.toFixed(1)}.`
          : "Estimate start (s) and end (e) timestamps in seconds accurately.";

      const interaction = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        generation_config: { thinking_level: "minimal" },
        system_instruction: `Transcribe audible sung lyrics or spoken phrases faithfully in their original language with sequential timestamps in seconds (s=start, e=end, t=lyric line). Do not invent lyrics. If purely instrumental, return short timed musical cues like "[Synth intro]". Be concise and fast.`,
        input: [
          {
            type: "audio",
            mime_type: mimeType,
            data: base64Audio,
          },
          {
            type: "text",
            text: `Title hint: "${titleHint}". ${durationContext} Return JSON.`,
          },
        ],
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              language: { type: "string" },
              mood: { type: "string" },
              tempo: { type: "string" },
              segments: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    s: { type: "number" },
                    e: { type: "number" },
                    t: { type: "string" },
                  },
                  required: ["s", "e", "t"],
                },
              },
            },
            required: ["language", "mood", "segments"],
          },
        },
      });

      const rawOutput = interaction.output_text;
      if (!rawOutput) {
        res.status(502).json({
          error: "The model returned an empty response. Try a clearer clip or retry.",
        });
        return;
      }

      const parsed = JSON.parse(sanitizeJsonString(rawOutput)) as {
        language?: string;
        mood?: string;
        tempo?: string;
        segments?: Array<{ s?: number; e?: number; t?: string }>;
      };

      const rawSegments = Array.isArray(parsed.segments) ? parsed.segments : [];
      const segments = rawSegments
        .map((seg, i) => {
          const text = String(seg?.t ?? "").trim();
          if (!text) return null;
          let start = Number(seg?.s ?? 0);
          let end = Number(seg?.e ?? start + 2.5);
          if (!Number.isFinite(start) || start < 0) start = 0;
          if (!Number.isFinite(end) || end <= start) end = start + 2.5;
          if (durationHint > 0) {
            start = Math.min(start, Math.max(0, durationHint - 0.1));
            end = Math.min(end, durationHint);
            if (end <= start) end = durationHint;
          }
          return {
            id: `seg-${i + 1}-${Math.round(start * 100)}`,
            start: Number(start.toFixed(2)),
            end: Number(end.toFixed(2)),
            text,
            code: formatFallbackCodeLine(text, i, codeLanguage),
          };
        })
        .filter((s): s is NonNullable<typeof s> => s !== null)
        .sort((a, b) => a.start - b.start);

      if (segments.length === 0) {
        res.status(422).json({
          error: "No lyrics or musical cues could be extracted from this audio. Try a clearer recording.",
        });
        return;
      }

      res.json({
        title: titleHint,
        language: parsed.language?.trim() || "Unknown",
        mood: parsed.mood?.trim() || "Atmospheric",
        tempoFeel: parsed.tempo?.trim() || "Synced",
        summary: `${segments.length} lines synchronized for playback.`,
        codeLanguage,
        segments,
        notice:
          "Click any line to jump or use Sync − / + to fine-tune timing.",
        durationHint: durationHint || undefined,
      });
    } catch (err) {
      console.error("Transcription failed:", err);
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });
});

app.post("/api/transform", async (req, res) => {
  const { segments, codeLanguage, mood } = req.body ?? {};
  if (!Array.isArray(segments) || segments.length === 0) {
    res.status(400).json({ error: "No lyric lines provided to transform." });
    return;
  }

  const targetLang = String(codeLanguage || "typescript").toLowerCase();
  if (!VALID_CODE_LANGUAGES.has(targetLang)) {
    res.status(400).json({ error: "Unsupported target code language." });
    return;
  }

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured. Add it in Settings > Secrets.",
    });
    return;
  }

  try {
    const trimmed = segments.slice(0, 180).map((s: { id?: string; text?: string }, i: number) => ({
      id: String(s?.id ?? `seg-${i + 1}`),
      text: String(s?.text ?? "").trim(),
    }));

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction: `You are a creative programmer turning song lyrics into poetic, visually cohesive ${targetLang} code lines.
Rules:
- Return exactly one code line per input lyric item, preserving the exact same "id" and order.
- Keep the original lyric phrase clearly readable inside a string literal, identifier, or comment so the song remains recognizable while reading it in ${targetLang}.
- Vary syntax patterns organically (declarations, async/await, control flow, shader uniforms, queries, or expressive comments) to reflect the emotional progression of the lyrics and mood.`,
      input: JSON.stringify({
        targetLanguage: targetLang,
        mood: typeof mood === "string" ? mood : undefined,
        lines: trimmed,
      }),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              code: { type: "string" },
              annotation: { type: "string" },
            },
            required: ["id", "code"],
          },
        },
      },
    });

    const rawOutput = interaction.output_text;
    if (!rawOutput) {
      res.status(502).json({ error: "The model returned an empty code transformation." });
      return;
    }

    const mapped = JSON.parse(sanitizeJsonString(rawOutput)) as Array<{
      id?: string;
      code?: string;
      annotation?: string;
    }>;

    const byId = new Map<string, { code: string; annotation?: string }>();
    for (const item of Array.isArray(mapped) ? mapped : []) {
      if (item?.id && item?.code) {
        byId.set(item.id, {
          code: item.code.trim(),
          annotation: item.annotation?.trim() || undefined,
        });
      }
    }

    const transformed = trimmed.map((item, i) => {
      const hit = byId.get(item.id);
      return {
        id: item.id,
        code: hit?.code || formatFallbackCodeLine(item.text, i, targetLang),
        annotation: hit?.annotation,
      };
    });

    res.json({ codeLanguage: targetLang, lines: transformed });
  } catch (err) {
    console.error("Code transform failed:", err);
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

async function start() {
  const isProd = process.env.NODE_ENV === "production";

  if (isProd) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/")) {
        res.status(404).json({ error: "Endpoint not found." });
        return;
      }
      const indexPath = path.join(distDir, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Build not found.");
      }
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CodeLyrics server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
