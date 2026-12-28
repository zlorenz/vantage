import {
  DOCUMENT_TITLE_DASH,
  type CompiledDisplayTitles,
  type DisplayTitleParts,
} from './types'

export function trimPart(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim()
}

export function joinParts(...parts: Array<string | null | undefined>): string {
  return parts
    .map(trimPart)
    .filter(Boolean)
    .join(' ')
}

/**
 * Yellow brand/product line over the white campaign line.
 * Same split as the work-internal list: with a campaign, the top line is the
 * deduped brand + product; otherwise the top line is the brand and the line
 * under it is the product. Returns null when the two lines would repeat
 * (brand-only stays a single title).
 */
export function documentTitleLines(
  parts:
    | Pick<DisplayTitleParts, 'brandName' | 'productName' | 'campaignTitle'>
    | null
    | undefined,
): {brandLine: string; campaignLine: string} | null {
  if (!parts) return null
  const brand = trimPart(parts.brandName)
  if (!brand) return null
  const product = trimPart(parts.productName)
  const campaign = trimPart(parts.campaignTitle)
  const brandLine = campaign ? dedupedBrandProduct(brand, product) : brand
  const campaignLine = campaign || product || brand
  if (!brandLine || brandLine.toLowerCase() === campaignLine.toLowerCase()) return null
  return {brandLine, campaignLine}
}

function stripSpaces(value: string): string {
  return value.replace(/\s+/g, '')
}

function endsWithLatinLetterOrDigit(value: string): boolean {
  return /[A-Za-z0-9]$/.test(value)
}

function isLatinLetterOrDigit(char: string): boolean {
  return /[A-Za-z0-9]/.test(char)
}

/**
 * True when `text` already begins with `brand`, ignoring spaces and case.
 * Latin/digit-ending brands only match at a word boundary, so "Oppo" does
 * not match "Opportunity". Brands ending in a Chinese character need no
 * boundary.
 */
function textStartsWithBrand(brand: string, text: string): boolean {
  const brandKey = stripSpaces(brand).toLowerCase()
  if (!brandKey) return false

  let matched = 0
  let index = 0
  while (index < text.length && matched < brandKey.length) {
    const char = text[index]
    if (/\s/.test(char)) {
      index += 1
      continue
    }
    if (char.toLowerCase() !== brandKey[matched]) return false
    matched += 1
    index += 1
  }
  if (matched < brandKey.length) return false

  if (!endsWithLatinLetterOrDigit(brandKey)) return true
  if (index >= text.length) return true
  return !isLatinLetterOrDigit(text[index])
}

export function dedupedBrandProduct(
  brand: string | null | undefined,
  product: string | null | undefined,
): string {
  const b = trimPart(brand)
  const p = trimPart(product)
  if (!b) return p
  if (!p) return b
  if (textStartsWithBrand(b, p)) {
    return p
  }
  return joinParts(b, p)
}

function solidContinuation(text: string): string {
  const value = trimPart(text)
  return value ? ` ${value}` : ''
}

/**
 * Max length for the thumbnail secondary segment (product or campaign).
 * Longer text crowds card imagery — fall back to brand-only.
 * Calibrated against live /work overlays (typical ≤18; crowded examples ≥20).
 */
export const THUMB_SECOND_LINE_MAX = 18

/**
 * Pick thumbnail secondary text: prefer product, else campaign, only when short enough.
 */
export function thumbSecondLine(
  product: string,
  campaign: string,
  maxLength: number = THUMB_SECOND_LINE_MAX,
): string {
  if (product && product.length <= maxLength) return product
  if (campaign && campaign.length <= maxLength) return campaign
  return ''
}

/**
 * Compile Brand / Product / Campaign [/ Hero Film] into thumb, header, full, and document titles.
 *
 * Rules:
 * - Full: Brand+Product + Campaign as solid text; if no campaign, Brand + Product
 *   When heroFilmTitle is set (multi-video): Brand+Product+Campaign + hero episode
 * - Header: Brand + (Campaign, else Product) — never includes heroFilmTitle
 * - Thumb: single-line `Brand Secondary` (product else short campaign); brand-only if secondary too long
 * - Document: `Brand Product – Campaign` (en-dash); hero episode is not part of the document title
 */
export function compileDisplayTitles(
  parts: DisplayTitleParts,
): CompiledDisplayTitles {
  const brand = trimPart(parts.brandName)
  const product = trimPart(parts.productName)
  const campaign = trimPart(parts.campaignTitle)
  const hero = trimPart(parts.heroFilmTitle)

  const brandProduct = joinParts(brand, product)
  // Prefer campaign for header (matches longTitle + live site); fall back to product.
  const headerSecondary = campaign || product
  const thumbSecondary = thumbSecondLine(product, campaign)

  const dedupedBrandProductStr = dedupedBrandProduct(brand, product)

  let longTitle = brand
  if (hero) {
    // Multi-video: series name, then the first-film episode.
    const solid = joinParts(dedupedBrandProductStr, campaign) || brand
    longTitle = `${solid}${solidContinuation(hero)}`
  } else if (campaign) {
    longTitle = `${brandProduct}${solidContinuation(campaign)}`
  } else if (product) {
    longTitle = `${brand}${solidContinuation(product)}`
  }

  let headerTitle = brand
  if (headerSecondary) {
    headerTitle = `${brand}${solidContinuation(headerSecondary)}`
  }

  // Product or campaign names sometimes already include the brand
  // ("Ulike Air 10", "Govee 点亮空间想象"). Reuse the same brand prefix
  // rule so thumbs do not repeat the brand.
  const thumbTitle = thumbSecondary
    ? dedupedBrandProduct(brand, thumbSecondary)
    : brand

  let documentTitle = dedupedBrandProductStr || brand
  if (campaign) {
    const head = dedupedBrandProductStr || brand
    documentTitle = head
      ? `${head} ${DOCUMENT_TITLE_DASH} ${campaign}`
      : campaign
  }

  return {
    thumbTitle,
    headerTitle,
    longTitle,
    documentTitle,
  }
}

/** True when at least brand is present (enough to compile). */
export function hasDisplayTitleParts(parts: DisplayTitleParts): boolean {
  return Boolean(trimPart(parts.brandName))
}
