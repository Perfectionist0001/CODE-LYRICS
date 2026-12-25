import { useMemo, useState } from "react";
import { ArrowUpRight, Download, Search, Trash2 } from "lucide-react";
import {
  buildSourceExport,
  CODE_LANGUAGE_META,
  downloadTextFile,
  formatTime,
} from "../lib/codeFormat";
import { SavedSession } from "../types";

interface LibraryViewProps {
  sessions: SavedSession[];
  onLoadSession: (session: SavedSession) => void;
  onDeleteSession: (id: string) => void;
  onGoToStudio: () => void;
}

export function LibraryView({
  sessions,
  onLoadSession,
  onDeleteSession,
  onGoToStudio,
}: LibraryViewProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.fileName.toLowerCase().includes(q) ||
        s.mood.toLowerCase().includes(q) ||
        s.language.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.segments.some((seg) => seg.text.toLowerCase().includes(q))
    );
  }, [sessions, query]);

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-10 md:px-8 md:py-12">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink)]">
            Saved Sessions
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
            Revisit, restyle, or export your transcribed lyric-code streams. Stored locally in your browser.
          </p>
        </div>

        {sessions.length > 0 && (
          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tracks or lyrics..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] py-2 pl-9 pr-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="mt-12 flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/70 px-6 py-16 text-center">
          <p className="font-display text-xl font-medium text-[var(--ink)]">
            No saved sessions yet
          </p>
          <p className="mt-2 max-w-md text-sm text-[var(--ink-muted)]">
            Upload an audio track, record a short clip, or import an LRC file in Studio. Analyzed tracks are automatically saved here so you can come back anytime.
          </p>
          <button
            onClick={onGoToStudio}
            className="mt-6 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition-transform duration-150 hover:-translate-y-0.5"
          >
            Open Studio
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-[var(--ink-muted)]">
          No sessions match &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <div className="mt-6 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)]/85">
          {filtered.map((session) => {
            const meta = CODE_LANGUAGE_META[session.codeLanguage];
            const dateLabel = new Date(session.createdAt).toLocaleDateString(
              undefined,
              { month: "short", day: "numeric", year: "numeric" }
            );
            return (
              <div
                key={session.id}
                className="flex flex-col justify-between gap-4 px-5 py-5 transition-colors hover:bg-[var(--surface-elevated)]/65 md:flex-row md:items-center"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-display truncate text-base font-semibold text-[var(--ink)]">
                    {session.fileName}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] font-mono-code">
                    {meta.label} · {session.language} · {session.mood} ·{" "}
                    {session.segments.length} lines · {formatTime(session.duration)} ·{" "}
                    {dateLabel}
                  </p>
                  {session.summary && (
                    <p className="mt-2 line-clamp-1 text-sm text-[var(--ink-muted)]">
                      {session.summary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      const content = buildSourceExport(
                        session.fileName,
                        session.segments,
                        session.codeLanguage
                      );
                      const safeBase = session.fileName
                        .replace(/\.[^/.]+$/, "")
                        .replace(/[^a-zA-Z0-9_-]+/g, "_");
                      downloadTextFile(`${safeBase}.${meta.ext}`, content);
                    }}
                    className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export</span>
                  </button>
                  <button
                    onClick={() => onLoadSession(session)}
                    className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteSession(session.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-white/12 hover:text-[var(--ink)]"
                    aria-label={`Delete ${session.fileName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
