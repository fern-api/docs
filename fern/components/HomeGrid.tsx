// Grid frame, rail-dot hover ornaments and animated gutter patterns ported
// from the marketing site (marketing-site/src/components/site-frame.tsx,
// alignment-grid-impl.tsx, pattern-mode-toggle.tsx).
declare const React: any;
const { useEffect, useRef, useState } = React;

type PatternShape = "trail" | "dot" | "line" | "fern";

const PATTERN_PROFILES: Record<
  PatternShape,
  { cellSize: number; wind: number; mouseRadius: number; lineWidth: number }
> = {
  trail: { cellSize: 10, wind: 2, mouseRadius: 80, lineWidth: 0.5 },
  dot: { cellSize: 10, wind: 2, mouseRadius: 80, lineWidth: 0.5 },
  line: { cellSize: 13, wind: 3, mouseRadius: 320, lineWidth: 0.5 },
  fern: { cellSize: 14, wind: 1.8, mouseRadius: 200, lineWidth: 0.6 },
};

const GLOBAL_T0 = typeof performance !== "undefined" ? performance.now() : 0;

const FERN_TILE = 6;
const FERN_WIND_SCALE = 0.45;
const FERN_WIND_DIR = -Math.PI / 4;
const FERN_ANGLES: number[][] = [
  [0.0, 0.5204, 1.0456, 1.5708, -1.0456, -0.5252],
  [0.5204, 1.0456, 1.5708, -1.0456, -0.5252, 0.0],
  [1.0456, 1.5708, -1.0456, -0.5252, 0.0, 0.5204],
  [1.5708, -1.0456, -0.5252, 0.0, 0.5204, 1.0456],
  [-1.0456, -0.5252, 0.0, 0.5204, 1.0456, 1.5708],
  [-0.5252, 0.0, 0.5204, 1.0456, 1.5708, -1.0456],
];

function blendAngles(a: number, b: number, t: number) {
  let diff = b - a;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return a + diff * t;
}

function resolveShape(shape: PatternShape): PatternShape {
  if (typeof window === "undefined") return shape;
  const param = new URLSearchParams(window.location.search).get("pattern");
  return param && param in PATTERN_PROFILES ? (param as PatternShape) : shape;
}

