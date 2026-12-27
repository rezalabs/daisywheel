import type { Resume } from './types';

/**
 * Example document shown when the user picks "Try the sample".
 * Content is realistic: quantified bullets, action verbs, complete dates.
 */
export function sampleResume(): Resume {
  return {
    version: 1,
    meta: { template: 'modern', accent: 'blue', paperLang: 'en', size: 'm' },
    profile: {
      name: 'Rani Wijaya',
      title: 'Senior Product Designer',
      email: 'rani.wijaya@email.com',
      phone: '+62 812 3456 7890',
      location: 'Jakarta, Indonesia',
      website: 'raniwijaya.design',
      linkedin: 'linkedin.com/in/raniwijaya',
      github: 'github.com/raniwijaya',
      summary:
        'Product designer with 6 years of experience building digital financial services for 2 million active users. Used to leading end-to-end user research and turning findings into measurable product decisions.',
    },
    experience: [
      {
        id: 'exp-1',
        role: 'Senior Product Designer',
        company: 'Tokopedia',
        location: 'Jakarta',
        start: 'Feb 2021',
        end: '',
        current: true,
        bullets: [
          'Led the redesign of the NFC payment flow, raising conversion 18% within two quarters',
          'Built a design system used by 40+ engineers and cut feature release time 30%',
          'Delivered 60+ user research sessions per year and wrote the team research playbook',
        ],
      },
      {
        id: 'exp-2',
        role: 'Product Designer',
        company: 'OVO',
        location: 'Jakarta',
        start: 'Mar 2019',
        end: 'Jan 2021',
        current: false,
        bullets: [
          'Reduced e-wallet onboarding drop-off 25%',
          'Coordinated 3 cross-functional squads to launch the top-up feature',
        ],
      },
      {
        id: 'exp-3',
        role: 'UX Designer',
        company: 'Kata.ai',
        location: 'Jakarta',
        start: 'Jul 2017',
        end: 'Feb 2019',
        current: false,
        bullets: [
          'Built chatbot prototypes for 12 enterprise HR teams',
          'Created 200+ UI components in a documented design pattern library',
        ],
      },
    ],
    education: [
      {
        id: 'edu-1',
        degree: 'BSc Visual Communication Design',
        school: 'Bandung Institute of Technology',
        location: 'Bandung',
        start: '2013',
        end: '2017',
        detail: 'GPA 3.7; thesis on banking app accessibility',
      },
    ],
    skills: [
      {
        id: 'skl-1',
        group: 'Design',
        items: 'Figma, Design system, Prototyping, User research, Usability testing',
      },
      {
        id: 'skl-2',
        group: 'Collaboration',
        items: 'Workshop facilitation, RFC writing, Mentoring junior designers',
      },
      {
        id: 'skl-3',
        group: 'Technical',
        items: 'Basic HTML/CSS, Google Analytics, Basic SQL',
      },
    ],
    projects: [
      {
        id: 'prj-1',
        name: 'UMKM Catalog',
        link: 'github.com/raniwijaya/katalog',
        description: 'Catalog app for 120 local small businesses, used by 8 marketplaces.',
      },
      {
        id: 'prj-2',
        name: 'DesignOps Kit',
        link: 'raniwijaya.design/designops',
        description: 'Open source design operations guide with 1.4k GitHub stars.',
      },
    ],
    certifications: [
      { id: 'crt-1', name: 'Google UX Design Certificate', issuer: 'Google', year: '2022' },
      { id: 'crt-2', name: 'Certified Professional Scrum Master I', issuer: 'Scrum.org', year: '2021' },
    ],
    languages: [
      { id: 'lng-1', name: 'Indonesian', level: 'Native speaker' },
      { id: 'lng-2', name: 'English', level: 'Professional (C1)' },
    ],
    sections: {
      order: ['summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'languages'],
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
