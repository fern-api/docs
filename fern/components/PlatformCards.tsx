// Home page: the "Explore the platform" product cards, laid out like the products menu on
// buildwithfern.com: an illustration frame on top, the product name and description below.
//
// The illustrations are the marketing site's product images (fern-marketing-site
// public/product-cards/*, light and dark). They are passed in from the MDX as <img> children so
// Fern resolves and serves the files. Styles live in assets/platform-cards.css (classes `pc-`).

export function PlatformCard({
  title,
  description,
  href,
  badge,
  children,
}: {
  title: string;
  description: string;
  href: string;
  badge?: string;
  children?: any;
}) {
  return (
    <a className="pc-card" href={href}>
      <div className="pc-media" aria-hidden="true">
        {children}
      </div>
      <div className="pc-text">
        <span className="pc-title">
          {title}
          {badge ? <span className="pc-badge">{badge}</span> : null}
          <span className="pc-arrow" aria-hidden="true">
            →
          </span>
        </span>
        <span className="pc-desc">{description}</span>
      </div>
    </a>
  );
}

export function PlatformCards({ children }: { children?: any }) {
  return <div className="pc-grid">{children}</div>;
}

// The MCP Generator card's illustration, rebuilt from the marketing site's McpSpecGraphic
// (fern-marketing-site src/components/mcp-spec-graphic.tsx): the customer's openapi.yml card in
// a faint outer frame, with the hosted server's URL pill on the frame's top edge. It's live HTML,
// not an image, so it stays crisp and follows the theme. Every size is a multiple of --pcm-u (one
// pixel of the marketing site's 400px-wide layout), set in platform-cards.css to scale with the card.
const MCP_OPS = [
  { method: "GET", path: "/orders" },
  { method: "POST", path: "/orders" },
  { method: "GET", path: "/orders/{id}" },
  { method: "POST", path: "/orders/{id}/refunds" },
  { method: "GET", path: "/customers/{id}" },
  { method: "PATCH", path: "/customers/{id}" },
];

export function McpSpecIllustration() {
  return (
    <div className="pcm">
      <div className="pcm-frame">
        <div className="pcm-card">
          <div className="pcm-head">
            <svg className="pcm-file" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4" />
              <path d="M14 2v4a2 2 0 0 0 2 2h4" />
              <path d="m5 12-3 3 3 3" />
              <path d="m9 18 3-3-3-3" />
            </svg>
            <span>openapi.yml</span>
          </div>
          <div className="pcm-rows">
            {MCP_OPS.map((op) => (
              <div className="pcm-row" key={op.method + op.path}>
                <span className={"pcm-method pcm-method--" + op.method.toLowerCase()}>{op.method}</span>
                <span className="pcm-path">{op.path}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="pcm-pill">
        <svg viewBox="0 0 195 195" fill="none">
          <g stroke="currentColor" strokeWidth="16" strokeLinecap="round">
            <path d="M25 97.8528L92.8823 29.9706C102.255 20.598 117.451 20.598 126.823 29.9706V29.9706C136.196 39.3431 136.196 54.5391 126.823 63.9117L75.5581 115.177" />
            <path d="M76.2653 114.47L126.823 63.9117C136.196 54.5391 151.392 54.5391 160.765 63.9117L161.118 64.2652C170.491 73.6378 170.491 88.8338 161.118 98.2063L99.7248 159.6C96.6006 162.724 96.6006 167.789 99.7248 170.913L112.331 183.52" />
            <path d="M109.853 46.9411L59.6482 97.1457C50.2757 106.518 50.2757 121.714 59.6482 131.087V131.087C69.0208 140.459 84.2168 140.459 93.5894 131.087L143.794 80.8822" />
          </g>
        </svg>
        yourco.fernmcp.dev/api
      </span>
    </div>
  );
}
