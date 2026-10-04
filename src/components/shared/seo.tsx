import { SITE } from "@/lib/site";

interface SeoProps {
  /** Page title; the school name is appended automatically. */
  title: string;
  description: string;
  /** Route path, used for the canonical and og:url tags. */
  path?: string;
  /** "article" for news/kegiatan detail pages, otherwise "website". */
  type?: "website" | "article";
}

/** Absolute origin for canonical/OG tags; empty string during prerender. */
function origin(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

/**
 * Per-page document head (SPEC §3: unique title, description and Open Graph
 * tags on every page).
 *
 * React 19 hoists `<title>`, `<meta>` and `<link>` rendered anywhere in the tree
 * into `<head>`, so this needs no extra dependency or context provider. Adding
 * react-helmet-style libraries here would be redundant.
 *
 * Note: this is a client-rendered SPA, so crawlers must execute JavaScript to
 * see these tags (Googlebot does). A static prerender would be required for
 * non-JS crawlers.
 */
export function Seo({ title, description, path, type = "website" }: SeoProps) {
  const fullTitle = path === "/" ? SITE.name : `${title} · ${SITE.shortName}`;
  const url = path ? `${origin()}${path}` : undefined;

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta property="og:site_name" content={SITE.name} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:locale" content="id_ID" />
      <meta name="twitter:card" content="summary_large_image" />
      {url ? <meta property="og:url" content={url} /> : null}
      {url ? <link rel="canonical" href={url} /> : null}
    </>
  );
}
