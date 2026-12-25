import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Pause,
  Play,
  Repeat1,
  SkipBack,
  SkipForward,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";
import { SyntaxCode } from "./SyntaxCode";
import { VisualStyle } from "./AuroraCanvas";
import { formatTime } from "../lib/codeFormat";
import { PALETTE_ORDER, PaletteId, PALETTES } from "../lib/themes";
import { CodeLanguage, LyricSegment, StreamViewMode } from "../types";

interface LyricsStageViewProps {
  hasSong: boolean;
  title: string;
  subtitle: string;
  segments: LyricSegment[];
  activeIndex: number;
  codeLanguage: CodeLanguage;
  viewMode: StreamViewMode;
  onViewModeChange: (mode: StreamViewMode) => void;
  palette: PaletteId;
  onPaletteChange: (p: PaletteId) => void;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  timingOffset: number;
  onTimingOffsetChange: (next: number) => void;
  volume: number;
  muted: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onPrevLine: () => void;
  onNextLine: () => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onLineClick: (seg: LyricSegment) => void;
  onCopy: () => void;
  copied: boolean;
  onExport: (format: "code" | "lrc" | "srt") => void;
  onOpenAddSong: () => void;
  isSyncing?: boolean;
  syncError?: string | null;
  visualStyle: VisualStyle;
  onVisualStyleChange: (style: VisualStyle) => void;
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  loopLine: boolean;
  onToggleLoopLine: () => void;
  onWordSeek: (time: number, normX?: number, normY?: number) => void;
  onUpdateSegmentText: (id: string, nextText: string) => void;
  lyricGlow: boolean;
  onOpenThemePanel: () => void;
}

