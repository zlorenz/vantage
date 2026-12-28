/**
 * Work index page — Full Portfolio Index carousel (page IS the carousel).
 */

import {Suspense} from 'react';
import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {PortfolioIndexCarousel} from '@/components/portfolio/PortfolioIndexCarousel';
import {
  appendFeaturedPortfolioIndexSlides,
  preparePortfolioIndexSlides,
  type FeaturedCarouselRef,
} from '@/components/portfolio/prepare-portfolio-index-slides';
import {HOME_CAROUSEL_QUERY} from '@/sanity/queries/home-carousel';
import {routing, type Locale} from '@/i18n/routing';
import {
  workPageTitle,
  resolveMetadataImage,
  buildPageMetadata,
  seoDescription,
  seoMetaTitle,
} from '@/lib/metadata';
import {getPhraseRecord} from '@/lib/phrase-book';
import {
  buildBreadcrumbs,
  buildCollectionPage,
  buildOrganization,
  homeBreadcrumb,
  loadOrganizationSchemaInput,
  workBreadcrumb,
} from '@/lib/structured-data';
import {JsonLd} from '@/components/seo/JsonLd';
import {sanityFetch} from '@/sanity/lib/live';
import {WORK_PAGE_META_QUERY} from '@/sanity/queries/pages';
import {
  ALL_PORTFOLIO_QUERY,
  INDUSTRIES_QUERY,
  MARKETS_QUERY,
  VIDEO_FORMATS_QUERY,
} from '@/sanity/queries/portfolio';
import type {WORK_PAGE_META_QUERY_RESULT} from '@/sanity/sanity.types';
import type {PortfolioGridEntry, TaxonomyTerm} from '@/types/sanity';

type HomeCarouselPage = {
  carouselSlides?: Array<{
    slug?: string | null;
    slugZh?: string | null;
  }> | null;
};

function featuredCarouselRefsFromPage(
  page: HomeCarouselPage | null,
  locale: Locale,
): FeaturedCarouselRef[] {
  const refs: FeaturedCarouselRef[] = [];
  for (const entry of page?.carouselSlides ?? []) {
    const slug = entry?.slug;
    if (!slug) continue;
    refs.push({
      slug,
      hrefSlug: locale === 'zh' ? entry.slugZh || slug : slug,
    });
  }
  return refs;
}

type Props = {
  params: Promise<{locale: string}>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const typedLocale = locale as Locale;
  const {data} = await sanityFetch({query: WORK_PAGE_META_QUERY, stega: false});
  const workPageDoc = data as WORK_PAGE_META_QUERY_RESULT;

  return buildPageMetadata({
    locale: typedLocale,
    enPath: '/work',
    zhPath: '/zh/工作',
    title:
      seoMetaTitle(workPageDoc?.seo ?? undefined, typedLocale) ??
      workPageTitle(typedLocale),
    description: seoDescription(workPageDoc?.seo ?? undefined, typedLocale),
    image: resolveMetadataImage(
      workPageDoc?.seo ?? undefined,
      workPageDoc?.featuredImage ?? undefined,
    ),
    type: 'website',
    robots: workPageDoc?.noIndex ? {index: false, follow: false} : undefined,
  });
}

export default async function WorkPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  const typedLocale = locale as Locale;
  const t = await getTranslations('Work');

  const [
    workMetaResult,
    entriesResult,
    homeCarouselResult,
    videoFormatsResult,
    industriesResult,
    marketsResult,
    phrases,
    organization,
  ] = await Promise.all([
    sanityFetch({query: WORK_PAGE_META_QUERY, stega: false}),
    sanityFetch({query: ALL_PORTFOLIO_QUERY, stega: false}),
    // Same GROQ as homepage carousel — light refs only (not loadFeaturedWorkSlides:
    // that rebuilds FeaturedWorkSlide + re-fetches phrases we already have).
    sanityFetch({query: HOME_CAROUSEL_QUERY, stega: false}),
    sanityFetch({query: VIDEO_FORMATS_QUERY, stega: false}),
    sanityFetch({query: INDUSTRIES_QUERY, stega: false}),
    sanityFetch({query: MARKETS_QUERY, stega: false}),
    getPhraseRecord(),
    loadOrganizationSchemaInput(typedLocale),
  ]);
  const workPageMeta = workMetaResult.data as WORK_PAGE_META_QUERY_RESULT;
  const entries = entriesResult.data as PortfolioGridEntry[];
  const videoFormats = videoFormatsResult.data as TaxonomyTerm[];
  const industries = industriesResult.data as TaxonomyTerm[];
  const markets = marketsResult.data as TaxonomyTerm[];
  const librarySlides = preparePortfolioIndexSlides(
    entries,
    typedLocale,
    phrases,
  );
  const featuredRefs = featuredCarouselRefsFromPage(
    homeCarouselResult.data as HomeCarouselPage | null,
    typedLocale,
  );
  const slides = appendFeaturedPortfolioIndexSlides(
    librarySlides,
    entries,
    featuredRefs,
    typedLocale,
    phrases,
  );

  // Same words the CollectionPage name used when the heading still carried outline markup.
  const collectionName =
    typedLocale === 'zh' ? '我们的 视频作品集' : 'Our Work';

  const workUrl = workBreadcrumb(typedLocale).url;

  return (
    <>
      <JsonLd data={buildOrganization(organization)} />
      <JsonLd
        data={buildCollectionPage({
          name: collectionName,
          description: seoDescription(
            workPageMeta?.seo ?? undefined,
            typedLocale,
          ),
          image: workPageMeta?.featuredImage ?? undefined,
          url: workUrl,
          locale: typedLocale,
        })}
      />
      <JsonLd
        data={buildBreadcrumbs([
          homeBreadcrumb(typedLocale),
          workBreadcrumb(typedLocale),
        ])}
      />
      <div className="vp-work-index">
        {/* One document heading. Card titles stay h2; sr-only keeps the carousel layout unchanged. */}
        <h1 className="sr-only">{t('pageHeading')}</h1>
        <Suspense
          fallback={<div className="vp-portfolio-index" aria-busy="true" />}
        >
          <PortfolioIndexCarousel
            slides={slides}
            locale={typedLocale}
            phrases={phrases}
            videoFormats={videoFormats}
            industries={industries}
            markets={markets}
          />
        </Suspense>
      </div>
    </>
  );
}
