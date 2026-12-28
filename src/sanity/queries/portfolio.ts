/**
 * Portfolio GROQ queries — Work index, single entries, taxonomy archives, work-internal.
 *
 * Public list queries exclude isHidden entries. Internal query includes the
 * full portfolio list (including hidden).
 * Taxonomy archive filtering resolves the term document first (by EN or ZH slug),
 * then filters portfolio entries by term _id via references($termId).
 */

import {defineQuery} from 'groq'

/** Fields needed by PortfolioCard and client-side grid filtering. */
const PORTFOLIO_CARD_FIELDS = `
  _id,
  "slug": slug.current,
  "slugZh": slugZh.current,
  displayTitleParts{
    brandName,
    productName,
    campaignTitle,
    brandNameZh,
    productNameZh,
    campaignTitleZh
  },
  thumbTitleOverride,
  thumbTitleOverrideZh,
  featuredImage,
  isHidden
`;

/** Structured display title fields for single entry / library. */
const PORTFOLIO_DISPLAY_TITLE_FIELDS = `
  displayTitleParts{
    brandName,
    productName,
    campaignTitle,
    brandNameZh,
    productNameZh,
    campaignTitleZh
  },
  thumbTitleOverride,
  thumbTitleOverrideZh,
  headerTitleOverride,
  headerTitleOverrideZh,
  longTitleOverride,
  longTitleOverrideZh
`;

/** Taxonomy slug arrays for public filter bar (format / industry / market).
 * Includes EN + ZH slugs so URL filters work on both locales.
 * videoFormats titles feed desktop /work card overlay (brand | format). */
const PORTFOLIO_FILTER_FIELDS = `
  "videoFormatSlugs": array::compact((videoFormats[]->slug.current) + (videoFormats[]->slugZh.current)),
  "industrySlugs": array::compact((industries[]->slug.current) + (industries[]->slugZh.current)),
  "marketSlugs": array::compact((markets[]->slug.current) + (markets[]->slugZh.current)),
  videoFormats[]->{
    title,
    titleZh,
    "slug": slug.current,
    "slugZh": slugZh.current
  }
`;

/** Structured crew credits for portfolio detail and work-internal filters. */
const PORTFOLIO_CREDITS_FIELDS = `
  crewCredits[]{
    _key,
    department,
    roleKey,
    role,
    isCustomRole,
    people[]{
      _key,
      name,
      "url": coalesce(identity->url, url),
      linkTitle,
      "identityId": identity._ref,
      "identityName": identity->name,
      "identityNameZh": identity->nameZh
    }
  }
`;

/** Public taxonomy term shape for filter dropdowns and archive heroes. */
const TAXONOMY_TERM_FIELDS = `
  _id,
  title,
  titleZh,
  "slug": slug.current,
  "slugZh": slugZh.current,
  description,
  descriptionZh,
  "parentId": parent._ref
`;

/**
 * All published portfolio entries for the Work index and client-side grid filtering.
 * Excludes isHidden. Includes taxonomy slug arrays for URL-synced filter bar.
 */
export const ALL_PORTFOLIO_QUERY = `
  *[_type == "portfolioEntry" && isHidden != true && !defined(trash.trashedAt)] | order(publishedAt desc, title asc) {
    ${PORTFOLIO_CARD_FIELDS},
    ${PORTFOLIO_FILTER_FIELDS},
    ${PORTFOLIO_CREDITS_FIELDS}
  }
`;

/**
 * Single portfolio entry by slug (English slug or explicit slugZh on Chinese routes).
 */
export const PORTFOLIO_ENTRY_QUERY = defineQuery(`
  *[_type == "portfolioEntry" && !defined(trash.trashedAt) && (
    slug.current == $slug || slugZh.current == $slug
  )][0]{
    _id,
    title,
    titleZh,
    "slug": slug.current,
    "slugZh": slugZh.current,
    ${PORTFOLIO_DISPLAY_TITLE_FIELDS},
    excerpt,
    excerptZh,
    description,
    descriptionZh,
    featuredImage,
    videos[]{
      _key,
      vimeoUrl,
      xinpianchangUrl,
      videoTitle,
      videoTitleZh,
      description,
      descriptionZh,
      thumbnail,
      previewCleanVimeoUrl,
      previewStartSeconds,
      previewEndSeconds
    },
    publishedAt,
    isHidden,
    keyVisuals[]{
      ...,
      asset->{
        _id,
        _type,
        url,
        title,
        altText,
        description,
        creditLine,
        metadata { dimensions { width, height, aspectRatio } }
      }
    },
    videoFormats[]->{
      title,
      titleZh,
      "slug": slug.current,
      "slugZh": slugZh.current
    },
    industries[]->{
      _id,
      title,
      titleZh,
      "slug": slug.current,
      "slugZh": slugZh.current,
      "parentId": parent._ref,
      parent->{ title, titleZh }
    },
    markets[]->{
      title,
      titleZh,
      "slug": slug.current,
      "slugZh": slugZh.current
    },
    ${PORTFOLIO_CREDITS_FIELDS},
    seo{
      metaDescription,
      metaDescriptionZh,
      metaTitle,
      metaTitleZh,
      ogImage
    },
    "relatedArticle": *[
      _type == "blogPost" &&
      relatedCase._ref == ^._id &&
      !defined(trash.trashedAt) &&
      noIndex != true
    ] | order(publishedAt desc)[0]{
      title,
      titleZh,
      "slug": slug.current,
      "slugZh": slugZh.current
    }
  }
`)

