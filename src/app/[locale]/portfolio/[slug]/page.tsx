/**
 * Single portfolio entry page — case header, video, credits.
 * Multi-video slides and single-video Info show locale descriptions;
 * excerpt stays in Sanity for reuse later.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { InlineArrowLink } from '@/components/ui/InlineArrowLink';
import { SectionWrapper } from '@/components/ui/SectionWrapper';
import { PortfolioCaseHeader } from '@/components/portfolio/PortfolioCaseHeader';
import { PortfolioCaseRail } from '@/components/portfolio/PortfolioCaseRail';
import { KeyVisualsGallery } from '@/components/portfolio/KeyVisualsGallery';
import { PortfolioCredits } from '@/components/portfolio/PortfolioCredits';
import { PortfolioCaseMedia } from '@/components/portfolio/PortfolioCaseMedia';
import { PortfolioProjectNav } from '@/components/portfolio/PortfolioProjectNav';
import { buildPortfolioCaseSlides } from '@/components/portfolio/prepare-portfolio-case-slides';
import { routing, type Locale } from '@/i18n/routing';
import { resolveEntryDocumentTitle } from '@/lib/display-titles';
import { pickLocaleFieldWithPhrases } from '@/lib/locale-field';
import { getPhraseMap, getPhraseRecord } from '@/lib/phrase-book';
import { portfolioEntryMetadata } from '@/lib/metadata';
import { loadPortfolioEntry } from '@/lib/portfolio-entry';
import { decodePathSlug, expandSlugParam, canonicalSlugForLocale } from '@/lib/path-slug';
import { sanityClient } from '@/lib/sanity';
import {
  resolveMainPortfolioVideo,
} from '@portfolio-videos';
import {
  buildBreadcrumbs,
  buildOrganization,
  buildVideoObject,
  homeBreadcrumb,
  loadOrganizationSchemaInput,
  portfolioPageUrl,
  workBreadcrumb,
} from '@/lib/structured-data';
import { JsonLd } from '@/components/seo/JsonLd';
import { permanentRedirect } from '@/i18n/navigation';
import { SITE_SETTINGS_QUERY } from '@/sanity/queries/global';
import { sanityFetch } from '@/sanity/lib/live';
import {
  PORTFOLIO_ENTRY_QUERY,
  PORTFOLIO_SLUGS_QUERY,
} from '@/sanity/queries/portfolio';
import type { PORTFOLIO_ENTRY_QUERY_RESULT } from '@/sanity/sanity.types';
import type { PortfolioEntry, PortfolioSlug, SiteSettings } from '@/types/sanity';

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await sanityClient.fetch<PortfolioSlug[]>(PORTFOLIO_SLUGS_QUERY);

  return routing.locales.flatMap((locale) =>
    slugs.flatMap((entry) => {
      const base = locale === 'zh' ? entry.slugZh || entry.slug : entry.slug;
      return expandSlugParam(base).map((slug) => ({ locale, slug }));
    }),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug: rawSlug } = await params;
  const slug = decodePathSlug(rawSlug);
  const [entryResult, siteSettings, phrases] = await Promise.all([
    sanityFetch({query: PORTFOLIO_ENTRY_QUERY, params: {slug}, stega: false}),
    sanityClient.fetch<SiteSettings | null>(SITE_SETTINGS_QUERY),
    getPhraseRecord(),
  ]);
  const entry = entryResult.data as PortfolioEntry | null;

  if (!entry) {
    return { title: 'Not Found' };
  }

  return portfolioEntryMetadata(
    entry,
    locale as Locale,
    siteSettings?.defaultOgImage,
    phrases,
  );
}

export default async function PortfolioEntryPage({ params }: Props) {
  const { locale, slug: rawSlug } = await params;
  setRequestLocale(locale);
  const slug = decodePathSlug(rawSlug);

  const typedLocale = locale as Locale;
  const [entryResult, phrases, phraseRecord, organization, t] = await Promise.all([
    loadPortfolioEntry(rawSlug),
    getPhraseMap(),
    getPhraseRecord(),
    loadOrganizationSchemaInput(typedLocale),
    getTranslations('Portfolio'),
  ]);
  const entry = entryResult.data as PortfolioEntry | null;

  if (!entry) {
    notFound();
  }

  const canonicalSlug = canonicalSlugForLocale(
    typedLocale,
    slug,
    entry.slug,
    entry.slugZh,
  );
  if (canonicalSlug) {
    permanentRedirect({
      href: {
        pathname: '/portfolio/[slug]',
        params: { slug: canonicalSlug },
      },
      locale: typedLocale,
    });
  }

  const description = pickLocaleFieldWithPhrases(
    typedLocale,
    entry.description,
    entry.descriptionZh,
    phraseRecord,
  );

  // VideoObject JSON-LD only. Same-language excerpt, then that language's
  // meta description, when description is empty.
  const localeDescription =
    typedLocale === 'zh' ? entry.descriptionZh : entry.description;
  const videoDescription =
    (localeDescription ? description : undefined) ||
    (typedLocale === 'zh' ? entry.excerptZh : entry.excerpt) ||
    (typedLocale === 'zh'
      ? entry.seo?.metaDescriptionZh
      : entry.seo?.metaDescription) ||
    undefined;

  // Live-compile for BreadcrumbList + VideoObject JSON-LD (same dedup path as <title>).
  const title = resolveEntryDocumentTitle(entry, typedLocale, phrases);

  const breadcrumbItems = [
    homeBreadcrumb(typedLocale),
    workBreadcrumb(typedLocale),
    {
      name: title,
      url: portfolioPageUrl(typedLocale, entry.slug, entry.slugZh),
    },
  ];

  const caseCarouselSlides = await buildPortfolioCaseSlides({
    locale: typedLocale,
    phrases: phraseRecord,
    portfolioEntryRef: entry._id,
    featuredImage: entry.featuredImage,
    description: entry.description,
    descriptionZh: entry.descriptionZh,
    videos: entry.videos,
  });

  const mainVideo = resolveMainPortfolioVideo(entry);
  const mainVimeoUrl = mainVideo?.vimeoUrl?.trim() || '';

  // Reverse of the article → project link. Omit both wrappers when no
  // public story points at this case, so credits stay where they are today.
  const relatedArticle = entry.relatedArticle;
  const relatedArticleSlug = relatedArticle
    ? typedLocale === 'zh'
      ? relatedArticle.slugZh || relatedArticle.slug
      : relatedArticle.slug
    : undefined;
  const relatedArticleTitle = relatedArticle
    ? typedLocale === 'zh' && relatedArticle.titleZh
      ? relatedArticle.titleZh
      : relatedArticle.title || ''
    : '';
  // Fresh element per slot — desktop header and mobile credits each mount one.
  const renderStoryLink = () =>
    relatedArticleSlug ? (
      <InlineArrowLink
        href={{
          pathname: '/[slug]',
          params: { slug: relatedArticleSlug },
        }}
        destinationTitle={relatedArticleTitle}
      >
        {t('readTheStory')}
      </InlineArrowLink>
    ) : null;

  const caseHeader = (
    <PortfolioCaseHeader
      locale={typedLocale}
      phrases={phrases}
      displayTitleParts={entry.displayTitleParts}
      videoFormats={entry.videoFormats}
      industries={entry.industries}
      markets={entry.markets}
      storyLink={renderStoryLink()}
    />
  );

  const caseCredits = (
    <div className="mt-24">
      <PortfolioCredits
        crewCredits={entry.crewCredits}
        locale={typedLocale}
        phrases={phraseRecord}
      />
    </div>
  );

  // Mobile / tablet copy — sits in the credits gap. Desktop uses the header row.
  const caseStoryLink = relatedArticleSlug ? (
    <div className="vp-case-story-link">{renderStoryLink()}</div>
  ) : null;

  const caseKeyVisuals = (
    <KeyVisualsGallery
      keyVisuals={
        (entry as PortfolioEntry &
          Pick<
            NonNullable<PORTFOLIO_ENTRY_QUERY_RESULT>,
            'keyVisuals'
          >).keyVisuals
      }
    />
  );

  return (
    <>
      <JsonLd data={buildOrganization(organization)} />
      {mainVimeoUrl ? (
        <JsonLd
          data={buildVideoObject({
            title,
            description: videoDescription,
            featuredImage: entry.featuredImage,
            publishedAt: entry.publishedAt,
            vimeoUrl: mainVimeoUrl,
            locale: typedLocale,
            crewCredits: entry.crewCredits,
          })}
        />
      ) : null}
      <JsonLd data={buildBreadcrumbs(breadcrumbItems)} />
      <SectionWrapper
        fullBleed={true}
        className="vp-case-shell !pt-[var(--vp-section-y-header-condensed)]"
      >
        {caseCarouselSlides ? (
          /*
           * Multi-video: header row matches single-video; carousel row is
           * rail-nav + media (flush to rail edge / viewport right); credits
           * reuse .vp-case-credits-band. Key Visuals is a near-full-bleed
           * sibling (30px gutters), not rail-inset.
           */
          <>
            <div className="vp-case-shell__layout">
              <PortfolioCaseRail />
              <div className="vp-case-shell__main">{caseHeader}</div>
            </div>
            {/*
             * Media owns the carousel row (rail-nav + Embla) so both share
             * one Embla API. See PortfolioCaseCarouselWithRail.
             */}
            <PortfolioCaseMedia
              locale={typedLocale}
              entry={entry}
              caseCarouselSlides={caseCarouselSlides}
            />
          </>
        ) : (
          /*
           * Single-video: header row stays rail-inset; media is an empty
           * rail column + framed 16:9 (same width as the header rail), so
           * the embed is not viewport-wide. Credits stay rail-inset.
           * Key Visuals is a near-full-bleed sibling (30px gutters).
           */
          <>
            <div className="vp-case-shell__layout">
              <PortfolioCaseRail />
              <div className="vp-case-shell__main">{caseHeader}</div>
            </div>
            <div className="vp-case-video-row">
              <div className="vp-case-video-row__rail" aria-hidden />
              <div className="vp-case-video-row__media">
                <PortfolioCaseMedia
                  locale={typedLocale}
                  entry={entry}
                  caseCarouselSlides={null}
                  showVideoInfo
                />
              </div>
            </div>
          </>
        )}
        {/*
         * Shared below both templates: credits (rail-inset), Key Visuals
         * (optional, near-full-bleed), project-nav (always last).
         */}
        <div className="vp-case-credits-band">
          {caseStoryLink}
          {caseCredits}
        </div>
        {/*
         * Phone: flipped VAP mark flush under the last credits rule, then
         * air before Key Visuals / project-nav (see .vp-case-credits-vap).
         */}
        <div className="vp-case-credits-vap" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="vp-case-credits-vap__mark"
            src="/brand/vap-pattern.svg"
            alt=""
          />
        </div>
        {caseKeyVisuals}
        <PortfolioProjectNav currentId={entry._id} locale={typedLocale} />
      </SectionWrapper>
    </>
  );
}
