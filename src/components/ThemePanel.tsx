import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { PALETTE_ORDER, PaletteId, PALETTES } from "../lib/themes";
import type { VisualStyle } from "./AuroraCanvas";

interface ThemePanelProps {
  open: boolean;
  onClose: () => void;
  palette: PaletteId;
  onPaletteChange: (p: PaletteId) => void;
  visualStyle: VisualStyle;
  onVisualStyleChange: (s: VisualStyle) => void;
  intensity: number;
  onIntensityChange: (v: number) => void;
  grain: number;
  onGrainChange: (v: number) => void;
  lyricGlow: boolean;
  onLyricGlowChange: (v: boolean) => void;
}

const VISUAL_MODES: Array<{ id: VisualStyle; label: string; desc: string }> = [
  { id: "waves", label: "Waves", desc: "Silk horizon" },
  { id: "rings", label: "Rings", desc: "Vinyl radar" },
  { id: "bars", label: "Bars", desc: "Peak meter" },
  { id: "grid", label: "Field", desc: "Dot matrix" },
];

function MiniVisualIcon({ id }: { id: VisualStyle }) {
  if (id === "waves") {
    return (
      <svg viewBox="0 0 36 16" className="h-4 w-9 stroke-current fill-none" strokeWidth="1.4">
        <path d="M1 10 C 8 3, 14 14, 21 8 C 26 4, 30 11, 35 7" strokeLinecap="round" />
        <path d="M1 13 C 9 8, 16 15, 24 10 C 29 7, 32 13, 35 11" strokeOpacity="0.45" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "rings") {
    return (
      <svg viewBox="0 0 36 16" className="h-4 w-9 stroke-current fill-none" strokeWidth="1.2">
        <circle cx="18" cy="8" r="2.2" />
        <circle cx="18" cy="8" r="4.8" strokeOpacity="0.7" />
        <circle cx="18" cy="8" r="7.2" strokeOpacity="0.35" strokeDasharray="2 2" />
      </svg>
    );
  }
  if (id === "bars") {
    return (
      <svg viewBox="0 0 36 16" className="h-4 w-9 fill-current">
        {[4, 8, 12, 16, 20, 24, 28, 32].map((x, idx) => {
          const h = [4, 7, 11, 9, 13, 10, 6, 3][idx];
          return (
            <rect
              key={x}
              x={x - 1}
              y={14 - h}
              width="2"
              height={h}
              rx="1"
              fillOpacity={0.35 + (h / 13) * 0.65}
            />
          );
        })}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 16" className="h-4 w-9 fill-current">
      {[5, 11.5, 18, 24.5, 31].map((x, col) =>
        [3.5, 8, 12.5].map((y, row) => {
          const centerDist = Math.abs(col - 2) + Math.abs(row - 1);
          const r = Math.max(0.7, 1.85 - centerDist * 0.35);
          return (
            <circle
              key={`${col}-${row}`}
              cx={x}
              cy={y}
              r={r}
              fillOpacity={Math.max(0.28, 0.95 - centerDist * 0.2)}
            />
          );
        })
      )}
    </svg>
  );
}

export function ThemePanel({
  open,
  onClose,
  palette,
  onPaletteChange,
  visualStyle,
  onVisualStyleChange,
  intensity,
  onIntensityChange,
  grain,
  onGrainChange,
  lyricGlow,
  onLyricGlowChange,
}: ThemePanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    const id = window.setTimeout(() => {
      window.addEventListener("mousedown", onClickOutside);
    }, 0);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(id);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Themes and visuals"
      className="fixed bottom-6 right-5 z-40 w-[min(360px,calc(100vw-2.5rem))] rounded-3xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-5 shadow-[0_28px_70px_rgba(0,0,0,0.62)] backdrop-blur-2xl md:right-8 md:top-[72px] md:bottom-auto"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight text-[var(--ink)]">
            Theme &amp; Visuals
          </h2>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Monochrome &amp; duochrome studio
          </p>
        </div>
        <button
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          aria-label="Close theme panel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Palettes grid */}
      <div className="mt-4">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
          Palette
        </span>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PALETTE_ORDER.map((pid) => {
            const p = PALETTES[pid];
            const active = pid === palette;
            return (
              <button
                key={pid}
                onClick={() => onPaletteChange(pid)}
                className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition-all duration-150 ${
                  active
                    ? "border-[var(--accent)] bg-white/8"
                    : "border-[var(--border-subtle)] bg-black/25 hover:border-[var(--border-strong)]"
                }`}
              >
                <div
                  className="relative h-10 w-full overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${p.bg} 0%, ${p.bgDeep} 100%)`,
                  }}
                >
                  <div
                    className="absolute -right-3 -top-3 h-14 w-14 rounded-full opacity-80 transition-transform duration-300 group-hover:scale-110"
                    style={{
                      background: `radial-gradient(circle, ${p.waveA}44 0%, transparent 70%)`,
                    }}
                  />
                  <div className="absolute bottom-2 left-2.5 flex items-center gap-1">
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: p.swatch[0] }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: p.waveB }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: p.swatch[1] }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between px-2.5 py-2">
                  <div>
                    <span className="block text-xs font-semibold leading-none text-[var(--ink)]">
                      {p.name}
                    </span>
                    <span className="mt-1 block text-[10px] leading-none text-[var(--ink-muted)]">
                      {p.tone}
                    </span>
                  </div>
                  {active && (
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: p.accent }}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Visualizers grid */}
      <div className="mt-4">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
          Backdrop Visual
        </span>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {VISUAL_MODES.map((m) => {
            const active = m.id === visualStyle;
            return (
              <button
                key={m.id}
                onClick={() => onVisualStyleChange(m.id)}
                className={`flex flex-col items-start gap-1.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]"
                    : "border-[var(--border-subtle)] bg-black/20 text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                }`}
              >
                <MiniVisualIcon id={m.id} />
                <div>
                  <span className="block text-xs font-semibold leading-none text-[var(--ink)]">
                    {m.label}
                  </span>
                  <span className="mt-1 block text-[10px] leading-none text-[var(--ink-muted)]">
                    {m.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fine atmosphere sliders */}
      <div className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-4">
        <div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--ink-muted)]">Motion Energy</span>
            <span className="font-mono-code text-[var(--ink)]">
              {Math.round(intensity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.35}
            max={1.6}
            step={0.05}
            value={intensity}
            onChange={(e) => onIntensityChange(Number(e.target.value))}
            className="studio-range mt-1.5 w-full"
            aria-label="Motion energy"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--ink-muted)]">Film Grain &amp; Vignette</span>
            <span className="font-mono-code text-[var(--ink)]">
              {Math.round(grain * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={grain}
            onChange={(e) => onGrainChange(Number(e.target.value))}
            className="studio-range mt-1.5 w-full"
            aria-label="Film grain and vignette"
          />
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <span className="text-[11px] text-[var(--ink-muted)]">
            Active Lyric Halo
          </span>
          <button
            role="switch"
            aria-checked={lyricGlow}
            onClick={() => onLyricGlowChange(!lyricGlow)}
            className={`relative h-5 w-9 rounded-full border transition-colors ${
              lyricGlow
                ? "border-[var(--accent)] bg-[var(--accent)]"
                : "border-[var(--border-strong)] bg-black/35"
            }`}
          >
            <span
              className={`absolute top-0.5 h-3.5 w-3.5 rounded-full transition-transform ${
                lyricGlow
                  ? "translate-x-4 bg-[var(--accent-ink)]"
                  : "translate-x-0.5 bg-[var(--ink-muted)]"
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
