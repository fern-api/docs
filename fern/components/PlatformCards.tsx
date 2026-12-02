// Home page: the "Explore the platform" product cards. Each card is a link with an illustration
// on the left and the title and description on the right.
//
// The Docs, SDKs and MCP illustrations are scaled-down ports of the Fern dashboard's empty states
// (fern-dashboard: docs-page/DocsZeroStateImage, sdks-page/SDKsZeroStateImage,
// mcp/McpServersEmptyStateImage). CLI Generator, Dashboard and Fern CLI have no dashboard empty
// state, so they are drawn here in the same vocabulary: a double-framed window, hairline rules and
// small chips. Everything inside an illustration is sized in `cqi` of its panel, so it scales with
// the card. Styles live in assets/platform-cards.css (classes prefixed `pc-`).
declare const React: any;
const { useEffect, useRef } = React;

type Product = {
  key: string;
  title: string;
  description: string;
  href: string;
};

const PRODUCTS: Product[] = [
  {
    key: "sdks",
    title: "SDKs",
    description: "Client libraries in TypeScript, Python, Go, Java, C#, PHP, Ruby, Swift, and Rust",
    href: "/learn/sdks/overview/introduction",
  },
  {
    key: "docs",
    title: "Docs",
    description: "Interactive API reference and guides, published from your repository",
    href: "/learn/docs/getting-started/capabilities",
  },
  {
    key: "cli-generator",
    title: "CLI Generator",
    description: "A command-line tool for your API, generated from the same definition (early access)",
    href: "/learn/cli-generator/get-started/overview",
  },
  {
    key: "mcp",
    title: "MCP server",
    description: "A hosted MCP server that connects AI clients like Claude Code and Cursor to your documentation",
    href: "/learn/docs/ai-features/mcp-server",
  },
  {
    key: "dashboard",
    title: "Dashboard",
    description: "Manage your Fern projects, members, and settings",
    href: "/learn/dashboard/getting-started/overview",
  },
  {
    key: "fern-cli",
    title: "Fern CLI",
    description: "Validate, generate, and publish from the command line",
    href: "/learn/cli-api-reference/cli-reference/overview",
  },
];

/* ── Primitives ── */

// A piece of an illustration that fades up into place. `step` staggers the reveal (80ms each).
function In({ step, className, children }: { step: number; className?: string; children?: any }) {
  return (
    <div className={className ? `pc-in ${className}` : "pc-in"} style={{ "--pc-step": step }}>
      {children}
    </div>
  );
}

// A 1px connector, positioned in percent of its `.pc-diagram` box and drawn in by scaling from 0.
function Rule({ dir, left, top, length, step }: { dir: "h" | "v"; left: number; top: number; length: number; step: number }) {
  const style: any = { left: `${left}%`, top: `${top}%`, "--pc-step": step };
  if (dir === "h") style.width = `${length}%`;
  else style.height = `${length}%`;
  return <span aria-hidden="true" className={`pc-rule pc-rule--${dir}`} style={style} />;
}

// The dashboard's double frame: an outer hairline, then an inner one holding the content.
// It runs past the bottom of the panel and fades out there.
function Window({ label, children }: { label: string; children?: any }) {
  return (
    <div className="pc-art" role="img" aria-label={label}>
      <div className="pc-frame pc-in" style={{ "--pc-step": 0 }}>
        <div className="pc-window">{children}</div>
      </div>
    </div>
  );
}

function TerminalBar({ title, step }: { title: string; step: number }) {
  return (
    <In step={step} className="pc-term-bar">
      <span className="pc-term-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="pc-term-title">{title}</span>
    </In>
  );
}

const MCP_ICON = (
  <svg viewBox="-8.63 -8.63 197.26 197.26" fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 84.8528L85.8822 16.9706C95.2548 7.59798 110.451 7.59798 119.823 16.9706C129.196 26.3431 129.196 41.5391 119.823 50.9117L68.5581 102.177 M69.2652 101.47L119.823 50.9117C129.196 41.5391 144.392 41.5391 153.765 50.9117L154.118 51.2652C163.491 60.6378 163.491 75.8338 154.118 85.2063L92.7248 146.6C89.6006 149.724 89.6006 154.789 92.7248 157.913L105.331 170.52 M102.853 33.9411L52.6482 84.1457C43.2756 93.5183 43.2756 108.714 52.6482 118.087C62.0208 127.459 77.2167 127.459 86.5893 118.087L136.794 67.8822" />
  </svg>
);

/* ── SDKs: language tiles over an install command (SDKsZeroStateImage) ── */

const LANGUAGES = [
  { name: "TypeScript", short: "TS", color: "#3178c6" },
  { name: "Python", short: "Py", color: "#3776ab" },
  { name: "Go", short: "Go", color: "#00add8" },
];

