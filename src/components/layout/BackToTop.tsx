'use client';

/**
 * BackToTop — round glass chip that returns the visitor to the top.
 *
 * Mounted once in LayoutChrome between <main> and the footer so the sticky
 * wrapper can park the chip above SiteFooter / WorkInternalFooter at the
 * end of the page. Page-level hide rules (homepage, /work carousel, internal
 * showreel bar) live in back-to-top.css. This component only tracks whether
 * the window has scrolled past 75% of one viewport height.
 */

import { useEffect, useState, type MouseEvent } from 'react';
import { useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/navigation';
import './back-to-top.css';

/** Show the chip once the visitor has scrolled more than 75% of one screen. */
const SHOW_AFTER_VIEWPORT_RATIO = 0.75;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scrolledPastThreshold(): boolean {
  return window.scrollY > window.innerHeight * SHOW_AFTER_VIEWPORT_RATIO;
}

/**
 * First chrome link to receive focus after a keyboard activation.
 * Public pages use #header; the internal library uses .vp-internal-nav.
 */
function focusReturnTarget(): HTMLElement | null {
  const headerLink = document.querySelector('#header a');
  if (headerLink instanceof HTMLElement) return headerLink;

  const internalLink = document.querySelector('.vp-internal-nav a');
  if (internalLink instanceof HTMLElement) return internalLink;

  return null;
}

export function BackToTop() {
  const t = useTranslations('Nav');
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let ticking = false;

    function update() {
      ticking = false;
      const nextVisible = scrolledPastThreshold();
      // Avoid a re-render on every animation frame while the state is unchanged.
      setVisible((current) => (current === nextVisible ? current : nextVisible));
    }

    function onScrollOrResize() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    // Re-check on mount, pathname change (client nav / Back), and resize so
    // the chip is hidden on arrival and restored when Back returns scroll.
    update();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [pathname]);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });

    // Keyboard activation reports detail 0. Move focus to chrome so it is
    // not lost when the chip hides after the page returns to the top.
    if (event.detail === 0) {
      focusReturnTarget()?.focus({ preventScroll: true });
    }
  }

  return (
    <div className={`vp-back-to-top${visible ? ' is-visible' : ''}`}>
      <button
        type="button"
        className="vp-back-to-top__button"
        aria-label={t('backToTop')}
        onClick={handleClick}
      >
        <svg
          className="vp-back-to-top__icon"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
        >
          <path
            d="M12 20V5M5.5 11.5 12 5l6.5 6.5"
            stroke="currentColor"
            strokeWidth="1.75"
          />
        </svg>
      </button>
    </div>
  );
}
