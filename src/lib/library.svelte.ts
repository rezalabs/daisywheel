import {
  flushSave,
  isValidResume,
  normalize,
  onPersist,
  persistNow,
  resume,
  t,
  ui,
} from './store.svelte';
import { checkpoint, switchHistory } from './history.svelte';
import { newResume, type Resume } from './types';
import { DOC_PREFIX, LIBRARY_KEY } from './storage';
import { uid } from './utils';

/**
 * Several CVs in one browser. The open CV lives under RESUME_KEY. The
 * others sit under DOC_PREFIX plus their id, and LIBRARY_KEY is the index: names, dates, and each CV's job ad.
 */

/** Id of a visitor's first CV. It is fixed so that two tabs building the
 *  first index at the same time agree. */
const FIRST_ID = 'main';

export interface LibraryEntry {
  id: string;
  /** Name chosen by the visitor; empty means "derive it from the CV". */
  label: string;
  /** Last derived name, so CVs that are not open can still be listed. */
  hint: string;
  updatedAt: number;
  /** Job ad this CV is being matched against. */
  job: string;
}

interface Library {
  activeId: string;
  docs: LibraryEntry[];
}

const isBrowser = typeof window !== 'undefined';

const entryFor = (id: string, patch: Partial<LibraryEntry> = {}): LibraryEntry => ({
  id,
  label: '',
  hint: '',
  updatedAt: Date.now(),
  job: '',
  ...patch,
});

function parseLibrary(raw: string | null): Library | null {
  try {
    const v = JSON.parse(raw ?? 'null') as { activeId?: unknown; docs?: unknown } | null;
    if (!v || typeof v.activeId !== 'string' || !Array.isArray(v.docs)) return null;
    const text = (x: unknown) => (typeof x === 'string' ? x : '');
    const docs = (v.docs as unknown[])
      .filter((d): d is Record<string, unknown> => typeof d === 'object' && d !== null && typeof (d as { id?: unknown }).id === 'string')
      .map((d) =>
        entryFor(d.id as string, {
          label: text(d.label),
          hint: text(d.hint),
          job: text(d.job),
          updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : Date.now(),
        }),
      );
    if (new Set(docs.map((d) => d.id)).size !== docs.length) return null;
    if (!docs.some((d) => d.id === v.activeId)) return null;
    return { activeId: v.activeId, docs };
  } catch {
    return null;
  }
}

/** Reads the index and re-lists any stored CV it does not mention, so a
 *  damaged index can never hide someone's work. */
function loadLibrary(): Library {
  const fallback: Library = { activeId: FIRST_ID, docs: [entryFor(FIRST_ID)] };
  if (!isBrowser) return fallback;
  try {
    const lib = parseLibrary(localStorage.getItem(LIBRARY_KEY)) ?? fallback;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(DOC_PREFIX)) continue;
      const id = key.slice(DOC_PREFIX.length);
      if (!lib.docs.some((d) => d.id === id)) lib.docs.push(entryFor(id, { hint: hintOf(readDoc(id)) }));
    }
    /* An entry whose content is gone would only lead to an error. */
    lib.docs = lib.docs.filter((d) => d.id === lib.activeId || localStorage.getItem(DOC_PREFIX + d.id) !== null);
    return lib;
  } catch {
    return fallback;
  }
}

function readDoc(id: string): Resume | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(DOC_PREFIX + id) ?? 'null') as unknown;
    return isValidResume(parsed) ? normalize(parsed) : null;
  } catch {
    return null;
  }
}

function hintOf(doc: Resume | null): string {
  return doc ? doc.profile.title.trim() || doc.profile.name.trim() : '';
}

export const library = $state<Library>(loadLibrary());

export function activeEntry(): LibraryEntry {
  return library.docs.find((d) => d.id === library.activeId) ?? library.docs[0];
}

export function docName(entry: LibraryEntry): string {
  const hint = entry.id === library.activeId ? hintOf(resume) : entry.hint;
  return entry.label.trim() || hint || t('lib.untitled');
}

function saveLibrary(): void {
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
}

