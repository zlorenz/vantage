/**
 * PageHeader — news-style content page header.
 *
 * Server component. Motif, eyebrow, title, optional intro, and full-bleed rule.
 * Reuses the existing vp-news-page__* classes; wrap the page in
 * SectionWrapper className="vp-news-page !pt-[var(--vp-section-y-header-condensed)]".
 */

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  intro?: string | null;
}

export function PageHeader({ eyebrow, title, intro }: PageHeaderProps) {
  const introText = intro?.trim() || '';

  return (
    <div className="vp-page-header vp-news-page__chrome">
      <header className="vp-news-page__header">
        {/* Same motif markup as the news / Vietnam production headers. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="vp-news-page__motif"
          src="/brand/vap-pattern.svg"
          alt=""
          aria-hidden="true"
        />
        <div className="vp-news-page__heading">
          <p className="vp-news-page__eyebrow">{`●  ${eyebrow}`}</p>
          <div className="vp-news-page__title-block">
            <h1 className="vp-news-page__title">{title}</h1>
            {introText ? (
              <div className="vp-news-page__intro">
                <p>{introText}</p>
              </div>
            ) : null}
          </div>
        </div>
      </header>
      <div className="vp-news-page__rule" aria-hidden="true" />
    </div>
  );
}
