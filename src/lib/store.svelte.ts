import type {
  AccentId,
  EducationEntry,
  ExperienceEntry,
  LanguageEntry,
  ListKind,
  PaperSize,
  ProjectEntry,
  CertificationEntry,
  Resume,
  SectionKind,
  SkillGroup,
  TemplateId,
} from './types';
import { ACCENTS, PAPER_SIZES, SECTION_KINDS, TEMPLATE_IDS, newResume } from './types';
import { DICTS, type Key, type UiLang } from './i18n';
import { sampleResume } from './sample';
import { APP_SLUG } from './site';
import { RESUME_KEY, UI_KEY } from './storage';
import { downloadFile, slugifyName, todayStamp, uid } from './utils';

/**
 * Global reactive state (Svelte 5 runes module).
 * One source of truth for the resume document, UI language, save state,
 * and the estimated printed page count reported by the preview.
 */

function loadResumeFromStorage(): Resume | null {
  try {
    const raw = localStorage.getItem(RESUME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Resume;
    if (!isValidResume(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export type Theme = 'auto' | 'light' | 'dark';

/** Interface preferences, with defaults for anything missing. */
function loadUiFromStorage(): { lang: UiLang; theme: Theme } {
  try {
    const parsed = JSON.parse(localStorage.getItem(UI_KEY) ?? '{}') as { lang?: string; theme?: string };
    return {
      lang: parsed.lang === 'id' ? 'id' : 'en',
      theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : 'auto',
    };
  } catch {
    return { lang: 'en', theme: 'auto' };
  }
}

/** Structural validation for imported and stored documents. Field-level
 *  damage is repaired by normalize(); this rejects only alien shapes. */
export function isValidResume(value: unknown): value is Resume {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  if (v.version !== 1) return false;
  if (typeof v.meta !== 'object' || v.meta === null) return false;
  if (typeof v.profile !== 'object' || v.profile === null) return false;
  for (const key of ['experience', 'education', 'skills', 'projects', 'certifications', 'languages'] as const) {
    if (!Array.isArray(v[key])) return false;
  }
  if (typeof v.sections !== 'object' || v.sections === null) return false;
  const sections = v.sections as Record<string, unknown>;
  if (!Array.isArray(sections.order) || typeof sections.hidden !== 'object') return false;
  const order = sections.order as string[];
  const known = order.every((k) => (SECTION_KINDS as string[]).includes(k));
  /* Duplicates would crash the keyed {#each} blocks in form and preview. */
  // Local validation only, never stored in $state.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const isPermutation = order.length === SECTION_KINDS.length && new Set(order).size === SECTION_KINDS.length;
  if (!known || !isPermutation) return false;
  return true;
}

/** Coerces anything non-string to an empty string so damaged fields never
 *  crash renderers that call .trim() on them. */
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Rebuilds one list section, dropping non-object items and regenerating
 *  missing or duplicate ids (duplicates break keyed rendering). */
function normalizeEntries<T>(
  list: unknown,
  map: (raw: Record<string, unknown>, id: string) => T,
): T[] {
  if (!Array.isArray(list)) return [];
  // Local dedup bookkeeping, never stored in $state.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of list) {
    if (typeof item !== 'object' || item === null) continue;
    const raw = item as Record<string, unknown>;
    let id = str(raw.id);
    if (id.length === 0 || seen.has(id)) id = uid();
    seen.add(id);
    out.push(map(raw, id));
  }
  return out;
}

/** Fills missing fields and repairs damaged ones so partial or
 *  hand-edited documents never crash the UI. */
export function normalize(resume: Resume): Resume {
  const meta = (typeof resume.meta === 'object' && resume.meta !== null ? resume.meta : {}) as Partial<Resume['meta']>;
  const paperLang = meta.paperLang === 'id' ? 'id' : 'en';
  const base = newResume(paperLang);
  const profile = resume.profile as unknown as Record<string, unknown>;
  const hidden = resume.sections.hidden as Record<string, unknown>;
  return {
    ...base,
    version: 1,
    meta: {
      template: TEMPLATE_IDS.includes(meta.template as TemplateId) ? (meta.template as TemplateId) : 'classic',
      accent: typeof meta.accent === 'string' && meta.accent in ACCENTS ? (meta.accent as AccentId) : 'blue',
      paperLang,
      size: typeof meta.size === 'string' && meta.size in PAPER_SIZES ? (meta.size as PaperSize) : 'm',
    },
    profile: {
      name: str(profile.name),
      title: str(profile.title),
      email: str(profile.email),
      phone: str(profile.phone),
      location: str(profile.location),
      website: str(profile.website),
      linkedin: str(profile.linkedin),
      github: str(profile.github),
      summary: str(profile.summary),
    },
    experience: normalizeEntries(resume.experience, (raw, id) => ({
      id,
      role: str(raw.role),
      company: str(raw.company),
      location: str(raw.location),
      start: str(raw.start),
      end: str(raw.end),
      current: raw.current === true,
      bullets: Array.isArray(raw.bullets) ? raw.bullets.filter((b): b is string => typeof b === 'string') : [],
    })),
    education: normalizeEntries(resume.education, (raw, id) => ({
      id,
      degree: str(raw.degree),
      school: str(raw.school),
      location: str(raw.location),
      start: str(raw.start),
      end: str(raw.end),
      detail: str(raw.detail),
    })),
    skills: normalizeEntries(resume.skills, (raw, id) => ({
      id,
      group: str(raw.group),
      items: str(raw.items),
    })),
    projects: normalizeEntries(resume.projects, (raw, id) => ({
      id,
      name: str(raw.name),
      link: str(raw.link),
      description: str(raw.description),
    })),
    certifications: normalizeEntries(resume.certifications, (raw, id) => ({
      id,
      name: str(raw.name),
      issuer: str(raw.issuer),
      year: str(raw.year),
    })),
    languages: normalizeEntries(resume.languages, (raw, id) => ({
      id,
      name: str(raw.name),
      level: str(raw.level),
    })),
    sections: {
      order: resume.sections.order,
      hidden: Object.fromEntries(
        SECTION_KINDS.map((k) => [k, hidden[k] === true]),
      ) as Record<SectionKind, boolean>,
    },
  };
}

export const ui = $state({
  lang: 'en' as UiLang,
  /** Active mobile tab. */
  tab: 'edit' as 'edit' | 'preview',
  saveState: 'idle' as 'idle' | 'saving' | 'saved' | 'error',
  /** Whether the welcome overlay is showing (only when nothing was saved yet). */
  welcome: false,
  /** Estimated printed pages, set by the preview after measuring the paper. */
  pages: null as number | null,
  /** Focus mode: editor hidden, preview fills the workspace. */
  focus: false,
  /** Preview zoom factor, or null to fit the paper to the pane. */
  zoom: null as number | null,
  theme: 'auto' as Theme,
  /** Editor sections folded by the visitor (this session only). */
  folded: {} as Partial<Record<SectionId, boolean>>,
});

/** Every section of the editor: the fixed profile plus the movable kinds. */
export type SectionId = 'profile' | SectionKind;

/** True when a document has no meaningful content (fresh or post-reset). */
export function isBlankResume(doc: Resume): boolean {
  return (
    doc.profile.name.trim().length === 0 &&
    doc.profile.summary.trim().length === 0 &&
    doc.experience.length === 0 &&
    doc.education.length === 0 &&
    doc.skills.length === 0 &&
    doc.projects.length === 0 &&
    doc.certifications.length === 0 &&
    doc.languages.length === 0
  );
}

/* Browser globals sit behind one guard: Astro renders this module on the
 * server, where no storage or document exists. Testing `localStorage`
 * directly would also trip Node's experimental storage warning. */
const isBrowser = typeof window !== 'undefined';

const stored = isBrowser ? loadResumeFromStorage() : null;
if (isBrowser) Object.assign(ui, loadUiFromStorage());
/* The static layout hardcodes lang="en"; sync it with the stored choice. */
if (isBrowser) document.documentElement.lang = ui.lang;
/* Repair before inspection: a damaged stored field must not crash boot. */
const initial = stored ? normalize(stored) : null;
ui.welcome = initial === null || isBlankResume(initial);

export const resume = $state<Resume>(initial ?? newResume(ui.lang));

/** Looks up interface copy and fills `{name}` slots. */
export function t(key: Key, slots: Record<string, string | number> = {}): string {
  return DICTS[ui.lang][key].replace(/\{(\w+)\}/g, (match, name: string) => String(slots[name] ?? match));
}

export function setLang(lang: UiLang): void {
  ui.lang = lang;
  document.documentElement.lang = lang;
  saveUi();
}

/** Layout.astro applies the stored theme before first paint the same way. */
export function setTheme(theme: Theme): void {
  ui.theme = theme;
  if (theme === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  saveUi();
}

function saveUi(): void {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify({ lang: ui.lang, theme: ui.theme }));
  } catch {
    /* A blocked store costs the preference, never the action. */
  }
}

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

let saveTimer: ReturnType<typeof setTimeout> | null = null;

let afterPersist: () => void = () => {};

/** Lets the CV library stamp its index whenever the open CV is written. */
export function onPersist(callback: () => void): void {
  afterPersist = callback;
}

export function persistNow(): void {
  try {
    localStorage.setItem(RESUME_KEY, JSON.stringify(resume));
    afterPersist();
    ui.saveState = 'saved';
  } catch {
    /* Quota or privacy-mode failures must surface honestly, not as "Saved". */
    ui.saveState = 'error';
  }
}

export function scheduleSave(): void {
  ui.saveState = 'saving';
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    persistNow();
  }, 350);
}

/** Writes immediately when a debounced save is still pending. */
export function flushSave(): void {
  if (saveTimer === null) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  persistNow();
}

if (isBrowser) {
  /* Never lose the trailing debounce window when the tab hides or closes. */
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });

  /* Cross-tab consistency: adopt valid documents written by other tabs so two
   * open tabs converge instead of silently overwriting each other. A removal
   * (reset in another tab) is not adopted: this tab keeps its state and would
   * re-create the key on the next edit, which is the safer resolution. */
  window.addEventListener('storage', (event) => {
    if (event.key !== RESUME_KEY || event.newValue === null) return;
    try {
      const parsed = JSON.parse(event.newValue) as unknown;
      if (!isValidResume(parsed)) return;
      if (JSON.stringify(parsed) === JSON.stringify(resume)) return;
      Object.assign(resume, normalize(parsed));
    } catch {
      /* Malformed external writes are ignored. */
    }
  });
}

