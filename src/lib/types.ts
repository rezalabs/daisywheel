/**
 * Data model for a resume document.
 * The shape is intentionally plain (JSON-serializable) so documents can be
 * exported, imported, and versioned for migration.
 */

export type TemplateId = 'classic' | 'modern' | 'compact';

/** Every known template, for validating imported documents. */
export const TEMPLATE_IDS: TemplateId[] = ['classic', 'modern', 'compact'];

/** Text size of the printed paper. */
export type PaperSize = 's' | 'm' | 'l';

/** Multiplier applied to every font size on the paper. Small buys back
 *  roughly three lines per page; large stays under a 12px (9pt) body. */
export const PAPER_SIZES: Record<PaperSize, number> = { s: 0.94, m: 1, l: 1.08 };

export type SectionKind =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages';

export const SECTION_KINDS: SectionKind[] = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'languages',
];

interface Profile {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
  summary: string;
}

export interface ExperienceEntry {
  id: string;
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  current: boolean;
  bullets: string[];
}

export interface EducationEntry {
  id: string;
  degree: string;
  school: string;
  location: string;
  start: string;
  end: string;
  detail: string;
}

export interface SkillGroup {
  id: string;
  group: string;
  items: string;
}

export interface ProjectEntry {
  id: string;
  name: string;
  link: string;
  description: string;
}

export interface CertificationEntry {
  id: string;
  name: string;
  issuer: string;
  year: string;
}

export interface LanguageEntry {
  id: string;
  name: string;
  level: string;
}

export interface Resume {
  version: 1;
  meta: {
    template: TemplateId;
    /** Accent color id for the modern template. */
    accent: AccentId;
    /** Language of the printed paper (headings and present-tense marker). */
    paperLang: 'id' | 'en';
    /** Text size of the paper; normalize() falls back to 'm'. */
    size: PaperSize;
  };
  profile: Profile;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  skills: SkillGroup[];
  projects: ProjectEntry[];
  certifications: CertificationEntry[];
  languages: LanguageEntry[];
  sections: {
    order: SectionKind[];
    hidden: Record<SectionKind, boolean>;
  };
}

export type AccentId = 'ink' | 'blue' | 'teal' | 'coral' | 'burgundy';

export const ACCENTS: Record<AccentId, { hex: string; label: string }> = {
  ink: { hex: '#2A3145', label: 'Ink' },
  blue: { hex: '#2F5FA8', label: 'Blue' },
  teal: { hex: '#147D71', label: 'Teal' },
  coral: { hex: '#C24A26', label: 'Coral' },
  burgundy: { hex: '#8C3A50', label: 'Burgundy' },
};

/** Keys used to index every list-valued section. */
export type ListKind =
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages';

function emptyProfile(): Profile {
  return {
    name: '',
    title: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    linkedin: '',
    github: '',
    summary: '',
  };
}

export function newResume(paperLang: 'id' | 'en'): Resume {
  return {
    version: 1,
    meta: { template: 'classic', accent: 'blue', paperLang, size: 'm' },
    profile: emptyProfile(),
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    languages: [],
    sections: {
      order: [...SECTION_KINDS],
      hidden: {
        summary: false,
        experience: false,
        education: false,
        skills: false,
        projects: false,
        certifications: false,
        languages: false,
      },
    },
  };
}