export function AlignmentGrid({ shape = "trail" }: { shape?: PatternShape }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container: HTMLDivElement | null = containerRef.current;
    const canvas: HTMLCanvasElement | null = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const activeShape = resolveShape(shape);
    const { cellSize, wind, mouseRadius, lineWidth } = PATTERN_PROFILES[activeShape];

    let width = 0;
    let height = 0;
    let offsetX = 0;
    let offsetY = 0;
    let color = "currentColor";
    let mouseX = -1e6;
    let mouseY = -1e6;
    let pointerFactor = 0;
    let pointerTarget = 0;
    const gusts: { x: number; y: number; t0: number }[] = [];
    const GUST_SPEED = 700;
    const GUST_BAND_SQ = 80 * 80;
    const GUST_LIFE = 1.2;

    const readColor = () => {
      color = getComputedStyle(canvas).color;
    };
    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      offsetX = rect.left + window.scrollX;
      offsetY = rect.top + window.scrollY;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      readColor();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    const mo = new MutationObserver(() => requestAnimationFrame(readColor));
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "style"],
    });

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      pointerTarget = 1;
    };
    const onLeave = () => {
      pointerTarget = 0;
    };
    const onDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      gusts.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        t0: (performance.now() - GLOBAL_T0) / 1000,
      });
    };
    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerleave", onLeave);
    container.addEventListener("pointerdown", onDown);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = mq.matches;
    const onReducedChange = () => {
      reduced = mq.matches;
    };
    mq.addEventListener("change", onReducedChange);

    let visible = true;
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        visible = entry.isIntersecting;
        if (entry.isIntersecting) container.dataset.visible = "true";
      }
    });
    io.observe(container);

    const draw = (now: number) => {
      const t = (now - GLOBAL_T0) / 1000;
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";

      const half = (cellSize * 0.7) / 2;
      const radiusSq = mouseRadius * mouseRadius;
      pointerFactor += (pointerTarget - pointerFactor) * 0.18;
      while (gusts.length && t - gusts[0]!.t0 > GUST_LIFE) gusts.shift();
      const pointerActive = mouseX > -5e5 && pointerFactor > 0.005;

      const intensity = 0.65 + 0.55 * Math.sin(t * 0.5) + 0.2 * Math.sin(t * 0.17);
      const sway = Math.sin(t * 0.45) * 0.4;
      const amp = wind * intensity * 0.55;
      const dotRadius = cellSize * 0.08;
      const dotWindScale = wind * intensity * 0.15;
      const dotPushMax = mouseRadius * 0.25;
      const first = cellSize / 2;

      for (let x = first; x < width; x += cellSize) {
        for (let y = first; y < height; y += cellSize) {
          const worldX = x + offsetX;
          const worldY = y + offsetY;
          const gust1 = Math.sin(worldX * 0.009 + worldY * 0.004 - t * 1.8);
          const gust2 = Math.sin(worldX * 0.005 - worldY * 0.007 - t * 1.1);
          const texture = Math.sin(worldX * 0.045 + worldY * 0.05) * 0.2;

          if (activeShape === "dot" || activeShape === "trail") {
            let dispX = dotWindScale * cellSize * (gust1 * 0.8 + sway * 0.4);
            let dispY = dotWindScale * cellSize * (gust2 * 0.6 + texture);
            if (pointerActive) {
              const dx = mouseX - x;
              const dy = mouseY - y;
              const distSq = dx * dx + dy * dy;
              if (distSq < radiusSq) {
                const dist = Math.sqrt(distSq) || 1;
                const influence = 1 - dist / mouseRadius;
                const push = dotPushMax * influence * influence * pointerFactor;
                dispX -= (dx / dist) * push;
                dispY -= (dy / dist) * push;
              }
            }
            for (const g of gusts) {
              const age = t - g.t0;
              const gdx = x - g.x;
              const gdy = y - g.y;
              const gdist = Math.sqrt(gdx * gdx + gdy * gdy) || 1;
              const band = gdist - age * GUST_SPEED;
              const mag =
                Math.exp(-(band * band) / GUST_BAND_SQ) * (1 - age / GUST_LIFE) * cellSize * 0.8;
              dispX += (gdx / gdist) * mag;
              dispY += (gdy / gdist) * mag;
            }
            const dotX = x + dispX;
            const dotY = y + dispY;
            if (activeShape === "trail") {
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(dotX, dotY);
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(dotX, dotY, dotRadius, 0, Math.PI * 2);
            ctx.fill();
            continue;
          }

          let angle: number;
          if (activeShape === "fern") {
            const gx = Math.round((x - first) / cellSize);
            const gy = Math.round((y - first) / cellSize);
            const base =
              FERN_ANGLES[((gy % FERN_TILE) + FERN_TILE) % FERN_TILE]![
                ((gx % FERN_TILE) + FERN_TILE) % FERN_TILE
              ]!;
            const wave =
              Math.sin(worldX * 0.007 - worldY * 0.007 - t * 1.5) +
              Math.sin(worldX * 0.015 - worldY * 0.015 - t * 0.9) * 0.4 +
              Math.sin(worldX * 0.04 + worldY * 0.04) * 0.15;
            const factor = Math.min(0.7, Math.max(0.05, wave) * intensity * wind * FERN_WIND_SCALE);
            angle = blendAngles(base, FERN_WIND_DIR, factor);
          } else {
            angle = amp * (gust1 + gust2 * 0.7 + sway + texture);
          }
          if (pointerActive) {
            const dx = mouseX - x;
            const dy = mouseY - y;
            const distSq = dx * dx + dy * dy;
            if (distSq < radiusSq) {
              const influence = 1 - Math.sqrt(distSq) / mouseRadius;
              angle = blendAngles(angle, Math.atan2(dy, dx), influence * influence * pointerFactor);
            }
          }
          for (const g of gusts) {
            const age = t - g.t0;
            const gdx = x - g.x;
            const gdy = y - g.y;
            const band = Math.sqrt(gdx * gdx + gdy * gdy) - age * GUST_SPEED;
            const weight = Math.min(
              1,
              Math.exp(-(band * band) / GUST_BAND_SQ) * (1 - age / GUST_LIFE),
            );
            if (weight > 0.01) angle = blendAngles(angle, Math.atan2(gdy, gdx), weight);
          }
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          ctx.beginPath();
          ctx.moveTo(x - half * cos, y - half * sin);
          ctx.lineTo(x + half * cos, y + half * sin);
          ctx.stroke();
        }
      }
    };

    let raf = 0;
    const loop = (now: number) => {
      if (visible && !reduced) draw(now);
      raf = requestAnimationFrame(loop);
    };
    draw(performance.now());
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      io.disconnect();
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
      container.removeEventListener("pointerdown", onDown);
      mq.removeEventListener("change", onReducedChange);
    };
  }, []);

  return (
    <div ref={containerRef} aria-hidden className="hg-pattern">
      <canvas ref={canvasRef} />
    </div>
  );
}

/** Animated pattern filling the page gutters on both sides of the rails. */
export function GridGutters({ shape = "trail" }: { shape?: PatternShape }) {
  return (
    <div aria-hidden className="hg-gutters">
      <div className="hg-gutter hg-gutter-left">
        <AlignmentGrid shape={shape} />
      </div>
      <div className="hg-gutter hg-gutter-right">
        <AlignmentGrid shape={shape} />
      </div>
    </div>
  );
}

/** Rail-to-rail animated pattern band; `bleed` continues it into both gutters. */
export function GridPatternRow({
  shape = "trail",
  bleed = true,
}: {
  shape?: PatternShape;
  bleed?: boolean;
}) {
  return (
    <div aria-hidden className="hg-pattern-row">
      {bleed && <GridGutters shape={shape} />}
      <AlignmentGrid shape={shape} />
    </div>
  );
}

// --- RailDot geometry (ported from site-frame.tsx) --------------------------

type Corner = "tl" | "tr" | "bl" | "br";

const RING = { cx: 18.5, cy: 18, r: 2.5 };
const BEND_R = 6;
const TIP = 10;
const cornerGeom: Record<Corner, { v: -1 | 1; h: -1 | 1 }> = {
  tl: { v: -1, h: -1 },
  tr: { v: -1, h: 1 },
  bl: { v: 1, h: -1 },
  br: { v: 1, h: 1 },
};

