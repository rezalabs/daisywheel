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

/** Listed words are ignored in every inflection: "know" covers "knows". */
const IGNORED = new Set(`${STOPWORDS} ${BOILERPLATE}`.split(/\s+/).filter(Boolean).flatMap((word) => [word, stem(word)]));

/** An ad shorter than this has no emphasis to read. */
const MIN_AD_WORDS = 12;
const MAX_TERMS = 24;

interface Term {
  /** The word as the ad writes it most recently, for display. */
  label: string;
  stems: string[];
  count: number;
}

export interface MatchResult {
  matched: string[];
  missing: string[];
}

/** Words keep the marks that carry meaning in job ads: C++, C#, Node.js, UI/UX. */
function words(text: string): string[] {
  return (text.match(/[\p{L}\p{N}][\p{L}\p{N}+#.'’-]*/gu) ?? []).map((w) => w.replace(/[.'’-]+$/, '')).filter(Boolean);
}

/** Folds English inflections together (designs, designed, designing). */
export function stem(word: string): string {
  const w = word.toLowerCase().replace(/['’]s$/, '');
  if (w.length < 5) return w.length === 4 ? w.replace(/([^s])s$/, '$1') : w;
  return w
    .replace(/ies$/, 'y')
    .replace(/(ing|ed|es|s)$/, '')
    .replace(/(.)\1$/, '$1')
    .replace(/e$/, '');
}

const isTerm = (word: string): boolean =>
  word.length > 1 && !/^[\d.+-]+$/.test(word) && !IGNORED.has(word.toLowerCase()) && !IGNORED.has(stem(word));

export function keyTerms(ad: string): Term[] {
  const singles = new Map<string, Term>();
  const pairs = new Map<string, Term>();
  const count = (map: Map<string, Term>, label: string, stems: string[]) => {
    const key = stems.join(' ');
    const term = map.get(key) ?? { label, stems, count: 0 };
    term.count++;
    map.set(key, term);
  };

  /* Pairs must not reach across a line break or punctuation. */
  for (const phrase of ad.split(/[\n,;:()•|/]+|[.!?]\s/)) {
    const list = words(phrase);
    list.forEach((word, i) => {
      if (!isTerm(word)) return;
      count(singles, word, [stem(word)]);
      const next = list[i + 1];
      if (next && isTerm(next)) count(pairs, `${word} ${next}`, [stem(word), stem(next)]);
    });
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
  /* Slashes separate words, so "HTML/CSS" on the CV answers for "CSS". */
  const cv = ` ${words(toPlainText(resume)).map(stem).join(' ')} `;
  const result: MatchResult = { matched: [], missing: [] };
  for (const term of keyTerms(ad)) {
    (cv.includes(` ${term.stems.join(' ')} `) ? result.matched : result.missing).push(term.label);
  }
  return result;
}
