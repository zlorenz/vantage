/**
 * Awards page — news-style header and awards grouped by film.
 *
 * Award entries come from page.awardItems on the `awards` doc. Films keep
 * the order of first appearance in Sanity. Items without filmTitle still
 * render so incomplete CMS rows cannot break the page.
 *
 * Draft-mode stega makes identical filmTitle strings unequal, so grouping
 * and React keys use stegaClean. Display strings stay encoded for click-to-edit.
 */

import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { stegaClean } from '@sanity/client/stega';
import type { SanityImageSource } from '@sanity/image-url';
import { PageHeader } from '@/components/ui/PageHeader';
import { PortableTextContent } from '@/components/ui/PortableTextContent';
import { SectionWrapper } from '@/components/ui/SectionWrapper';
import { PortfolioEntryLink } from '@/components/navigation/PortfolioEntryLink';
import { routing, type Locale } from '@/i18n/routing';
import { pickLocaleFieldWithPhrases } from '@/lib/locale-field';
import { pageTitle, seoDescription, resolveMetadataImage, buildPageMetadata, seoMetaTitle } from '@/lib/metadata';
import { getPhraseRecord } from '@/lib/phrase-book';
import { urlForImage } from '@/lib/sanity';
import { buildBreadcrumbs, homeBreadcrumb, staticPageUrl } from '@/lib/structured-data';
import { JsonLd } from '@/components/seo/JsonLd';
import { sanityFetch } from '@/sanity/lib/live';
import { AWARDS_PAGE_QUERY } from '@/sanity/queries/pages';
import type { AWARDS_PAGE_QUERY_RESULT } from '@/sanity/sanity.types';
import '@/components/awards/awards-list.css';

type Props = {
  params: Promise<{ locale: string }>;
};

type AwardItem = NonNullable<
  NonNullable<AWARDS_PAGE_QUERY_RESULT>['awardItems']
>[number];

type AwardFilmGroup = {
  /** Stable React key — cleaned film title, or the item key when filmTitle is missing. */
  key: string;
  filmTitle: string | null;
  items: AwardItem[];
};

const AWARD_ARROW = (
  <svg
    className="vp-awards-film__arrow"
    viewBox="0 0 18 18"
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill="currentColor"
      d="M4.2 12.9 11.4 5.7H6.75V4.2H14.1v7.35h-1.5V6.9L5.4 14.1z"
    />
  </svg>
);

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const typedLocale = locale as Locale;
  const { data } = await sanityFetch({ query: AWARDS_PAGE_QUERY, stega: false });
  const page = data as AWARDS_PAGE_QUERY_RESULT;
  if (!page) return { title: 'Not Found' };

  const title = typedLocale === 'zh' && page.titleZh ? page.titleZh : page.title;
  const metaTitle = seoMetaTitle(page.seo ?? undefined, typedLocale) ?? pageTitle(title ?? '');

  return buildPageMetadata({
    locale: typedLocale,
    enPath: '/awards',
    // PLACEHOLDER — no real Chinese slug yet; matches the placeholder zh
    // pathname registered in src/i18n/routing.ts.
    zhPath: `/zh/${page.slugZh || 'awards'}`,
    title: metaTitle,
    description: seoDescription(page.seo ?? undefined, typedLocale),
    image: resolveMetadataImage(page.seo ?? undefined, page.featuredImage ?? undefined),
    type: 'website',
    robots: page.noIndex ? { index: false, follow: false } : undefined,
  });
}

function cleanText(value: string | null | undefined): string {
  return stegaClean(value ?? '').trim();
}

/**
 * Group awards by filmTitle in first-seen Sanity order.
 * Rows without filmTitle stay as their own groups so the page still renders.
 */
function groupAwardItems(items: AwardItem[]): AwardFilmGroup[] {
  const groups: AwardFilmGroup[] = [];
  const indexByFilmTitle = new Map<string, number>();

  for (const item of items) {
    const filmTitle = item.filmTitle?.trim() || null;
    const filmKey = filmTitle ? cleanText(filmTitle) : '';
    if (!filmKey) {
      groups.push({
        key: cleanText(item._key) || item._key,
        filmTitle: null,
        items: [item],
      });
      continue;
    }

    const existingIndex = indexByFilmTitle.get(filmKey);
    if (existingIndex == null) {
      indexByFilmTitle.set(filmKey, groups.length);
      groups.push({
        key: filmKey,
        filmTitle,
        items: [item],
      });
      continue;
    }

    groups[existingIndex].items.push(item);
  }

  return groups;
}

/** First visible linked project in the group, if any award points at one. */
function groupProject(group: AwardFilmGroup): AwardItem['portfolioEntry'] {
  for (const item of group.items) {
    if (cleanText(item.portfolioEntry?.slug)) return item.portfolioEntry;
  }
  return null;
}

function groupCredit(group: AwardFilmGroup): string {
  for (const item of group.items) {
    if (cleanText(item.credit)) return item.credit ?? '';
  }
  return '';
}

