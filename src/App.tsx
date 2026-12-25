import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Upload } from "lucide-react";
import {
  AuroraCanvas,
  AuroraCanvasHandle,
  VisualStyle,
} from "./components/AuroraCanvas";
import { LyricsStageView } from "./components/LyricsStageView";
import { BeatGameView } from "./components/BeatGameView";
import { AddSongDrawer } from "./components/AddSongDrawer";
import { LibraryView } from "./components/LibraryView";
import { ThemePanel } from "./components/ThemePanel";
import {
  BEAT_PRESETS,
  BeatPreset,
  SynthAudioEngine,
} from "./lib/audioEngine";
import {
  buildLrcExport,
  buildSourceExport,
  buildSrtExport,
  CODE_LANGUAGE_META,
  downloadTextFile,
  formatCodeLine,
  parseLrc,
} from "./lib/codeFormat";
import { loadSessions, saveSessions } from "./lib/storage";
import { deleteAudioBlob, loadAudioBlob, saveAudioBlob } from "./lib/audioStore";
import { PALETTE_ORDER, PaletteId, PALETTES } from "./lib/themes";
import {
  CodeLanguage,
  LyricSegment,
  SavedSession,
  StreamViewMode,
} from "./types";

type ViewMode = "stage" | "game" | "library";

const MAX_UPLOAD_MB = 20;
const PALETTE_PREF_KEY = "codelyrics_palette_v3";
const VISUAL_PREFS_KEY = "codelyrics_visuals_v1";

interface VisualPrefs {
  style: VisualStyle;
  intensity: number;
  grain: number;
  lyricGlow: boolean;
}

function loadPalette(): PaletteId {
  try {
    const val = localStorage.getItem(PALETTE_PREF_KEY) as PaletteId | null;
    if (val && val in PALETTES) return val;
  } catch {
    // ignore
  }
  return "mono";
}

function loadVisualPrefs(): VisualPrefs {
  try {
    const raw = localStorage.getItem(VISUAL_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VisualPrefs>;
      const validStyles: VisualStyle[] = ["waves", "rings", "bars", "grid"];
      return {
        style:
          parsed.style && validStyles.includes(parsed.style)
            ? parsed.style
            : "waves",
        intensity:
          typeof parsed.intensity === "number"
            ? Math.max(0.35, Math.min(1.6, parsed.intensity))
            : 1,
        grain:
          typeof parsed.grain === "number"
            ? Math.max(0, Math.min(1, parsed.grain))
            : 0.45,
        lyricGlow: typeof parsed.lyricGlow === "boolean" ? parsed.lyricGlow : true,
      };
    }
  } catch {
    // ignore
  }
  return { style: "waves", intensity: 1, grain: 0.45, lyricGlow: true };
}