/** Makes `doc` the open CV under `id`. Everything is written before the
 *  screen changes; if the browser refuses, nothing moves. */
function open(id: string, doc: Resume): boolean {
  flushSave();
  checkpoint();
  const previousId = library.activeId;
  const previousKey = DOC_PREFIX + previousId;
  try {
    localStorage.setItem(previousKey, JSON.stringify(resume));
    activeEntry().hint = hintOf(resume);
    library.activeId = id;
    Object.assign(resume, doc);
    persistNow();
    if (ui.saveState === 'error') throw new Error('storage refused the write');
    localStorage.removeItem(DOC_PREFIX + id);
  } catch {
    const previous = readDoc(previousId);
    library.activeId = previousId;
    if (previous) Object.assign(resume, previous);
    localStorage.removeItem(previousKey);
    persistNow();
    return false;
  }
  switchHistory(id);
  ui.welcome = false;
  ui.zoom = null;
  return true;
}

export function openDoc(id: string): boolean {
  if (id === library.activeId) return true;
  const doc = readDoc(id);
  return doc !== null && open(id, doc);
}

function add(doc: Resume, patch: Partial<LibraryEntry>): boolean {
  const entry = entryFor(uid(), patch);
  library.docs.push(entry);
  if (open(entry.id, doc)) return true;
  library.docs = library.docs.filter((d) => d.id !== entry.id);
  return false;
}

export function createDoc(): boolean {
  return add(newResume(ui.lang), {});
}

/** Copies a CV (with its job ad) and opens the copy. */
export function duplicateDoc(id: string): boolean {
  const source = library.docs.find((d) => d.id === id);
  const doc = id === library.activeId ? ($state.snapshot(resume) as Resume) : readDoc(id);
  if (!source || !doc) return false;
  return add(doc, { label: t('lib.copy', { name: docName(source) }), job: source.job });
}

export function renameDoc(id: string, label: string): void {
  const entry = library.docs.find((d) => d.id === id);
  if (!entry) return;
  entry.label = label.trim();
  trySaveLibrary();
}

export interface RemovedDoc {
  entry: LibraryEntry;
  index: number;
  doc: Resume;
}

/** Deletes a CV and returns what undo needs. The last CV cannot be deleted;
 *  "Start over" empties it instead. */
export function removeDoc(id: string): RemovedDoc | null {
  if (library.docs.length < 2) return null;
  const index = library.docs.findIndex((d) => d.id === id);
  if (index === -1) return null;
  if (id === library.activeId) {
    const neighbour = library.docs[index + 1] ?? library.docs[index - 1];
    if (!openDoc(neighbour.id)) return null;
  }
  const doc = readDoc(id);
  if (!doc) return null;
  const [entry] = library.docs.splice(index, 1);
  localStorage.removeItem(DOC_PREFIX + id);
  trySaveLibrary();
  return { entry: $state.snapshot(entry), index, doc };
}

export function restoreDoc({ entry, index, doc }: RemovedDoc): boolean {
  try {
    localStorage.setItem(DOC_PREFIX + entry.id, JSON.stringify(doc));
    library.docs.splice(index, 0, entry);
    saveLibrary();
    return true;
  } catch {
    return false;
  }
}

export function setJobAd(text: string): void {
  activeEntry().job = text;
  trySaveLibrary();
}

function trySaveLibrary(): void {
  try {
    saveLibrary();
  } catch {
    ui.saveState = 'error';
  }
}

if (isBrowser) {
  switchHistory(library.activeId);
  onPersist(() => {
    const entry = activeEntry();
    entry.updatedAt = Date.now();
    entry.hint = hintOf(resume);
    saveLibrary();
  });
  /* The open CV itself is synced between tabs in the store; this keeps the
   * list, the names, and which one is open in step with it. */
  window.addEventListener('storage', (event) => {
    if (event.key !== LIBRARY_KEY) return;
    const incoming = parseLibrary(event.newValue);
    if (!incoming) return;
    const switched = incoming.activeId !== library.activeId;
    Object.assign(library, incoming);
    if (switched) switchHistory(incoming.activeId);
  });
}