function FilmThumb({
  image,
  slug,
}: {
  image?: SanityImageSource | null;
  slug?: string;
}) {
  const media = image ? (
    <Image
      src={urlForImage(image).width(480).height(270).fit('crop').url()}
      alt=""
      fill
      sizes="(max-width: 767.98px) 96px, 240px"
      className="vp-awards-film__image"
    />
  ) : (
    <span className="vp-awards-film__placeholder" aria-hidden="true">
      <Image
        src="/brand/vap-pattern.svg"
        alt=""
        width={160}
        height={160}
        className="vp-awards-film__placeholder-pattern"
      />
    </span>
  );

  if (!slug) {
    return <div className="vp-awards-film__thumb">{media}</div>;
  }

  return (
    <PortfolioEntryLink
      slug={slug}
      className="vp-awards-film__thumb"
      tabIndex={-1}
      aria-hidden="true"
    >
      {media}
    </PortfolioEntryLink>
  );
}

function AwardRow({
  item,
  locale,
}: {
  item: AwardItem;
  locale: Locale;
}) {
  const title =
    (locale === 'zh' && item.titleZh ? item.titleZh : item.title) ?? '';
  const category =
    (locale === 'zh' && item.categoryZh ? item.categoryZh : item.category) ??
    '';
  const organization = item.organization?.trim() || '';
  const url = cleanText(item.url);

  return (
    <li className="vp-awards-film__award">
      {title ? <p className="vp-awards-film__result">{title}</p> : <span />}
      {category ? (
        <p className="vp-awards-film__category">{category}</p>
      ) : (
        <span />
      )}
      {organization ? (
        <p className="vp-awards-film__org">
          {url ? (
            <a href={url} target="_blank" rel="noopener noreferrer">
              {organization}
              {AWARD_ARROW}
            </a>
          ) : (
            organization
          )}
        </p>
      ) : (
        <span />
      )}
      {item.year != null ? (
        <p className="vp-awards-film__year">{item.year}</p>
      ) : (
        <span />
      )}
    </li>
  );
}

export default async function AwardsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const typedLocale = locale as Locale;

  const [pageResult, phrases] = await Promise.all([
    sanityFetch({ query: AWARDS_PAGE_QUERY }),
    getPhraseRecord(),
  ]);
  const page = pageResult.data as AWARDS_PAGE_QUERY_RESULT;

  if (!page) notFound();

  const bodyBlocks = typedLocale === 'zh' && page.bodyZh?.length ? page.bodyZh : page.body;
  const headerIntro = pickLocaleFieldWithPhrases(
    typedLocale,
    page.excerpt,
    page.excerptZh,
    phrases,
  );
  const hasBody = Boolean(bodyBlocks?.length);
  const t = await getTranslations('Awards');

  const pageTitleLabel = pickLocaleFieldWithPhrases(typedLocale, page.title, page.titleZh, phrases);
  const pageUrl = staticPageUrl(typedLocale, '/awards', '/zh/awards');
  const awardItems = page.awardItems ?? [];
  const filmGroups = groupAwardItems(awardItems);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbs([
          homeBreadcrumb(typedLocale),
          { name: pageTitleLabel, url: pageUrl },
        ])}
      />
      {/* Drop the header section's default bottom padding so the first film
          sits under the rule the same way Our Industry does. */}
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

      {filmGroups.length ? (
        <div className="vp-awards-list">
          {filmGroups.map((group, index) => {
            const project = groupProject(group);
            const projectSlug = cleanText(
              typedLocale === 'zh'
                ? project?.slugZh || project?.slug
                : project?.slug,
            );
            const credit = groupCredit(group);
            const filmTitle = group.filmTitle;
            // Empty body: first film top padding is the whole header-to-content
            // gap (4rem desktop, 2.5rem at ≤575.98px). Later films keep their
            // normal padding so the space between films stays unchanged.
            const isFirstAfterHeader = !hasBody && index === 0;

            return (
              <article
                key={group.key}
                className={`vp-awards-film${isFirstAfterHeader ? ' !pt-16 max-[575.98px]:!pt-10' : ''}`}
              >
                <FilmThumb
                  image={project?.featuredImage}
                  slug={projectSlug || undefined}
                />
                <div className="vp-awards-film__heading">
                  {filmTitle ? (
                    <h2 className="vp-awards-film__title">
                      {projectSlug ? (
                        <PortfolioEntryLink slug={projectSlug}>
                          {filmTitle}
                        </PortfolioEntryLink>
                      ) : (
                        filmTitle
                      )}
                    </h2>
                  ) : null}
                  {credit ? (
                    <p className="vp-awards-film__credit">{credit}</p>
                  ) : null}
                </div>
                <ul className="vp-awards-film__awards">
                  {group.items.map((item) => (
                    <AwardRow
                      key={cleanText(item._key) || item._key}
                      item={item}
                      locale={typedLocale}
                    />
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
