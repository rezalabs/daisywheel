/** Small shared helpers. */

export function uid(): string {
  return crypto.randomUUID();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/** Splits a comma-separated skill string into trimmed, non-empty items. */
export function splitItems(items: string): string[] {
  return items
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function downloadFile(filename: string, contents: string, type = 'application/json'): void {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  /* Clean up late: removing the anchor or revoking the URL immediately
   * after click can cancel the download in some browsers. */
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 4000);
}

/** Lines of a pasted list, without the bullet characters they came with. */
export function splitPastedList(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[•◦▪‣·]\s*|[*–—-]\s+|\d+[.)]\s+)?/u, '').trim())
    .filter((line) => line.length > 0);
}

/** "Feb 2021 – Present", or whichever half is filled in. */
export function dateRange(start: string, end: string, current: boolean, present: string): string {
  const tail = current ? present : end.trim();
  if (!start.trim() && !tail) return '';
  return [start.trim(), tail].filter(Boolean).join(' – ');
}

export function slugifyName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'cv';
}

export function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}
