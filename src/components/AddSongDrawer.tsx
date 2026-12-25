import { useRef, useState } from "react";
import { FileText, Loader2, Mic, Square, Upload, X } from "lucide-react";
import { formatTime } from "../lib/codeFormat";

const MAX_UPLOAD_MB = 20;
const ACCEPTED_AUDIO =
  "audio/*,.mp3,.wav,.m4a,.aac,.flac,.ogg,.opus,.mp4,.webm";

interface AddSongDrawerProps {
  open: boolean;
  onClose: () => void;
  selectedFile: File | null;
  isAnalyzing: boolean;
  isRecording: boolean;
  recordingSeconds: number;
  statusMessage: string;
  errorMessage: string | null;
  onPickAudio: (file: File) => void;
  onPickLrc: (file: File) => void;
  onStartRecord: () => void;
  onStopRecord: () => void;
  onPasteLyrics: (title: string, rawText: string) => void;
}

export function AddSongDrawer({
  open,
  onClose,
  selectedFile,
  isAnalyzing,
  isRecording,
  recordingSeconds,
  statusMessage,
  errorMessage,
  onPickAudio,
  onPickLrc,
  onStartRecord,
  onStopRecord,
  onPasteLyrics,
}: AddSongDrawerProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const lrcRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [tab, setTab] = useState<"audio" | "paste">("audio");
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteBody, setPasteBody] = useState("");

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
      onClick={() => {
        if (!isAnalyzing) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">
              Choose a Song
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              Pick any song — audio and lyrics automatically sync and play together.
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isAnalyzing}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] disabled:opacity-35"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-black/25 p-1">
          <button
            onClick={() => setTab("audio")}
            disabled={isAnalyzing}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
              tab === "audio"
                ? "bg-white/12 text-[var(--ink)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Audio / Mic / LRC
          </button>
          <button
            onClick={() => setTab("paste")}
            disabled={isAnalyzing}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
              tab === "paste"
                ? "bg-white/12 text-[var(--ink)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Paste Lyrics
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept={ACCEPTED_AUDIO}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPickAudio(f);
            e.target.value = "";
          }}
        />
        <input
          ref={lrcRef}
          type="file"
          accept=".lrc,text/plain"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPickLrc(f);
            e.target.value = "";
          }}
        />

        {tab === "audio" ? (
          <div className="mt-5 space-y-4">
            {isAnalyzing ? (
              <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-black/25 px-6 py-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
                <p className="mt-4 font-display text-base font-semibold text-white">
                  Syncing audio & lyrics...
                </p>
                {selectedFile && (
                  <p className="mt-1 max-w-full truncate font-mono-code text-xs text-[var(--ink-muted)]">
                    {selectedFile.name}
                  </p>
                )}
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  Playback will start automatically once synced.
                </p>
              </div>
            ) : (
              <>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileRef.current?.click();
                    }
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    const f = e.dataTransfer.files?.[0];
                    if (f) onPickAudio(f);
                  }}
                  className={`flex min-h-[156px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-6 text-center transition-colors ${
                    dragging
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border-strong)] bg-black/20 hover:border-[var(--accent)]/70"
                  }`}
                >
                  <Upload className="h-6 w-6 text-[var(--accent)]" />
                  <p className="mt-2.5 text-sm font-medium text-[var(--ink)]">
                    Drop MP3, WAV, M4A, or WebM
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Up to {MAX_UPLOAD_MB} MB · starts syncing automatically
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={isRecording ? onStopRecord : onStartRecord}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                      isRecording
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "border-[var(--border-subtle)] bg-black/20 text-[var(--ink)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        <span className="font-mono-code">
                          Stop {formatTime(recordingSeconds)}
                        </span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Record Mic</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => lrcRef.current?.click()}
                    disabled={isRecording}
                    className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-black/20 px-3 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-40"
                  >
                    <FileText className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    <span>Import .LRC</span>
                  </button>
                </div>
              </>
            )}

            {errorMessage ? (
              <p className="rounded-xl border border-[var(--border-strong)] bg-white/8 px-3.5 py-2.5 text-xs text-[var(--ink)]">
                {errorMessage}
              </p>
            ) : !isAnalyzing ? (
              <p className="text-center text-xs text-[var(--ink-muted)]">
                {statusMessage}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <input
              type="text"
              value={pasteTitle}
              onChange={(e) => setPasteTitle(e.target.value)}
              placeholder="Song title (optional)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-black/25 px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <textarea
              value={pasteBody}
              onChange={(e) => setPasteBody(e.target.value)}
              rows={6}
              placeholder={"Paste your lyrics here, one line per phrase...\nLights go down across the boulevard\nEvery echo pulls me back to you"}
              className="studio-scroll w-full rounded-xl border border-[var(--border-subtle)] bg-black/25 px-3.5 py-3 text-sm leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              disabled={!pasteBody.trim()}
              onClick={() => {
                onPasteLyrics(pasteTitle.trim() || "Custom Lyrics", pasteBody);
                setPasteTitle("");
                setPasteBody("");
              }}
              className="w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--accent-ink)] transition-transform hover:scale-[1.01] disabled:opacity-35"
            >
              Launch Lyrics Stage
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
