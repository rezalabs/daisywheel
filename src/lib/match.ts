import type { Resume } from './types';
import { toPlainText } from './plaintext';

/**
 * Compares a job ad with the CV by word, locally and without a model: count
 * the words the ad repeats, drop the ones every ad contains, and look each
 * remaining one up in the CV. It is a reading aid, not a prediction.
 */

/** Function words in both interface languages. */
const STOPWORDS = `
a about above across after again all also am an and any are as at be been being below between both but by can could did
do does doing down during each etc few for from further had has have having he her here hers him his how i if in into is
it its just like may me more most must my no nor not of off on once only or other our out over own per same she should
so some such than that the their them then there these they this those through to too under until up us use using very
via was we were what when where which while who whom why will with within without would you your yours new well every
ada adalah agar akan anda antara apa atas atau bagi bahwa banyak baru beberapa bila bisa bukan dalam dan dapat dari
dengan di harus hingga ini itu jika juga kami kamu karena ke kepada ketika kita lain lebih maka maupun mereka
merupakan namun oleh pada para pernah saat saja sangat sebagai sebuah secara sehingga sejak seluruh semua seperti serta
setiap sudah suatu tanpa telah tentang terhadap tersebut tidak untuk yaitu yang
`;

/** Words nearly every ad uses, which say nothing about the job. */
const BOILERPLATE = `
ability able apply applicant applicants application based benefit benefits best bonus candidate candidates career client
company competitive culture day days degree description duties employee employees employer environment equal equivalent
excellent experience experienced familiar full good great help hiring hour hours ideal including job join knowledge
level looking make minimum month months need needed offer opportunity opportunities part people plus position preferred
please proven provide related relevant required requirement requirements responsibilities responsible role salary send
skill skills strong team teams time understanding want week weeks work working workplace world year years
bring build care clear collaborate comfortable contribute create deliver drive enjoy ensure environment fast find grow
help know large lead learn love maintain manage matter new others own passion play provide ready report run serve share
similar solve someone start support take thing think together track travel try type value want way world write
bekerja benefit calon dibutuhkan diutamakan fasilitas gaji hari jam kandidat karyawan karier kemampuan kerja kirim
kualifikasi lamaran lokasi lowongan maksimal memiliki memahami mampu minimal pelamar pendidikan pengalaman perusahaan
persyaratan posisi syarat tahun tanggung jawab tim usia
`;

const LISTED = new Set(`${STOPWORDS} ${BOILERPLATE}`.split(/\s+/).filter(Boolean));
/** Listed words are ignored in every inflection: "know" covers "knows". */
const IGNORED = new Set([...LISTED].flatMap((word) => [word, stem(word)]));

/** An ad shorter than this has no emphasis to read. */
const MIN_AD_WORDS = 12;
const MAX_TERMS = 24;

interface Term {
  /** The word as the ad first writes it, for display. */
  label: string;
  stems: string[];
  count: number;
}

export interface MatchResult {
  matched: string[];
  missing: string[];
}

/** A slash between two short halves makes one term (A/B, CI/CD, UI/UX). Longer
 *  ones separate words, so "HTML/CSS" on a CV answers for "CSS". */
const SLASH_TERM = String.raw`(?<![\p{L}\p{N}./])[\p{L}\p{N}]{1,3}/[\p{L}\p{N}]{1,3}(?![\p{L}\p{N}+#/])`;
/** Words keep the marks that carry meaning in job ads: C++, C#, Node.js. */
const TOKEN = new RegExp(String.raw`${SLASH_TERM}|[\p{L}\p{N}][\p{L}\p{N}+#.'’-]*`, 'gu');
const SLASH = new RegExp(`(${SLASH_TERM})|/`, 'gu');

function words(text: string): string[] {
  return (text.match(TOKEN) ?? []).map((w) => w.replace(/[.'’-]+$/, '')).filter(Boolean);
}

/** Folds English inflections together (designs, designed, designing). */
export function stem(word: string): string {
  const w = word.toLowerCase().replace(/['’]s$/, '');
  if (w.includes('/')) return w;
  if (w.length < 5) return w.length === 4 ? w.replace(/([^s])s$/, '$1') : w;
  return w
    .replace(/ies$/, 'y')
    .replace(/(ing|ed|es|s)$/, '')
    .replace(/(.)\1$/, '$1')
    .replace(/e$/, '');
}

const isIgnored = (word: string): boolean => {
  const lower = word.toLowerCase();
  /* A slash term is noise only when both halves are listed words: "and/or".
   * Their stems are no guide, since "being" leaves "b", the B of "A/B". */
  if (lower.includes('/')) return lower.split('/').every((half) => LISTED.has(half));
  return IGNORED.has(lower) || IGNORED.has(stem(lower));
};

const isTerm = (word: string): boolean => word.length > 1 && !/^[\d.+/-]+$/.test(word) && !isIgnored(word);

/** "A/B" or "I/O": names nothing without the word after it. */
const isLetterPair = (word: string): boolean => /^.\/.$/u.test(word);

export function keyTerms(ad: string): Term[] {
  const singles = new Map<string, Term>();
  const pairs = new Map<string, Term>();
  const count = (map: Map<string, Term>, label: string, stems: string[]) => {
    const key = stems.join(' ');
    const term = map.get(key) ?? { label, stems, count: 0 };
    term.count++;
    map.set(key, term);
  };

  /* Pairs must not reach across a line break, punctuation, or a slash that
   * separates words. */
  const lines = ad.replace(SLASH, (_slash, term: string | undefined) => term ?? '\n');
  for (const phrase of lines.split(/[\n,;:()•|]+|[.!?]\s/)) {
    const list = words(phrase);
    for (let i = 0; i < list.length; i++) {
      const word = list[i];
      if (!isTerm(word)) continue;
      const next = list[i + 1];
      if (next && isTerm(next)) {
        /* Counted once, as one term: neither half stands for it. */
        if (isLetterPair(word)) {
          count(singles, `${word} ${next}`, [stem(word), stem(next)]);
          i++;
          continue;
        }
        if (!isLetterPair(next)) count(pairs, `${word} ${next}`, [stem(word), stem(next)]);
      }
      count(singles, word, [stem(word)]);
    }
  }

  const phrases = [...pairs.values()].filter((p) => p.count > 1);
  /* "Design system" twice should not also be listed as "design". */
  for (const phrase of phrases) {
    for (const part of phrase.stems) {
      const single = singles.get(part);
      if (single) single.count -= phrase.count;
    }
  }
  return [...phrases, ...[...singles.values()].filter((s) => s.count > 0)]
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_TERMS);
}

/** Null while the ad is too short to say anything. */
export function matchJobAd(ad: string, resume: Resume): MatchResult | null {
  if (words(ad).length < MIN_AD_WORDS) return null;
  /* The CV is read twice: slash terms whole, and with every slash as a space. */
  const text = toPlainText(resume);
  const readings = [text, text.replaceAll('/', ' ')].map((t) => ` ${words(t).map(stem).join(' ')} `);
  const has = (phrase: string) => readings.some((cv) => cv.includes(` ${phrase} `));
  /* "UI/UX" is also there when the CV writes UI and UX apart. */
  const hasHalves = (stems: string[]) => {
    const halves = stems.length === 1 && !isLetterPair(stems[0]) ? stems[0].split('/') : [];
    return halves.length === 2 && halves.every(has);
  };
  const result: MatchResult = { matched: [], missing: [] };
  for (const term of keyTerms(ad)) {
    (has(term.stems.join(' ')) || hasHalves(term.stems) ? result.matched : result.missing).push(term.label);
  }
  return result;
}
