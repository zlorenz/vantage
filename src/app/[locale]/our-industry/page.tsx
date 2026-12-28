/**
 * Our Industry page — news-style header and an overview of industries, formats,
 * and markets. Each term links to its archive page, which holds the full grid.
 *
 * Films are the four most recent visible projects for that term, fetched in
 * one query per taxonomy type so the overview stays a server-rendered index.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader } from '@/components/ui/PageHeader';
import { PortableTextContent } from '@/components/ui/PortableTextContent';
import { SectionWrapper } from '@/components/ui/SectionWrapper';
import { PortfolioCard, type PortfolioCardEntry } from '@/components/portfolio/PortfolioCard';
import { Link } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { decodeHtmlEntities } from '@/lib/decode-html-entities';
import { pickLocaleFieldWithPhrases } from '@/lib/locale-field';
import { pageTitle, seoDescription, resolveMetadataImage, buildPageMetadata, seoMetaTitle } from '@/lib/metadata';
import { getPhraseRecord } from '@/lib/phrase-book';
import { buildBreadcrumbs, homeBreadcrumb, staticPageUrl } from '@/lib/structured-data';
import { JsonLd } from '@/components/seo/JsonLd';
import { sanityFetch } from '@/sanity/lib/live';
import { sanityClient } from '@/lib/sanity';
import { OUR_INDUSTRY_PAGE_QUERY } from '@/sanity/queries/pages';
import {
  OUR_INDUSTRY_INDUSTRIES_QUERY,
  OUR_INDUSTRY_MARKETS_QUERY,
  OUR_INDUSTRY_VIDEO_FORMATS_QUERY,
} from '@/sanity/queries/portfolio';
import type { OUR_INDUSTRY_PAGE_QUERY_RESULT } from '@/sanity/sanity.types';

type Props = {
  params: Promise<{ locale: string }>;
};

type TaxonomyKind = 'industry' | 'videoFormat' | 'market';

type OurIndustryTerm = {
  _id: string;
  title: string;
  titleZh?: string | null;
  slug: string;
  slugZh?: string | null;
  films?: PortfolioCardEntry[] | null;
};

/** Preferred slug order; any other term with visible work follows this list. */
const INDUSTRY_ORDER = [
  'tech',
  'electronics',
  'ai-robotics',
  'drones',
  'fmcg',
  'finance',
  'automotive',
  'hospitality',
  'beauty-cosmetics',
  'fashion',
] as const;

const FORMAT_ORDER = [
  'commercial-spot',
  'product-video',
  'brand-film',
  'branded-documentary',
  'key-visuals',
] as const;

const MARKET_ORDER = ['china', 'vietnam', 'usa', 'taiwan', 'singapore'] as const;

const ARCHIVE_PATHNAME = {
  industry: '/industry/[slug]',
  videoFormat: '/video-format/[slug]',
  market: '/market/[slug]',
} as const;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const typedLocale = locale as Locale;
  const { data } = await sanityFetch({ query: OUR_INDUSTRY_PAGE_QUERY, stega: false });
  const page = data as OUR_INDUSTRY_PAGE_QUERY_RESULT;
  if (!page) return { title: 'Not Found' };

  const title = typedLocale === 'zh' && page.titleZh ? page.titleZh : page.title;
  const metaTitle = seoMetaTitle(page.seo ?? undefined, typedLocale) ?? pageTitle(title ?? '');

  return buildPageMetadata({
    locale: typedLocale,
    enPath: '/our-industry',
    // PLACEHOLDER — no real Chinese slug yet; matches the placeholder zh
    // pathname registered in src/i18n/routing.ts.
    zhPath: `/zh/${page.slugZh || 'our-industry'}`,
    title: metaTitle,
    description: seoDescription(page.seo ?? undefined, typedLocale),
    image: resolveMetadataImage(page.seo ?? undefined, page.featuredImage ?? undefined),
    type: 'website',
    robots: page.noIndex ? { index: false, follow: false } : undefined,
  });
}

/** Keep the listed slug order, then any remaining terms by English title. */
function sortTerms(terms: OurIndustryTerm[], preferred: readonly string[]): OurIndustryTerm[] {
  const rank = new Map(preferred.map((slug, index) => [slug, index]));
  return [...terms].sort((a, b) => {
    const aRank = rank.get(a.slug) ?? preferred.length;
    const bRank = rank.get(b.slug) ?? preferred.length;
    if (aRank !== bRank) return aRank - bRank;
    return a.title.localeCompare(b.title);
  });
}

function termLine(
  t: Awaited<ReturnType<typeof getTranslations>>,
  kind: TaxonomyKind,
  slug: string,
): string | null {
  const key = `terms.${kind}.${slug}`;
  if (!t.has(key)) return null;
  const line = t(key).trim();
  return line || null;
}