function fmt(n: number): string {
  return String(Number(n.toFixed(4)));
}

function angleDelta(deg: number): number {
  const m = ((deg % 360) + 360) % 360;
  return m > 180 ? m - 360 : m;
}

function arcSegs(cx: number, cy: number, r: number, fromDeg: number, toDeg: number, segments: number) {
  const out: string[] = [];
  const step = (toDeg - fromDeg) / segments;
  for (let i = 0; i < segments; i++) {
    const a = ((fromDeg + step * i) * Math.PI) / 180;
    const b = ((fromDeg + step * (i + 1)) * Math.PI) / 180;
    const k = r * (4 / 3) * Math.tan((b - a) / 4);
    const pbx = cx + r * Math.cos(b);
    const pby = cy + r * Math.sin(b);
    out.push(
      `C ${fmt(cx + r * Math.cos(a) - k * Math.sin(a))} ${fmt(cy + r * Math.sin(a) + k * Math.cos(a))} ` +
        `${fmt(pbx + k * Math.sin(b))} ${fmt(pby - k * Math.cos(b))} ${fmt(pbx)} ${fmt(pby)}`,
    );
  }
  return out.join(" ");
}

function ornamentPath(corner: Corner): string {
  const { v, h } = cornerGeom[corner];
  const stubSide = h > 0 ? 180 : 0;
  const armSide = v > 0 ? 270 : 90;
  const to = stubSide + angleDelta(armSide - stubSide);
  return (
    `M ${fmt(RING.cx)} ${fmt(RING.cy + TIP * v)} L ${fmt(RING.cx)} ${fmt(RING.cy + BEND_R * v)} ` +
    `${arcSegs(RING.cx + BEND_R * h, RING.cy + BEND_R * v, BEND_R, stubSide, to, 1)} ` +
    `L ${fmt(RING.cx + TIP * h)} ${fmt(RING.cy)}`
  );
}

function scalePath(d: string, s: number): string {
  let isX = true;
  return d.replace(/-?\d+(\.\d+)?/g, (num) => {
    const c = isX ? RING.cx : RING.cy;
    isX = !isX;
    return fmt(c + (Number(num) - c) * s);
  });
}

const RING_PATH = `M ${fmt(RING.cx + RING.r)} ${fmt(RING.cy)} ${arcSegs(RING.cx, RING.cy, RING.r, 0, 360, 4)}`;
const RING_DOT = scalePath(RING_PATH, 0.16);
const CORNER_PATHS = (Object.keys(cornerGeom) as Corner[]).reduce(
  (acc, c) => {
    const full = ornamentPath(c);
    acc[c] = { rest: scalePath(full, 0.09), hover: full };
    return acc;
  },
  {} as Record<Corner, { rest: string; hover: string }>,
);

const pathVars = (rest: string, hover: string) =>
  ({
    "--rail-dot-d-rest": `path("${rest}")`,
    "--rail-dot-d-hover": `path("${hover}")`,
  }) as any;

/**
 * Ring on a grid intersection that morphs into a corner bracket when its
 * `.group` ancestor is hovered. `corner` is the bracket that hugs the tile.
 */