export function exportResume(): void {
  const filename = `${APP_SLUG}-${slugifyName(resume.profile.name)}-${todayStamp()}.json`;
  downloadFile(filename, JSON.stringify(resume, null, 2));
}

export function importResumeText(text: string): { ok: true } | { ok: false } {
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!isValidResume(parsed)) return { ok: false };
    Object.assign(resume, normalize(parsed));
    /* An import that lands while the welcome overlay is open must dismiss it,
     * otherwise the overlay's "start blank" action would clobber the import. */
    ui.welcome = false;
    scheduleSave();
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function loadSample(): void {
  const doc = sampleResume();
  doc.meta.paperLang = ui.lang === 'en' ? 'en' : 'id';
  Object.assign(resume, doc);
  ui.welcome = false;
  scheduleSave();
}

/* ------------------------------------------------------------------ */
/* Section list operations                                             */
/* ------------------------------------------------------------------ */

function newEntry(kind: ListKind): ExperienceEntry | EducationEntry | SkillGroup | ProjectEntry | CertificationEntry | LanguageEntry {
  switch (kind) {
    case 'experience':
      return { id: uid(), role: '', company: '', location: '', start: '', end: '', current: false, bullets: [''] };
    case 'education':
      return { id: uid(), degree: '', school: '', location: '', start: '', end: '', detail: '' };
    case 'skills':
      return { id: uid(), group: '', items: '' };
    case 'projects':
      return { id: uid(), name: '', link: '', description: '' };
    case 'certifications':
      return { id: uid(), name: '', issuer: '', year: '' };
    case 'languages':
      return { id: uid(), name: '', level: '' };
  }
}