function SdksArt() {
  return (
    <Window label="Example SDKs in multiple languages">
      <div className="pc-sdk-tiles">
        {LANGUAGES.map((lang, i) => (
          <In key={lang.name} step={2 + i} className={i === 0 ? "pc-sdk-tile pc-sdk-tile--active" : "pc-sdk-tile"}>
            <span className="pc-sdk-badge" style={{ background: lang.color }}>
              {lang.short}
            </span>
            <span className="pc-sdk-name">{lang.name}</span>
          </In>
        ))}
      </div>
      <span className="pc-divider pc-in" style={{ "--pc-step": 1 }} />
      <In step={7} className="pc-sdk-install">
        <span className="pc-mono">
          <span className="pc-faint">$</span> npm install acme
        </span>
        <svg className="pc-copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="8" y="8" width="13" height="13" rx="2.5" />
          <path d="M16 4.5C16 3.4 15.1 2.5 14 2.5H5C3.9 2.5 3 3.4 3 4.5V14C3 15.1 3.9 16 5 16" strokeLinecap="round" />
        </svg>
      </In>
    </Window>
  );
}

/* ── Docs: a docs site with top bar, sidebar and page (DocsZeroStateImage) ── */

function DocsArt() {
  return (
    <Window label="Example documentation site">
      <div className="pc-docs-top">
        <In step={2} className="pc-docs-logo">
          <span className="pc-docs-logo-mark" />
          <span>Acme</span>
        </In>
        <In step={3} className="pc-docs-search">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <circle cx="7" cy="7" r="5" />
            <path d="M11 11l3 3" strokeLinecap="round" />
          </svg>
          <span>Search</span>
        </In>
      </div>
      <span className="pc-divider pc-in" style={{ "--pc-step": 1 }} />
      <div className="pc-docs-body">
        <In step={4} className="pc-docs-side">
          <span className="pc-docs-side-head">Getting started</span>
          <span className="pc-docs-side-item pc-docs-side-item--active">Overview</span>
          <span className="pc-docs-side-item">Make a request</span>
          <span className="pc-docs-side-head">Concepts</span>
          <span className="pc-docs-side-item">Entities</span>
        </In>
        <span className="pc-docs-vrule pc-in" style={{ "--pc-step": 1 }} />
        <div className="pc-docs-page">
          <In step={5}>
            <span className="pc-docs-eyebrow">Getting started</span>
            <span className="pc-docs-title">Overview</span>
          </In>
          <In step={6} className="pc-bars">
            <span style={{ width: "92%" }} />
            <span style={{ width: "78%" }} />
            <span style={{ width: "85%" }} />
          </In>
          <In step={7} className="pc-docs-code">
            <span style={{ width: "60%" }} />
            <span style={{ width: "42%" }} />
          </In>
        </div>
      </div>
    </Window>
  );
}

/* ── CLI Generator: the generated CLI's help output (new, same vocabulary) ── */

const CLI_COMMANDS = [
  { resource: "payments", verbs: ["list", "create", "get"] },
  { resource: "customers", verbs: ["list", "get"] },
  { resource: "invoices", verbs: ["send"] },
];

function CliGeneratorArt() {
  return (
    <Window label="A command-line tool generated from an API definition">
      <TerminalBar title="acme" step={2} />
      <span className="pc-divider pc-in" style={{ "--pc-step": 1 }} />
      <div className="pc-term-body">
        <In step={3} className="pc-mono">
          <span className="pc-faint">$</span> acme --help
        </In>
        <In step={4} className="pc-mono pc-faint pc-term-heading">
          COMMANDS
        </In>
        {CLI_COMMANDS.map((cmd, i) => (
          <In key={cmd.resource} step={5 + i} className="pc-cli-row">
            <span className="pc-mono pc-cli-resource">{cmd.resource}</span>
            {cmd.verbs.map((verb) => (
              <span key={verb} className="pc-chip pc-mono">
                {verb}
              </span>
            ))}
          </In>
        ))}
      </div>
    </Window>
  );
}

/* ── MCP: agents, a hosted server and its tools, wired together (McpServersEmptyStateImage) ── */

