import {
  AboutSection,
  BroadsheetHeroSection,
  CertificationsSection,
  FaqSplitSection,
  HeroSection,
  IndexTableSection,
  NavbarSection,
  PillNavSection,
  ServicesSection,
  SkillsSection,
  StatementFooterSection,
  TechnologiesSection,
  TerminalHeroSection,
  ZenHeroSection,
} from "./sections/TrancheASections";
import {
  BentoSection,
  BlankContainerSection,
  BlankDividerSection,
  BlankFooterSection,
  BlankNavbarSection,
  DeckHeroSection,
  DualHeroSection,
  MasonrySection,
} from "./sections/TrancheBSections";
import {
  BrutalHeroSection,
  ContactSection,
  CyberHeroSection,
  ExperienceSection,
  OsDesktopSection,
  PolaroidBoardSection,
  ProjectsSection,
} from "./sections/TrancheCSections";
import type { SectionComponent } from "./types";

/**
 * Registry of pure React JSX section renderers (Phase 3.6 Shared PortfolioRenderer).
 * Covers 100% of all 32 section types across all 15 templates, Blank wireframes, and
 * Surprise Me portfolios with zero dangerouslySetInnerHTML in the live editor canvas.
 */
export const REACT_SECTION_RENDERERS: Readonly<Record<string, SectionComponent>> = {
  // Tranche A (Noir Monochrome, Wabi-Sabi Zen, Terminal CLI, Swiss Archive, Editorial Broadsheet + shared sections)
  navbar: NavbarSection,
  "pill-nav": PillNavSection,
  hero: HeroSection,
  "zen-hero": ZenHeroSection,
  "terminal-hero": TerminalHeroSection,
  "broadsheet-hero": BroadsheetHeroSection,
  "index-table": IndexTableSection,
  "statement-footer": StatementFooterSection,
  about: AboutSection,
  skills: SkillsSection,
  technologies: TechnologiesSection,
  certifications: CertificationsSection,
  "faq-split": FaqSplitSection,
  services: ServicesSection,

  // Tranche B (Bento Grid Hub, Dual Identity, Kinetic Gallery, Masonry Wall, Sticky Sidebar + Blank wireframes)
  "deck-hero": DeckHeroSection,
  "dual-hero": DualHeroSection,
  bento: BentoSection,
  masonry: MasonrySection,
  "blank-navbar": BlankNavbarSection,
  "blank-hero": BlankContainerSection,
  "blank-full": BlankContainerSection,
  "blank-half": BlankContainerSection,
  "blank-third": BlankContainerSection,
  "blank-divider": BlankDividerSection,
  "blank-footer": BlankFooterSection,

  // Tranche C (Neo-Brutalist Zine, Polaroid Desk, Cyber-HUD, Retro OS, Liquid Glass + Multi-Variant Projects/Experience/Contact)
  "brutal-hero": BrutalHeroSection,
  "polaroid-board": PolaroidBoardSection,
  "cyber-hero": CyberHeroSection,
  "os-desktop": OsDesktopSection,
  experience: ExperienceSection,
  projects: ProjectsSection,
  contact: ContactSection,
};

export function getReactSectionRenderer(type: string): SectionComponent | null {
  return REACT_SECTION_RENDERERS[type] ?? null;
}

export function hasReactSectionRenderer(type: string): boolean {
  return Boolean(REACT_SECTION_RENDERERS[type]);
}

export function listReactRenderedSectionTypes(): string[] {
  return Object.keys(REACT_SECTION_RENDERERS);
}
