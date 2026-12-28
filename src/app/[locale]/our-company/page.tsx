/**
 * Our Company page — news-style header, body (reused home heading + Who We Are copy),
 * Leadership/Team (founders read-only from the about doc), and Corporate Details.
 *
 * Founders are NOT stored on page-our-company. They come from a read-only
 * ABOUT_FOUNDERS_QUERY against slug=='about' — same FounderCard grid About
 * used to render before the restructure.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { FounderCard } from '@/components/about/FounderCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { PortableTextContent } from '@/components/ui/PortableTextContent';
import { SectionWrapper } from '@/components/ui/SectionWrapper';
import { routing, type Locale } from '@/i18n/routing';
import { HONG_KONG_COMPANY, VIETNAM_COMPANY } from '@/lib/company-entities';
import { pickLocaleFieldWithPhrases } from '@/lib/locale-field';
import { pageTitle, seoDescription, resolveMetadataImage, buildPageMetadata, seoMetaTitle } from '@/lib/metadata';
import { firstPlainParagraphIntro } from '@/lib/plain-paragraph-intro';
import { mergeChineseBodyWithEnglishMedia } from '@/lib/portable-text-media';
import { getPhraseRecord } from '@/lib/phrase-book';
import {
  buildBreadcrumbs,
  buildOrganization,
  buildVietnamCompany,
  homeBreadcrumb,
  loadOrganizationSchemaInput,
  staticPageUrl,
} from '@/lib/structured-data';
import { JsonLd } from '@/components/seo/JsonLd';
import { sanityFetch } from '@/sanity/lib/live';
import { ABOUT_FOUNDERS_QUERY, OUR_COMPANY_PAGE_QUERY } from '@/sanity/queries/pages';
import type {
  ABOUT_FOUNDERS_QUERY_RESULT,
  OUR_COMPANY_PAGE_QUERY_RESULT,
} from '@/sanity/sanity.types';

type Props = {
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const typedLocale = locale as Locale;
  const { data } = await sanityFetch({ query: OUR_COMPANY_PAGE_QUERY, stega: false });
  const page = data as OUR_COMPANY_PAGE_QUERY_RESULT;
  if (!page) return { title: 'Not Found' };

  const title = typedLocale === 'zh' && page.titleZh ? page.titleZh : page.title;
  const metaTitle = seoMetaTitle(page.seo ?? undefined, typedLocale) ?? pageTitle(title ?? '');

  return buildPageMetadata({
    locale: typedLocale,
    enPath: '/our-company',
    // PLACEHOLDER — no real Chinese slug yet; matches the placeholder zh
    // pathname registered in src/i18n/routing.ts.
    zhPath: `/zh/${page.slugZh || 'our-company'}`,
    title: metaTitle,
    description: seoDescription(page.seo ?? undefined, typedLocale),
    image: resolveMetadataImage(page.seo ?? undefined, page.featuredImage ?? undefined),
    type: 'website',
    robots: page.noIndex ? { index: false, follow: false } : undefined,
  });
}

export default async function OurCompanyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const typedLocale = locale as Locale;

  const [pageResult, foundersResult, phrases, organization] = await Promise.all([
    sanityFetch({ query: OUR_COMPANY_PAGE_QUERY }),
    sanityFetch({ query: ABOUT_FOUNDERS_QUERY }),
    getPhraseRecord(),
    loadOrganizationSchemaInput(typedLocale),
  ]);
  const page = pageResult.data as OUR_COMPANY_PAGE_QUERY_RESULT;
  const aboutFounders = foundersResult.data as ABOUT_FOUNDERS_QUERY_RESULT;
  const founders = aboutFounders?.founders ?? [];

  if (!page) notFound();

  const localizedBody =
    typedLocale === 'zh' && page.bodyZh?.length
      ? mergeChineseBodyWithEnglishMedia(page.bodyZh, page.body ?? undefined)
      : page.body;
  // First plain paragraph is the header intro; remaining blocks render below.
  const { intro: headerIntro, blocks: bodyBlocks } =
    firstPlainParagraphIntro(localizedBody);

  const pageTitleLabel = pickLocaleFieldWithPhrases(typedLocale, page.title, page.titleZh, phrases);
  const pageUrl = staticPageUrl(typedLocale, '/our-company', '/zh/our-company');
  const t = await getTranslations('OurCompany');
  // Chinese labels are not written yet — hide the facts until they exist.
  const showCorporateDetails =
    t.has('corporateDetailsIntro') &&
    t.has('hongKongHeading') &&
    t.has('vietnamHeading') &&
    t.has('legalNameLabel');

  return (
    <>
      <JsonLd data={buildOrganization(organization)} />
      <JsonLd data={buildVietnamCompany()} />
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

      {/* Header rule → first body copy: 4rem desktop, 2.5rem at ≤575.98px. */}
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

      {founders.length ? (
        <SectionWrapper borderTop fullBleed={true}>
          <div className="container-fluid mx-auto max-w-[1400px] px-3 md:px-4">
            <h2 className="mb-10 text-center font-vp-heading text-[clamp(1.75rem,2.5vw,2.25rem)] font-bold uppercase leading-tight tracking-vp-heading">
              {t('leadershipHeading')}
            </h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {founders.map((founder, index) => (
                <FounderCard
                  key={`founder-${index}`}
                  founder={founder}
                  locale={typedLocale}
                  phrases={phrases}
                />
              ))}
            </div>
          </div>
        </SectionWrapper>
      ) : null}

      {showCorporateDetails ? (
        <SectionWrapper borderTop fullBleed={true}>
          <div className="container-fluid mx-auto max-w-[900px] px-3 md:px-4">
            <h2 className="mb-6 font-vp-heading text-[clamp(1.75rem,2.5vw,2.25rem)] font-bold uppercase leading-tight tracking-vp-heading">
              {t('corporateDetailsHeading')}
            </h2>
            <p className="mb-10 max-w-[700px] font-light leading-relaxed text-vp-text-muted">
              {t('corporateDetailsIntro')}
            </p>
            <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
              <div>
                <h3 className="mb-4 font-vp-heading text-lg font-bold uppercase leading-tight tracking-vp-heading sm:text-xl">
                  {t('hongKongHeading')}
                </h3>
                <dl className="m-0">
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('legalNameLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">{HONG_KONG_COMPANY.legalName}</dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('registeredBusinessNameLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">
                    {HONG_KONG_COMPANY.registeredBusinessName}
                  </dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('companyTypeLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">{HONG_KONG_COMPANY.companyType}</dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('incorporatedLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">{HONG_KONG_COMPANY.incorporated}</dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('businessRegistrationNumberLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">
                    {HONG_KONG_COMPANY.businessRegistrationNumber}
                  </dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('companyNumberLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">{HONG_KONG_COMPANY.companyNumber}</dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('natureOfBusinessLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">
                    {HONG_KONG_COMPANY.natureOfBusiness}
                  </dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('registeredAddressLabel')}
                  </dt>
                  <dd className="mb-0 ml-0 font-light text-vp-text">
                    {HONG_KONG_COMPANY.registeredAddress}
                  </dd>
                </dl>
              </div>
              <div>
                <h3 className="mb-4 font-vp-heading text-lg font-bold uppercase leading-tight tracking-vp-heading sm:text-xl">
                  {t('vietnamHeading')}
                </h3>
                <dl className="m-0">
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('legalNameLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">{VIETNAM_COMPANY.legalName}</dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('vietnameseNameLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">{VIETNAM_COMPANY.vietnameseName}</dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('companyTypeLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">{VIETNAM_COMPANY.companyType}</dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('registeredLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">{VIETNAM_COMPANY.registered}</dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('companyCodeAndTaxIdLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">{VIETNAM_COMPANY.taxId}</dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('registeredActivitiesLabel')}
                  </dt>
                  <dd className="mb-3 ml-0 font-light text-vp-text">
                    {VIETNAM_COMPANY.registeredActivities}
                  </dd>
                  <dt className="text-xs font-light uppercase tracking-vp-heading text-vp-text-soft">
                    {t('officeLabel')}
                  </dt>
                  <dd className="mb-0 ml-0 font-light text-vp-text">{VIETNAM_COMPANY.office}</dd>
                </dl>
              </div>
            </div>
          </div>
        </SectionWrapper>
      ) : null}
    </>
  );
}