const AGENTS = [
  {
    name: "Claude",
    mark: (
      <svg viewBox="0 0 16 16" fill="none" stroke="#D97757" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <path d="M8 1.5v13M1.5 8h13M3.4 3.4l9.2 9.2M12.6 3.4l-9.2 9.2" />
      </svg>
    ),
  },
  {
    name: "Codex",
    mark: (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M8 1.8l5.4 3.1v6.2L8 14.2l-5.4-3.1V4.9z" />
        <circle cx="8" cy="8" r="2" />
      </svg>
    ),
  },
  {
    name: "Cursor",
    mark: (
      <svg viewBox="0 0 29 33" fill="currentColor" aria-hidden="true">
        <path d="M27.9025 7.6823L14.9092 0.180708C14.492 -0.060236 13.9772 -0.060236 13.56 0.180708L0.567286 7.6823C0.216545 7.88481 0 8.25935 0 8.66499V23.792C0 24.1976 0.216545 24.5722 0.567286 24.7747L13.5606 32.2763C13.9778 32.5172 14.4926 32.5172 14.9099 32.2763L27.9031 24.7747C28.2539 24.5722 28.4704 24.1976 28.4704 23.792V8.66499C28.4704 8.25935 28.2539 7.88481 27.9031 7.6823H27.9025ZM27.0864 9.27131L14.5433 30.9965C14.4585 31.1429 14.2346 31.0831 14.2346 30.9136V16.6881C14.2346 16.4039 14.0827 16.141 13.8363 15.9982L1.51703 8.8858C1.37064 8.80101 1.43041 8.57715 1.59999 8.57715H26.6862C27.0425 8.57715 27.2651 8.96327 27.087 9.27192H27.0864V9.27131Z" />
      </svg>
    ),
  },
];

const MCP_TOOLS = [
  { name: "list_users", method: "GET" },
  { name: "create_user", method: "POST" },
  { name: "get_user", method: "GET" },
];

// One percentage space shared by the nodes and the connectors, as in the dashboard original.
const AGENT_X_END = 30;
const AGENT_Y = [17, 50, 83];
const LEFT_SPINE_X = 34;
const SERVER_X_START = 38;
const SERVER_X_END = 60;
const SERVER_Y = 50;
const RIGHT_SPINE_X = 63;
const TOOL_X_START = 66;
const TOOL_Y = [17, 50, 83];

function Node({ top, left, width, children }: { top: number; left: number; width: number; children?: any }) {
  return (
    <div className="pc-node" style={{ top: `${top}%`, left: `${left}%`, width: `${width}%` }}>
      {children}
    </div>
  );
}

function McpArt() {
  return (
    <Window label="Coding agents connected to an MCP server that exposes an API's endpoints as tools">
      <div className="pc-mcp-head">
        <In step={2} className="pc-mcp-name">
          <span className="pc-mcp-icon">{MCP_ICON}</span>
          <span>acme-api</span>
        </In>
        <In step={2} className="pc-mcp-live">
          <span className="pc-live-dot" />
          <span>Live</span>
        </In>
      </div>
      <span className="pc-divider pc-in" style={{ "--pc-step": 3 }} />
      <div className="pc-diagram">
        {AGENTS.map((agent, i) => (
          <Node key={agent.name} top={AGENT_Y[i]} left={0} width={AGENT_X_END}>
            <In step={4 + i} className="pc-agent">
              <span className="pc-agent-mark">{agent.mark}</span>
              <span>{agent.name}</span>
            </In>
          </Node>
        ))}
        {AGENT_Y.map((y, i) => (
          <Rule key={`a${y}`} dir="h" left={AGENT_X_END} top={y} length={LEFT_SPINE_X - AGENT_X_END} step={7 + i} />
        ))}
        <Rule dir="v" left={LEFT_SPINE_X} top={AGENT_Y[0]} length={AGENT_Y[2] - AGENT_Y[0]} step={10} />
        <Rule dir="h" left={LEFT_SPINE_X} top={SERVER_Y} length={SERVER_X_START - LEFT_SPINE_X} step={11} />
        <Node top={SERVER_Y} left={SERVER_X_START} width={SERVER_X_END - SERVER_X_START}>
          <In step={12} className="pc-server">
            <span className="pc-server-icon">{MCP_ICON}</span>
            <span className="pc-server-name">MCP</span>
          </In>
        </Node>
        <Rule dir="h" left={SERVER_X_END} top={SERVER_Y} length={RIGHT_SPINE_X - SERVER_X_END} step={13} />
        <Rule dir="v" left={RIGHT_SPINE_X} top={TOOL_Y[0]} length={TOOL_Y[2] - TOOL_Y[0]} step={14} />
        {TOOL_Y.map((y, i) => (
          <Rule key={`t${y}`} dir="h" left={RIGHT_SPINE_X} top={y} length={TOOL_X_START - RIGHT_SPINE_X} step={15 + i} />
        ))}
        {MCP_TOOLS.map((tool, i) => (
          <Node key={tool.name} top={TOOL_Y[i]} left={TOOL_X_START} width={100 - TOOL_X_START}>
            <In step={17 + i} className="pc-tool">
              <span className={`pc-method-dot pc-method--${tool.method.toLowerCase()}`} />
              <span className="pc-mono">{tool.name}</span>
            </In>
          </Node>
        ))}
      </div>
    </Window>
  );
}