export function RailDot({ position, curve }: { position: Corner; curve: Corner }) {
  return (
    <svg aria-hidden viewBox="0 0 36 36" width={36} height={36} className={`rail-dot rail-dot-${position}`}>
      <circle className="rail-dot-bg" cx="18.5" cy="18" r="8" />
      <g className="rail-dot-mask">
        <rect x="1.5" y="17" width="34" height="3" />
        <rect x="17" y="1" width="3" height="34" />
      </g>
      <path
        className="rail-dot-ring"
        d={RING_PATH}
        style={pathVars(RING_PATH, RING_DOT)}
        fill="none"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
      <path
        className="rail-dot-curve"
        d={CORNER_PATHS[curve].rest}
        style={pathVars(CORNER_PATHS[curve].rest, CORNER_PATHS[curve].hover)}
        fill="none"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Four rail dots for a tile's corners; the tile needs `group hg-tile`. */
export function TileDots() {
  const ref = useRef(null);

  // Neighboring tiles stack their own dots on shared corners. While a tile is
  // hovered, hide the neighbors' rest rings there so the bracket stays clean.
  useEffect(() => {
    const wrapper = ref.current as HTMLElement | null;
    if (!wrapper) return;

    // Listen on the document: the surrounding MDX tile can be re-rendered
    // after hydration, so a listener bound to it directly may go stale.
    let suppressed: Element[] = [];
    const center = (el: Element) => {
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    };
    const release = () => {
      for (const dot of suppressed) dot.removeAttribute("data-suppressed");
      suppressed = [];
    };
    const onOver = (event: PointerEvent) => {
      const tile = wrapper.closest(".hg-tile");
      const grid = tile?.closest(".hg-grid");
      if (!tile || !grid || suppressed.length > 0) return;
      if (!tile.contains(event.target as Node)) return;
      const own = Array.from(wrapper.querySelectorAll(".rail-dot")).map(center);
      suppressed = Array.from(grid.querySelectorAll(".rail-dot")).filter((dot) => {
        if (wrapper.contains(dot)) return false;
        const [x, y] = center(dot);
        return own.some(([ox, oy]) => Math.abs(ox - x) < 3 && Math.abs(oy - y) < 3);
      });
      for (const dot of suppressed) dot.setAttribute("data-suppressed", "true");
    };
    const onOut = (event: PointerEvent) => {
      const tile = wrapper.closest(".hg-tile");
      if (suppressed.length === 0) return;
      if (tile && tile.contains(event.relatedTarget as Node)) return;
      release();
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      release();
    };
  }, []);

  return (
    <span ref={ref} className="hg-dots">
      <RailDot position="tl" curve="br" />
      <RailDot position="tr" curve="bl" />
      <RailDot position="bl" curve="tr" />
      <RailDot position="br" curve="tl" />
    </span>
  );
}

/** Up-right arrow that nudges on `.hg-tile` hover. */
export function TileArrow() {
  return (
    <svg
      aria-hidden
      className="hg-arrow"
      viewBox="0 0 24 24"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 7h10v10" />
      <path d="M7 17 17 7" />
    </svg>
  );
}

/**
 * Grid cell with marketing-site hover: arrow nudges up-right and the four
 * corner rail dots open into brackets. Renders as a link when `href` is set.
 */
export function GridTile({
  href,
  className = "",
  arrow = true,
  children,
}: {
  href?: string;
  className?: string;
  arrow?: boolean;
  children?: any;
}) {
  const content = (
    <>
      <TileDots />
      {arrow && href ? <TileArrow /> : null}
      {children}
    </>
  );
  const cls = `group hg-tile ${href ? "hg-tile-link" : ""} ${className}`;
  return href ? (
    <a className={cls} href={href}>
      {content}
    </a>
  ) : (
    <div className={cls}>{content}</div>
  );
}

// Grayscale port of the buildwithfern.com/cli hero terminal
// (marketing-site/src/components/cli-hero-terminal.tsx).
const CLI_BANNER = [
  "██╗   ██╗ ██████╗ ██╗   ██╗██████╗      ██████╗ ██████╗ ███╗   ███╗██████╗  █████╗ ███╗   ██╗██╗   ██╗",
  "╚██╗ ██╔╝██╔═══██╗██║   ██║██╔══██╗    ██╔════╝██╔═══██╗████╗ ████║██╔══██╗██╔══██╗████╗  ██║╚██╗ ██╔╝",
  " ╚████╔╝ ██║   ██║██║   ██║██████╔╝    ██║     ██║   ██║██╔████╔██║██████╔╝███████║██╔██╗ ██║ ╚████╔╝ ",
  "  ╚██╔╝  ██║   ██║██║   ██║██╔══██╗    ██║     ██║   ██║██║╚██╔╝██║██╔═══╝ ██╔══██║██║╚██╗██║  ╚██╔╝  ",
  "   ██║   ╚██████╔╝╚██████╔╝██║  ██║    ╚██████╗╚██████╔╝██║ ╚═╝ ██║██║     ██║  ██║██║ ╚████║   ██║   ",
  "   ╚═╝    ╚═════╝  ╚═════╝ ╚═╝  ╚═╝     ╚═════╝ ╚═════╝ ╚═╝     ╚═╝╚═╝     ╚═╝  ╚═╝╚═╝  ╚═══╝   ╚═╝   ",
].join("\n");

type CliTone = "fg" | "dim" | "accent";
const CLI_SCRIPT: { text: string; tone: CliTone; bullet?: string }[] = [
  { text: "$ yourco orders create --amount 4200 --currency usd", tone: "fg" },
  { text: "Authenticating with API key", tone: "dim" },
  { text: "POST /v1/orders", tone: "accent", bullet: "→" },
  { text: "Order ord_8e2x created (pending)", tone: "fg", bullet: "✓" },
  { text: "$ yourco orders list --status pending --limit 5", tone: "fg" },
  { text: "3 orders in 142ms", tone: "accent", bullet: "→" },
  { text: "$ ", tone: "fg" },
];

const CLI_PROMPT = "$ ";
const CLI_START_MS = 2000;
const CLI_LINE_MS = 380;
const CLI_CHAR_MS = 28;
const CLI_POST_TYPE_MS = 280;

export function CliTerminal() {
  const ref = useRef(null);
  const [started, setStarted] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [typed, setTyped] = useState(() => CLI_SCRIPT.map(() => -1));

  useEffect(() => {
    const el = ref.current as HTMLElement | null;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    const timers: number[] = [];
    const finish = () => {
      setStarted(true);
      setTyped(CLI_SCRIPT.map((line) => line.text.length));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return () => ro.disconnect();
    }

    const setLine = (i: number, n: number) =>
      setTyped((prev: number[]) => {
        const next = prev.slice();
        next[i] = n;
        return next;
      });

    const run = () => {
      setStarted(true);
      let cursor = CLI_START_MS;
      CLI_SCRIPT.forEach((line, i) => {
        if (line.text.startsWith(CLI_PROMPT)) {
          const start = CLI_PROMPT.length;
          const at = cursor;
          timers.push(window.setTimeout(() => setLine(i, start), at));
          for (let c = start + 1; c <= line.text.length; c++) {
            timers.push(window.setTimeout(() => setLine(i, c), at + (c - start) * CLI_CHAR_MS));
          }
          cursor = at + (line.text.length - start) * CLI_CHAR_MS + CLI_POST_TYPE_MS;
        } else {
          const at = cursor;
          timers.push(window.setTimeout(() => setLine(i, line.text.length), at));
          cursor = at + CLI_LINE_MS;
        }
      });
    };

    const io = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        io.disconnect();
        run();
      }
    });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
      timers.forEach(window.clearTimeout);
    };
  }, []);

  const lastShown = typed.reduce((acc: number, n: number, i: number) => (n >= 0 ? i : acc), -1);

  return (
    <div ref={ref} className="hg-cli-frame" data-started={started ? "true" : "false"} aria-hidden="true">
      {size.w > 0 && size.h > 0 ? (
        <svg className="hg-cli-trace" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
          <rect x={0.5} y={0.5} width={size.w - 1} height={size.h - 1} rx={10} ry={10} pathLength={1000} />
        </svg>
      ) : null}
      <div className="hg-cli" data-started={started ? "true" : "false"}>
      <div className="hg-cli-titlebar">
        <span className="hg-cli-dots">
          <span />
          <span />
          <span />
        </span>
        <span className="hg-cli-path">~/projects/yourco</span>
      </div>
      <div className="hg-cli-body">
        <pre className="hg-cli-banner">{CLI_BANNER}</pre>
        <div className="hg-cli-subtitle">
          <span>v1.4.0</span>
          <span>·</span>
          <span>Your Company API, in your terminal</span>
        </div>
        <div className="hg-cli-lines">
          {CLI_SCRIPT.map((line, i) => {
            const n = typed[i];
            const input = line.text.startsWith(CLI_PROMPT);
            const typing = input && n >= 0 && n < line.text.length;
            const caret = n >= 0 && (typing || (line.text === CLI_PROMPT && i === lastShown));
            return (
              <div key={i} className={`hg-cli-line hg-cli-${line.tone}`} data-visible={n >= 0 ? "true" : "false"}>
                {line.bullet ? <span className="hg-cli-bullet">{line.bullet}</span> : null}
                <span>{input ? line.text.slice(0, Math.max(n, 0)) : line.text}</span>
                {caret ? <span className={`hg-cli-caret ${typing ? "" : "hg-cli-caret-blink"}`} /> : null}
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
}

// --- Draw-in tile graphics (SDKs, Docs) ---------------------------------------

/** Measures the frame and flips `started` once it scrolls into view. */
function useDrawIn() {
  const ref = useRef(null);
  const [started, setStarted] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current as HTMLElement | null;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReduced(true);
      setStarted(true);
      return () => ro.disconnect();
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        io.disconnect();
        setStarted(true);
      }
    });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);
  return { ref, started, reduced, size };
}

