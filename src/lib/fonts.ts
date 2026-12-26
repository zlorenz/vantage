/**
 * Site typefaces via next/font/local (files in src/assets/fonts).
 *
 * Mona Sans is the body/UI face (variable 300–700). Default document
 * weight is 300. The subset includes Vietnamese, so no separate
 * Vietnamese fallback face is required. next/font exposes it as
 * `--font-vp-body-raw`; the @theme stack token is `--font-vp-sans`.
 *
 * Special Gothic Expanded One is the display/heading face (Regular 400
 * only — no Bold/Italic files exist). next/font exposes it as
 * `--font-vp-heading-raw` so it does not collide with the @theme stack
 * token `--font-vp-heading`. It has no Vietnamese coverage, so Zalando
 * Sans Expanded is loaded as `--font-vp-heading-fallback` and slotted
 * second in that stack (after the raw face, before system-ui). Variable
 * 200–900; display typography requests --font-vp-heading-weight (900) so VN
 * glyphs match Special Gothic’s heavy 400 cut.
 *
 * Heading and body @theme stacks compose from the next/font CSS variables
 * with `adjustFontFallback: false` so size-adjusted Arial is not baked in.
 *
 * Do not load these with a CSS @import: Tailwind/Lightning CSS strips
 * external @import urls from the compiled stylesheet, so the face never
 * loads and the browser falls back to system-ui.
 */

import localFont from 'next/font/local';

export const specialGothicExpandedOne = localFont({
  src: '../assets/fonts/special-gothic-expanded-one.woff2',
  variable: '--font-vp-heading-raw',
  display: 'swap',
  adjustFontFallback: false,
  weight: '400',
});

/** Vietnamese Latin fallback for Special Gothic Expanded One (variable 200–900). */
export const zalandoSansExpanded = localFont({
  src: '../assets/fonts/zalando-sans-expanded.woff2',
  variable: '--font-vp-heading-fallback',
  display: 'swap',
  adjustFontFallback: false,
  weight: '200 900',
});

export const monaSans = localFont({
  src: '../assets/fonts/mona-sans.woff2',
  variable: '--font-vp-body-raw',
  display: 'swap',
  adjustFontFallback: false,
  weight: '300 700',
});
