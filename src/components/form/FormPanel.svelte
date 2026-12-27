<script lang="ts">
  import { flip } from 'svelte/animate';
  import ProfileSection from './sections/ProfileSection.svelte';
  import SummarySection from './sections/SummarySection.svelte';
  import ExperienceSection from './sections/ExperienceSection.svelte';
  import EducationSection from './sections/EducationSection.svelte';
  import SkillsSection from './sections/SkillsSection.svelte';
  import ProjectsSection from './sections/ProjectsSection.svelte';
  import CertificationsSection from './sections/CertificationsSection.svelte';
  import LanguagesSection from './sections/LanguagesSection.svelte';
  import SectionNav from './SectionNav.svelte';
  import { resume } from '../../lib/store.svelte';
  import { shuffle } from '../../lib/motion';
  import type { SectionKind, SectionProps } from '../../lib/section-types';

  const SECTION_COMPONENTS: Record<SectionKind, SectionProps> = {
    summary: SummarySection,
    experience: ExperienceSection,
    education: EducationSection,
    skills: SkillsSection,
    projects: ProjectsSection,
    certifications: CertificationsSection,
    languages: LanguagesSection,
  };
</script>

<SectionNav />
<div class="form-panel">
  <ProfileSection />
  {#each resume.sections.order as kind (kind)}
    {@const Section = SECTION_COMPONENTS[kind]}
    <div animate:flip={shuffle()}><Section /></div>
  {/each}
</div>

<style>
  .form-panel {
    display: flex;
    flex-direction: column;
    max-width: 620px;
    margin: 0 auto;
    padding: 0 var(--space-5) var(--space-7);
  }
  @media (max-width: 480px) {
    .form-panel { padding: 0 var(--space-4) var(--space-7); }
  }
</style>
