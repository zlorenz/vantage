/**
 * Next.js metadata title helpers — Yoast title templates from content-schema.md §7.
 *
 * WP patterns (EN):
 *   Home:                         %%sitename%% %%sep%% %%sitedesc%%
 *   Work:                         %%sitename%% %%sep%% Commercial Film Portfolio
 *   News:                         Commercial Film Production %%title%% %%sep%% %%sitename%%
 *   Campaign brief:               Start Your Project %%sep%% %%sitename%%
 *   About / Contact:              %%title%% %%sitename%% %%sep%% %%sitedesc%%
 *   Vietnam production service:   %%title%% %%sep%% %%sitename%%
 *   Portfolio / blog / default:   %%title%% %%sep%% %%sitename%%
 */

import type { Metadata } from 'next';
import type { SanityImageSource } from '@sanity/image-url';
import { phraseRecordToMap } from '@phrase-book';
import type { Locale } from '@/i18n/routing';
import type { PortfolioEntry, SanityImage } from '@/types/sanity';
import { resolveEntryDocumentTitle } from '@/lib/display-titles';
import { urlForImage } from '@/lib/sanity';

export const SITE_NAME = 'Vantage Pictures';
/** Yoast %%sitedesc%% — short tagline for <title> templates. */
export const SITE_DESCRIPTION_TAGLINE = 'Commercial Film Production Company';
/**
 * Long-form English fallback when a page has no seo.metaDescription
 * (homepage meta description only — not for <title>).
 */
export const SITE_DESCRIPTION_FALLBACK =
  'Commercial film production company specialising in cinematic brand films and product launch campaigns.';
/** Live Yoast-style ZH site tagline (home document title). */
export const SITE_DESCRIPTION_ZH = '商业影像制作公司';
export const METADATA_BASE = new URL('https://vantage.pictures');
export const SEARCH_PAGE_DESCRIPTION = 'Search the Vantage Pictures portfolio and news.';
export const SEARCH_PAGE_DESCRIPTION_ZH = '搜索 Vantage Pictures 作品集与新闻。';

export function workPageTitle(locale: Locale = 'en'): string {
  return locale === 'zh'
    ? `${SITE_NAME} | 商业影片作品集`
    : `${SITE_NAME} | Commercial Film Portfolio`;
}

export function homePageTitle(locale: Locale = 'en'): string {
  return locale === 'zh'
    ? `${SITE_NAME} | ${SITE_DESCRIPTION_ZH}`
    : `${SITE_NAME} | ${SITE_DESCRIPTION_TAGLINE}`;
}

export function portfolioEntryTitle(title: string): string {
  return `${title} | ${SITE_NAME}`;
}

export function taxonomyArchiveTitle(termTitle: string): string {
  return `${termTitle} | ${SITE_NAME}`;
}

/** English document titles for industry archive pages, keyed by English slug. */
const INDUSTRY_ARCHIVE_EN_TITLES: Record<string, string> = {
  tech: 'Tech Commercials & Product Videos',
  electronics: 'Consumer Electronics Commercials',
  'ai-robotics': 'AI & Robotics Video Production',
  drones: 'Commercials for Drone Brands',
  fmcg: 'FMCG Commercial Production',
  finance: 'Finance & Fintech Video Production',
  automotive: 'Automotive Commercial Production',
  hospitality: 'Hotel & Travel Video Production',
  'beauty-cosmetics': 'Beauty Commercial Production',
  fashion: 'Fashion & Sportswear Commercials',
};

/** English document titles for video-format archive pages, keyed by English slug. */
const VIDEO_FORMAT_ARCHIVE_EN_TITLES: Record<string, string> = {
  'commercial-spot': 'TV Commercial (TVC) Production',
  'product-video': 'Product Launch Video Production',
  'brand-film': 'Brand Film Production',
  'branded-documentary': 'Branded Documentary Production',
  'key-visuals': 'Key Visual & Product Photography',
};

/** English document titles for market archive pages, keyed by English slug. */
const MARKET_ARCHIVE_EN_TITLES: Record<string, string> = {
  china: 'Video Production for Chinese Brands',
  vietnam: 'TV Commercials for the Vietnam Market',
  usa: 'Video Production for US Brands',
  taiwan: 'Video Production for Taiwanese Brands',
  singapore: 'Video Production for Singapore Brands',
};

