// Animated dot field for the home page's setup stage. Ported from the Fern Dashboard's
// DotGradientHero (sdk-gen-fern-platform, components/agent/DotGradientHero.tsx), without the leaf:
// a fine dot lattice that is dense at the bottom and dithers out toward the top, a sparse subset
// twinkling green, a cursor spotlight, an occasional diagonal "wind" sweep, and a shockwave on press.
// Fills its parent (which must be positioned). Draws one static frame under prefers-reduced-motion.
declare const React: any;
const { useEffect, useRef } = React;

const DOT_SPACING = 3;
const APPEAR_MS = 500;
// Density is full at the bottom and gone by FADE_END from the bottom, eased between.
const FADE_START = 0.05;
const FADE_END = 0.95;
const HOVER_EASE_TAU_MS = 120;
const CURSOR_RADIUS = 9;
const WAVE_MS = 3200;
const WAVE_BAND_CELLS = 7;
const WIND_SWEEP_MS = 2600;
const WIND_BAND = 0.09;
const WIND_MIN_GAP_MS = 6000;
const WIND_MAX_GAP_MS = 16000;
const PULSE_MS = 2600;
// Share of dots that spark during a pulse, and the window their sparks start in.
const SPARK_SHARE = 0.6;
const SPARK_SPREAD_MS = 900;

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function noise(x: number, y: number, seed: number) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453;
  return n - Math.floor(n);
}

