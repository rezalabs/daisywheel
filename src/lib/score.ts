import type { Resume } from './types';
import { countWords, splitItems } from './utils';

/**
 * Heuristic ATS-readiness score. Pure logic, no i18n: components localize
 * the returned check keys. The score is deliberately labeled "indicative".
 */

export type CheckKey =
  | 'contact'
  | 'title'
  | 'summary'
  | 'experience'
  | 'dates'
  | 'bullets'
  | 'quant'
  | 'verbs'
  | 'skills'
  | 'education'
  | 'links'
  | 'length';

interface CheckResult {
  key: CheckKey;
  pass: boolean;
  weight: number;
}

export interface ScoreResult {
  total: number;
  band: 0 | 1 | 2 | 3;
  checks: CheckResult[];
  failed: CheckKey[];
}

export const WEIGHTS: Record<CheckKey, number> = {
  contact: 15,
  title: 5,
  summary: 10,
  experience: 10,
  dates: 5,
  bullets: 10,
  quant: 10,
  verbs: 5,
  skills: 10,
  education: 5,
  links: 5,
  length: 10,
};

/** Every check in petal order, clockwise from the top of the wheel. */
export const CHECK_KEYS = Object.keys(WEIGHTS) as CheckKey[];

/** Thresholds the editor shows as live counters. */
export const MIN_SUMMARY_WORDS = 20;
export const MIN_SKILLS = 8;

/** Action-verb stems in Indonesian and English, matched on the first word. */
const ACTION_VERBS = new Set([
  // Indonesian
  'merancang', 'memimpin', 'membangun', 'membuat', 'meningkatkan', 'meningkat',
  'mengembangkan', 'meluncurkan', 'mengelola', 'mengatur', 'menganalisis',
  'mengoptimalkan', 'mengotomatiskan', 'mengoordinasikan', 'menulis',
  'mendesain', 'mengajar', 'membimbing', 'mendirikan', 'merampingkan',
  'mempercepat', 'memperbaiki', 'mengurangi', 'menambah', 'memperbarui',
  'menyiapkan', 'menyusun', 'menangani', 'menciptakan', 'memperkenalkan',
  'merilis', 'mengawasi', 'mengevaluasi', 'mengintegrasikan', 'melatih',
  // English
  'led', 'managed', 'built', 'designed', 'created', 'improved', 'increased',
  'reduced', 'launched', 'developed', 'implemented', 'delivered', 'owned',
  'drove', 'grew', 'optimized', 'automated', 'coordinated', 'negotiated',
  'analyzed', 'migrated', 'scaled', 'wrote', 'taught', 'mentored', 'founded',
  'reorganized', 'streamlined', 'spearheaded', 'established', 'maintained',
  'supported', 'tested', 'deployed', 'researched', 'planned', 'shipped',
  'cut', 'raised', 'saved', 'introduced', 'presented', 'trained', 'standardized',
]);

const clean = (s: string) => s.trim();

const filled = (s: string) => clean(s).length > 0;

function firstWord(text: string): string {
  const stripped = text.trim().replace(/^[^\p{L}\d]+/u, '');
  const word = stripped.split(/\s+/)[0] ?? '';
  return word.toLowerCase().replace(/[^a-z]/g, '');
}

function allBullets(resume: Resume): string[] {
  return resume.experience.flatMap((e) =>
    filled(e.role) || filled(e.company) ? e.bullets.filter(filled) : [],
  );
}

export function computeScore(resume: Resume, pages: number | null): ScoreResult {
  const p = resume.profile;
  const filledExp = resume.experience.filter((e) => filled(e.role) || filled(e.company));
  const filledEdu = resume.education.filter((e) => filled(e.degree) || filled(e.school));
  const bullets = allBullets(resume);
  const skillCount = resume.skills.reduce((n, g) => n + splitItems(g.items).length, 0);

  const datesOk =
    filledExp.every((e) => filled(e.start) && (filled(e.end) || e.current)) &&
    filledEdu.every((e) => filled(e.start)) &&
    filledExp.length + filledEdu.length > 0;

  const raw: Array<{ key: CheckKey; pass: boolean }> = [
    { key: 'contact', pass: filled(p.name) && filled(p.email) && filled(p.phone) },
    { key: 'title', pass: filled(p.title) },
    { key: 'summary', pass: countWords(p.summary) >= MIN_SUMMARY_WORDS },
    { key: 'experience', pass: filledExp.length >= 1 },
    { key: 'dates', pass: datesOk },
    { key: 'bullets', pass: bullets.length > 0 && filledExp.every((e) => e.bullets.filter(filled).length >= 2) },
    { key: 'quant', pass: bullets.length > 0 && bullets.some((b) => /\d/.test(b)) },
    {
      key: 'verbs',
      pass: bullets.length > 0 && bullets.some((b) => ACTION_VERBS.has(firstWord(b))),
    },
    { key: 'skills', pass: skillCount >= MIN_SKILLS },
    { key: 'education', pass: filledEdu.length >= 1 },
    { key: 'links', pass: filled(p.website) || filled(p.linkedin) || filled(p.github) },
    { key: 'length', pass: pages === null ? true : pages <= 2 },
  ];
  const checks: CheckResult[] = raw.map((c) => ({ ...c, weight: WEIGHTS[c.key] }));

  const total = checks.reduce((sum, c) => sum + (c.pass ? c.weight : 0), 0);

  return {
    total,
    band: bandOf(total),
    checks,
    failed: checks.filter((c) => !c.pass).map((c) => c.key),
  };
}

export function bandOf(total: number): ScoreResult['band'] {
  return total < 40 ? 0 : total < 70 ? 1 : total < 85 ? 2 : 3;
}