/**
 * All portfolio slugs for generateStaticParams (each entry × 2 locales).
 */
export const PORTFOLIO_SLUGS_QUERY = `
  *[_type == "portfolioEntry" && !defined(trash.trashedAt)] | order(title asc) {
    "slug": slug.current,
    "slugZh": slugZh.current
  }
`;

/**
 * Enriched library rows for the internal work tool — skim meta + detail pane.
 * Includes hidden entries; resolves names (not just slugs) for filters/display.
 */
/** Shared projection for work-internal list + detail. */
const INTERNAL_LIBRARY_ENTRY_FIELDS = `
  _id,
  title,
  titleZh,
  ${PORTFOLIO_DISPLAY_TITLE_FIELDS},
  "slug": slug.current,
  "slugZh": slugZh.current,
  featuredImage,
  isHidden,
  publishedAt,
  videos[]{
    _key,
    vimeoUrl,
    xinpianchangUrl,
    videoTitle,
    videoTitleZh,
    thumbnail
  },
  videoFormats[]->{
    title,
    titleZh,
    "slug": slug.current,
    "slugZh": slugZh.current
  },
  industries[]->{
    title,
    titleZh,
    "slug": slug.current,
    "slugZh": slugZh.current
  },
  markets[]->{
    title,
    titleZh,
    "slug": slug.current,
    "slugZh": slugZh.current
  },
  ${PORTFOLIO_CREDITS_FIELDS}
`;

export const INTERNAL_LIBRARY_QUERY = `
  *[_type == "portfolioEntry" && !defined(trash.trashedAt)] | order(publishedAt desc, title asc) {
    ${INTERNAL_LIBRARY_ENTRY_FIELDS}
  }
`;

/** Single library entry for `/work-internal/[slug]` (includes hidden). */
export const INTERNAL_LIBRARY_ENTRY_BY_SLUG_QUERY = `
  *[
    _type == "portfolioEntry" &&
    !defined(trash.trashedAt) &&
    (slug.current == $slug || slugZh.current == $slug)
  ][0]{
    ${INTERNAL_LIBRARY_ENTRY_FIELDS},
    keyVisuals[]{
      ...,
      asset->{
        _id,
        _type,
        url,
        title,
        altText,
        description,
        creditLine,
        metadata { dimensions { width, height, aspectRatio } }
      }
    }
  }
`;

/** Video format terms for public filter dropdowns. */
export const VIDEO_FORMATS_QUERY = `
  *[_type == "videoFormat"] | order(title asc) {
    ${TAXONOMY_TERM_FIELDS}
  }
`;

/** Industry terms for public filter dropdowns. */
export const INDUSTRIES_QUERY = `
  *[_type == "industry"] | order(title asc) {
    ${TAXONOMY_TERM_FIELDS}
  }
`;

/** Market terms for public filter dropdowns. */
export const MARKETS_QUERY = `
  *[_type == "market"] | order(title asc) {
    ${TAXONOMY_TERM_FIELDS}
  }
`;

/**
 * Resolve a video format term by English or Chinese slug.
 * Used before PORTFOLIO_BY_VIDEO_FORMAT_QUERY on archive pages.
 */
export const VIDEO_FORMAT_BY_SLUG_QUERY = `
  *[_type == "videoFormat" && (
    slug.current == $slug || slugZh.current == $slug
  )][0]{
    ${TAXONOMY_TERM_FIELDS}
  }
`;

/**
 * Resolve an industry term by English or Chinese slug.
 */
export const INDUSTRY_BY_SLUG_QUERY = `
  *[_type == "industry" && (
    slug.current == $slug || slugZh.current == $slug
  )][0]{
    ${TAXONOMY_TERM_FIELDS}
  }
`;

/**
 * Resolve a market term by English or Chinese slug.
 */