export function LyricsStageView({
  hasSong,
  title,
  subtitle,
  segments,
  activeIndex,
  codeLanguage,
  viewMode,
  onViewModeChange,
  palette,
  onPaletteChange,
  isPlaying,
  currentTime,
  duration,
  timingOffset,
  onTimingOffsetChange,
  volume,
  muted,
  onTogglePlay,
  onSeek,
  onPrevLine,
  onNextLine,
  onVolumeChange,
  onToggleMute,
  onLineClick,
  onCopy,
  copied,
  onExport,
  onOpenAddSong,
  isSyncing = false,
  syncError = null,
  visualStyle,
  onVisualStyleChange,
  playbackRate,
  onPlaybackRateChange,
  loopLine,
  onToggleLoopLine,
  onWordSeek,
  onUpdateSegmentText,
  lyricGlow,
  onOpenThemePanel,
}: LyricsStageViewProps) {
  const lineRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [exportOpen, setExportOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");

  const VISUAL_STYLES: Array<{ id: VisualStyle; label: string }> = [
    { id: "waves", label: "Waves" },
    { id: "rings", label: "Rings" },
    { id: "bars", label: "Bars" },
    { id: "grid", label: "Field" },
  ];
  const SPEED_STEPS = [0.75, 1, 1.25, 1.5];

  useEffect(() => {
    const active = activeIndex >= 0 ? segments[activeIndex] : segments[0];
    if (!active) return;
    const node = lineRefs.current.get(active.id);
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeIndex, segments]);

  const activePalette = PALETTES[palette];
  const adjustedTime = currentTime + timingOffset;
  const progressPct =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  if (!hasSong) {
    return (
      <div className="mx-auto flex h-[calc(100vh-64px)] w-full max-w-4xl flex-col items-center justify-between px-6 pb-8 pt-6 text-center">
        <div className="h-4" />

        <div className="flex flex-col items-center">
          <h1
            className="font-display text-balance text-4xl font-bold leading-[1.1] tracking-tight text-white md:text-6xl"
            style={
              lyricGlow
                ? {
                    textShadow: `0 0 42px ${activePalette.orb1}, 0 0 22px ${activePalette.orb2}`,
                  }
                : undefined
            }
          >
            Your song.
            <br />
            Live on screen.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--ink-muted)] md:text-base">
            Choose any audio file, record your voice, or paste lyrics to watch every line type itself out to the music.
          </p>

          <button
            onClick={onOpenAddSong}
            className="mt-8 flex items-center gap-2 rounded-full bg-[var(--accent)] px-7 py-3.5 text-sm font-semibold text-[var(--accent-ink)] shadow-xl transition-transform duration-150 hover:scale-105 active:scale-95"
          >
            <Upload className="h-4 w-4" />
            <span>Choose Song</span>
          </button>

          <p className="mt-4 text-xs text-white/40">
            or drop an MP3, WAV, M4A, or WebM file anywhere on this screen
          </p>
        </div>

        {/* Curated monochrome / duochrome theme strip */}
        <div className="flex flex-col items-center gap-3">
          <div
            className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/12 bg-black/25 p-1.5 backdrop-blur-md"
            role="group"
            aria-label="Color theme"
          >
            {PALETTE_ORDER.map((pid) => {
              const pal = PALETTES[pid];
              const active = pid === palette;
              return (
                <button
                  key={pid}
                  onClick={() => onPaletteChange(pid)}
                  title={`${pal.name} — ${pal.tone}`}
                  aria-label={`${pal.name} theme`}
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-white/15 text-white shadow-sm"
                      : "text-white/55 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/25"
                    style={{
                      background: `linear-gradient(135deg, ${pal.swatch[0]} 50%, ${pal.swatch[1]} 50%)`,
                    }}
                  />
                  <span>{pal.name}</span>
                </button>
              );
            })}
          </div>
          <button
            onClick={onOpenThemePanel}
            className="text-[11px] font-medium text-white/45 underline-offset-4 transition-colors hover:text-white hover:underline"
          >
            Customize backdrop visuals &amp; film grain
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-64px)] w-full max-w-5xl flex-col justify-between px-5 pb-6 pt-3 md:px-8">
      {/* Track header with quick sync adjust */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display truncate text-xl font-bold tracking-tight text-white md:text-2xl">
            {title}
          </h1>
          <p className="text-xs text-[var(--ink-muted)]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs text-[var(--ink-muted)]">
          {isSyncing && segments.length > 0 && (
            <span className="animate-pulse text-white/70">Syncing…</span>
          )}
          <div
            className="flex items-center gap-0.5 rounded-full border border-white/10 bg-black/25 p-0.5 backdrop-blur-md"
            role="group"
            aria-label="Visual style"
          >
            {VISUAL_STYLES.map((vs) => (
              <button
                key={vs.id}
                onClick={() => onVisualStyleChange(vs.id)}
                className={`rounded-full px-2.5 py-1 font-sans text-[11px] font-medium transition-colors ${
                  visualStyle === vs.id
                    ? "bg-white/16 text-white"
                    : "text-white/50 hover:text-white"
                }`}
              >
                {vs.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/25 px-3 py-1.5 backdrop-blur-md">
            <span>Sync</span>
            <button
              onClick={() =>
                onTimingOffsetChange(Number((timingOffset - 0.25).toFixed(2)))
              }
              className="px-1 text-white/80 hover:text-white"
              title="Show lyrics earlier"
            >
              −
            </button>
            <span className="w-11 text-center text-white">
              {timingOffset >= 0 ? "+" : ""}
              {timingOffset.toFixed(2)}s
            </span>
            <button
              onClick={() =>
                onTimingOffsetChange(Number((timingOffset + 0.25).toFixed(2)))
              }
              className="px-1 text-white/80 hover:text-white"
              title="Show lyrics later"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Main Focal Centerpiece: Real-time typing synchronized lyrics */}
      <div className="no-scrollbar relative my-4 flex-1 overflow-y-auto px-2 py-12 [mask-image:linear-gradient(to_bottom,transparent_0%,black_18%,black_82%,transparent_100%)]">
        {segments.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            {syncError && !isSyncing ? (
              <>
                <p className="max-w-md text-sm text-white/80">{syncError}</p>
                <button
                  onClick={onOpenAddSong}
                  className="mt-5 rounded-full border border-white/20 bg-white/10 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  Choose another song
                </button>
              </>
            ) : (
              <>
                <p
                  className="font-display animate-pulse text-2xl font-semibold tracking-tight text-white/90 md:text-4xl"
                  style={{
                    textShadow: `0 0 34px ${activePalette.orb1}, 0 0 18px ${activePalette.orb2}`,
                  }}
                >
                  Syncing lyrics live…
                </p>
                <p className="mt-3 text-xs text-white/50">
                  Audio is playing — lines will type in as they arrive
                </p>
              </>
            )}
          </div>
        ) : (
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-7 text-center md:gap-9">
          {segments.map((seg, i) => {
            const distance = activeIndex === -1 ? i : Math.abs(i - activeIndex);
            const isActive = activeIndex === -1 ? i === 0 : i === activeIndex;

            const segSpan = Math.max(0.4, seg.end - seg.start);
            const rawProgress = (adjustedTime - seg.start) / (segSpan * 0.78);
            const lineProgress = isActive
              ? !isPlaying && currentTime <= 0.05
                ? 1
                : Math.max(0, Math.min(1, rawProgress))
              : i < activeIndex
                ? 1
                : 0;

            const typedTextCount = Math.round(seg.text.length * lineProgress);
            const typedText = seg.text.slice(0, typedTextCount);
            const remainingText = seg.text.slice(typedTextCount);

            const typedCodeCount = Math.round(seg.code.length * lineProgress);
            const typedCode = seg.code.slice(0, typedCodeCount);
            const remainingCode = seg.code.slice(typedCodeCount);

            const opacityClass = isActive
              ? "opacity-100 scale-100"
              : distance === 1
                ? "opacity-42 scale-[0.94] hover:opacity-80"
                : distance === 2
                  ? "opacity-22 scale-[0.90] hover:opacity-65"
                  : "opacity-12 scale-[0.88] hover:opacity-55";

            const commitEdit = () => {
              const cleaned = draftText.trim();
              if (cleaned && cleaned !== seg.text) {
                onUpdateSegmentText(seg.id, cleaned);
              }
              setEditingId(null);
            };

            const isEditing = editingId === seg.id;

            // Build word spans for active-line click-to-seek while preserving exact char typing
            const renderActiveInteractiveWords = () => {
              const parts = seg.text.split(/(\s+)/);
              let cursor = 0;
              return parts.map((part, pIdx) => {
                const startChar = cursor;
                const endChar = cursor + part.length;
                cursor = endChar;
                if (/^\s+$/.test(part)) {
                  return <span key={pIdx}>{part}</span>;
                }
                const localTyped = Math.max(
                  0,
                  Math.min(part.length, typedTextCount - startChar)
                );
                const wTyped = part.slice(0, localTyped);
                const wRest = part.slice(localTyped);
                const showCaretInside =
                  typedTextCount > startChar && typedTextCount < endChar;
                const showCaretAfter = typedTextCount === endChar;
                const wordTime =
                  seg.start +
                  (startChar / Math.max(1, seg.text.length)) *
                    Math.max(0.2, seg.end - seg.start);

                return (
                  <span
                    key={pIdx}
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onWordSeek(
                        wordTime,
                        e.clientX / Math.max(1, window.innerWidth),
                        e.clientY / Math.max(1, window.innerHeight)
                      );
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        onWordSeek(wordTime);
                      }
                    }}
                    className="inline-block cursor-pointer rounded-md px-[2px] transition-transform duration-150 hover:scale-105 hover:bg-white/10"
                    title="Jump to this word"
                  >
                    <span
                      className="text-white"
                      style={
                        lyricGlow
                          ? {
                              textShadow: `0 0 32px ${activePalette.orb1}, 0 0 14px ${activePalette.orb2}`,
                            }
                          : undefined
                      }
                    >
                      {wTyped}
                    </span>
                    {showCaretInside && (
                      <span
                        aria-hidden="true"
                        className="lyric-caret mx-[1px] inline-block h-[0.9em] w-[3px] rounded-full align-middle"
                        style={{
                          background: `linear-gradient(180deg, ${activePalette.waveA}, ${activePalette.waveB})`,
                          boxShadow: `0 0 12px ${activePalette.waveA}`,
                        }}
                      />
                    )}
                    {wRest && <span className="text-white/22">{wRest}</span>}
                    {showCaretAfter && (
                      <span
                        aria-hidden="true"
                        className="lyric-caret mx-[1px] inline-block h-[0.9em] w-[3px] rounded-full align-middle"
                        style={{
                          background: `linear-gradient(180deg, ${activePalette.waveA}, ${activePalette.waveB})`,
                          boxShadow: `0 0 12px ${activePalette.waveA}`,
                        }}
                      />
                    )}
                  </span>
                );
              });
            };

            return (
              <div
                key={seg.id}
                ref={(el) => {
                  if (el) lineRefs.current.set(seg.id, el);
                  else lineRefs.current.delete(seg.id);
                }}
                onClick={() => {
                  if (!isEditing) onLineClick(seg);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setDraftText(seg.text);
                  setEditingId(seg.id);
                }}
                className={`group flex w-full cursor-pointer flex-col items-center gap-3 transition-all duration-500 ease-out focus:outline-none ${opacityClass}`}
              >
                {isEditing ? (
                  <input
                    autoFocus
                    type="text"
                    value={draftText}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setDraftText(e.target.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitEdit();
                      } else if (e.key === "Escape") {
                        setEditingId(null);
                      }
                    }}
                    className="font-display w-full max-w-2xl rounded-2xl border border-white/25 bg-black/50 px-5 py-2.5 text-center text-2xl font-bold text-white backdrop-blur-md focus:border-white/60 focus:outline-none md:text-4xl"
                  />
                ) : (
                  <>
                {viewMode !== "code" && (
                  <span
                    className={`font-display text-balance leading-[1.2] tracking-tight transition-all duration-300 ${
                      isActive
                        ? "text-3xl font-bold md:text-5xl"
                        : "text-xl font-semibold text-white/90 md:text-3xl"
                    }`}
                  >
                    {isActive ? (
                      <>
                        {typedTextCount === 0 && (
                          <span
                            aria-hidden="true"
                            className="lyric-caret mx-[1px] inline-block h-[0.9em] w-[3px] rounded-full align-middle"
                            style={{
                              background: `linear-gradient(180deg, ${activePalette.waveA}, ${activePalette.waveB})`,
                              boxShadow: `0 0 12px ${activePalette.waveA}`,
                            }}
                          />
                        )}
                        {renderActiveInteractiveWords()}
                      </>
                    ) : (
                      seg.text
                    )}
                  </span>
                )}

                {viewMode === "code" && (
                  <span
                    className={`font-mono-code text-balance leading-snug transition-all duration-300 ${
                      isActive
                        ? "text-xl font-semibold md:text-3xl"
                        : "text-base md:text-xl"
                    }`}
                    style={
                      isActive
                        ? { textShadow: `0 0 26px ${activePalette.orb2}` }
                        : undefined
                    }
                  >
                    {isActive ? (
                      <>
                        <SyntaxCode code={typedCode} language={codeLanguage} />
                        <span
                          aria-hidden="true"
                          className="lyric-caret mx-[2px] inline-block h-[0.95em] w-[2.5px] rounded-full align-middle"
                          style={{
                            background: `linear-gradient(180deg, ${activePalette.waveB}, ${activePalette.waveC})`,
                            boxShadow: `0 0 14px ${activePalette.waveB}`,
                          }}
                        />
                        {remainingCode && (
                          <span className="text-white/20">{remainingCode}</span>
                        )}
                      </>
                    ) : (
                      <SyntaxCode code={seg.code} language={codeLanguage} />
                    )}
                  </span>
                )}

                {viewMode === "split" && (
                  <span
                    className={`font-mono-code transition-all duration-300 ${
                      isActive
                        ? "text-sm opacity-95 md:text-base"
                        : "text-xs opacity-55 md:text-sm"
                    }`}
                  >
                    {isActive ? (
                      <>
                        <SyntaxCode code={typedCode} language={codeLanguage} />
                        {remainingCode && (
                          <span className="text-white/20">{remainingCode}</span>
                        )}
                      </>
                    ) : (
                      <SyntaxCode code={seg.code} language={codeLanguage} />
                    )}
                  </span>
                )}
                  </>
                )}
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Minimal Floating Glass Player Dock */}
      <div className="mx-auto w-full max-w-4xl rounded-3xl border border-white/12 bg-[var(--surface)] px-5 py-4 shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
        <div className="flex items-center gap-3 font-mono-code text-[11px] text-[var(--ink-muted)]">
          <span className="w-10 text-right">{formatTime(currentTime)}</span>
          <div className="relative flex flex-1 items-center">
            <div className="pointer-events-none absolute left-0 right-0 h-1 overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${progressPct}%`,
                  background: `linear-gradient(90deg, ${activePalette.waveA}, ${activePalette.waveB}, ${activePalette.waveC})`,
                }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(1, duration)}
              step={0.05}
              value={Math.min(currentTime, Math.max(1, duration))}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="studio-range relative z-10 w-full"
              aria-label="Seek position"
            />
          </div>
          <span className="w-10">{formatTime(duration)}</span>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/25 p-1">
            {(
              [
                { id: "lyrics" as StreamViewMode, label: "Lyrics" },
                { id: "split" as StreamViewMode, label: "Both" },
                { id: "code" as StreamViewMode, label: "Code" },
              ]
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => onViewModeChange(item.id)}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  viewMode === item.id
                    ? "bg-white/16 text-white"
                    : "text-[var(--ink-muted)] hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onToggleLoopLine}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                loopLine
                  ? "bg-white/18 text-white"
                  : "text-white/50 hover:bg-white/10 hover:text-white"
              }`}
              aria-label="Loop current line"
              aria-pressed={loopLine}
              title="Loop current line (L)"
            >
              <Repeat1 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onPrevLine}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Previous line"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              onClick={onTogglePlay}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] shadow-lg transition-transform duration-150 hover:scale-105 active:scale-95"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              )}
            </button>
            <button
              onClick={onNextLine}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Next line"
            >
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                const idx = SPEED_STEPS.indexOf(playbackRate);
                const next = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
                onPlaybackRateChange(next);
              }}
              className="flex h-8 min-w-[38px] items-center justify-center rounded-full px-2 font-mono-code text-[11px] font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Playback speed"
              title="Change playback speed"
            >
              {playbackRate}×
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onCopy}
              className="hidden h-8 w-8 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white sm:flex"
              aria-label="Copy lyrics and code"
              title="Copy"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[var(--accent)]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>

            <div className="relative hidden sm:block">
              <button
                onClick={() => setExportOpen((o) => !o)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Export"
                title="Export"
              >
                <Download className="h-4 w-4" />
              </button>
              {exportOpen && (
                <div className="absolute bottom-full right-0 z-30 mb-3 w-36 rounded-2xl border border-white/15 bg-[var(--surface-elevated)] py-1.5 shadow-2xl backdrop-blur-xl">
                  <button
                    onClick={() => {
                      setExportOpen(false);
                      onExport("lrc");
                    }}
                    className="block w-full px-4 py-2 text-left text-xs text-white hover:bg-white/10"
                  >
                    Lyrics (.lrc)
                  </button>
                  <button
                    onClick={() => {
                      setExportOpen(false);
                      onExport("srt");
                    }}
                    className="block w-full px-4 py-2 text-left text-xs text-white hover:bg-white/10"
                  >
                    Subtitles (.srt)
                  </button>
                  <button
                    onClick={() => {
                      setExportOpen(false);
                      onExport("code");
                    }}
                    className="block w-full px-4 py-2 text-left text-xs text-white hover:bg-white/10"
                  >
                    Code File
                  </button>
                </div>
              )}
            </div>

            <div className="hidden items-center gap-1.5 md:flex">
              <button
                onClick={onToggleMute}
                className="text-white/70 transition-colors hover:text-white"
                aria-label={muted ? "Unmute" : "Mute"}
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="studio-range w-16"
                aria-label="Volume"
              />
            </div>
          </div>
        </div>
      </div>

      <p className="mt-2.5 hidden text-center font-mono-code text-[10px] tracking-wide text-white/28 md:block">
        Click any word to jump · Double-click to edit · Space play · L loop · V visuals · T theme · 1–9 pulse
      </p>
    </div>
  );
}
