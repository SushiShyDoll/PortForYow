import type { SectionInstance, SidebarData, ThemeConfig } from "@/types/editor";

export interface RenderContext {
  sections: SectionInstance[];
  theme: ThemeConfig;
  sidebarData: SidebarData;
  isEdit: boolean;
  isExport?: boolean;
}

const SECTION_NAV_LABELS: Record<string, string> = {
  bento: "Overview",
  "deck-hero": "Home",
  "os-desktop": "Desktop",
  "broadsheet-hero": "Edition",
  "terminal-hero": "Shell",
  "brutal-hero": "Zine",
  "zen-hero": "Monograph",
  "polaroid-board": "Desk",
  "cyber-hero": "HUD",
  about: "About",
  projects: "Projects",
  services: "Services",
  experience: "Experience",
  masonry: "Gallery",
  "index-table": "Archive",
  skills: "Skills",
  technologies: "Tech",
  certifications: "Certs",
  "faq-split": "FAQ",
  contact: "Contact",
  "statement-footer": "Contact",
};

export function getNavLinksFromSections(ctx: RenderContext): { id: string; label: string }[] {
  const seen = new Set<string>();
  const out: { id: string; label: string }[] = [];
  ctx.sections.forEach((s) => {
    const label = SECTION_NAV_LABELS[s.type];
    if (!label || seen.has(label)) return;
    seen.add(label);
    out.push({
      id: s.type === "contact" || s.type === "statement-footer" ? "pf-contact" : s.id,
      label,
    });
  });
  return out;
}

export function resolveNavOptions(
  sec: SectionInstance,
  ctx: RenderContext,
  targetCount = 4
): { label: string; href: string }[] {
  const rawNavItems = sec.data.navItems;
  if (Array.isArray(rawNavItems) && rawNavItems.length > 0) {
    return rawNavItems as { label: string; href: string }[];
  }
  const base = getNavLinksFromSections(ctx)
    .filter((l) => l.label !== "Contact")
    .map((l) => ({ label: l.label, href: `#${l.id}` }));

  const fallbacks = [
    { label: "Home", href: "#top" },
    { label: "Work", href: "#top" },
    { label: "About", href: "#top" },
    { label: "Services", href: "#top" },
    { label: "Resume", href: "#top" },
  ];
  const used = new Set(base.map((b) => b.label.toLowerCase()));
  for (const fb of fallbacks) {
    if (base.length >= targetCount) break;
    if (!used.has(fb.label.toLowerCase())) {
      base.push(fb);
      used.add(fb.label.toLowerCase());
    }
  }
  return base.slice(0, targetCount);
}
