/**
 * next-intl routing configuration for Vantage Pictures.
 *
 * English (default): no URL prefix — /about/, /work/, etc.
 * Chinese: translated path segments under /zh/ per site-architecture.md.
 */

import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'zh'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  // English is the canonical default at /. Users switch to Chinese explicitly
  // via the language switcher — do not redirect based on Accept-Language.
  localeDetection: false,
  // next-intl's proxy writes a Link header of hreflang alternates. On Chinese
  // routes with a translated prefix and a [slug] (e.g. /zh/案例/...), it
  // compares the percent-encoded URL with the Chinese template, fails to
  // match, and outputs the raw templates (/portfolio/[slug], /zh/案例/[slug]).
  // Crawlers follow those URLs and Next.js returns 500. Correct hreflang tags
  // already come from buildPageMetadata in src/lib/metadata.ts, so the header
  // is redundant.
  alternateLinks: false,
  pathnames: {
    '/': '/',
    '/work': {
      en: '/work',
      zh: '/工作',
    },
    // Filesystem paths — app.vantage.pictures rewrites / and /:slug here.
    '/work-internal': {
      en: '/work-internal',
      zh: '/work-internal',
    },
    '/work-internal/[slug]': {
      en: '/work-internal/[slug]',
      zh: '/work-internal/[slug]',
    },
    '/showreels': {
      en: '/showreels',
      zh: '/showreels',
    },
    '/showreel/login': {
      en: '/showreel/login',
      zh: '/showreel/login',
    },
    '/showreel/[id]': {
      en: '/showreel/[id]',
      zh: '/showreel/[id]',
    },
    '/showreel/[id]/edit': {
      en: '/showreel/[id]/edit',
      zh: '/showreel/[id]/edit',
    },
    '/portfolio/[slug]': {
      en: '/portfolio/[slug]',
      zh: '/案例/[slug]',
    },
    '/video-format/[slug]': {
      en: '/video-format/[slug]',
      zh: '/视频格式/[slug]',
    },
    '/industry/[slug]': {
      en: '/industry/[slug]',
      zh: '/产业/[slug]',
    },
    '/market/[slug]': {
      en: '/market/[slug]',
      zh: '/市场/[slug]',
    },
    '/search': {
      en: '/search',
      zh: '/search',
    },
    '/about': {
      en: '/about',
      zh: '/关于',
    },
    '/news': {
      en: '/news',
      zh: '/新闻',
    },
    '/contact': {
      en: '/contact',
      zh: '/联系',
    },
    '/vietnam-production-service': {
      en: '/vietnam-production-service',
      zh: '/越南生产服务',
    },
    // PLACEHOLDER — no real Chinese translation for this route yet. Using the
    // English slug under /zh/ so the route resolves; replace with a proper
    // translated path once "Our Industry" content is finalized.
    '/our-industry': {
      en: '/our-industry',
      zh: '/our-industry',
    },
    // PLACEHOLDER — no real Chinese translation for this route yet. Using the
    // English slug under /zh/ so the route resolves; replace with a proper
    // translated path once "Our Company" content is finalized.
    '/our-company': {
      en: '/our-company',
      zh: '/our-company',
    },
    // PLACEHOLDER — no real Chinese translation for this route yet. Using the
    // English slug under /zh/ so the route resolves; replace with a proper
    // translated path once "Awards" content is finalized.
    '/awards': {
      en: '/awards',
      zh: '/awards',
    },
    '/video-campaign-brief': {
      en: '/video-campaign-brief',
      zh: '/视频活动简介',
    },
    '/category/[slug]': {
      en: '/category/[slug]',
      zh: '/类别/[slug]',
    },
    '/[slug]': {
      en: '/[slug]',
      zh: '/[slug]',
    },
  },
});

export type Locale = (typeof routing.locales)[number];