export function DotField() {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const state = useRef({
    hover: false,
    pointer: null as null | { x: number; y: number },
    wave: null as null | { start: number; x: number; y: number },
    windStart: 3000,
    pulseStart: -1e9,
    origin: null as null | number,
    appeared: false,
  });

  useEffect(() => {
    const wrapper = wrapperRef.current as HTMLDivElement | null;
    const canvas = canvasRef.current as HTMLCanvasElement | null;
    if (!wrapper || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = state.current;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const isDark = () => document.documentElement.classList.contains("dark");

    let width = 0;
    let height = 0;
    let cols = 1;
    let rows = 1;
    let xSpacing = DOT_SPACING;
    let ySpacing = DOT_SPACING;

    const resize = () => {
      width = Math.round(wrapper.clientWidth);
      height = Math.round(wrapper.clientHeight);
      cols = Math.max(1, Math.ceil(width / DOT_SPACING));
      rows = Math.max(1, Math.ceil(height / DOT_SPACING));
      xSpacing = width / cols;
      ySpacing = height / rows;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Dots take the stage's --cv-accent (Fern green, or the selected agent's color), read each
    // frame so they follow its transition. Unlike the dashboard's gray → green, idle dots are a
    // dim accent drawn at low opacity so they read as a translucent texture; lit dots brighten.
    let accent = [70, 181, 47];
    const readAccent = () => {
      const m = getComputedStyle(wrapper).getPropertyValue("--cv-accent").match(/[\d.]+/g);
      if (m && m.length >= 3) accent = [Number(m[0]), Number(m[1]), Number(m[2])];
    };
    const colorAt = (p: number) => {
      const [r, g, b] = accent;
      // Idle: the accent darkened; lit: the accent lifted toward white (dark mode) or as-is (light).
      const lo = 0.75;
      const hi = isDark() ? 0.3 : 0;
      const mix = (c: number) => Math.round(c * lo + (c + (255 - c) * hi - c * lo) * p);
      return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
    };
    const glow = (a: number) => `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, ${a})`;
    // Idle dots are drawn at a fraction of their opacity; lit ones recover it as they brighten.
    const IDLE_ALPHA = 0.35;

    const drawDot = (col: number, row: number, progress: number, alpha: number) => {
      if (progress > 0.1) {
        ctx.shadowBlur = progress * 4;
        ctx.shadowColor = glow(progress * 0.8);
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = alpha * (IDLE_ALPHA + (1 - IDLE_ALPHA) * Math.min(1, progress * 2.5));
      ctx.beginPath();
      ctx.arc((col + 0.5) * xSpacing, (row + 0.5) * ySpacing, 1, 0, Math.PI * 2);
      ctx.fillStyle = colorAt(progress);
      ctx.fill();
    };

    const render = (elapsed: number, appear: number, hoverAmount: number, twinklePhase: number, cursor: { col: number; row: number; strength: number }) => {
      readAccent();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);

      const wave = s.wave;
      const waveT = wave == null ? -1 : (elapsed - wave.start) / WAVE_MS;
      const waveActive = waveT >= 0 && waveT <= 1;
      const waveRadius = waveActive ? waveT * Math.hypot(cols, rows) : -1;
      const waveStrength = waveActive ? 1 - waveT * waveT : 0;
      const waveCol = wave ? wave.x / xSpacing - 0.5 : 0;
      const waveRow = wave ? wave.y / ySpacing - 0.5 : 0;

      let windFront = -1;
      const windT = (elapsed - s.windStart) / WIND_SWEEP_MS;
      if (windT >= 0 && windT <= 1) {
        windFront = windT * (1 + 4 * WIND_BAND) - 2 * WIND_BAND;
      } else if (windT > 1) {
        s.windStart = elapsed + WIND_MIN_GAP_MS + Math.random() * (WIND_MAX_GAP_MS - WIND_MIN_GAP_MS);
      }
      const diagSpan = cols + rows * 0.6;
      // A pulse (the card's tab or option changed): the whole field brightens quickly and eases
      // back over PULSE_MS, and individual dots spark one after another (each flares on its own
      // schedule, then fades) before everything settles.
      const pulseMs = elapsed - s.pulseStart;
      const pulseOn = pulseMs >= 0 && pulseMs < PULSE_MS;
      const pulse = pulseOn ? smoothstep(0, 220, pulseMs) * (1 - smoothstep(220, PULSE_MS, pulseMs)) : 0;
      const twinkleCut = 0.85 - 0.3 * pulse;
      const sparkAt = (col: number, row: number) => {
        if (!pulseOn || noise(col, row, 29) > SPARK_SHARE) return 0;
        const local = (pulseMs - noise(col, row, 31) * SPARK_SPREAD_MS) / (450 + noise(col, row, 37) * 900);
        if (local <= 0 || local >= 1) return 0;
        const env = local < 0.12 ? local / 0.12 : (1 - (local - 0.12) / 0.88) ** 2;
        return env * (0.7 + 0.3 * noise(col, row, 41));
      };

      for (let row = 0; row < rows; row++) {
        // Distance from the bottom edge, so the field is dense at the bottom and thins upward.
        const fromBottom = rows > 1 ? 1 - row / (rows - 1) : 0;
        const fade = 1 - smoothstep(FADE_START, FADE_END, fromBottom);
        if (fade <= 0) continue;
        for (let col = 0; col < cols; col++) {
          if (noise(col, row, 7) > fade) continue;

          const cursorDist = Math.hypot(col - cursor.col, row - cursor.row);
          const halo = cursor.strength * (1 - smoothstep(0, CURSOR_RADIUS, cursorDist)) * noise(col, row, 11);

          let wind = 0;
          if (waveActive) {
            const d = Math.hypot(col - waveCol, row - waveRow) - waveRadius;
            wind = Math.exp(-(d * d) / (2 * WAVE_BAND_CELLS * WAVE_BAND_CELLS)) * waveStrength * (0.3 + 0.7 * noise(col, row, 13));
          }
          if (windFront >= 0) {
            const d = (col + row * 0.6) / diagSpan - windFront;
            wind = Math.max(wind, Math.exp(-(d * d) / (2 * WIND_BAND * WIND_BAND)) * 1.5 * (0.4 + 0.6 * noise(col, row, 13)));
          }

          const seed = noise(col, row, 42);
          const spark = sparkAt(col, row);
          const lift = 1 + halo * 0.8 + wind * 0.9 + pulse * 0.9 + spark * 1.5;
          if (seed > twinkleCut) {
            const twinkle = Math.max(0, Math.sin(twinklePhase + seed * 120));
            const progress = Math.max(spark, Math.min(1, twinkle * (0.4 + hoverAmount * 0.12 + pulse * 0.5)));
            drawDot(col, row, progress, Math.min(1, appear * 0.55 * (0.4 + 0.6 * fade) * lift));
          } else {
            drawDot(col, row, Math.max(spark, pulse * 0.2), Math.min(1, appear * 0.4 * (0.4 + 0.6 * fade) * lift));
          }
        }
      }
    };

    const idle = { col: -1000, row: -1000, strength: 0 };
    resize();

    if (reduceMotion) {
      render(0, 1, 0, 0, idle);
      const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
        resize();
        render(0, 1, 0, 0, idle);
      });
      ro?.observe(wrapper);
      return () => ro?.disconnect();
    }

    let prev = 0;
    let hoverAmount = 0;
    let twinklePhase = 0;
    const cursor = { ...idle };
    let raf = 0;
    let visible = true;

    const animate = (ts: number) => {
      if (s.origin == null) s.origin = ts;
      if (!prev) prev = ts;
      const elapsed = ts - s.origin;
      const dt = Math.min(ts - prev, 64);
      prev = ts;
      const appear = s.appeared ? 1 : Math.min(elapsed / APPEAR_MS, 1);
      if (appear >= 1) s.appeared = true;

      const ease = 1 - Math.exp(-dt / HOVER_EASE_TAU_MS);
      hoverAmount += ((s.hover ? 1 : 0) - hoverAmount) * ease;
      twinklePhase += dt * (0.0032 + hoverAmount * 0.002);

      const p = s.pointer;
      if (p) {
        const tc = p.x / xSpacing - 0.5;
        const tr = p.y / ySpacing - 0.5;
        if (cursor.strength < 0.01) {
          cursor.col = tc;
          cursor.row = tr;
        } else {
          cursor.col += (tc - cursor.col) * ease;
          cursor.row += (tr - cursor.row) * ease;
        }
        cursor.strength += (1 - cursor.strength) * ease;
      } else {
        cursor.strength -= cursor.strength * ease;
      }

      render(elapsed, appear, hoverAmount, twinklePhase, cursor);
      raf = visible ? requestAnimationFrame(animate) : 0;
    };

    // Pause the loop while the field is off screen.
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible && !raf) {
              prev = 0;
              raf = requestAnimationFrame(animate);
            }
          });
    io?.observe(wrapper);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    ro?.observe(wrapper);

    // Pointer events come from the whole stage (the card sits on top of the canvas).
    const stage = wrapper.parentElement as HTMLElement;
    const local = (e: PointerEvent) => {
      const r = wrapper.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onEnter = () => (s.hover = true);
    const onMove = (e: PointerEvent) => (s.pointer = local(e));
    const onLeave = () => {
      s.hover = false;
      s.pointer = null;
    };
    const onDown = (e: PointerEvent) => {
      if (s.origin == null) return;
      // Clicks on the card's own controls shouldn't set off a wave.
      if ((e.target as HTMLElement).closest?.(".cv-agent-card")) return;
      s.wave = { start: performance.now() - s.origin, ...local(e) };
    };
    // The setup card asks for a pulse when its tab or option changes: the whole field brightens
    // and dots spark across it for a moment, with no ripple or sweep.
    const onPulse = () => {
      if (s.origin == null) return;
      s.pulseStart = performance.now() - s.origin;
    };
    stage.addEventListener("cv-pulse", onPulse);
    stage.addEventListener("pointerenter", onEnter);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    stage.addEventListener("pointerdown", onDown);

    raf = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
      stage.removeEventListener("cv-pulse", onPulse);
      stage.removeEventListener("pointerenter", onEnter);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div className="cv-dot-field" ref={wrapperRef} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