/* ── Dashboard: an org's projects with status and members (new, same vocabulary) ── */

const DASH_ROWS = [
  { name: "Docs", meta: "Live", live: true },
  { name: "SDKs", meta: "9 languages", live: false },
  { name: "MCP server", meta: "Live", live: true },
];

function DashboardArt() {
  return (
    <Window label="The Fern dashboard listing an organization's projects">
      <div className="pc-dash-head">
        <In step={2} className="pc-dash-org">
          <span className="pc-dash-avatar">A</span>
          <span>Acme</span>
          <span className="pc-faint">/ Projects</span>
        </In>
        <In step={3} className="pc-dash-members">
          <i style={{ background: "#d97757" }} />
          <i style={{ background: "#0d74ce" }} />
          <i style={{ background: "#51c233" }} />
        </In>
      </div>
      <span className="pc-divider pc-in" style={{ "--pc-step": 1 }} />
      <div className="pc-dash-body">
        <In step={4} className="pc-dash-nav">
          <span className="pc-dash-nav-item pc-dash-nav-item--active" />
          <span className="pc-dash-nav-item" />
          <span className="pc-dash-nav-item" />
          <span className="pc-dash-nav-item" />
        </In>
        <span className="pc-docs-vrule pc-in" style={{ "--pc-step": 1 }} />
        <div className="pc-dash-list">
          {DASH_ROWS.map((row, i) => (
            <In key={row.name} step={5 + i} className="pc-dash-row">
              <span className="pc-dash-row-icon" />
              <span className="pc-dash-row-name">{row.name}</span>
              <span className="pc-chip">
                {row.live ? <span className="pc-live-dot" /> : null}
                {row.meta}
              </span>
            </In>
          ))}
        </div>
      </div>
    </Window>
  );
}

/* ── Fern CLI: `fern check` and `fern generate` in a terminal (new, same vocabulary) ── */

const GENERATORS = [
  { lang: "typescript", status: "published", done: true },
  { lang: "python", status: "published", done: true },
  { lang: "go", status: "running", done: false },
];

function FernCliArt() {
  return (
    <Window label="A terminal running fern check and fern generate">
      <TerminalBar title="my-api" step={2} />
      <span className="pc-divider pc-in" style={{ "--pc-step": 1 }} />
      <div className="pc-term-body">
        <In step={3} className="pc-mono">
          <span className="pc-faint">$</span> fern check
        </In>
        <In step={4} className="pc-mono pc-term-out">
          <span className="pc-ok">✓</span> openapi.yml is valid
        </In>
        <In step={5} className="pc-mono">
          <span className="pc-faint">$</span> fern generate
        </In>
        {GENERATORS.map((g, i) => (
          <In key={g.lang} step={6 + i} className="pc-mono pc-term-out pc-gen-row">
            <span className={g.done ? "pc-ok" : "pc-faint pc-spin"}>{g.done ? "✓" : "◌"}</span>
            <span className="pc-gen-lang">{g.lang}</span>
            <span className={g.done ? "pc-faint" : "pc-faint pc-caret"}>{g.status}</span>
          </In>
        ))}
      </div>
    </Window>
  );
}

const ART: Record<string, () => any> = {
  sdks: SdksArt,
  docs: DocsArt,
  "cli-generator": CliGeneratorArt,
  mcp: McpArt,
  dashboard: DashboardArt,
  "fern-cli": FernCliArt,
};

export function PlatformCards() {
  const ref = useRef(null);

  // The illustrations draw in once, when the grid scrolls into view. Until this effect runs the
  // grid is unarmed and everything renders finished, so no-JS and reduced motion see the end state.
  useEffect(() => {
    const el = ref.current as HTMLElement | null;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      // Already on screen: arm, then reveal on the next frame so the transition runs.
      el.setAttribute("data-armed", "");
      const id = requestAnimationFrame(() => requestAnimationFrame(() => el.setAttribute("data-visible", "")));
      return () => cancelAnimationFrame(id);
    }
    el.setAttribute("data-armed", "");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.setAttribute("data-visible", "");
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="pc-grid" ref={ref}>
      {PRODUCTS.map((product) => {
        const Art = ART[product.key];
        return (
          <a key={product.key} className="pc-card" href={product.href}>
            <div className="pc-card-inner">
              <div className="pc-panel" aria-hidden="true">
                <Art />
              </div>
              <div className="pc-text">
                <span className="pc-title">
                  {product.title}
                  <span className="pc-arrow" aria-hidden="true">
                    →
                  </span>
                </span>
                <span className="pc-desc">{product.description}</span>
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
}
