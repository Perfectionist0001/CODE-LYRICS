import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Trophy, Upload } from "lucide-react";
import {
  BEAT_PRESETS,
  BeatPreset,
  SynthAudioEngine,
} from "../lib/audioEngine";
import { PaletteId, PALETTES } from "../lib/themes";
import { LyricSegment } from "../types";

export interface FallingToken {
  id: number;
  lane: number;
  label: string;
  spawnTime: number;
  hitTime: number;
  hit: boolean;
  missed: boolean;
}

interface BeatGameViewProps {
  engine: SynthAudioEngine;
  palette: PaletteId;
  activePreset: BeatPreset;
  onSelectPreset: (preset: BeatPreset) => void;
  songSegments: LyricSegment[];
  songTitle: string;
  onOpenAddSong: () => void;
  onRipple: (normX: number, normY: number, strength: number) => void;
}

const LANE_KEYS = ["D", "F", "J", "K"];
const TRAVEL_MS = 1650;
const PERFECT_MS = 120;
const GOOD_MS = 225;
const HIGH_SCORE_KEY = "codelyrics_beat_highscore_v1";

function loadHighScore(): number {
  try {
    const val = Number(localStorage.getItem(HIGH_SCORE_KEY) || "0");
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

export function BeatGameView({
  engine,
  palette,
  activePreset,
  onSelectPreset,
  songSegments,
  songTitle,
  onOpenAddSong,
  onRipple,
}: BeatGameViewProps) {
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => loadHighScore());
  const [judgement, setJudgement] = useState<{
    text: string;
    seq: number;
  } | null>(null);
  const [pressedLanes, setPressedLanes] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);
  const [tokens, setTokens] = useState<FallingToken[]>([]);

  const tokensRef = useRef<FallingToken[]>([]);
  const nextIdRef = useRef(1);
  const stepRef = useRef(0);
  const wordCursorRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const presetRef = useRef(activePreset);
  const songSegsRef = useRef(songSegments);
  const seqRef = useRef(0);

  presetRef.current = activePreset;
  songSegsRef.current = songSegments;

  const pal = PALETTES[palette];
  const laneColors = [pal.waveA, pal.waveB, pal.accent, pal.waveB];
  const multiplier = combo >= 20 ? 4 : combo >= 10 ? 3 : combo >= 5 ? 2 : 1;
  const hasSong = songSegments.length > 0;

  const commitScore = useCallback((nextScore: number) => {
    setScore(nextScore);
    setHighScore((prev) => {
      if (nextScore > prev) {
        try {
          localStorage.setItem(HIGH_SCORE_KEY, String(nextScore));
        } catch {
          // ignore
        }
        return nextScore;
      }
      return prev;
    });
  }, []);

  const flashLane = (lane: number) => {
    setPressedLanes((prev) => {
      const next = [...prev];
      next[lane] = true;
      return next;
    });
    window.setTimeout(() => {
      setPressedLanes((prev) => {
        const next = [...prev];
        next[lane] = false;
        return next;
      });
    }, 115);
  };

  const handleLaneHit = useCallback(
    (lane: number) => {
      if (!hasSong) return;
      engine.ensure();
      flashLane(lane);
      const normX = 0.25 + lane * 0.16;

      if (!running) {
        const map: Array<"kick" | "snare" | "bass" | "lead"> = [
          "kick",
          "snare",
          "bass",
          "lead",
        ];
        engine.trigger(map[lane]);
        onRipple(normX, 0.72, 0.8);
        return;
      }

      const now = performance.now();
      let bestIdx = -1;
      let bestDelta = Infinity;
      for (let i = 0; i < tokensRef.current.length; i++) {
        const tok = tokensRef.current[i];
        if (tok.hit || tok.missed || tok.lane !== lane) continue;
        const delta = Math.abs(now - tok.hitTime);
        if (delta < bestDelta) {
          bestDelta = delta;
          bestIdx = i;
        }
      }

      if (bestIdx >= 0 && bestDelta <= GOOD_MS) {
        tokensRef.current[bestIdx].hit = true;
        const isPerfect = bestDelta <= PERFECT_MS;
        const points = isPerfect ? 100 : 60;
        engine.playHitFeedback(isPerfect ? "perfect" : "good");
        onRipple(normX, 0.74, isPerfect ? 1.35 : 0.9);
        seqRef.current += 1;
        setJudgement({ text: isPerfect ? "PERFECT" : "GOOD", seq: seqRef.current });
        setCombo((c) => {
          const next = c + 1;
          const mult = next >= 20 ? 4 : next >= 10 ? 3 : next >= 5 ? 2 : 1;
          setScore((sc) => {
            const updated = sc + points * mult;
            commitScore(updated);
            return updated;
          });
          return next;
        });
      } else {
        engine.playHitFeedback("miss");
        setCombo(0);
        seqRef.current += 1;
        setJudgement({ text: "MISS", seq: seqRef.current });
      }
    },
    [hasSong, running, engine, onRipple, commitScore]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || !hasSong) return;
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;
      const idx = LANE_KEYS.indexOf(e.key.toUpperCase());
      if (idx !== -1) {
        e.preventDefault();
        handleLaneHit(idx);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasSong, handleLaneHit]);

  useEffect(() => {
    if (!running || !hasSong) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      cancelAnimationFrame(rafRef.current);
      return;
    }

    engine.ensure();
    const stepMs = (60 / activePreset.bpm / 4) * 1000;

    const scheduleStep = () => {
      const p = presetRef.current;
      const step = stepRef.current % 16;
      const now = performance.now();

      if (p.pattern.kick[step]) engine.trigger("kick", { velocity: 0.72 });
      if (p.pattern.snare[step]) engine.trigger("snare", { velocity: 0.45 });
      if (p.pattern.hat[step]) engine.trigger("hat", { velocity: 0.3 });
      if (p.pattern.bass[step]) {
        engine.trigger("bass", {
          freq: p.bassNotes[Math.floor(step / 2) % p.bassNotes.length],
          velocity: 0.6,
        });
      }
      if (p.pattern.chord[step]) {
        engine.trigger("chord", {
          chord: p.chordNotes[step < 8 ? 0 : 1],
          velocity: 0.55,
        });
      }

      const spawnLane =
        p.pattern.kick[step] && step % 4 === 0
          ? 0
          : p.pattern.snare[step]
            ? 1
            : p.pattern.arp[step] && step % 2 === 0
              ? 2
              : p.pattern.lead[step]
                ? 3
                : -1;

      if (spawnLane !== -1) {
        const allWords = songSegsRef.current
          .flatMap((s) => s.text.split(/\s+/))
          .filter(Boolean);
        const label =
          allWords[wordCursorRef.current++ % allWords.length].slice(0, 12);

        tokensRef.current.push({
          id: nextIdRef.current++,
          lane: spawnLane,
          label,
          spawnTime: now,
          hitTime: now + TRAVEL_MS,
          hit: false,
          missed: false,
        });
      }
      stepRef.current += 1;
    };

    scheduleStep();
    timerRef.current = window.setInterval(scheduleStep, stepMs);

    const tick = () => {
      const now = performance.now();
      let missedAny = false;
      for (const tok of tokensRef.current) {
        if (!tok.hit && !tok.missed && now > tok.hitTime + GOOD_MS + 40) {
          tok.missed = true;
          missedAny = true;
        }
      }
      if (missedAny) setCombo(0);
      tokensRef.current = tokensRef.current.filter(
        (t) => !t.hit && now < t.hitTime + 300
      );
      setTokens([...tokensRef.current]);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      cancelAnimationFrame(rafRef.current);
    };
  }, [running, hasSong, activePreset.id, activePreset.bpm, engine]);

  if (!hasSong) {
    return (
      <div className="mx-auto flex h-[calc(100vh-64px)] w-full max-w-2xl flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-3xl font-bold text-white md:text-4xl">
          Choose a song to play
        </h1>
        <p className="mt-3 max-w-md text-sm text-[var(--ink-muted)]">
          Beat Drop uses the actual words from the song you pick. Add a song, record audio, or paste lyrics to start playing.
        </p>
        <button
          onClick={onOpenAddSong}
          className="mt-7 flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-ink)] shadow-lg transition-transform hover:scale-105"
        >
          <Upload className="h-4 w-4" />
          <span>Choose Song</span>
        </button>
      </div>
    );
  }

  const nowMs = performance.now();

  return (
    <div className="mx-auto flex h-[calc(100vh-64px)] w-full max-w-3xl flex-col justify-center gap-4 px-5 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-[var(--surface)] px-5 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-6 font-mono-code">
          <div>
            <span className="block text-[10px] text-[var(--ink-muted)]">Score</span>
            <span className="text-lg font-bold text-white">
              {score.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--ink-muted)]">Combo</span>
            <span className="text-lg font-bold" style={{ color: pal.waveA }}>
              {combo}
              <span className="ml-1 text-xs text-[var(--ink-muted)]">
                ×{multiplier}
              </span>
            </span>
          </div>
          <div className="hidden items-center gap-1.5 text-xs text-[var(--ink-muted)] sm:flex">
            <Trophy className="h-3.5 w-3.5" style={{ color: pal.waveB }} />
            <span>Best {highScore.toLocaleString()}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 rounded-full border border-white/10 bg-black/25 p-1 sm:flex">
            {BEAT_PRESETS.slice(0, 3).map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  onSelectPreset(p);
                  tokensRef.current = [];
                  setTokens([]);
                }}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  activePreset.id === p.id
                    ? "bg-white/16 text-white"
                    : "text-[var(--ink-muted)] hover:text-white"
                }`}
              >
                {p.bpm}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              engine.ensure();
              setRunning((r) => !r);
            }}
            className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] transition-transform hover:scale-105"
          >
            {running ? (
              <>
                <Pause className="h-3.5 w-3.5 fill-current" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" /> Play
              </>
            )}
          </button>

          <button
            onClick={() => {
              setRunning(false);
              tokensRef.current = [];
              setTokens([]);
              setScore(0);
              setCombo(0);
              setJudgement(null);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 text-[var(--ink-muted)] hover:text-white"
            aria-label="Reset game"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 min-h-[380px] overflow-hidden rounded-3xl border border-white/12 bg-[var(--surface)] backdrop-blur-xl">
        <div className="grid h-full grid-cols-4 divide-x divide-white/8">
          {LANE_KEYS.map((k, idx) => (
            <div
              key={k}
              className="h-full transition-colors duration-100"
              style={{
                background: pressedLanes[idx]
                  ? `linear-gradient(to top, ${laneColors[idx]}35, transparent)`
                  : "transparent",
              }}
            />
          ))}
        </div>

        <div
          className="pointer-events-none absolute left-0 right-0 h-0.5"
          style={{
            bottom: "80px",
            background: `linear-gradient(90deg, ${pal.waveA}, ${pal.waveB}, ${pal.waveC})`,
            opacity: 0.7,
          }}
        />

        {judgement && (
          <div
            key={judgement.seq}
            className="pointer-events-none absolute left-1/2 top-10 -translate-x-1/2 font-display text-2xl font-bold tracking-wide"
            style={{
              color:
                judgement.text === "MISS"
                  ? pal.synComment
                  : judgement.text === "PERFECT"
                    ? pal.waveA
                    : pal.waveB,
            }}
          >
            {judgement.text}
          </div>
        )}

        {!running && tokens.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <p className="font-display text-2xl font-bold text-white">
              Playing: {songTitle}
            </p>
            <p className="mt-2 max-w-xs text-sm text-[var(--ink-muted)]">
              Press <span className="font-semibold text-white">D · F · J · K</span> or click the lanes right as your lyrics cross the line.
            </p>
          </div>
        )}

        {tokens.map((tok) => {
          const progress = (nowMs - tok.spawnTime) / TRAVEL_MS;
          if (progress < -0.05 || progress > 1.2) return null;
          const color = laneColors[tok.lane];
          return (
            <div
              key={tok.id}
              className="pointer-events-none absolute flex items-center justify-center px-2"
              style={{
                left: `${tok.lane * 25}%`,
                width: "25%",
                top: `${progress * 80}%`,
                transform: "translateY(-50%)",
                opacity: tok.missed ? 0.25 : 1,
              }}
            >
              <div
                className="font-display w-full max-w-[128px] truncate rounded-full bg-[var(--accent)] px-3 py-2 text-center text-sm font-semibold text-[var(--accent-ink)] shadow-lg"
                style={{
                  backgroundColor: color,
                  boxShadow: `0 0 18px ${color}40`,
                }}
              >
                {tok.label}
              </div>
            </div>
          );
        })}

        <div className="absolute bottom-0 left-0 right-0 grid h-[80px] grid-cols-4 border-t border-white/10 bg-black/25">
          {LANE_KEYS.map((k, lane) => (
            <button
              key={k}
              onPointerDown={() => handleLaneHit(lane)}
              className="flex items-center justify-center border-r border-white/8 font-display text-2xl font-bold text-white/90 transition-transform last:border-r-0 active:scale-95"
              style={pressedLanes[lane] ? { color: laneColors[lane] } : undefined}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
