/**
 * Plain-paragraph Portable Text → header intro string.
 *
 * Awards and Our Industry store a short intro as body paragraphs. Anything
 * other than normal paragraph blocks is out of scope for that header slot.
 */

import { stegaClean } from '@sanity/client/stega';
import { getPortableTextBlockPlainText } from '@/lib/video-url';

type PortableTextLike = {
  _type?: string;
  style?: string;
  listItem?: string;
  children?: unknown;
};

export function plainParagraphIntro(
  blocks?: readonly unknown[] | null,
): string | undefined {
  if (!blocks?.length) return undefined;

  const paragraphs: string[] = [];

  for (const block of blocks) {
    const row = block as PortableTextLike;
    const type = stegaClean(row._type ?? '');
    const style = stegaClean(row.style ?? 'normal');
    if (type !== 'block' || style !== 'normal' || row.listItem) {
      throw new Error(
        'Page body holds more than plain paragraphs; header intro cannot be extracted.',
      );
    }
    const text = stegaClean(
      getPortableTextBlockPlainText({
        _type: 'block',
        children: row.children,
      }),
    )
      .replace(/\s+/g, ' ')
      .trim();
    if (text) paragraphs.push(text);
  }

  return paragraphs.length ? paragraphs.join(' ') : undefined;
}

/**
 * Lift only the first body block into a header intro when it is a plain
 * paragraph. Later headings stay in the body. Draft stega is stripped so the
 * style check still matches in preview.
 */
export function firstPlainParagraphIntro(
  blocks?: readonly unknown[] | null,
): { intro?: string; blocks: readonly unknown[] } {
  if (!blocks?.length) return { blocks: blocks ?? [] };

  const first = blocks[0] as PortableTextLike;
  const type = stegaClean(first._type ?? '');
  const style = stegaClean(first.style ?? 'normal');
  if (type !== 'block' || style !== 'normal' || first.listItem) {
    return { blocks };
  }

  const text = stegaClean(
    getPortableTextBlockPlainText({
      _type: 'block',
      children: first.children,
    }),
  )
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return { blocks };

  return { intro: text, blocks: blocks.slice(1) };
}
