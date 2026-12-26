/**
 * Sitemap URL builders — paths match hreflang alternates in page metadata.
 */

import type { MetadataRoute } from 'next';
import { PAGE_ROUTES } from '../../sanity/tools/content/front-end-url';

export const SITE_URL = 'https://vantage.pictures';

/** Sitemap omits trailing slashes except English home (`/`). Chinese home is `/zh`. */
function forSitemapPath(path: string): string {
  if (path === '/') return path;
  // PAGE_ROUTES still lists `/zh/` for Studio; the live canonical is `/zh`.
  if (path === '/zh/' || path === '/zh') return '/zh';
  return path.replace(/\/$/, '');
}

/** Paths for a CMS `page` slug via shared PAGE_ROUTES (home → `/` + `/zh`). */
export function pagePaths(slug: string): { en: string; zh: string } | undefined {
  const routes = PAGE_ROUTES[slug];
  if (!routes) return undefined;
  return {
    en: forSitemapPath(routes.en),
    zh: forSitemapPath(routes.zh),
  };
}

export function absoluteUrl(path: string): string {
  if (!path || path === '/') {
    return `${SITE_URL}/`;
  }
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Sitemap `<loc>` / hreflang values only. Next.js interpolates these into XML
 * without escaping, so a slug such as `govee-texas-a&m` would otherwise make
 * `/sitemap.xml` invalid. Percent-encode first (`encodeURI` leaves `&` intact),
 * then escape XML special characters. Do not use this in `absoluteUrl()` —
 * structured data and blog pages need the raw URL.
 */
function sitemapXmlUrl(path: string): string {
  return encodeURI(absoluteUrl(path))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

type SitemapEntryOptions = {
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;
  priority: number;
  lastModified?: string | Date;
};

export function bilingualSitemapEntry(
  enPath: string,
  zhPath: string,
  options: SitemapEntryOptions,
): MetadataRoute.Sitemap[number] {
  return {
    url: sitemapXmlUrl(enPath),
    lastModified: options.lastModified,
    changeFrequency: options.changeFrequency,
    priority: options.priority,
    alternates: {
      languages: {
        en: sitemapXmlUrl(enPath),
        zh: sitemapXmlUrl(zhPath),
      },
    },
  };
}

export function enOnlySitemapEntry(
  enPath: string,
  options: SitemapEntryOptions,
): MetadataRoute.Sitemap[number] {
  return {
    url: sitemapXmlUrl(enPath),
    lastModified: options.lastModified,
    changeFrequency: options.changeFrequency,
    priority: options.priority,
    alternates: {
      languages: {
        en: sitemapXmlUrl(enPath),
      },
    },
  };
}

export function portfolioPaths(slug: string, slugZh?: string) {
  const zhSlug = slugZh || slug;
  return {
    en: `/portfolio/${slug}`,
    zh: `/zh/案例/${zhSlug}`,
  };
}

/** Root-level blog post URLs — not under /news/. */
export function blogPostPaths(slug: string, slugZh?: string) {
  const zhSlug = slugZh || slug;
  return {
    en: `/${slug}`,
    zh: `/zh/${zhSlug}`,
  };
}

export function videoFormatPaths(slug: string, slugZh?: string) {
  const zhSlug = slugZh || slug;
  return {
    en: `/video-format/${slug}`,
    zh: `/zh/视频格式/${zhSlug}`,
  };
}

export function industryPaths(slug: string, slugZh?: string) {
  const zhSlug = slugZh || slug;
  return {
    en: `/industry/${slug}`,
    zh: `/zh/产业/${zhSlug}`,
  };
}

export function marketPaths(slug: string, slugZh?: string) {
  const zhSlug = slugZh || slug;
  return {
    en: `/market/${slug}`,
    zh: `/zh/市场/${zhSlug}`,
  };
}
