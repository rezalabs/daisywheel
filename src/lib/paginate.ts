/**
 * Predicts where the browser will break the printed CV, so the preview can
 * mark it. It mirrors the print rules in global.css: an entry never splits,
 * and a section heading never stays behind on its own.
 */

export interface Block {
  top: number;
  bottom: number;
  /** Section headings: `break-after: avoid`. */
  heading?: boolean;
}

/**
 * @param blocks unbreakable blocks in reading order, measured from the top of
 *   the printed content
 * @param pageHeight printable height of one page
 * @returns the offset of every page break; the page count is one more
 */
export function paginate(blocks: Block[], pageHeight: number): number[] {
  const breaks: number[] = [];
  let pageStart = 0;
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    while (block.bottom - pageStart > pageHeight) {
      let at = block.top;
      /* Pull the heading along when it sits directly above the break. */
      if (blocks[i - 1]?.heading && blocks[i - 1].top > pageStart) at = blocks[i - 1].top;
      /* A block taller than a page has to split, wherever it lands. */
      if (at <= pageStart) at = pageStart + pageHeight;
      breaks.push(at);
      pageStart = at;
    }
  }
  return breaks;
}
