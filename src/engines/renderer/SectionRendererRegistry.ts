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
import type { SectionComponent } from "./types";

/**
 * Registry of pure React JSX section renderers (Phase 3.6 Shared PortfolioRenderer).
 * Replaces dangerouslySetInnerHTML section rendering incrementally across Tranches A -> B -> C
 * while preserving 100% DOM, visual, inline-editing, and standalone export parity.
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
