/**
 * Awards page — hero, body intro, and awards grouped by film.
 *
 * Award entries come from page.awardItems on the `awards` doc. Films keep
 * the order of first appearance in Sanity. Items without filmTitle still
 * render so incomplete CMS rows cannot break the page.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PageHero } from '@/components/ui/PageHero';
import { PortableTextContent } from '@/components/ui/PortableTextContent';
import { SectionWrapper } from '@/components/ui/SectionWrapper';
import { Link } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { pickLocaleFieldWithPhrases } from '@/lib/locale-field';
import { pageTitle, seoDescription, resolveMetadataImage, buildPageMetadata, seoMetaTitle } from '@/lib/metadata';
import { pageHeroTitle } from '@/lib/page-hero-titles';
import { getPhraseRecord } from '@/lib/phrase-book';
import { buildBreadcrumbs, homeBreadcrumb, staticPageUrl } from '@/lib/structured-data';
import { JsonLd } from '@/components/seo/JsonLd';
import { sanityFetch } from '@/sanity/lib/live';
import { AWARDS_PAGE_QUERY } from '@/sanity/queries/pages';
import type { AWARDS_PAGE_QUERY_RESULT } from '@/sanity/sanity.types';

type Props = {
  params: Promise<{ locale: string }>;
};

type AwardItem = NonNullable<
  NonNullable<AWARDS_PAGE_QUERY_RESULT>['awardItems']
>[number];

type AwardFilmGroup = {
  /** Stable React key — film title, or the item key when filmTitle is missing. */
  key: string;
  filmTitle: string | null;
  items: AwardItem[];
};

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

/**
 * Group awards by filmTitle in first-seen Sanity order.
 * Rows without filmTitle stay as their own groups so the page still renders.
 */
function groupAwardItems(items: AwardItem[]): AwardFilmGroup[] {
  const groups: AwardFilmGroup[] = [];
  const indexByFilmTitle = new Map<string, number>();

  for (const item of items) {
    const filmTitle = item.filmTitle?.trim() || null;
    if (!filmTitle) {
      groups.push({
        key: item._key,
        filmTitle: null,
        items: [item],
      });
      continue;
    }

    const existingIndex = indexByFilmTitle.get(filmTitle);
    if (existingIndex == null) {
      indexByFilmTitle.set(filmTitle, groups.length);
      groups.push({
        key: filmTitle,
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
    if (item.portfolioEntry?.slug) return item.portfolioEntry;
  }
  return null;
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
  const credit = item.credit?.trim() || '';
  const url = item.url?.trim() || '';

  return (
    <li className="border-t border-vp-border-soft py-4 first:border-t-0 first:pt-0">
      {title ? (
        <p className="m-0 font-vp-heading text-lg font-bold uppercase leading-tight tracking-vp-heading">
          {title}
        </p>
      ) : null}
      {category ? (
        <p className="mt-1 mb-0 text-sm font-light text-vp-text-muted">{category}</p>
      ) : null}
      {organization ? (
        <p className="mt-1 mb-0 text-sm font-light text-vp-text-muted">
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-vp-link no-underline transition-colors duration-vp-default hover:text-vp-link-hover"
            >
              {organization}
            </a>
          ) : (
            organization
          )}
        </p>
      ) : null}
      {item.year != null ? (
        <p className="mt-1 mb-0 text-sm font-light text-vp-text-muted">{item.year}</p>
      ) : null}
      {credit ? (
        <p className="mt-2 mb-0 text-xs font-light text-vp-text-soft">{credit}</p>
      ) : null}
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

  const heroTitle = pageHeroTitle('awards', typedLocale);

  const bodyBlocks = typedLocale === 'zh' && page.bodyZh?.length ? page.bodyZh : page.body;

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
      <PageHero title={heroTitle} backgroundImage={page.featuredImage ?? undefined} />

      <SectionWrapper fullBleed={true}>
        <div className="container-fluid mx-auto max-w-[900px] px-3 md:px-4">
          <PortableTextContent blocks={bodyBlocks} />
        </div>
      </SectionWrapper>

      {filmGroups.length ? (
        <SectionWrapper borderTop fullBleed={true}>
          <div className="container-fluid mx-auto max-w-[900px] px-3 md:px-4">
            <div className="flex flex-col gap-12">
              {filmGroups.map((group) => {
                const project = groupProject(group);
                const projectSlug =
                  typedLocale === 'zh'
                    ? project?.slugZh || project?.slug
                    : project?.slug;

                return (
                  <section key={group.key}>
                    {group.filmTitle ? (
                      <h2 className="mb-4 font-vp-heading text-xl font-bold uppercase leading-tight tracking-vp-heading">
                        {projectSlug ? (
                          <Link
                            href={{
                              pathname: '/portfolio/[slug]',
                              params: { slug: projectSlug },
                            }}
                            className="text-vp-text no-underline transition-colors duration-vp-default hover:text-vp-link"
                          >
                            {group.filmTitle}
                          </Link>
                        ) : (
                          group.filmTitle
                        )}
                      </h2>
                    ) : null}
                    <ul className="m-0 list-none p-0">
                      {group.items.map((item) => (
                        <AwardRow
                          key={item._key}
                          item={item}
                          locale={typedLocale}
                        />
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          </div>
        </SectionWrapper>
      ) : null}
    </>
  );
}