export default function App() {
  const [view, setView] = useState<ViewMode>("stage");
  const [palette, setPalette] = useState<PaletteId>(() => loadPalette());
  const [lyricViewMode, setLyricViewMode] = useState<StreamViewMode>("split");
  const [codeLanguage] = useState<CodeLanguage>("typescript");
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);

  // User-chosen song state (no preloaded tracks)
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [segments, setSegments] = useState<LyricSegment[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [timingOffset, setTimingOffset] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loopLine, setLoopLine] = useState(false);
  const initialVisuals = loadVisualPrefs();
  const [visualStyle, setVisualStyle] = useState<VisualStyle>(initialVisuals.style);
  const [visualIntensity, setVisualIntensity] = useState<number>(
    initialVisuals.intensity
  );
  const [visualGrain, setVisualGrain] = useState<number>(initialVisuals.grain);
  const [lyricGlow, setLyricGlow] = useState<boolean>(initialVisuals.lyricGlow);
  const [themePanelOpen, setThemePanelOpen] = useState(false);
  const [windowDragging, setWindowDragging] = useState(false);

  // Beat Drop game preset
  const [gamePreset, setGamePreset] = useState<BeatPreset>(BEAT_PRESETS[0]);

  // Add Song modal & transcription state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [statusMessage, setStatusMessage] = useState(
    "We extract timestamped lyrics and type every line live with your song."
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sessions, setSessions] = useState<SavedSession[]>(() => loadSessions());

  // Audio refs
  const gameEngineRef = useRef<SynthAudioEngine | null>(null);
  if (!gameEngineRef.current) gameEngineRef.current = new SynthAudioEngine();
  const gameEngine = gameEngineRef.current;

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const songCtxRef = useRef<AudioContext | null>(null);
  const [songAnalyser, setSongAnalyser] = useState<AnalyserNode | null>(null);

  const canvasRef = useRef<AuroraCanvasHandle | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const prevLineRef = useRef<number>(-1);

  const hasSong = Boolean(audioUrl) || segments.length > 0;

  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", palette);
    try {
      localStorage.setItem(PALETTE_PREF_KEY, palette);
    } catch {
      // ignore
    }
  }, [palette]);

  useEffect(() => {
    const v = muted ? 0 : volume;
    gameEngine.setVolume(v);
    if (audioElRef.current) audioElRef.current.volume = v;
  }, [volume, muted, gameEngine]);

  useEffect(() => {
    if (audioElRef.current) audioElRef.current.playbackRate = playbackRate;
  }, [playbackRate, audioUrl]);

  useEffect(() => {
    try {
      const payload: VisualPrefs = {
        style: visualStyle,
        intensity: visualIntensity,
        grain: visualGrain,
        lyricGlow,
      };
      localStorage.setItem(VISUAL_PREFS_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [visualStyle, visualIntensity, visualGrain, lyricGlow]);

  // High-frequency ~30fps sync timer for buttery real-time character typing
  useEffect(() => {
    if (!isPlaying || !hasSong) {
      if (syncTimerRef.current) {
        window.clearInterval(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      return;
    }

    if (audioUrl) {
      syncTimerRef.current = window.setInterval(() => {
        const el = audioElRef.current;
        if (el && !el.paused) {
          const t = el.currentTime;
          if (loopLine && segments.length > 0) {
            const adj = t + timingOffset;
            const cur = segments.find((s) => adj >= s.start && adj <= s.end + 0.12);
            if (cur && adj >= cur.end) {
              const target = Math.max(0, cur.start - timingOffset);
              el.currentTime = target;
              setCurrentTime(target);
              canvasRef.current?.ripple(0.5, 0.48, 0.85);
              return;
            }
          }
          setCurrentTime(t);
        }
      }, 32);
    } else {
      // Lyrics-only pasted/LRC mode gently advances timer so user can still enjoy Stage
      const start = performance.now() - (currentTime * 1000) / playbackRate;
      syncTimerRef.current = window.setInterval(() => {
        const elapsed = ((performance.now() - start) / 1000) * playbackRate;
        const maxDur = Math.max(4, duration);
        if (loopLine && segments.length > 0) {
          const adj = elapsed + timingOffset;
          const cur = segments.find((s) => adj >= s.start && adj <= s.end + 0.12);
          if (cur && adj >= cur.end) {
            setCurrentTime(Math.max(0, cur.start - timingOffset));
            canvasRef.current?.ripple(0.5, 0.48, 0.85);
            return;
          }
        }
        setCurrentTime(elapsed % maxDur);
      }, 32);
    }

    return () => {
      if (syncTimerRef.current) {
        window.clearInterval(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, hasSong, audioUrl, duration, loopLine, playbackRate, timingOffset, segments]);

  // Active lyric line using offset-adjusted time
  const activeIndex = (() => {
    if (segments.length === 0) return -1;
    const t = currentTime + timingOffset;
    let found = -1;
    for (let i = 0; i < segments.length; i++) {
      if (t >= segments[i].start && t <= segments[i].end) {
        return i;
      }
      if (t >= segments[i].start) found = i;
    }
    return found;
  })();

  // Gentle aurora ripple each time a new lyric line begins
  useEffect(() => {
    if (activeIndex >= 0 && activeIndex !== prevLineRef.current && isPlaying) {
      canvasRef.current?.ripple(
        0.3 + Math.random() * 0.4,
        0.44 + Math.random() * 0.14,
        1.0
      );
    }
    prevLineRef.current = activeIndex;
  }, [activeIndex, isPlaying]);

  const stopPlayback = useCallback(() => {
    if (audioElRef.current) audioElRef.current.pause();
    setIsPlaying(false);
  }, []);

  const ensureSongAnalyser = useCallback(async () => {
    const el = audioElRef.current;
    if (!el) return;
    try {
      if (!songCtxRef.current) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const ctx = new Ctx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.82;
        const src = ctx.createMediaElementSource(el);
        src.connect(analyser);
        analyser.connect(ctx.destination);
        songCtxRef.current = ctx;
        setSongAnalyser(analyser);
      }
      if (songCtxRef.current.state === "suspended") {
        await songCtxRef.current.resume();
      }
    } catch {
      // Keep native <audio> playback working even if Web Audio graph cannot attach
    }
  }, []);

  const handleTogglePlay = useCallback(async () => {
    if (!hasSong) {
      setDrawerOpen(true);
      return;
    }

    if (audioUrl && audioElRef.current) {
      if (isPlaying) {
        audioElRef.current.pause();
        setIsPlaying(false);
      } else {
        await ensureSongAnalyser();
        await audioElRef.current.play();
        setIsPlaying(true);
        canvasRef.current?.ripple(0.5, 0.48, 1.25);
      }
      return;
    }

    setIsPlaying((p) => !p);
  }, [hasSong, audioUrl, isPlaying, ensureSongAnalyser]);

  const handleSeek = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(duration || 1, time));
      setCurrentTime(clamped);
      if (audioUrl && audioElRef.current) {
        audioElRef.current.currentTime = clamped;
      }
      canvasRef.current?.ripple(
        0.25 + (clamped / Math.max(1, duration)) * 0.5,
        0.5,
        0.9
      );
    },
    [audioUrl, duration]
  );

  const handlePrevLine = () => {
    if (segments.length === 0) return;
    const prevIdx = Math.max(0, activeIndex - 1);
    handleSeek(segments[prevIdx].start);
  };

  const handleNextLine = () => {
    if (segments.length === 0) return;
    const nextIdx = Math.min(segments.length - 1, activeIndex + 1);
    handleSeek(segments[nextIdx].start);
  };

  const handleUpdateSegmentText = useCallback(
    (id: string, nextText: string) => {
      setSegments((prev) =>
        prev.map((s, idx) =>
          s.id === id
            ? { ...s, text: nextText, code: formatCodeLine(nextText, idx, codeLanguage) }
            : s
        )
      );
      canvasRef.current?.ripple(0.5, 0.48, 0.75);
    },
    [codeLanguage]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        drawerOpen ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA"
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (e.code === "Space" && view === "stage" && hasSong) {
        e.preventDefault();
        void handleTogglePlay();
        canvasRef.current?.burst(0.5, 0.5, 0.95);
      } else if (e.key === "Enter" && view === "stage" && !hasSong) {
        e.preventDefault();
        setDrawerOpen(true);
      } else if (e.key === "ArrowLeft" && view === "stage" && hasSong) {
        e.preventDefault();
        handlePrevLine();
      } else if (e.key === "ArrowRight" && view === "stage" && hasSong) {
        e.preventDefault();
        handleNextLine();
      } else if (key === "l" && view === "stage" && hasSong) {
        setLoopLine((lp) => !lp);
        canvasRef.current?.ripple(0.5, 0.5, 0.85);
      } else if (key === "r" && view === "stage" && hasSong && segments.length > 0) {
        const idx = activeIndex >= 0 ? activeIndex : 0;
        handleSeek(segments[idx].start);
        canvasRef.current?.burst(0.5, 0.48, 1.0);
      } else if (key === "m") {
        setMuted((m) => !m);
      } else if (key === "t") {
        setPalette((curr) => {
          const i = PALETTE_ORDER.indexOf(curr);
          return PALETTE_ORDER[(i + 1) % PALETTE_ORDER.length];
        });
        canvasRef.current?.burst(0.5, 0.48, 1.3);
      } else if (key === "v" && view === "stage") {
        const order: VisualStyle[] = ["waves", "rings", "bars", "grid"];
        setVisualStyle((curr) => order[(order.indexOf(curr) + 1) % order.length]);
        canvasRef.current?.burst(0.5, 0.5, 1.15);
      } else if (e.key === "[" && view === "stage" && hasSong) {
        setTimingOffset((o) => Number((o - 0.25).toFixed(2)));
      } else if (e.key === "]" && view === "stage" && hasSong) {
        setTimingOffset((o) => Number((o + 0.25).toFixed(2)));
      } else if (/^[1-9]$/.test(e.key) && view === "stage") {
        const n = Number(e.key);
        canvasRef.current?.burst(0.1 + n * 0.08, 0.4 + ((n % 3) - 1) * 0.14, 1.15);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const saveToLibrary = async (
    name: string,
    segs: LyricSegment[],
    meta: { language: string; mood: string; tempoFeel: string; summary: string },
    dur: number,
    audioBlob?: Blob
  ) => {
    const id = `sess-${Date.now()}`;
    const entry: SavedSession = {
      id,
      fileName: name,
      createdAt: new Date().toISOString(),
      duration: dur,
      language: meta.language,
      mood: meta.mood,
      tempoFeel: meta.tempoFeel,
      summary: meta.summary,
      codeLanguage,
      segments: segs,
    };
    setSessions((prev) => {
      const updated = [entry, ...prev].slice(0, 30);
      saveSessions(updated);
      return updated;
    });
    if (audioBlob) {
      await saveAudioBlob(id, audioBlob);
    }
    return id;
  };

  const readFileDuration = (url: string): Promise<number> =>
    new Promise((resolve) => {
      const probe = new Audio();
      probe.preload = "metadata";
      let done = false;
      const finish = (val: number) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        probe.src = "";
        resolve(Number.isFinite(val) && val > 0 ? val : 0);
      };
      const timer = window.setTimeout(() => finish(0), 1200);
      probe.onloadedmetadata = () => finish(probe.duration);
      probe.onerror = () => finish(0);
      probe.src = url;
    });

  const abortActiveStream = useCallback(() => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
    }
    setIsAnalyzing(false);
  }, []);

  const handleAnalyze = useCallback(
    async (file: File, objectUrl: string) => {
      if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
        setDrawerOpen(true);
        setErrorMessage(
          `File exceeds ${MAX_UPLOAD_MB} MB. Try a compressed MP3 or import an .lrc file.`
        );
        return;
      }

      abortActiveStream();
      const controller = new AbortController();
      streamAbortRef.current = controller;

      const trackTitle = file.name.replace(/\.[^/.]+$/, "");
      setIsAnalyzing(true);
      setErrorMessage(null);
      setStatusMessage("Syncing audio and lyrics live...");

      // Open Stage and start playback at 0ms while lyrics stream in
      setDrawerOpen(false);
      setView("stage");
      setTitle(trackTitle);
      setSubtitle("Syncing lyrics live…");
      setSegments([]);
      setCurrentTime(0);
      setTimingOffset(0);

      // Start reading duration in parallel — never block the upload request
      const durationPromise = readFileDuration(objectUrl);

      // Fire SSE request immediately at 0ms
      const form = new FormData();
      form.append("audio", file);
      form.append("codeLanguage", codeLanguage);
      const streamPromise = fetch("/api/transcribe-stream", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });

      // Play uploaded audio immediately
      if (audioElRef.current) {
        audioElRef.current.src = objectUrl;
        audioElRef.current.currentTime = 0;
        audioElRef.current.load();
        void (async () => {
          await ensureSongAnalyser();
          try {
            if (!controller.signal.aborted) {
              await audioElRef.current?.play();
              setIsPlaying(true);
              canvasRef.current?.ripple(0.5, 0.48, 1.4);
            }
          } catch {
            setIsPlaying(false);
          }
        })();
      }

      const collected: LyricSegment[] = [];
      let metaLanguage = "Unknown";
      let metaMood = "Synced";

      try {
        const res = await streamPromise;
        if (!res.ok) {
          const errPayload = await res.json().catch(() => null);
          throw new Error(errPayload?.error || "Could not sync lyrics.");
        }
        if (!res.body) {
          throw new Error("Streaming is unavailable in this browser.");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let streamError: string | null = null;
        let receivedDone = false;

        const handleBlock = (block: string) => {
          let eventName = "message";
          const dataLines: string[] = [];
          for (const rawLine of block.split(/\r?\n/)) {
            if (rawLine.startsWith("event:")) {
              eventName = rawLine.slice(6).trim();
            } else if (rawLine.startsWith("data:")) {
              dataLines.push(rawLine.slice(5).trim());
            }
          }
          if (dataLines.length === 0) return;
          let payload: Record<string, unknown>;
          try {
            payload = JSON.parse(dataLines.join("\n"));
          } catch {
            return;
          }

          if (eventName === "meta") {
            metaLanguage = String(payload.language || metaLanguage);
            metaMood = String(payload.mood || metaMood);
            setSubtitle(`${metaLanguage} · ${metaMood} · syncing…`);
          } else if (eventName === "segment") {
            const seg = payload as unknown as LyricSegment;
            if (!seg?.id || !seg?.text) return;
            collected.push(seg);
            setSegments((prev) => {
              if (prev.some((p) => p.id === seg.id)) return prev;
              const next = [...prev, seg];
              next.sort((a, b) => a.start - b.start);
              return next;
            });
          } else if (eventName === "done") {
            receivedDone = true;
            metaLanguage = String(payload.language || metaLanguage);
            metaMood = String(payload.mood || metaMood);
            const serverSegs = Array.isArray(payload.segments)
              ? (payload.segments as LyricSegment[])
              : collected;
            const finalSegs = serverSegs.length > 0 ? serverSegs : collected;
            setSegments(finalSegs);
            setSubtitle(`${metaLanguage} · ${metaMood} · ${finalSegs.length} lines`);
          } else if (eventName === "error") {
            streamError = String(payload.error || "Could not extract lyrics.");
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let sepIdx = buffer.indexOf("\n\n");
          while (sepIdx !== -1) {
            const block = buffer.slice(0, sepIdx).trim();
            buffer = buffer.slice(sepIdx + 2);
            if (block) handleBlock(block);
            sepIdx = buffer.indexOf("\n\n");
          }
        }
        if (buffer.trim()) handleBlock(buffer.trim());

        if (controller.signal.aborted) return;

        if (streamError && collected.length === 0) {
          throw new Error(streamError);
        }

        const detectedDuration = await durationPromise;
        const elDur =
          audioElRef.current && Number.isFinite(audioElRef.current.duration)
            ? audioElRef.current.duration
            : 0;
        const dur =
          elDur ||
          detectedDuration ||
          collected[collected.length - 1]?.end ||
          60;

        if (dur > 0) setDuration(dur);

        if (collected.length > 0) {
          const finalSegs = [...collected].sort((a, b) => a.start - b.start);
          if (!receivedDone) {
            setSubtitle(`${metaLanguage} · ${metaMood} · ${finalSegs.length} lines`);
          }
          await saveToLibrary(
            file.name,
            finalSegs,
            {
              language: metaLanguage,
              mood: metaMood,
              tempoFeel: "Synced",
              summary: `${finalSegs.length} lines synchronized`,
            },
            dur,
            file
          );
        } else {
          throw new Error("No lyrics or musical cues were detected in this audio.");
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        const msg = err instanceof Error ? err.message : "Analysis failed.";
        setErrorMessage(msg);
        if (collected.length === 0) {
          setSubtitle("Audio ready — lyric sync failed");
        }
      } finally {
        if (streamAbortRef.current === controller) {
          streamAbortRef.current = null;
          setIsAnalyzing(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [abortActiveStream, codeLanguage, ensureSongAnalyser]
  );

  const handlePickAudio = useCallback(
    (file: File) => {
      setErrorMessage(null);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      const url = URL.createObjectURL(file);
      setSelectedFile(file);
      setAudioUrl(url);
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
      setTimingOffset(0);
      void handleAnalyze(file, url);
    },
    [audioUrl, handleAnalyze]
  );

  const handleStartRecord = async () => {
    setErrorMessage(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage("Microphone recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        const file = new File([blob], `mic-song-${Date.now()}.webm`, { type: mime });
        stream.getTracks().forEach((t) => t.stop());
        setIsRecording(false);
        setRecordingSeconds(0);
        if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
        handlePickAudio(file);
      };
      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordTimerRef.current = window.setInterval(
        () => setRecordingSeconds((s) => s + 1),
        1000
      );
    } catch {
      setErrorMessage("Microphone permission was denied.");
    }
  };

  const handleStopRecord = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  };

  const handlePickLrc = async (file: File) => {
    setErrorMessage(null);
    try {
      const raw = await file.text();
      const parsed = parseLrc(raw, codeLanguage, duration || 180);
      if (parsed.length === 0) {
        setErrorMessage("No valid [mm:ss] timestamps found in that .lrc file.");
        return;
      }
      abortActiveStream();
      stopPlayback();
      const dur = parsed[parsed.length - 1]?.end || 60;
      const nextTitle = file.name.replace(/\.lrc$/i, "");
      setTitle(nextTitle);
      setSubtitle(`Imported LRC · ${parsed.length} lines`);
      setSegments(parsed);
      setDuration(dur);
      setCurrentTime(0);
      setTimingOffset(0);
      saveToLibrary(
        nextTitle,
        parsed,
        {
          language: "Imported",
          mood: "LRC Sync",
          tempoFeel: `${parsed.length} lines`,
          summary: `Imported from ${file.name}.`,
        },
        dur
      );
      setDrawerOpen(false);
      setView("stage");
      canvasRef.current?.ripple(0.5, 0.48, 1.3);
    } catch {
      setErrorMessage("Could not read that .lrc file.");
    }
  };

  const handlePasteLyrics = (nextTitle: string, rawText: string) => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const segDur = 4.2;
    const segs: LyricSegment[] = lines.map((text, i) => ({
      id: `paste-${i + 1}-${Date.now()}`,
      start: Number((i * segDur).toFixed(2)),
      end: Number(((i + 1) * segDur).toFixed(2)),
      text,
      code: formatCodeLine(text, i, codeLanguage),
    }));
    const dur = segs[segs.length - 1].end;

    abortActiveStream();
    stopPlayback();
    setAudioUrl(null);
    setTitle(nextTitle);
    setSubtitle(`Custom lyrics · ${segs.length} lines`);
    setSegments(segs);
    setDuration(dur);
    setCurrentTime(0);
    setTimingOffset(0);
    setIsPlaying(true);
    saveToLibrary(
      nextTitle,
      segs,
      {
        language: "Custom",
        mood: "Lyric Stage",
        tempoFeel: `${segs.length} lines`,
        summary: lines[0],
      },
      dur
    );
    setDrawerOpen(false);
    setView("stage");
    canvasRef.current?.ripple(0.5, 0.48, 1.35);
  };

  const handleCopy = () => {
    const content = segments.map((s) => `${s.text}\n${s.code}`).join("\n\n");
    void navigator.clipboard.writeText(content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleExport = (format: "code" | "lrc" | "srt") => {
    const base = (title || "codelyrics").replace(/[^a-zA-Z0-9_-]+/g, "_");
    if (format === "lrc") {
      downloadTextFile(`${base}.lrc`, buildLrcExport(title || base, segments));
    } else if (format === "srt") {
      downloadTextFile(`${base}.srt`, buildSrtExport(segments));
    } else {
      downloadTextFile(
        `${base}.${CODE_LANGUAGE_META[codeLanguage].ext}`,
        buildSourceExport(title || base, segments, codeLanguage)
      );
    }
  };

  const activeAnalyser = view === "game" ? gameEngine.analyser : songAnalyser;

  return (
    <div
      className="relative min-h-screen overflow-hidden text-[var(--ink)]"
      onDragEnter={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setWindowDragging(true);
        }
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setWindowDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setWindowDragging(false);
        const f = e.dataTransfer.files?.[0];
        if (!f) return;
        if (f.name.toLowerCase().endsWith(".lrc")) {
          void handlePickLrc(f);
        } else {
          handlePickAudio(f);
        }
      }}
    >
      {/* Full-viewport living monochrome/duochrome interactive canvas */}
      <AuroraCanvas
        ref={canvasRef}
        palette={palette}
        analyser={activeAnalyser}
        isPlaying={isPlaying || view === "game"}
        visualStyle={visualStyle}
        intensity={visualIntensity}
        grain={visualGrain}
      />

      {/* Full-screen drop overlay */}
      {windowDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/55 backdrop-blur-md">
          <Upload className="h-10 w-10 text-white" />
          <p className="mt-3 font-display text-2xl font-bold text-white">
            Drop your song here
          </p>
        </div>
      )}

      {/* Hidden uploaded audio element */}
      <audio
        ref={audioElRef}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
          e.currentTarget.volume = muted ? 0 : volume;
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Clean 3-zone top bar */}
        <header className="flex h-16 items-center justify-between gap-6 px-5 md:px-8">
          <button
            onClick={() => setView("stage")}
            className="font-display whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-white"
          >
            Code<span className="font-normal" style={{ color: PALETTES[palette].waveB }}>Lyrics</span>
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium">
            {[
              { id: "stage" as ViewMode, label: "Stage" },
              { id: "game" as ViewMode, label: "Beat Drop" },
              {
                id: "library" as ViewMode,
                label:
                  sessions.length > 0 ? `Library (${sessions.length})` : "Library",
              },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === "game" && isPlaying) stopPlayback();
                  setView(item.id);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  view === item.id
                    ? "text-white"
                    : "text-white/55 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setThemePanelOpen((o) => !o)}
              className={`flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full border px-3 py-2 text-xs font-medium backdrop-blur-md transition-colors ${
                themePanelOpen
                  ? "border-[var(--accent)] bg-white/15 text-white"
                  : "border-white/14 bg-black/25 text-white/80 hover:border-white/28 hover:text-white"
              }`}
              aria-label="Open theme and visuals panel"
              aria-expanded={themePanelOpen}
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-white/25"
                style={{
                  background: `linear-gradient(135deg, ${PALETTES[palette].swatch[0]} 50%, ${PALETTES[palette].swatch[1]} 50%)`,
                }}
              />
              <span className="hidden sm:inline">{PALETTES[palette].name}</span>
            </button>

            <button
              onClick={() => setDrawerOpen(true)}
              className="flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-white/18 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/18"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{hasSong ? "Change Song" : "Choose Song"}</span>
            </button>
          </div>
        </header>

        {/* Main view */}
        <main className="flex-1">
          {view === "stage" && (
            <LyricsStageView
              hasSong={hasSong}
              title={title}
              subtitle={subtitle}
              segments={segments}
              activeIndex={activeIndex}
              codeLanguage={codeLanguage}
              viewMode={lyricViewMode}
              onViewModeChange={setLyricViewMode}
              palette={palette}
              onPaletteChange={setPalette}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              timingOffset={timingOffset}
              onTimingOffsetChange={setTimingOffset}
              volume={volume}
              muted={muted}
              onTogglePlay={() => void handleTogglePlay()}
              onSeek={handleSeek}
              onPrevLine={handlePrevLine}
              onNextLine={handleNextLine}
              onVolumeChange={(v) => {
                setVolume(v);
                if (v > 0 && muted) setMuted(false);
              }}
              onToggleMute={() => setMuted((m) => !m)}
              onLineClick={(seg) => handleSeek(seg.start)}
              onCopy={handleCopy}
              copied={copied}
              onExport={handleExport}
              onOpenAddSong={() => setDrawerOpen(true)}
              isSyncing={isAnalyzing}
              syncError={errorMessage}
              visualStyle={visualStyle}
              onVisualStyleChange={setVisualStyle}
              playbackRate={playbackRate}
              onPlaybackRateChange={setPlaybackRate}
              loopLine={loopLine}
              onToggleLoopLine={() => setLoopLine((lp) => !lp)}
              onWordSeek={(time, nx, ny) => {
                handleSeek(time);
                canvasRef.current?.burst(nx ?? 0.5, ny ?? 0.5, 1.0);
              }}
              onUpdateSegmentText={handleUpdateSegmentText}
              lyricGlow={lyricGlow}
              onOpenThemePanel={() => setThemePanelOpen(true)}
            />
          )}

          {view === "game" && (
            <BeatGameView
              engine={gameEngine}
              palette={palette}
              activePreset={gamePreset}
              onSelectPreset={setGamePreset}
              songSegments={segments}
              songTitle={title}
              onOpenAddSong={() => setDrawerOpen(true)}
              onRipple={(nx, ny, s) => canvasRef.current?.ripple(nx, ny, s)}
            />
          )}

          {view === "library" && (
            <LibraryView
              sessions={sessions}
              onLoadSession={async (s) => {
                abortActiveStream();
                stopPlayback();
                setErrorMessage(null);
                setTitle(s.fileName);
                setSubtitle(`${s.language} · ${s.mood} · ${s.segments.length} lines`);
                setSegments(s.segments);
                setDuration(s.duration || s.segments[s.segments.length - 1]?.end || 60);
                setCurrentTime(0);
                setTimingOffset(0);

                if (audioUrl) URL.revokeObjectURL(audioUrl);
                const savedBlob = await loadAudioBlob(s.id);
                if (savedBlob) {
                  const nextUrl = URL.createObjectURL(savedBlob);
                  setAudioUrl(nextUrl);
                  if (audioElRef.current) {
                    audioElRef.current.src = nextUrl;
                    audioElRef.current.load();
                    try {
                      await ensureSongAnalyser();
                      await audioElRef.current.play();
                      setIsPlaying(true);
                    } catch {
                      setIsPlaying(false);
                    }
                  }
                } else {
                  setAudioUrl(null);
                  if (audioElRef.current) {
                    audioElRef.current.removeAttribute("src");
                    audioElRef.current.load();
                  }
                }
                setView("stage");
              }}
              onDeleteSession={(id) => {
                void deleteAudioBlob(id);
                setSessions((prev) => {
                  const updated = prev.filter((x) => x.id !== id);
                  saveSessions(updated);
                  return updated;
                });
              }}
              onGoToStudio={() => setDrawerOpen(true)}
            />
          )}
        </main>
      </div>

      <AddSongDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        selectedFile={selectedFile}
        isAnalyzing={isAnalyzing}
        isRecording={isRecording}
        recordingSeconds={recordingSeconds}
        statusMessage={statusMessage}
        errorMessage={errorMessage}
        onPickAudio={handlePickAudio}
        onPickLrc={(f) => void handlePickLrc(f)}
        onStartRecord={() => void handleStartRecord()}
        onStopRecord={handleStopRecord}
        onPasteLyrics={handlePasteLyrics}
      />

      <ThemePanel
        open={themePanelOpen}
        onClose={() => setThemePanelOpen(false)}
        palette={palette}
        onPaletteChange={(p) => {
          setPalette(p);
          canvasRef.current?.burst(0.5, 0.48, 1.15);
        }}
        visualStyle={visualStyle}
        onVisualStyleChange={(s) => {
          setVisualStyle(s);
          canvasRef.current?.burst(0.5, 0.5, 1.0);
        }}
        intensity={visualIntensity}
        onIntensityChange={setVisualIntensity}
        grain={visualGrain}
        onGrainChange={setVisualGrain}
        lyricGlow={lyricGlow}
        onLyricGlowChange={setLyricGlow}
      />
    </div>
  );
}
