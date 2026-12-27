import { PAPER } from './i18n';
import type { Resume, SectionKind } from './types';
import { dateRange, splitItems } from './utils';

/**
 * The CV as plain text, in paper order and with the paper's own headings.
 * It follows the same "is this entry filled in" rules as Preview.svelte, so
 * what you read here is what is on the page.
 */

const has = (s: string) => s.trim().length > 0;
const join = (parts: string[], separator: string) => parts.map((s) => s.trim()).filter(Boolean).join(separator);

function sectionBlocks(resume: Resume, kind: SectionKind): string[] {
  const { present } = PAPER[resume.meta.paperLang];
  switch (kind) {
    case 'summary':
      return has(resume.profile.summary) ? [resume.profile.summary.trim()] : [];
    case 'experience':
      return resume.experience
        .filter((e) => has(e.role) || has(e.company))
        .map((e) =>
          join(
            [
              e.role,
              join([e.company, e.location], ', '),
              dateRange(e.start, e.end, e.current, present),
              ...e.bullets.filter(has).map((b) => `- ${b.trim()}`),
            ],
            '\n',
          ),
        );
    case 'education':
      return resume.education
        .filter((e) => has(e.degree) || has(e.school))
        .map((e) =>
          join([e.degree, join([e.school, e.location], ', '), dateRange(e.start, e.end, false, present), e.detail], '\n'),
        );
    case 'skills': {
      const rows = resume.skills
        .filter((g) => has(g.items))
        .map((g) => join([g.group, splitItems(g.items).join(', ')], ': '));
      return rows.length > 0 ? [rows.join('\n')] : [];
    }
    case 'projects':
      return resume.projects.filter((p) => has(p.name)).map((p) => join([p.name, p.link, p.description], '\n'));
    case 'certifications': {
      const rows = resume.certifications.filter((c) => has(c.name)).map((c) => join([c.name, c.issuer, c.year], ', '));
      return rows.length > 0 ? [rows.join('\n')] : [];
    }
    case 'languages': {
      const rows = resume.languages
        .filter((l) => has(l.name))
        .map((l) => (has(l.level) ? `${l.name.trim()} (${l.level.trim()})` : l.name.trim()));
      return rows.length > 0 ? [rows.join('\n')] : [];
    }
  }
}

export function toPlainText(resume: Resume): string {
  const p = resume.profile;
  const head = join([p.name, p.title, p.email, p.phone, p.location, p.website, p.linkedin, p.github], '\n');
  const headings = PAPER[resume.meta.paperLang];
  const sections = resume.sections.order
    .filter((kind) => !resume.sections.hidden[kind])
    .map((kind) => ({ kind, blocks: sectionBlocks(resume, kind) }))
    .filter(({ blocks }) => blocks.length > 0)
    .map(({ kind, blocks }) => `${headings[kind].toUpperCase()}\n\n${blocks.join('\n\n')}`);
  return [head, ...sections].filter(Boolean).join('\n\n\n');
}
