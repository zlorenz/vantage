/**
 * InlineArrowLink — quiet one-line text link with the site diagonal arrow.
 *
 * Shared by article ↔ project cross-links. Renders a real <a href> through
 * the i18n Link so the destination is in the server HTML. Pass prefetch={false}
 * for portfolio destinations (same rule as PortfolioEntryLink).
 */

import type {ComponentProps, ReactNode} from 'react';
import {Link} from '@/i18n/navigation';
import './inline-arrow-link.css';

type LinkHref = ComponentProps<typeof Link>['href'];

type InlineArrowLinkProps = {
  href: LinkHref;
  /** Visible label, e.g. "View project". */
  children: ReactNode;
  /** Destination page title — visually hidden so the link names where it goes. */
  destinationTitle: string;
  /**
   * Defaults to Next.js Link behaviour. Set false for portfolio routes to
   * avoid duplicate in-flight RSC requests (prefetch + click).
   */
  prefetch?: boolean;
  className?: string;
};

/** Same diagonal arrow path as AWARD_ARROW on the Awards page. */
function InlineArrowIcon() {
  return (
    <svg
      className="vp-inline-arrow-link__arrow"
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
}

export function InlineArrowLink({
  href,
  children,
  destinationTitle,
  prefetch,
  className,
}: InlineArrowLinkProps) {
  const classes = ['vp-inline-arrow-link', className].filter(Boolean).join(' ');

  return (
    <Link href={href} prefetch={prefetch} className={classes}>
      <span className="vp-inline-arrow-link__label">{children}</span>
      <InlineArrowIcon />
      {destinationTitle ? (
        <span className="sr-only">{destinationTitle}</span>
      ) : null}
    </Link>
  );
}
