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
