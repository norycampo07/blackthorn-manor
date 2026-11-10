export type NarrativePage = { start: number; end: number };

/**
 * `fits` measures real rendered text, with the continuation control only when
 * another page remains. Ranges retain the original text, including whitespace.
 */
export function paginateMeasuredNarrative(
  text: string,
  fits: (text: string, hasMore: boolean) => boolean,
): NarrativePage[] {
  if (!text || fits(text, false)) return [{ start: 0, end: text.length }];

  const wordEnds = Array.from(text.matchAll(/\S+\s*/g), match => match.index! + match[0].length);
  const pages: NarrativePage[] = [];
  let start = 0;

  while (start < text.length) {
    if (fits(text.slice(start), false)) {
      pages.push({ start, end: text.length });
      break;
    }
    const ends = wordEnds.filter(end => end > start);
    let low = 0;
    let high = ends.length - 1;
    let end = start;
    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      const candidate = ends[middle];
      if (fits(text.slice(start, candidate), candidate < text.length)) {
        end = candidate;
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }

    // Preserve paragraph or sentence breaks whenever they fit the current page.
    if (end > start) {
      const candidate = text.slice(start, end);
      const paragraphs = Array.from(candidate.matchAll(/\n\s*\n/g));
      const sentences = Array.from(candidate.matchAll(/[.!?]["'”’)]*(?:\s+|$)/g));
      const breaks = paragraphs.length ? paragraphs : sentences;
      const last = breaks.at(-1);
      if (last && candidate.slice(0, last.index).trim()) {
        end = start + last.index! + last[0].length;
      }
    } else {
      // A very long unbroken word still progresses without dropping characters.
      low = start + 1;
      high = ends[0] ?? text.length;
      end = low;
      while (low <= high) {
        const middle = Math.floor((low + high) / 2);
        if (fits(text.slice(start, middle), middle < text.length)) {
          end = middle;
          low = middle + 1;
        } else {
          high = middle - 1;
        }
      }
    }
    pages.push({ start, end });
    start = end;
  }
  return pages;
}
