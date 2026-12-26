/**
 * Shared case-study Info chrome — overlay, glass Info chip, and icons.
 * Used by the multi-video carousel and the single-video case player so both
 * keep the same markup and CSS classes.
 */

import type {MouseEvent, ReactNode} from 'react';

/** Desktop overlay vs mobile BottomSheet breakpoint, matching the carousel. */
export const CASE_DESKTOP_MQ = '(min-width: 768px)';

export function SlideTitleOverlay({
  brand,
  title,
  description,
  infoControl,
  blogMode = false,
}: {
  brand?: string;
  title?: string;
  description?: string;
  infoControl?: ReactNode;
  blogMode?: boolean;
}) {
  if (!brand && !title && !description && !infoControl) return null;
  return (
    <div
      className={`vp-case-carousel__overlay${
        description ? ' has-description' : ''
      }${blogMode ? ' vp-case-carousel__overlay--blog' : ''}`}
    >
      <div className="vp-case-carousel__overlay-scrim" aria-hidden />
      <div className="vp-case-carousel__overlay-body">
        {description ? (
          <p className="vp-case-carousel__info-text">{description}</p>
        ) : null}
        {brand || title || infoControl ? (
          <div className="vp-case-carousel__bottom-bar">
            {brand || title ? (
              <div className="vp-case-carousel__title-stack">
                {brand ? (
                  <p className="vp-case-carousel__brand">{`●  ${brand}`}</p>
                ) : null}
                {title ? (
                  <p className="vp-case-carousel__title">{title}</p>
                ) : null}
              </div>
            ) : (
              <span className="vp-case-carousel__title-spacer" aria-hidden />
            )}
            {infoControl}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function CaseInfoButton({
  open,
  onClick,
}: {
  open: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      className={`vp-case-carousel__info-btn${open ? ' is-open' : ''}`}
      onClick={onClick}
      aria-label={open ? 'Close info' : 'More info'}
      aria-expanded={open}
    >
      {open ? <InfoCloseIcon /> : <InfoOpenIcon />}
      <span className="vp-case-carousel__info-label">info</span>
    </button>
  );
}

function InfoOpenIcon() {
  return (
    <svg
      className="vp-case-carousel__info-icon"
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
    >
      <circle
        cx="12"
        cy="12"
        r="9.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M12 10.75v5.5M12 7.75h.01"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function InfoCloseIcon() {
  return (
    <svg
      className="vp-case-carousel__info-icon"
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
    >
      <path
        d="M7.5 7.5 16.5 16.5M16.5 7.5 7.5 16.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
}
