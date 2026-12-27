/**
 * Video format taxonomy archive — filtered portfolio grid with pre-selected format.
 */

import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PageHero } from '@/components/ui/PageHero';
import { SectionWrapper } from '@/components/ui/SectionWrapper';
import { PortfolioGrid } from '@/components/portfolio/PortfolioGrid';
import { routing, type Locale } from '@/i18n/routing';
import { permanentRedirect } from '@/i18n/navigation';
import { decodeHtmlEntities } from '@/lib/decode-html-entities';
import { pickLocaleFieldWithPhrases } from '@/lib/locale-field';
import { taxonomyArchiveDocumentTitle, taxonomyArchiveMetaDescription, buildPageMetadata, resolveMetadataImage } from '@/lib/metadata';
import { decodePathSlug, expandSlugParam, canonicalSlugForLocale } from '@/lib/path-slug';
import { sanityClient } from '@/lib/sanity';
import { getPhraseRecord } from '@/lib/phrase-book';
import {
  buildBreadcrumbs,
  buildCollectionPage,
  buildOrganization,
  homeBreadcrumb,
  loadOrganizationSchemaInput,
  videoFormatPageUrl,
  workBreadcrumb,
} from '@/lib/structured-data';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  INDUSTRIES_QUERY,
  MARKETS_QUERY,
  PORTFOLIO_BY_VIDEO_FORMAT_QUERY,
  TAXONOMY_HERO_IMAGE_QUERY,
  VIDEO_FORMAT_BY_SLUG_QUERY,
  VIDEO_FORMATS_QUERY,
} from '@/sanity/queries/portfolio';
import { SITE_SETTINGS_QUERY } from '@/sanity/queries/global';
import type { PortfolioGridEntry, SanityImage, SiteSettings, TaxonomyTerm } from '@/types/sanity';

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateStaticParams() {
  const terms = await sanityClient.fetch<TaxonomyTerm[]>(VIDEO_FORMATS_QUERY);

  return routing.locales.flatMap((locale) =>
    terms.flatMap((term) => {
      const base = locale === 'zh' ? term.slugZh || term.slug : term.slug;
      return expandSlugParam(base).map((slug) => ({ locale, slug }));
    }),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug: rawSlug } = await params;
  const slug = decodePathSlug(rawSlug);
  const term = await sanityClient.fetch<TaxonomyTerm | null>(
    VIDEO_FORMAT_BY_SLUG_QUERY,
    { slug },
  );

  if (!term) return { title: 'Not Found' };

  const title = decodeHtmlEntities(
    locale === 'zh' && term.titleZh ? term.titleZh : term.title,
  );

  // Same visibility filter as the archive grid — empty terms stay crawlable
  // via follow, but should not be indexed.
  const [entries, siteSettings] = await Promise.all([
    sanityClient.fetch<PortfolioGridEntry[]>(PORTFOLIO_BY_VIDEO_FORMAT_QUERY, {
      termId: term._id,
    }),
    sanityClient.fetch<SiteSettings | null>(SITE_SETTINGS_QUERY),
  ]);

  return buildPageMetadata({
    locale: locale as Locale,
    enPath: `/video-format/${term.slug}`,
    zhPath: `/zh/视频格式/${term.slugZh || term.slug}`,
    title: taxonomyArchiveDocumentTitle('videoFormat', term.slug, title, locale as Locale),
    description: taxonomyArchiveMetaDescription(term, locale as Locale),
    // Default share image first; first archive item if Sanity has no default.
    image: resolveMetadataImage(
      undefined,
      siteSettings?.defaultOgImage,
      entries[0]?.featuredImage,
    ),
    type: 'website',
    robots: entries.length === 0 ? { index: false, follow: true } : undefined,
  });
}

export default async function VideoFormatArchivePage({ params }: Props) {
  const { locale, slug: rawSlug } = await params;
  setRequestLocale(locale);
  const slug = decodePathSlug(rawSlug);

  const typedLocale = locale as Locale;

  const term = await sanityClient.fetch<TaxonomyTerm | null>(
    VIDEO_FORMAT_BY_SLUG_QUERY,
    { slug },
  );

  if (!term) {
    notFound();
  }

  const canonicalSlug = canonicalSlugForLocale(
    typedLocale,
    slug,
    term.slug,
    term.slugZh,
  );
  if (canonicalSlug) {
    permanentRedirect({
      href: {
        pathname: '/video-format/[slug]',
        params: { slug: canonicalSlug },
      },
      locale: typedLocale,
    });
  }

  const [entries, videoFormats, industries, markets, heroImage, phrases, organization] =
    await Promise.all([
      sanityClient.fetch<PortfolioGridEntry[]>(PORTFOLIO_BY_VIDEO_FORMAT_QUERY, {
        termId: term._id,
      }),
      sanityClient.fetch<TaxonomyTerm[]>(VIDEO_FORMATS_QUERY),
      sanityClient.fetch<TaxonomyTerm[]>(INDUSTRIES_QUERY),
      sanityClient.fetch<TaxonomyTerm[]>(MARKETS_QUERY),
      sanityClient.fetch<SanityImage | null>(TAXONOMY_HERO_IMAGE_QUERY, {
        termId: term._id,
      }),
      getPhraseRecord(),
      loadOrganizationSchemaInput(typedLocale),
    ]);

  const heroTitle = decodeHtmlEntities(
    pickLocaleFieldWithPhrases(typedLocale, term.title, term.titleZh, phrases),
  );

  const intro = pickLocaleFieldWithPhrases(
    typedLocale,
    term.description,
    term.descriptionZh,
    phrases,
  );

  const activeSlug =
    typedLocale === 'zh' ? term.slugZh || term.slug : term.slug;

  const pageUrl = videoFormatPageUrl(typedLocale, term.slug, term.slugZh);

  return (
    <>
      <JsonLd data={buildOrganization(organization)} />
      <JsonLd
        data={buildCollectionPage({
          name: heroTitle,
          description: taxonomyArchiveMetaDescription(term, typedLocale),
          image: heroImage ?? undefined,
          url: pageUrl,
          locale: typedLocale,
        })}
      />
      <JsonLd
        data={buildBreadcrumbs([
          homeBreadcrumb(typedLocale),
          workBreadcrumb(typedLocale),
          {
            name: heroTitle,
            url: pageUrl,
          },
        ])}
      />
      <PageHero title={heroTitle} backgroundImage={heroImage ?? undefined} />
      <SectionWrapper className="vp-portfolio-taxonomy" fullBleed={true}>
        <div className="container-fluid px-3 md:px-4">
          {intro ? (
            <div className="vp-work-intro container mx-auto mb-8 text-center font-light text-vp-text-muted min-[1400px]:max-w-[1320px]">
              <p>{intro}</p>
            </div>
          ) : null}
          <Suspense fallback={<div className="vp-load-spinner" />}>
            <PortfolioGrid
              locale={typedLocale}
              entries={entries}
              videoFormats={videoFormats}
              industries={industries}
              markets={markets}
              phrases={phrases}
              presetFilters={{ format: activeSlug }}
            />
          </Suspense>
        </div>
      </SectionWrapper>
    </>
  );
}
