import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { PaletteId, PALETTES } from "../lib/themes";

export type VisualStyle = "waves" | "rings" | "bars" | "grid";

export interface AuroraCanvasHandle {
  ripple: (normX?: number, normY?: number, strength?: number) => void;
  burst: (normX?: number, normY?: number, strength?: number) => void;
}

interface AuroraCanvasProps {
  palette: PaletteId;
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  visualStyle?: VisualStyle;
  intensity?: number;
  grain?: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  color: string;
}

interface Dust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  colorIdx: number;
}

function createGrainTile(): HTMLCanvasElement {
  const size = 128;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  if (!octx) return off;
  const img = octx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 120 + Math.floor(Math.random() * 135);
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = Math.floor(Math.random() * 32);
  }
  octx.putImageData(img, 0, 0);
  return off;
}

export const AuroraCanvas = forwardRef<AuroraCanvasHandle, AuroraCanvasProps>(
  function AuroraCanvas(
    {
      palette,
      analyser,
      isPlaying,
      visualStyle = "waves",
      intensity = 1,
      grain = 0.45,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const paletteRef = useRef(palette);
    const analyserRef = useRef(analyser);
    const playingRef = useRef(isPlaying);
    const styleRef = useRef<VisualStyle>(visualStyle);
    const intensityRef = useRef(intensity);
    const grainRef = useRef(grain);
    const ripplesRef = useRef<Ripple[]>([]);
    const sparksRef = useRef<Spark[]>([]);
    const pulseRef = useRef(0);
    const pointerRef = useRef({
      x: -999,
      y: -999,
      nx: 0.5,
      ny: 0.5,
      active: false,
    });

    paletteRef.current = palette;
    analyserRef.current = analyser;
    playingRef.current = isPlaying;
    styleRef.current = visualStyle;
    intensityRef.current = intensity;
    grainRef.current = grain;

    const addRipple = (normX?: number, normY?: number, strength = 1) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const p = PALETTES[paletteRef.current];
      const colors = [p.waveA, p.waveB, p.waveC];
      ripplesRef.current.push({
        x: (normX ?? 0.5) * w,
        y: (normY ?? 0.48) * h,
        r: 14,
        maxR: (170 + Math.random() * 140) * strength,
        alpha: Math.min(0.55, 0.36 * strength),
        color: colors[Math.floor(Math.random() * colors.length)],
      });
      pulseRef.current = Math.min(1.2, pulseRef.current + 0.32 * strength);
      if (ripplesRef.current.length > 18) {
        ripplesRef.current.shift();
      }
    };

    const addBurst = (normX?: number, normY?: number, strength = 1) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = (normX ?? 0.5) * w;
      const cy = (normY ?? 0.48) * h;
      const p = PALETTES[paletteRef.current];
      const colors = [p.waveA, p.waveB];
      addRipple(normX, normY, strength);
      const count = Math.round(8 + 6 * strength);
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = (1.4 + Math.random() * 2.8) * Math.max(0.7, strength);
        sparksRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1 + Math.random() * 1.8,
          alpha: 0.55 + Math.random() * 0.35,
          life: 1,
          color: colors[i % colors.length],
        });
      }
      if (sparksRef.current.length > 90) {
        sparksRef.current.splice(0, sparksRef.current.length - 90);
      }
    };

    useImperativeHandle(ref, () => ({
      ripple: addRipple,
      burst: addBurst,
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      let width = 0;
      let height = 0;
      let dust: Dust[] = [];
      let peakHeights: number[] = [];
      const grainTile = createGrainTile();
      let grainPattern: CanvasPattern | null = ctx.createPattern(grainTile, "repeat");

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        grainPattern = ctx.createPattern(grainTile, "repeat");

        dust = Array.from({ length: 56 }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.24,
          vy: -0.14 - Math.random() * 0.32,
          r: 0.8 + Math.random() * 1.9,
          alpha: 0.14 + Math.random() * 0.36,
          colorIdx: Math.floor(Math.random() * 3),
        }));
        peakHeights = new Array(80).fill(0);
      };

      const onPointerMove = (e: PointerEvent) => {
        pointerRef.current.x = e.clientX;
        pointerRef.current.y = e.clientY;
        pointerRef.current.nx = e.clientX / Math.max(1, window.innerWidth);
        pointerRef.current.ny = e.clientY / Math.max(1, window.innerHeight);
        pointerRef.current.active = true;
      };

      const onPointerLeave = () => {
        pointerRef.current.active = false;
      };

      resize();
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerleave", onPointerLeave);

      const freqData = new Uint8Array(128);
      let rafId = 0;
      let smoothEnergy = 0;
      let smoothNx = 0.5;
      let smoothNy = 0.5;

      const drawRibbon = (
        t: number,
        color: string,
        yBase: number,
        amp: number,
        freq: number,
        phase: number,
        alpha: number,
        energy: number,
        gain: number
      ) => {
        const points = 76;
        const ptr = pointerRef.current;

        const computeY = (u: number) => {
          const x = u * width;
          const envelope = Math.sin(u * Math.PI);
          const audioIdx = Math.min(freqData.length - 1, Math.floor(u * 48));
          const audioBoost = playingRef.current
            ? (freqData[audioIdx] / 255) * 62 * gain
            : 0;
          let pointerLift = 0;
          if (ptr.active) {
            const dx = (x - ptr.x) / Math.max(140, width * 0.16);
            pointerLift = Math.exp(-(dx * dx)) * (1 - ptr.ny * 0.45) * 38 * gain;
          }
          return (
            yBase +
            Math.sin(u * freq + t + phase) * (amp + energy * 30) * gain * envelope +
            Math.cos(u * (freq * 1.9) - t * 0.7 + phase) *
              (amp * 0.42 * gain) *
              envelope -
            audioBoost * envelope -
            pointerLift * envelope
          );
        };

        ctx.beginPath();
        for (let i = 0; i <= points; i++) {
          const u = i / points;
          const x = u * width;
          const y = computeY(u);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, yBase - 90, 0, height);
        grad.addColorStop(0, color);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.globalAlpha = alpha;
        ctx.fill();

        ctx.beginPath();
        for (let i = 0; i <= points; i++) {
          const u = i / points;
          const x = u * width;
          const y = computeY(u);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.05;
        ctx.globalAlpha = Math.min(0.48, alpha * 2.5 + energy * 0.28);
        ctx.stroke();
        ctx.globalAlpha = 1;
      };

      const drawRings = (
        t: number,
        p: typeof PALETTES.mono,
        energy: number,
        gain: number
      ) => {
        const cx = width * (0.5 + (smoothNx - 0.5) * 0.08);
        const cy = height * (0.45 + (smoothNy - 0.5) * 0.06);
        const minDim = Math.min(width, height);
        const ringCount = 5;

        // Subtle vinyl radial tick marks rotating slowly around the middle ring
        const tickR = minDim * 0.24 + energy * 14 * gain;
        const tickCount = 72;
        ctx.strokeStyle = p.waveB;
        ctx.lineWidth = 1;
        for (let i = 0; i < tickCount; i++) {
          const ang = (i / tickCount) * Math.PI * 2 + t * 0.18;
          const bin = Math.min(freqData.length - 1, i % 48);
          const extra = playingRef.current ? (freqData[bin] / 255) * 14 * gain : 0;
          const len = (i % 6 === 0 ? 7 : 3) + extra;
          ctx.globalAlpha = i % 6 === 0 ? 0.24 : 0.1;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * tickR, cy + Math.sin(ang) * tickR);
          ctx.lineTo(
            cx + Math.cos(ang) * (tickR + len),
            cy + Math.sin(ang) * (tickR + len)
          );
          ctx.stroke();
        }

        for (let rIdx = 0; rIdx < ringCount; rIdx++) {
          const frac = (rIdx + 1) / ringCount;
          const baseR = minDim * (0.14 + frac * 0.35) + energy * (16 + rIdx * 9) * gain;
          const segments = 96;
          ctx.beginPath();
          for (let i = 0; i <= segments; i++) {
            const theta = (i / segments) * Math.PI * 2;
            const bin = Math.min(freqData.length - 1, Math.floor((i / segments) * 40));
            const audioWave = playingRef.current
              ? (freqData[bin] / 255) * (10 + rIdx * 5) * gain
              : Math.sin(theta * 4 + t * 2 + rIdx) * 2.5 * gain;
            const wobble =
              Math.sin(theta * (3 + rIdx) + t * (0.9 + rIdx * 0.15)) *
              (2.8 + energy * 6) *
              gain;
            const rr = baseR + audioWave + wobble;
            const x = cx + Math.cos(theta) * rr;
            const y = cy + Math.sin(theta) * rr;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.strokeStyle = rIdx % 2 === 0 ? p.waveA : p.waveB;
          ctx.lineWidth = rIdx === 0 ? 1.4 : 0.95;
          ctx.globalAlpha = Math.max(0.05, 0.24 - frac * 0.14 + energy * 0.15);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      };

      const drawBars = (
        t: number,
        p: typeof PALETTES.mono,
        energy: number,
        gain: number
      ) => {
        const barCount = Math.min(68, Math.max(30, Math.floor(width / 22)));
        const slot = width / barCount;
        const barW = Math.max(2, slot * 0.3);
        const yBottom = height;
        const ptr = pointerRef.current;

        for (let i = 0; i < barCount; i++) {
          const u = i / Math.max(1, barCount - 1);
          const sym = Math.abs(u - 0.5) * 2;
          const bin = Math.min(freqData.length - 1, Math.floor(sym * 44));
          const x = i * slot + (slot - barW) / 2;

          let hoverBoost = 0;
          if (ptr.active) {
            const dx = (x + barW / 2 - ptr.x) / 145;
            hoverBoost = Math.exp(-(dx * dx)) * 46 * gain;
          }

          const idle = (Math.sin(t * 2.2 + i * 0.4) * 0.5 + 0.5) * 18 * gain;
          const audio = playingRef.current
            ? (freqData[bin] / 255) * (height * 0.26) * gain
            : 0;
          const barH = Math.max(6, idle + audio + hoverBoost + energy * 18 * gain);

          // Peak-hold floating tick with smooth gravity
          if (barH > (peakHeights[i] || 0)) {
            peakHeights[i] = barH;
          } else {
            peakHeights[i] = Math.max(barH, (peakHeights[i] || 0) - 0.9);
          }

          const grad = ctx.createLinearGradient(0, yBottom - barH, 0, yBottom);
          grad.addColorStop(0, i % 3 === 0 ? p.waveA : p.waveB);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.globalAlpha = 0.14 + (barH / height) * 0.34;
          ctx.fillRect(x, yBottom - barH, barW, barH);

          // Crisp peak-hold dot
          ctx.fillStyle = p.waveA;
          ctx.globalAlpha = 0.38;
          ctx.fillRect(x, yBottom - peakHeights[i] - 5, barW, 2);
        }
        ctx.globalAlpha = 1;
      };

      const drawGrid = (
        t: number,
        p: typeof PALETTES.mono,
        energy: number,
        gain: number
      ) => {
        const spacing = width < 640 ? 34 : 42;
        const cols = Math.ceil(width / spacing) + 1;
        const rows = Math.ceil(height / spacing) + 1;
        const offsetX = (width - (cols - 1) * spacing) / 2;
        const offsetY = (height - (rows - 1) * spacing) / 2;
        const ptr = pointerRef.current;

        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const x = offsetX + col * spacing;
            const y = offsetY + row * spacing;
            const nx = x / Math.max(1, width);
            const ny = y / Math.max(1, height);
            const dxCenter = nx - 0.5;
            const dyCenter = ny - 0.48;
            const distCenter = Math.sqrt(dxCenter * dxCenter + dyCenter * dyCenter);

            const wave =
              (Math.sin(distCenter * 12 - t * 2.8) * 0.5 + 0.5) * (0.4 + energy * 1.1);
            const bin = Math.min(freqData.length - 1, Math.floor(distCenter * 52));
            const audio = playingRef.current ? (freqData[bin] / 255) * 1.9 * gain : 0;

            let hover = 0;
            if (ptr.active) {
              const pdx = (x - ptr.x) / 140;
              const pdy = (y - ptr.y) / 140;
              hover = Math.exp(-(pdx * pdx + pdy * pdy)) * 2.6 * gain;
            }

            let rippleBoost = 0;
            for (const rp of ripplesRef.current) {
              const rdx = x - rp.x;
              const rdy = y - rp.y;
              const rDist = Math.sqrt(rdx * rdx + rdy * rdy);
              const band = Math.abs(rDist - rp.r);
              if (band < 48) {
                rippleBoost += (1 - band / 48) * rp.alpha * 3.8;
              }
            }

            const radius = Math.min(4.2, 0.9 + wave * 0.65 * gain + audio + hover + rippleBoost);
            const alpha = Math.min(
              0.58,
              0.09 + wave * 0.09 + audio * 0.14 + hover * 0.16 + rippleBoost * 0.18
            );

            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = radius > 2.2 ? p.waveA : p.waveB;
            ctx.globalAlpha = alpha;
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      };

      const render = (ms: number) => {
        const gain = intensityRef.current;
        const t = ms * 0.00055 * (0.7 + gain * 0.35);
        const p = PALETTES[paletteRef.current];
        const a = analyserRef.current;
        const ptr = pointerRef.current;

        let rawEnergy = 0;
        if (a && playingRef.current) {
          a.getByteFrequencyData(freqData);
          let sum = 0;
          for (let i = 0; i < 18; i++) sum += freqData[i];
          rawEnergy = sum / (18 * 255);
        }
        pulseRef.current *= 0.93;
        smoothEnergy =
          smoothEnergy * 0.85 + Math.min(1.3, rawEnergy + pulseRef.current * 0.5) * 0.15;
        smoothNx += ((ptr.active ? ptr.nx : 0.5) - smoothNx) * 0.06;
        smoothNy += ((ptr.active ? ptr.ny : 0.5) - smoothNy) * 0.06;

        // 1. Deep velvet background
        const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
        bgGrad.addColorStop(0, p.bg);
        bgGrad.addColorStop(1, p.bgDeep);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // 2. Restrained ambient monochrome/duochrome glow orbs
        const orbs = [
          {
            x: width * (0.28 + Math.sin(t * 0.8) * 0.08 + (smoothNx - 0.5) * 0.08),
            y: height * (0.34 + Math.cos(t * 0.6) * 0.06 + (smoothNy - 0.5) * 0.05),
            r: Math.max(width, height) * (0.36 + smoothEnergy * 0.14 * gain),
            c: p.orb1,
          },
          {
            x: width * (0.72 + Math.cos(t * 0.65) * 0.09),
            y: height * (0.32 + Math.sin(t * 0.55) * 0.08),
            r: Math.max(width, height) * (0.34 + smoothEnergy * 0.12 * gain),
            c: p.orb2,
          },
          {
            x: width * (0.5 + Math.sin(t * 0.45 + 1.4) * 0.12),
            y: height * (0.66 + Math.cos(t * 0.7) * 0.06),
            r: Math.max(width, height) * (0.38 + smoothEnergy * 0.15 * gain),
            c: p.orb3,
          },
        ];

        for (const orb of orbs) {
          const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
          g.addColorStop(0, orb.c);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, width, height);
        }

        // Interactive soft cursor spotlight
        if (ptr.active) {
          const sr = Math.max(200, Math.min(width, height) * 0.34);
          const sg = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, sr);
          sg.addColorStop(0, p.orb1);
          sg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = sg;
          ctx.fillRect(0, 0, width, height);
        }

        // 3. Soft rising starlight dust (gently parts away from cursor)
        const dustColors = [p.waveA, p.waveB, p.waveC];
        for (const d of dust) {
          d.x += d.vx * (0.8 + gain * 0.3 + smoothEnergy * 1.3);
          d.y += d.vy * (0.8 + gain * 0.3 + smoothEnergy * 1.7);
          if (ptr.active) {
            const dx = d.x - ptr.x;
            const dy = d.y - ptr.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 1 && distSq < 19000) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / 138) * 1.5;
              d.x += (dx / dist) * force;
              d.y += (dy / dist) * force;
            }
          }
          if (d.y < -10) {
            d.y = height + 10;
            d.x = Math.random() * width;
          }
          if (d.x < -10) d.x = width + 10;
          if (d.x > width + 10) d.x = -10;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r + smoothEnergy * 0.8 * gain, 0, Math.PI * 2);
          ctx.fillStyle = dustColors[d.colorIdx];
          ctx.globalAlpha = d.alpha * (0.55 + smoothEnergy * 0.65);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 4. Selectable monochrome/duochrome visualizer style
        if (styleRef.current === "rings") {
          drawRings(t, p, smoothEnergy, gain);
        } else if (styleRef.current === "bars") {
          drawBars(t, p, smoothEnergy, gain);
        } else if (styleRef.current === "grid") {
          drawGrid(t, p, smoothEnergy, gain);
        } else {
          drawRibbon(t * 1.2, p.waveC, height * 0.86, 16, 4.2, 0.0, 0.06, smoothEnergy, gain);
          drawRibbon(t * 1.65, p.waveB, height * 0.88, 14, 5.3, 2.1, 0.08, smoothEnergy, gain);
          drawRibbon(t * 2.0, p.waveA, height * 0.9, 12, 6.1, 4.2, 0.1, smoothEnergy, gain);
        }

        // 5. Expanding click/lyric ripples
        for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
          const rp = ripplesRef.current[i];
          rp.r += (rp.maxR - rp.r) * 0.085 + 2;
          rp.alpha *= 0.94;
          if (rp.alpha < 0.015) {
            ripplesRef.current.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = rp.color;
          ctx.lineWidth = 1.4;
          ctx.globalAlpha = rp.alpha;
          ctx.stroke();
        }

        // 6. Crisp burst sparks
        for (let i = sparksRef.current.length - 1; i >= 0; i--) {
          const sp = sparksRef.current[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.96;
          sp.vy *= 0.96;
          sp.life -= 0.025;
          if (sp.life <= 0) {
            sparksRef.current.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
          ctx.fillStyle = sp.color;
          ctx.globalAlpha = sp.alpha * sp.life;
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 7. Cinematic radial vignette + optional analog monochrome film grain
        const gr = grainRef.current;
        if (gr > 0.01) {
          const vig = ctx.createRadialGradient(
            width * 0.5,
            height * 0.48,
            Math.min(width, height) * 0.24,
            width * 0.5,
            height * 0.5,
            Math.max(width, height) * 0.72
          );
          vig.addColorStop(0, "rgba(0,0,0,0)");
          vig.addColorStop(1, p.vignette);
          ctx.globalAlpha = gr * 0.95;
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, width, height);

          if (grainPattern) {
            ctx.save();
            ctx.globalAlpha = gr * 0.42;
            const ox = Math.floor((ms * 0.08) % 128);
            const oy = Math.floor((ms * 0.06) % 128);
            ctx.translate(-ox, -oy);
            ctx.fillStyle = grainPattern;
            ctx.fillRect(0, 0, width + 128, height + 128);
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        }

        rafId = requestAnimationFrame(render);
      };

      rafId = requestAnimationFrame(render);
      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerleave", onPointerLeave);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          addBurst(
            e.clientX / Math.max(1, window.innerWidth),
            e.clientY / Math.max(1, window.innerHeight),
            1.1
          );
        }}
        className="fixed inset-0 z-0 h-full w-full cursor-pointer"
        aria-hidden="true"
      />
    );
  }
);