export const MARKET_BY_SLUG_QUERY = `
  *[_type == "market" && (
    slug.current == $slug || slugZh.current == $slug
  )][0]{
    ${TAXONOMY_TERM_FIELDS}
  }
`;

/**
 * Portfolio entries linked to a video format term — filter by resolved term _id.
 */
export const PORTFOLIO_BY_VIDEO_FORMAT_QUERY = `
  *[_type == "portfolioEntry" && isHidden != true && !defined(trash.trashedAt) && references($termId)] | order(publishedAt desc, title asc) {
    ${PORTFOLIO_CARD_FIELDS},
    ${PORTFOLIO_FILTER_FIELDS}
  }
`;

/**
 * Portfolio entries linked to an industry term — filter by resolved term _id.
 */
export const PORTFOLIO_BY_INDUSTRY_QUERY = `
  *[_type == "portfolioEntry" && isHidden != true && !defined(trash.trashedAt) && references($termId)] | order(publishedAt desc, title asc) {
    ${PORTFOLIO_CARD_FIELDS},
    ${PORTFOLIO_FILTER_FIELDS}
  }
`;

/**
 * Portfolio entries linked to a market term — filter by resolved term _id.
 */
export const PORTFOLIO_BY_MARKET_QUERY = `
  *[_type == "portfolioEntry" && isHidden != true && !defined(trash.trashedAt) && references($termId)] | order(publishedAt desc, title asc) {
    ${PORTFOLIO_CARD_FIELDS},
    ${PORTFOLIO_FILTER_FIELDS}
  }
`;

/**
 * Featured image from the most recently published portfolio entry in a taxonomy term.
 * Used for taxonomy archive PageHero backgrounds.
 */
export const TAXONOMY_HERO_IMAGE_QUERY = `
  *[_type == "portfolioEntry" && isHidden != true && !defined(trash.trashedAt) && references($termId)]
    | order(publishedAt desc, title asc)[0].featuredImage
`;

/** All credit identities (opaque vendor entities). */
export const ALL_CREDIT_IDENTITIES_QUERY = `
  *[_type == "creditIdentity"] | order(name asc) {
    _id,
    name
  }
`;

/**
 * Same public-entry filter as SITEMAP_INDUSTRIES_QUERY and the archive grids.
 * Terms with no visible project are omitted from the Our Industry overview.
 */
const OUR_INDUSTRY_VISIBLE_PORTFOLIO =
  '_type == "portfolioEntry" && isHidden != true && !defined(trash.trashedAt)';

/** Card fields for the four most recent films under each overview term. */
const OUR_INDUSTRY_FILM_FIELDS = `
  _id,
  "slug": slug.current,
  "slugZh": slugZh.current,
  displayTitleParts{
    brandName,
    productName,
    campaignTitle,
    brandNameZh,
    productNameZh,
    campaignTitleZh
  },
  thumbTitleOverride,
  thumbTitleOverrideZh,
  featuredImage,
  isHidden
`;

/** Shared term + four-film projection for Our Industry overview queries. */
const OUR_INDUSTRY_TERM_PROJECTION = `
  _id,
  title,
  titleZh,
  "slug": slug.current,
  "slugZh": slugZh.current,
  "films": *[${OUR_INDUSTRY_VISIBLE_PORTFOLIO} && references(^._id)]
    | order(publishedAt desc, title asc) [0...4] {
    ${OUR_INDUSTRY_FILM_FIELDS}
  }
`;

/**
 * Industries with at least one visible project, each with its four newest films.
 * One request for the whole Industries section — not one request per term.
 */
export const OUR_INDUSTRY_INDUSTRIES_QUERY = defineQuery(`
  *[_type == "industry" && count(*[${OUR_INDUSTRY_VISIBLE_PORTFOLIO} && references(^._id)]) > 0] {
    ${OUR_INDUSTRY_TERM_PROJECTION}
  }
`);

/**
 * Video formats with at least one visible project, each with its four newest films.
 */
export const OUR_INDUSTRY_VIDEO_FORMATS_QUERY = defineQuery(`
  *[_type == "videoFormat" && count(*[${OUR_INDUSTRY_VISIBLE_PORTFOLIO} && references(^._id)]) > 0] {
    ${OUR_INDUSTRY_TERM_PROJECTION}
  }
`);

/**
 * Markets with at least one visible project, each with its four newest films.
 */
export const OUR_INDUSTRY_MARKETS_QUERY = defineQuery(`
  *[_type == "market" && count(*[${OUR_INDUSTRY_VISIBLE_PORTFOLIO} && references(^._id)]) > 0] {
    ${OUR_INDUSTRY_TERM_PROJECTION}
  }
`);