const TAXONOMY_ARCHIVE_EN_TITLES = {
  industry: INDUSTRY_ARCHIVE_EN_TITLES,
  videoFormat: VIDEO_FORMAT_ARCHIVE_EN_TITLES,
  market: MARKET_ARCHIVE_EN_TITLES,
} as const;

/**
 * Document <title> for industry / format / market archives.
 * English uses the mapped phrase when the slug is listed; otherwise the term
 * title. Chinese keeps the existing term-title pattern.
 */
export function taxonomyArchiveDocumentTitle(
  kind: keyof typeof TAXONOMY_ARCHIVE_EN_TITLES,
  slug: string,
  termTitle: string,
  locale: Locale,
): string {
  if (locale === 'zh') return taxonomyArchiveTitle(termTitle);
  const mapped = TAXONOMY_ARCHIVE_EN_TITLES[kind][slug];
  return taxonomyArchiveTitle(mapped ?? termTitle);
}

export function portfolioTaxonomyDescription(
  termTitle: string,
  locale: Locale = 'en',
): string {
  if (locale === 'zh') {
    return `探索 Vantage Pictures 的「${termTitle}」作品 — 品牌影片、产品广告、活动内容与静物影像，由越南团队制作。`;
  }
  return `Explore Vantage Pictures ${termTitle} work — brand films, product campaigns, key visuals, and commercial productions from Vietnam.`;
}

/**
 * Prefer the taxonomy document's locale description for archive meta when set
 * (e.g. Key Visual stills copy). Fall back to {@link portfolioTaxonomyDescription}.
 */
export function taxonomyArchiveMetaDescription(
  term: {
    title?: string | null;
    description?: string | null;
    descriptionZh?: string | null;
  },
  locale: Locale = 'en',
): string {
  const fromDoc =
    locale === 'zh'
      ? term.descriptionZh?.trim() || term.description?.trim()
      : term.description?.trim() || term.descriptionZh?.trim();
  if (fromDoc) return fromDoc;
  return portfolioTaxonomyDescription(term.title ?? '', locale);
}

export function blogCategoryDescription(
  termTitle: string,
  locale: Locale = 'en',
): string {
  if (locale === 'zh') {
    return `Vantage Pictures「${termTitle}」相关文章与案例 — 越南商业影像制作公司。`;
  }
  return `${termTitle} articles and case studies from Vantage Pictures, a Vietnam-based commercial video production company.`;
}

export function buildOgImage(
  featuredImage?: SanityImageSource | null,
  defaultOgImage?: SanityImageSource | null,
): string | undefined {
  const source = featuredImage ?? defaultOgImage;
  if (!source) return undefined;
  return urlForImage(source).width(1200).height(630).fit('crop').url();
}

/** Locale pick matching seoDescription: ZH when present, else EN. */
export function pickSeoLocaleString(
  locale: Locale,
  en?: string | null,
  zh?: string | null,
): string | undefined {
  if (locale === 'zh' && zh) return zh;
  return en ?? undefined;
}

/** Optional seo.metaTitle[Zh] override for the document <title>. */
export function seoMetaTitle(
  seo:
    | {
        metaTitle?: string | null;
        metaTitleZh?: string | null;
      }
    | undefined,
  locale: Locale,
): string | undefined {
  return pickSeoLocaleString(locale, seo?.metaTitle, seo?.metaTitleZh);
}

/**
 * Prefer seo.ogImage, then featured image, then site default OG image.
 */
export function resolveMetadataImage(
  seo: {ogImage?: SanityImageSource | null} | undefined,
  featuredImage?: SanityImageSource | null,
  defaultOgImage?: SanityImageSource | null,
): string | undefined {
  if (seo?.ogImage) return buildOgImage(seo.ogImage);
  return buildOgImage(featuredImage, defaultOgImage);
}

