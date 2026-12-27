/**
 * GROQ queries for sitemap generation — slug + lastmod date.
 */

import {defineQuery} from 'groq'

export const SITEMAP_PORTFOLIO_QUERY = `
  *[_type == "portfolioEntry" && isHidden != true && !defined(trash.trashedAt)] | order(publishedAt desc) {
    "slug": slug.current,
    "slugZh": slugZh.current,
    publishedAt
  }
`;

export const SITEMAP_BLOG_POSTS_QUERY = `
  *[_type == "blogPost" && noIndex != true && !defined(trash.trashedAt)] | order(_updatedAt desc) {
    "slug": slug.current,
    "slugZh": slugZh.current,
    "_updatedAt": _updatedAt
  }
`;

/** Allowlisted static pages — contact / work-internal excluded by design. */
export const SITEMAP_PAGES_QUERY = defineQuery(`
  *[_type == "page"
    && slug.current in ["home", "work", "about", "news",
        "vietnam-production-service",
        "video-campaign-brief",
        "our-industry",
        "our-company",
        "awards"]
    && noIndex != true
    && !defined(trash.trashedAt)] {
    "slug": slug.current,
    "slugZh": slugZh.current,
    "_updatedAt": _updatedAt
  }
`)

/** Same public-entry filter as PORTFOLIO_BY_* archive queries. */
const SITEMAP_VISIBLE_PORTFOLIO =
  '_type == "portfolioEntry" && isHidden != true && !defined(trash.trashedAt)';

export const SITEMAP_VIDEO_FORMATS_QUERY = `
  *[_type == "videoFormat" && count(*[${SITEMAP_VISIBLE_PORTFOLIO} && references(^._id)]) > 0] | order(title asc) {
    "slug": slug.current,
    "slugZh": slugZh.current
  }
`;

export const SITEMAP_INDUSTRIES_QUERY = `
  *[_type == "industry" && count(*[${SITEMAP_VISIBLE_PORTFOLIO} && references(^._id)]) > 0] | order(title asc) {
    "slug": slug.current,
    "slugZh": slugZh.current
  }
`;

export const SITEMAP_MARKETS_QUERY = `
  *[_type == "market" && count(*[${SITEMAP_VISIBLE_PORTFOLIO} && references(^._id)]) > 0] | order(title asc) {
    "slug": slug.current,
    "slugZh": slugZh.current
  }
`;