function DrawTrace({ size }: { size: { w: number; h: number } }) {
  if (!(size.w > 0 && size.h > 0)) return null;
  return (
    <svg className="hg-cli-trace" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
      <rect x={0.5} y={0.5} width={size.w - 1} height={size.h - 1} rx={10} ry={10} pathLength={1000} />
    </svg>
  );
}

const DRAW_CONTENT_MS = 1900;

const SDK_TABS: { label: string; slug: string; cmd?: string }[] = [
  { label: "Typescript", slug: "typescript", cmd: "npm install your-company" },
  { label: "Python", slug: "python", cmd: "pip install your-company" },
  { label: "GO", slug: "go", cmd: "go get github.com/your-company/go-sdk" },
  { label: "Java", slug: "java", cmd: 'compile "com.your-company:java-sdk:1.0.0"' },
  { label: ".NET", slug: "csharp", cmd: "> dotnet add package YourCompany.Net --version 1.0.0" },
  { label: "PHP", slug: "php", cmd: "composer require your-company/your-company-php" },
  { label: "Ruby", slug: "ruby", cmd: "gem install your_company" },
  { label: "Swift", slug: "swift" },
  { label: "Rust", slug: "rust" },
];

const elementsOf = (children: any) => React.Children.toArray(children).filter((c: any) => React.isValidElement(c));

/**
 * SDK install picker (recreates the Rive SDK graphic). Children are the
 * language logos, in SDK_TABS order. Hover previews a language, click opens its SDK docs.
 */