export function addEntry(kind: ListKind): void {
  const entry = newEntry(kind);
  switch (kind) {
    case 'experience': resume.experience.push(entry as ExperienceEntry); break;
    case 'education': resume.education.push(entry as EducationEntry); break;
    case 'skills': resume.skills.push(entry as SkillGroup); break;
    case 'projects': resume.projects.push(entry as ProjectEntry); break;
    case 'certifications': resume.certifications.push(entry as CertificationEntry); break;
    case 'languages': resume.languages.push(entry as LanguageEntry); break;
  }
  scheduleSave();
}

export function removeEntry(kind: ListKind, id: string): void {
  const list = getList(kind);
  const index = list.findIndex((entry) => entry.id === id);
  if (index !== -1) list.splice(index, 1);
  scheduleSave();
}

export function moveEntry(kind: ListKind, id: string, direction: -1 | 1): void {
  const list = getList(kind);
  const index = list.findIndex((entry) => entry.id === id);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= list.length) return;
  const [entry] = list.splice(index, 1);
  list.splice(target, 0, entry);
  scheduleSave();
}

function getList(kind: ListKind): Array<{ id: string }> {
  return resume[kind] as unknown as Array<{ id: string }>;
}

export function moveSection(kind: SectionKind, direction: -1 | 1): void {
  const order = resume.sections.order;
  const index = order.indexOf(kind);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= order.length) return;
  order.splice(index, 1);
  order.splice(target, 0, kind);
  scheduleSave();
}

export function toggleSection(kind: SectionKind): void {
  resume.sections.hidden[kind] = !resume.sections.hidden[kind];
  scheduleSave();
}