export function buildPageMetadata(options: {
  locale: Locale;
  enPath: string;
  zhPath: string;
  title: string;
  description?: string;
  image?: string;
  type?: 'website' | 'article';
  robots?: Metadata['robots'];
}): Metadata {
  const {
    locale,
    enPath,
    zhPath,
    title,
    description,
    image,
    type = 'website',
    robots,
  } = options;

  const canonical = locale === 'zh' ? zhPath : enPath;

  return {
    title,
    description,
    robots: robots ?? { index: true, follow: true },
    alternates: {
      canonical,
      languages: {
        en: enPath,
        zh: zhPath,
        'x-default': enPath,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      images: image,
      type,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image,
    },
  };
}

export function portfolioEntryMetadata(
  entry: PortfolioEntry,
  locale: Locale,
  defaultOgImage?: SanityImage,
  phrases?: Record<string, string> | null,
): Metadata {
  // Live-compile from displayTitleParts so brand/product dedup applies even
  // when the stored `title` field still holds a pre-dedup snapshot.
  const displayTitle = resolveEntryDocumentTitle(
    entry,
    locale,
    phrases ? phraseRecordToMap(phrases) : null,
  );
  const titleOverride = seoMetaTitle(entry.seo, locale);
  const description = seoDescription(entry.seo, locale, {
    excerpt: entry.excerpt,
    excerptZh: entry.excerptZh,
    description: entry.description,
    descriptionZh: entry.descriptionZh,
  });
  const metaTitle = portfolioEntryTitle(titleOverride ?? displayTitle);
  const image = resolveMetadataImage(
    entry.seo,
    entry.featuredImage,
    defaultOgImage,
  );

  return buildPageMetadata({
    locale,
    enPath: `/portfolio/${entry.slug}`,
    zhPath: `/zh/案例/${entry.slugZh || entry.slug}`,
    title: metaTitle,
    description,
    image,
    type: 'website',
    robots: entry.isHidden ? { index: false, follow: false } : undefined,
  });
}

export function newsPageTitle(locale: Locale = 'en'): string {
  return locale === 'zh'
    ? `商业电影制作新闻 | ${SITE_NAME}`
    : `Commercial Film Production News | ${SITE_NAME}`;
}

export function blogPostTitle(title: string): string {
  return `${title} | ${SITE_NAME}`;
}

/** Default `%%title%% %%sep%% %%sitename%%` */
export function pageTitle(title: string): string {
  return `${title} | ${SITE_NAME}`;
}

/**
 * About / Contact Yoast template:
 * `%%title%% %%sitename%% %%sep%% %%sitedesc%%`
 */
export function aboutContactPageTitle(title: string, locale: Locale = 'en'): string {
  const description = locale === 'zh' ? SITE_DESCRIPTION_ZH : SITE_DESCRIPTION_TAGLINE;
  return `${title} ${SITE_NAME} | ${description}`;
}

/** Yoast: `Start Your Project %%sep%% %%sitename%%` */
export function campaignBriefPageTitle(locale: Locale = 'en'): string {
  return locale === 'zh'
    ? `启动您的项目 | ${SITE_NAME}`
    : `Start Your Project | ${SITE_NAME}`;
}

export function seoDescription(
  seo:
    | {
        metaDescription?: string | null;
        metaDescriptionZh?: string | null;
      }
    | undefined,
  locale: Locale,
  backups?: {
    excerpt?: string | null;
    excerptZh?: string | null;
    description?: string | null;
    descriptionZh?: string | null;
  },
): string | undefined {
  // Chinese pages: stay in Chinese through meta + excerpt before any English.
  // English pages keep the previous pickSeoLocaleString chain unchanged.
  if (locale === 'zh') {
    if (seo?.metaDescriptionZh) return seo.metaDescriptionZh;
    if (backups?.excerptZh) return backups.excerptZh;
    if (backups?.descriptionZh) return backups.descriptionZh;
    if (seo?.metaDescription) return seo.metaDescription;
    if (!backups) return undefined;
    if (backups.excerpt) return backups.excerpt;
    return backups.description ?? undefined;
  }

  const fromSeo = pickSeoLocaleString(
    locale,
    seo?.metaDescription,
    seo?.metaDescriptionZh,
  );
  if (fromSeo) return fromSeo;

  if (!backups) return undefined;

  const fromExcerpt = pickSeoLocaleString(
    locale,
    backups.excerpt,
    backups.excerptZh,
  );
  if (fromExcerpt) return fromExcerpt;

  return pickSeoLocaleString(locale, backups.description, backups.descriptionZh);
}
