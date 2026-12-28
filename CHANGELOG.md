# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-29

### Added

- Link RezaLabs from the welcome screen and CV menu credits.

### Changed

- Remove the redundant privacy sentence from the welcome screen and keep the credit separator in the accessible text.
- Shorten the sample CV so it prints on one page in every template.
- Print each date, link, and issuer right after its title instead of at the right edge of the page.
- Tighten the letter spacing of the printed section headings.
- Describe in each score tip what the check actually looks for, and label the top score band "Strong CV!" instead of "ATS-ready!".

### Fixed

- Keep section headings as whole words and dates with their jobs when software reads the text of the PDF.
- Treat short slash terms such as A/B testing, CI/CD, and UI/UX as terms when matching a job ad.
- Show every section shortcut above the editor on wider screens.
- Keep the page in place in a PDF saved right after switching templates.
- Say in the English page warning that it applies from three pages, matching the Indonesian text.

## [0.1.1] - 2026-12-27

### Fixed

- Keep the welcome screen copy close to the wheel on low, wide windows.

## [0.1.0] - 2026-12-27

First version.

### Added

- Live A4 preview: a real 210 x 297 mm page, scaled to the viewport, with the printed page breaks marked on it.
- Three single-column templates (Classic, Modern, Compact), three text sizes, and five accent colors.
- ATS score, drawn as a wheel with one petal per check, built from twelve transparent checks covering contact details, dates, bullet quality, quantified impact, action verbs, skills, links, and length, with a concrete tip for every failed check.
- Editor for profile, summary, experience, education, skills, projects, certifications, and languages, with section reordering, hiding, and entry reordering.
- Autosave to `localStorage`, writing immediately when the tab is hidden or closed, and adopting valid writes from other tabs so open tabs converge.
- JSON export and import, including drag-and-drop import anywhere on the page, a 1 MB limit, structural validation, field-level repair, and an overwrite confirmation.
- Print pipeline in pure CSS: the paper is the only element that prints, accent colors are preserved, and entries never split across pages.
- English and Bahasa Indonesia interface with a separate paper language for the printed CV.
- Focus mode for reviewing the paper, mobile editor and preview tabs, full keyboard support for the tabs pattern, and reduced-motion handling.
- Static 404 page, canonical link, and Open Graph metadata derived from the configured production origin.
- Several CVs per browser: create, duplicate, rename, delete, and switch.
- Undo and redo, kept separately for each CV, and an Undo button after deleting, importing, or starting over.
- A button on every failed check that takes you to the field or setting that fixes it.
- Job ad matching, a plain-text view with copy and download, and live word and skill counters.
- Preview zoom.
- List editing for bullets: Enter splits, Backspace joins, Alt with an arrow reorders, and a pasted list becomes separate bullets.
- A strip for jumping between sections.
- Day and night themes, offline use, an installable app manifest, and a warning when the browser refuses to save.
- "Open a saved file" and the theme switch on the welcome screen.