export function SdkInstall({ children }: { children?: any }) {
  const { ref, started, size } = useDrawIn();
  const logos = elementsOf(children);
  const [hovered, setHovered] = useState(null as number | null);
  const [copied, setCopied] = useState(false);
  const active = hovered ?? 0;
  const cmd = SDK_TABS[active]?.cmd ?? "";

  const copy = () => {
    navigator.clipboard?.writeText(cmd.replace(/^> /, "")).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    });
  };

  return (
    <div ref={ref} className="hg-cli-frame hg-draw hg-rv-frame" data-started={started ? "true" : "false"}>
      <DrawTrace size={size} />
      <div className="hg-win hg-sdk" data-started={started ? "true" : "false"}>
        <span className="hg-rv-bar hg-sdk-pill" />
        <nav className="hg-sdk-tabs" aria-label="SDK languages" onMouseLeave={() => setHovered(null)}>
          {SDK_TABS.map((tab, i) => (
            <a
              key={tab.label}
              href={`/learn/sdks/generators/${tab.slug}/quickstart`}
              className="hg-sdk-tab hg-rv-in"
              data-active={i === active ? "true" : undefined}
              data-muted={tab.cmd ? undefined : "true"}
              style={{ animationDelay: `${DRAW_CONTENT_MS + i * 60}ms` }}
              onMouseEnter={() => tab.cmd && setHovered(i)}
              onFocus={() => tab.cmd && setHovered(i)}
              onBlur={() => setHovered(null)}
            >
              <span className="hg-sdk-logo">{logos[i]}</span>
              <span className="hg-sdk-label">{tab.label}</span>
            </a>
          ))}
        </nav>
        <div className="hg-sdk-cmd hg-rv-in" style={{ animationDelay: `${DRAW_CONTENT_MS + 600}ms` }}>
          <span key={active} className="hg-sdk-cmd-text">
            {cmd}
          </span>
          <button type="button" className="hg-sdk-copy" aria-label="Copy install command" onClick={copy}>
            {copied ? (
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 8.5l3 3 7-7" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
                <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
                <path d="M10.5 3.5v-.5a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

const DOCS_SIDE_ICONS = [
  <svg key="grid" viewBox="0 0 16 16" fill="currentColor">
    <rect x="1" y="2" width="7" height="5" rx="1" />
    <rect x="1" y="9" width="7" height="5" rx="1" />
    <rect x="9.5" y="2" width="5.5" height="12" rx="1" />
  </svg>,
  <svg key="lock" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
    <rect x="3" y="7" width="10" height="7.5" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>,
  <svg key="warn" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M8 2l6.5 11.5h-13z" strokeLinejoin="round" />
    <path d="M8 6.5v3.5M8 11.8v.2" />
  </svg>,
  <svg key="more" viewBox="0 0 16 16" fill="currentColor">
    <circle cx="3" cy="8" r="1.2" />
    <circle cx="8" cy="8" r="1.2" />
    <circle cx="13" cy="8" r="1.2" />
  </svg>,
];

const DOCS_ENDPOINTS = ["GET", "GET", "POST", "POST"];

/**
 * Docs site mock (recreates the Rive Docs graphic). The child is the hero
 * image. Sidebar rows and header items highlight on hover.
 */
export function DocsPreview({ children }: { children?: any }) {
  const { ref, started, size } = useDrawIn();
  const hero = elementsOf(children)[0];
  let step = 0;
  const delay = () => ({ animationDelay: `${DRAW_CONTENT_MS + step++ * 45}ms` });

  return (
    <div ref={ref} className="hg-cli-frame hg-draw hg-rv-frame" data-started={started ? "true" : "false"} aria-hidden="true">
      <DrawTrace size={size} />
      <div className="hg-win hg-docs" data-started={started ? "true" : "false"}>
        <div className="hg-docs-header">
          <span className="hg-docs-brand hg-rv-in" style={delay()}>
            <svg className="hg-docs-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1">
              {Array.from({ length: 16 }, (_, i) => {
                const a = (i / 16) * Math.PI * 2;
                return <line key={i} x1={12 + Math.cos(a) * 3} y1={12 + Math.sin(a) * 3} x2={12 + Math.cos(a) * 10} y2={12 + Math.sin(a) * 10} />;
              })}
            </svg>
            Your company
          </span>
          <span className="hg-docs-search hg-rv-in" style={delay()}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
              <circle cx="7" cy="7" r="4.75" />
              <path d="M10.5 10.5L14 14" />
            </svg>
            Search
          </span>
          <span className="hg-rv-bar hg-docs-navbar hg-rv-in" style={delay()} />
          <span className="hg-rv-bar hg-docs-navbar hg-rv-in" style={delay()} />
          <span className="hg-docs-btn hg-rv-in" style={delay()}>
            <span className="hg-rv-bar" />
          </span>
          <svg className="hg-docs-sun hg-rv-in" style={delay()} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
            <circle cx="8" cy="8" r="2.75" />
            <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
          </svg>
        </div>
        <div className="hg-docs-tabs">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="hg-docs-tab hg-rv-in" data-active={i === 2 ? "true" : undefined} style={delay()}>
              <span className="hg-rv-bar" />
            </span>
          ))}
        </div>
        <div className="hg-docs-body">
          <div className="hg-docs-side">
            <span className="hg-rv-bar hg-docs-heading hg-rv-in" style={delay()} />
            {DOCS_SIDE_ICONS.map((icon, i) => (
              <span key={i} className="hg-docs-item hg-rv-in" data-active={i === 0 ? "true" : undefined} style={delay()}>
                <span className="hg-docs-icon">{icon}</span>
                <span className="hg-rv-bar" />
              </span>
            ))}
            <span className="hg-rv-bar hg-docs-heading hg-rv-in" style={delay()} />
            <span className="hg-docs-item hg-docs-group hg-rv-in" style={delay()}>
              <span className="hg-rv-bar" />
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 6l4 4 4-4" />
              </svg>
            </span>
            {DOCS_ENDPOINTS.map((method, i) => (
              <span key={i} className="hg-docs-item hg-docs-endpoint hg-rv-in" style={delay()}>
                <span className="hg-docs-method">{method}</span>
                <span className="hg-rv-bar" />
              </span>
            ))}
          </div>
          <div className="hg-docs-main">
            <span className="hg-rv-bar hg-docs-title hg-rv-in" style={delay()} />
            <span className="hg-docs-hero hg-rv-in" style={delay()}>
              {hero}
            </span>
            {[98, 164, 92].map((w, i) => (
              <span key={i} className="hg-rv-bar hg-docs-line hg-rv-in" style={{ ...delay(), width: `calc(var(--u) * ${w})` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Hairline-style flat tiles carrying Fern design-system glyphs (fern-dashboard components/icons).
// The spec marks from the Rhizome icon pack (fern-dashboard components/icons/logos.ts), each on
// its own grid and fitted to the 16-unit glyph box.
const SPEC_GLYPHS: Record<string, any> = {
  openapi: (
    <svg x="0" y="0" width="16" height="16" viewBox="-1.71 -1.71 27.42 27.42" overflow="visible"><path d="M10.628 2.745c-.072 0-.143.003-.214.004-.072.002-.143.002-.215.005-.447.018-.893.064-1.335.138l-.03.005-.185.033-.105.02a7.718 7.718 0 00-.289.062l-.032.008a10.69 10.69 0 00-2.55.95l-.155.089c-.063.034-.125.07-.187.105-.046.027-.093.051-.14.079H5.19l-.01.005-.036.02v.002l.111.184 3.15 5.23a4.168 4.168 0 01.38-.202 4.294 4.294 0 011.628-.413c.071-.004.143-.008.214-.008zm.428.01v6.333c.325.034.647.103.96.209l4.66-4.66c-.173-.12-.348-.237-.528-.347l-.026-.015c-.056-.035-.112-.067-.168-.1l-.098-.056-.099-.055a12.735 12.735 0 00-.171-.092l-.027-.014a10.628 10.628 0 00-1.425-.617c-.69-.241-1.403-.41-2.128-.505l-.089-.012-.09-.01a6.56 6.56 0 00-.17-.019l-.049-.004-.204-.017a6.44 6.44 0 00-.255-.015c-.031-.003-.062-.003-.093-.004zM4.782 4.498a9.92 9.92 0 00-1.36 1.062l4.461 4.461.018.018c.049-.04.098-.078.149-.116l-.011-.018zm-1.67 1.36c-.05.05-.098.103-.147.154l-.149.155c-.33.357-.63.73-.902 1.118l-.039.056a10.588 10.588 0 00-.216.326 10.6 10.6 0 00-1.65 5.276l-.006.215-.003.214h6.317c0-.072.007-.143.01-.214.005-.072.006-.144.013-.215.081-.822.399-1.625.952-2.3.045-.055.096-.106.144-.16.048-.052.093-.107.144-.158zm16.255 1.464l-4.663 4.663c.106.312.175.634.21.959h6.332l-.004-.094a11.579 11.579 0 00-.032-.456l-.005-.052a13.044 13.044 0 00-.026-.241v-.009l-.033-.24v-.009a10.618 10.618 0 00-.327-1.493l-.003-.01a15.839 15.839 0 00-.07-.228l-.01-.03a14.111 14.111 0 00-.069-.204l-.02-.055a5.65 5.65 0 00-.153-.405 7.84 7.84 0 00-.093-.227 16.67 16.67 0 00-.063-.144l-.037-.081a13.776 13.776 0 00-.08-.171l-.024-.052-.096-.194-.014-.027a11.2 11.2 0 00-.112-.212l-.004-.008a10.615 10.615 0 00-.604-.98zm-4.43 6.05c0 .071-.006.142-.01.214-.003.072-.005.143-.012.214a4.29 4.29 0 01-.952 2.301c-.045.055-.096.107-.144.16-.048.053-.093.108-.144.159l4.467 4.467c.051-.051.099-.104.148-.155.05-.052.1-.103.148-.155.331-.358.633-.733.905-1.122l.032-.046.098-.144.085-.13.04-.063a10.597 10.597 0 001.647-5.272c.003-.071.004-.143.006-.214.001-.071.004-.143.004-.214zM.01 13.8l.004.093.01.179.005.076.017.206.005.046c.007.076.015.153.024.228l.003.022a9.605 9.605 0 00.033.248c.072.505.182 1.005.327 1.497l.002.006c.022.077.047.154.071.23l.004.014.005.014a15.737 15.737 0 00.153.439l.03.08.059.148a7.702 7.702 0 00.093.228l.062.14.038.084.078.169.027.054a10.677 10.677 0 00.225.441l.025.043 5.408-3.258.02-.012a4.314 4.314 0 01-.395-1.414h-.025zm.505 2.846l-.206.058.002.005zm6.425-1.052l-5.415 3.262c.083.139.17.273.259.406l.008.014.004.005.008.014h.001c.007.012.014.022.022.032l.001.002v.001a10.634 10.634 0 00.298.417l.006.008a9.963 9.963 0 00.29.368l.033.04c.043.052.086.103.13.153l.057.065.112.127.064.069.029.031.083.09.035.035c.049.051.098.103.149.153L7.58 16.42a3.86 3.86 0 01-.285-.321 4.422 4.422 0 01-.356-.505zm6.416 1.111c-.05.04-.1.079-.15.116l.011.018 3.257 5.407c.151-.099.3-.2.446-.307.315-.232.62-.484.914-.756l-4.46-4.46zm-5.457.003l-.015.015-4.46 4.46a8.966 8.966 0 00.195.176c.022.02.043.04.065.058l.152.13a10.622 10.622 0 00.215.174l.023.017.191.148.008.005c.268.2.547.389.834.564l.03.018.164.097.101.057a5.458 5.458 0 00.27.148c.008.004.016.01.025.013.162.085.327.164.493.24l.158-.385 2.243-5.448.009-.02a4.328 4.328 0 01-.701-.467zm4.951.353c-.061.037-.124.07-.187.104a4.318 4.318 0 01-3.271.336c-.069-.02-.135-.047-.203-.071-.067-.024-.136-.044-.202-.072l-2.242 5.444-.088.213-.075.183v.001l.017.007a.137.137 0 00.019.007l.005.003c.052.021.106.04.159.06.067.027.133.053.2.077l.102.04c.702.247 1.43.42 2.168.518l.087.012.09.01.172.019a7.173 7.173 0 00.252.022c.023.001.048.001.071.003l.184.011.112.005a7.06 7.06 0 00.358.007h.05a10.667 10.667 0 001.793-.15l.185-.034.105-.02.109-.023.18-.04.032-.008a10.684 10.684 0 002.55-.95c.052-.028.104-.06.156-.089.063-.034.125-.07.187-.105.043-.024.087-.047.13-.073h.001l.002-.002.002-.001.002-.001.007-.004.042-.025-.11-.183-.11-.184zm3.262 5.414l-.042.025.042-.024zm-.05.029zm-.005.004h-.002z" className="hg-spec-dot"/><circle cx="10.628" cy="13.373" r="1.889" vectorEffect="non-scaling-stroke"/><circle cx="21.04" cy="2.96" r="1.889" vectorEffect="non-scaling-stroke"/><path d="M12.721 11.28L18.947 5.053" vectorEffect="non-scaling-stroke"/></svg>
  ),
  asyncapi: (
    <svg x="0" y="0" width="16" height="16" viewBox="-11.51 -11.51 179.38 179.38" overflow="visible"><rect x="9.31" y="9.31" width="137.74" height="137.74" rx="32.57" vectorEffect="non-scaling-stroke"/><path d="M51.79 52A27.98 20.57 0 0 1 104.63 52" vectorEffect="non-scaling-stroke"/><path d="M51.71 104.36A28.01 20.54 0 0 0 104.59 104.36" vectorEffect="non-scaling-stroke"/><path d="M51.66 74.97L75.93 92.58M80.47 63.76L104.74 81.37" vectorEffect="non-scaling-stroke"/></svg>
  ),
  openrpc: (
    <svg x="0" y="0" width="16" height="16" viewBox="19.37 19.37 473.26 473.26" overflow="visible"><path d="M256 77.55L434.45 256L256 434.45L77.55 256Z" strokeLinejoin="miter" vectorEffect="non-scaling-stroke"/><path d="M86.45 75.55L161.35 150.45M425.55 75.55L350.65 150.45M86.45 436.45L161.35 361.55M425.55 436.45L350.65 361.55" vectorEffect="non-scaling-stroke"/><circle cx="152.3" cy="256.25" r="18.49" className="hg-spec-dot"/><circle cx="256.3" cy="256.25" r="18.49" className="hg-spec-dot"/><circle cx="360.5" cy="256.25" r="18.49" className="hg-spec-dot"/><circle cx="86.5" cy="75.5" r="18.91" vectorEffect="non-scaling-stroke"/><circle cx="425.65" cy="75.5" r="18.91" vectorEffect="non-scaling-stroke"/><circle cx="86.45" cy="436.5" r="18.91" vectorEffect="non-scaling-stroke"/><circle cx="425.6" cy="436.5" r="18.91" vectorEffect="non-scaling-stroke"/></svg>
  ),
  grpc: (
    <svg x="0" y="0" width="16" height="16" viewBox="-6.16 -6.16 52.32 52.32" overflow="visible"><path d="M12.564 7L25.128 19.564L12.564 32.128L0 19.564ZM32.547 12.11L40 19.564L32.547 27.017L25.093 19.564Z" strokeLinejoin="miter" vectorEffect="non-scaling-stroke"/><path d="M16.66 12.15L9.25 19.56L16.66 26.97M29.16 15.48L33.24 19.56L29.16 23.65M10.86 19.56H32.25" vectorEffect="non-scaling-stroke"/></svg>
  ),
};

export function SpecIcon({ name }: { name: string }) {
  return (
    <svg className="hg-spec-iso" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <g className="hg-spec-card">
        <rect className="hg-spec-sil" x="1.5" y="1.5" width="21" height="21" rx="5.5" vectorEffect="non-scaling-stroke" />
        <rect className="hg-spec-crease" x="3" y="3" width="18" height="18" rx="4" vectorEffect="non-scaling-stroke" />
        <g className="hg-spec-glyph" transform="translate(5.5 5.5) scale(0.8125)">
          {SPEC_GLYPHS[name]}
        </g>
      </g>
    </svg>
  );
}