/** One taxonomy overview: heading, then each term with copy and up to four films. */
function TermOverviewSection({
  id,
  headingLabel,
  terms,
  kind,
  locale,
  phrases,
  t,
  isFirst = false,
}: {
  id: string;
  headingLabel: string;
  terms: OurIndustryTerm[];
  kind: TaxonomyKind;
  locale: Locale;
  phrases: Record<string, string>;
  t: Awaited<ReturnType<typeof getTranslations>>;
  /** First section sits under the header rule, so it has no extra hairline. */
  isFirst?: boolean;
}) {
  if (!terms.length) return null;

  const pathname = ARCHIVE_PATHNAME[kind];

  return (
    <SectionWrapper
      borderTop={!isFirst}
      className={isFirst ? '!pt-16 max-[575.98px]:!pt-10' : undefined}
      fullBleed={true}
    >
      <div className="container-fluid mx-auto max-w-[1400px] px-3 md:px-4">
        <h2
          id={id}
          className="mb-8 scroll-mt-[calc(var(--vp-header-height,5rem)+1rem)] font-vp-heading text-[clamp(1.75rem,2.5vw,2.25rem)] font-bold uppercase leading-tight tracking-vp-heading sm:mb-12"
        >
          {headingLabel}
        </h2>
        <div className="flex flex-col gap-12 sm:gap-20">
          {terms.map((term) => {
            const slug = locale === 'zh' ? term.slugZh || term.slug : term.slug;
            const label = decodeHtmlEntities(
              pickLocaleFieldWithPhrases(locale, term.title, term.titleZh, phrases),
            );
            const line = termLine(t, kind, term.slug);
            const films = (term.films ?? []).filter(
              (film) => film.featuredImage && (film.slug || film.slugZh),
            );

            return (
              <article key={term._id}>
                <h3 className="mb-2 font-vp-heading text-lg font-bold uppercase leading-tight tracking-vp-heading sm:text-xl">
                  <Link
                    href={{ pathname, params: { slug } }}
                    className="text-vp-text no-underline transition-colors duration-vp-default hover:text-vp-link"
                  >
                    {label}
                  </Link>
                </h3>
                {line ? (
                  <p className="mb-4 max-w-[700px] font-light leading-relaxed text-vp-text-muted">
                    {line}
                  </p>
                ) : (
                  <div className="mb-4" />
                )}
                {films.length ? (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                    {films.map((film, index) => (
                      <PortfolioCard
                        key={film._id}
                        entry={film}
                        locale={locale}
                        revealIndex={index}
                        phrases={phrases}
                        headingLevel="h4"
                      />
                    ))}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </SectionWrapper>
  );
}

export default async function OurIndustryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const typedLocale = locale as Locale;

  const [pageResult, industries, videoFormats, markets, phrases] = await Promise.all([
    sanityFetch({ query: OUR_INDUSTRY_PAGE_QUERY }),
    sanityClient.fetch<OurIndustryTerm[]>(OUR_INDUSTRY_INDUSTRIES_QUERY),
    sanityClient.fetch<OurIndustryTerm[]>(OUR_INDUSTRY_VIDEO_FORMATS_QUERY),
    sanityClient.fetch<OurIndustryTerm[]>(OUR_INDUSTRY_MARKETS_QUERY),
    getPhraseRecord(),
  ]);
  const page = pageResult.data as OUR_INDUSTRY_PAGE_QUERY_RESULT;

  if (!page) notFound();

  const bodyBlocks = typedLocale === 'zh' && page.bodyZh?.length ? page.bodyZh : page.body;
  const headerIntro = pickLocaleFieldWithPhrases(
    typedLocale,
    page.excerpt,
    page.excerptZh,
    phrases,
  );
  const hasBody = Boolean(bodyBlocks?.length);

  const pageTitleLabel = pickLocaleFieldWithPhrases(typedLocale, page.title, page.titleZh, phrases);
  const pageUrl = staticPageUrl(typedLocale, '/our-industry', '/zh/our-industry');
  const t = await getTranslations('OurIndustry');

  return (
    <>
      <JsonLd
        data={buildBreadcrumbs([
          homeBreadcrumb(typedLocale),
          { name: pageTitleLabel, url: pageUrl },
        ])}
      />
      <SectionWrapper
        className="vp-news-page !pt-[var(--vp-section-y-header-condensed)] !pb-0"
        fullBleed={true}
      >
        <PageHeader
          eyebrow={t('eyebrow')}
          title={pageTitleLabel}
          intro={headerIntro}
        />
      </SectionWrapper>

      {hasBody ? (
        <SectionWrapper
          className="!pt-16 max-[575.98px]:!pt-10"
          fullBleed={true}
        >
          <div className="container-fluid mx-auto max-w-[900px] px-3 md:px-4">
            <PortableTextContent
              blocks={bodyBlocks}
              demoteH1
              pageHeadingScale
              className="[&>:first-child]:mt-0"
            />
          </div>
        </SectionWrapper>
      ) : null}

      <TermOverviewSection
        id="industries"
        headingLabel={t('industriesHeading')}
        terms={sortTerms(industries, INDUSTRY_ORDER)}
        kind="industry"
        locale={typedLocale}
        phrases={phrases}
        t={t}
        isFirst={!hasBody}
      />
      <TermOverviewSection
        id="formats"
        headingLabel={t('videoFormatsHeading')}
        terms={sortTerms(videoFormats, FORMAT_ORDER)}
        kind="videoFormat"
        locale={typedLocale}
        phrases={phrases}
        t={t}
      />
      <TermOverviewSection
        id="markets"
        headingLabel={t('marketsHeading')}
        terms={sortTerms(markets, MARKET_ORDER)}
        kind="market"
        locale={typedLocale}
        phrases={phrases}
        t={t}
      />
    </>
  );
}
