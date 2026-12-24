import type { MeyuPose } from "@/components/common/MeyuMascot";
import {
  executeEditorCommands,
  type EditorCommand,
} from "@/features/meyu/commandBus";
import { useEditorStore } from "@/stores/editorStore";
import type { TemplateId } from "@/types/template";

export interface MeyuReply {
  text: string;
  receipts: string[];
  allowUndo: boolean;
  mood: MeyuPose;
  status: string;
}

export interface MeyuCommandProvider {
  name: string;
  processPrompt: (rawPrompt: string) => Promise<MeyuReply>;
}

const SECTION_ALIASES: { type: string; label: string; patterns: RegExp[] }[] = [
  { type: "navbar", label: "Navigation Bar", patterns: [/\bnav(?:bar|igation)?\b/i, /\bheader\b/i, /\bmenu\b/i] },
  { type: "dual-hero", label: "50/50 Dual Split Hero", patterns: [/\bdual[\s-]?hero\b/i, /\bsplit[\s-]?hero\b/i, /\b50\s*\/\s*50\b/i] },
  { type: "hero", label: "Hero Identity", patterns: [/\bhero\b/i, /\bintro\b/i, /\bbanner\b/i] },
  { type: "bento", label: "Bento Grid", patterns: [/\bbento\b/i, /\bdashboard\b/i] },
  { type: "about", label: "About Me", patterns: [/\babout(?:\s+me)?\b/i, /\bstory\b/i, /\bbio\s+section\b/i] },
  { type: "experience", label: "Experience Timeline", patterns: [/\bexperience\b/i, /\btimeline\b/i, /\bwork\s+history\b/i, /\bresume\b/i] },
  { type: "masonry", label: "Masonry Visual Wall", patterns: [/\bmasonry\b/i, /\bgallery\b/i, /\bphoto\s+wall\b/i] },
  { type: "index-table", label: "Swiss Project Index", patterns: [/\bswiss\b/i, /\bindex[\s-]?table\b/i, /\barchive\s+table\b/i, /\bdirectory\b/i] },
  { type: "projects", label: "Projects Showcase", patterns: [/\bprojects?\b/i, /\bcase\s+stud(?:y|ies)\b/i, /\bwork\s+cards?\b/i] },
  { type: "skills", label: "Skills Index", patterns: [/\bskills?\b/i, /\bcapabilities\b/i] },
  { type: "technologies", label: "Technologies Grid", patterns: [/\btech(?:nolog(?:y|ies)|stack|\s+stack)?\b/i, /\btools?\s+grid\b/i] },
  { type: "certifications", label: "Certifications", patterns: [/\bcert(?:ification)?s?\b/i, /\bcredentials?\b/i, /\bawards?\b/i] },
  { type: "terminal-hero", label: "Terminal CLI Shell", patterns: [/\bterminal\b/i, /\bcli\b/i, /\bshell\b/i, /\bhacker\b/i] },
  { type: "brutal-hero", label: "Neo-Brutalist Zine", patterns: [/\bbrutal(?:ist|ism)?\b/i, /\bzine\b/i] },
  { type: "zen-hero", label: "Wabi-Sabi Zen Spread", patterns: [/\bzen\b/i, /\bwabi[\s-]?sabi\b/i, /\bjapanese\b/i] },
  { type: "polaroid-board", label: "Polaroid Scrapbook", patterns: [/\bpolaroid\b/i, /\bscrapbook\b/i] },
  { type: "cyber-hero", label: "Cyber-Grid Telemetry HUD", patterns: [/\bcyber(?:punk|hud)?\b/i, /\bhud\b/i, /\btelemetry\b/i] },
  { type: "contact", label: "Contact Me", patterns: [/\bcontact\b/i, /\bfooter\b/i, /\bget\s+in\s+touch\b/i] },
];

/** All 15 portfolio architectures mapped to their authoritative TemplateId. */
const ARCH_TO_TEMPLATE: Record<string, TemplateId> = {
  "terminal-cli": "terminal-cli",
  "brutal-zine": "neo-brutal-zine",
  "zen-minimal": "wabi-sabi-zen",
  "polaroid-board": "polaroid-studio",
  "cyber-hud": "cyber-hud",
  "gallery-deck": "kinetic-gallery",
  "retro-os": "retro-os",
  broadsheet: "editorial-broadsheet",
  "liquid-glass": "liquid-glass",
  editorial: "noir-editorial",
  "swiss-index": "swiss-index",
  sidebar: "sidebar-command",
  bento: "bento-hub",
  masonry: "masonry-wall",
  "dual-split": "dual-craft",
};

const NAMED_COLORS: Record<string, string> = {
  teal: "#4E7276",
  "slate teal": "#4E7276",
  "icy blue": "#9AB8C9",
  "ice blue": "#9AB8C9",
  blue: "#4A7C9B",
  navy: "#162436",
  indigo: "#6366F1",
  purple: "#7C3AED",
  violet: "#8B5CF6",
  charcoal: "#1E2226",
  graphite: "#2D3339",
  black: "#111111",
  white: "#FFFFFF",
  ivory: "#F7F7F5",
  paper: "#F7F7F5",
  cream: "#FAF6EE",
  silver: "#C5CDD2",
  gray: "#6B7280",
  grey: "#6B7280",
  sage: "#7D968A",
  green: "#2F7A5B",
  emerald: "#10B981",
  coral: "#E06D53",
  red: "#C94A4A",
  rose: "#D96B83",
  gold: "#C89B3C",
  amber: "#D97706",
  orange: "#E06D3B",
};

const MEYU_PALETTES = {
  meyuLight: {
    name: "Meyu Atelier Light",
    bg: "#F7F7F5",
    surface: "#FFFFFF",
    text: "#1E2226",
    muted: "#505860",
    accent: "#4E7276",
    firstName: "#768089",
  },
  meyuDark: {
    name: "Meyu Graphite Dark",
    bg: "#1E2226",
    surface: "#282E34",
    text: "#F4F6F7",
    muted: "#A3B0B8",
    accent: "#9AB8C9",
    firstName: "#7E94A0",
  },
};

function findMentionedSections(prompt: string) {
  const found: { type: string; label: string }[] = [];
  for (const entry of SECTION_ALIASES) {
    if (entry.patterns.some((re) => re.test(prompt))) {
      if (entry.type === "hero" && found.some((f) => f.type === "dual-hero")) continue;
      found.push({ type: entry.type, label: entry.label });
    }
  }
  return found;
}

function extractRole(prompt: string): string | null {
  if (/\b(designer|ui\/?ux|ux|ui|product\s+design|brand|art\s+director|graphic)\b/i.test(prompt)) return "designer";
  if (/\b(photo(?:grapher)?|video|film|creator|3d|illustrator|artist|motion|creative)\b/i.test(prompt)) return "creative";
  if (/\b(data|analyst|cloud|ml|ai\s+engineer|scientist|analytics|devops)\b/i.test(prompt)) return "data";
  if (/\b(founder|strategist|pm|product\s+manager|entrepreneur|consultant|lead)\b/i.test(prompt)) return "founder";
  if (/\b(engineer|developer|dev|programmer|coder|full[\s-]?stack|frontend|backend|software)\b/i.test(prompt)) return "engineer";
  return null;
}

function extractArchitecture(prompt: string): string | null {
  if (/\b(terminal|cli|unix|shell|bash)\b/i.test(prompt)) return "terminal-cli";
  if (/\b(brutal(?:ist|ism)?|zine)\b/i.test(prompt)) return "brutal-zine";
  if (/\b(zen|wabi[\s-]?sabi|japanese|washi)\b/i.test(prompt)) return "zen-minimal";
  if (/\b(polaroid|scrapbook|corkboard)\b/i.test(prompt)) return "polaroid-board";
  if (/\b(cyber(?:punk|hud)?|hud|telemetry|sci-?fi)\b/i.test(prompt)) return "cyber-hud";
  if (/\b(retro|desktop|os|windows?)\b/i.test(prompt)) return "retro-os";
  if (/\b(broadsheet|newspaper|chronicle|magazine)\b/i.test(prompt)) return "broadsheet";
  if (/\b(glass|aurora|frosted|liquid)\b/i.test(prompt)) return "liquid-glass";
  if (/\b(deck|kinetic|card\s+deck)\b/i.test(prompt)) return "gallery-deck";
  if (/\bbento\b/i.test(prompt)) return "bento";
  if (/\b(sidebar|side\s+nav|sticky\s+side)\b/i.test(prompt)) return "sidebar";
  if (/\b(dual|50\s*\/\s*50|split\s+identity|two[\s-]?craft)\b/i.test(prompt)) return "dual-split";
  if (/\b(swiss|index|archive\s+table|directory)\b/i.test(prompt)) return "swiss-index";
  if (/\b(masonry|gallery\s+wall|photo\s+wall|staggered)\b/i.test(prompt)) return "masonry";
  if (/\b(editorial|noir|portrait|centered|minimal(?:ist)?)\b/i.test(prompt)) return "editorial";
  return null;
}

function extractPersonName(prompt: string): { first: string; last: string } | null {
  const patterns = [
    /(?:my\s+name\s+is|call\s+me|change\s+(?:my\s+)?name\s+to|set\s+(?:my\s+)?name\s+to|rename\s+(?:me|hero|portfolio)\s+to|name\s*[:=]\s*|for\s+)([A-Z][a-zA-Z'-]+(?:\s+[A-Z][a-zA-Z'-]+)?)/,
    /(?:change\s+(?:my\s+)?name\s+to|set\s+(?:my\s+)?name\s+to|my\s+name\s+is)\s+([a-zA-Z'-]+(?:\s+[a-zA-Z'-]+)?)/i,
  ];
  const stopWords =
    /^(a|an|the|my|me|our|dark|light|minimal|modern|editorial|bento|creative|software|product|web|portfolio|designer|engineer|developer|photographer|freelance|student)$/i;
  for (const re of patterns) {
    const m = prompt.match(re);
    if (m && m[1]) {
      const parts = m[1].trim().split(/\s+/).filter((w) => !stopWords.test(w));
      if (parts.length >= 1) {
        const first = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
        const last = parts[1] ? parts[1].charAt(0).toUpperCase() + parts[1].slice(1) : "";
        return { first, last };
      }
    }
  }
  return null;
}

function extractHexOrColor(text: string): string | null {
  const hexMatch = text.match(/#[0-9a-fA-F]{6}\b/);
  if (hexMatch) return hexMatch[0].toUpperCase();
  const lower = text.toLowerCase();
  for (const [name, hex] of Object.entries(NAMED_COLORS)) {
    if (new RegExp(`\\b${name.replace(/\s+/g, "\\s+")}\\b`, "i").test(lower)) {
      return hex;
    }
  }
  return null;
}

function collectThemeCommands(prompt: string): EditorCommand[] {
  const cmds: EditorCommand[] = [];

  if (/\b(meyu|portforyow|icy\s+teal|icy\s+blue|slate\s+teal)\b/i.test(prompt)) {
    const dark = /\b(dark|charcoal|graphite|night)\b/i.test(prompt);
    const pal = dark ? MEYU_PALETTES.meyuDark : MEYU_PALETTES.meyuLight;
    cmds.push({ type: "update_theme", patch: pal, label: `Applied ${pal.name} palette` });
  } else if (/\b(ivory|light\s+(?:mode|theme)|white\s+theme|clean\s+light)\b/i.test(prompt)) {
    cmds.push({ type: "apply_palette", paletteKey: "ivory" });
  } else if (/\b(midnight|indigo)\b/i.test(prompt)) {
    cmds.push({ type: "apply_palette", paletteKey: "midnight" });
  } else if (/\b(warm\s+atelier|vermilion|warm\s+paper)\b/i.test(prompt)) {
    cmds.push({ type: "apply_palette", paletteKey: "atelier" });
  } else if (/\b(botanical|sage|forest|emerald)\b/i.test(prompt)) {
    cmds.push({ type: "apply_palette", paletteKey: "botanical" });
  } else if (/\b(crimson|velvet|rose|plum)\b/i.test(prompt)) {
    cmds.push({ type: "apply_palette", paletteKey: "crimson" });
  } else if (/\b(noir|dark\s+(?:mode|theme)|monochrome|charcoal\s+theme)\b/i.test(prompt)) {
    cmds.push({ type: "apply_palette", paletteKey: "noir" });
  }

  const bgMatch = prompt.match(/(?:background|bg|page\s+color)\s+(?:to\s+|in\s+)?(#[0-9a-fA-F]{6}|[a-z]+(?:\s+[a-z]+)?)/i);
  if (bgMatch) {
    const col = extractHexOrColor(bgMatch[1]);
    if (col) cmds.push({ type: "update_theme", patch: { bg: col }, label: `Set page background to ${col}` });
  }

  const accentMatch = prompt.match(/(?:accent(?:\s+color)?|highlight(?:\s+color)?)\s+(?:to\s+|in\s+)?(#[0-9a-fA-F]{6}|[a-z]+(?:\s+[a-z]+)?)/i);
  if (accentMatch) {
    const col = extractHexOrColor(accentMatch[1]);
    if (col) cmds.push({ type: "update_theme", patch: { accent: col }, label: `Set accent color to ${col}` });
  }

  const textMatch = prompt.match(/(?:text\s+color|font\s+color|ink)\s+(?:to\s+)?(#[0-9a-fA-F]{6}|[a-z]+(?:\s+[a-z]+)?)/i);
  if (textMatch) {
    const col = extractHexOrColor(textMatch[1]);
    if (col) cmds.push({ type: "update_theme", patch: { text: col }, label: `Set text color to ${col}` });
  }

  if (/\b(serif|instrument\s+serif|atelier\s+font|editorial\s+serif)\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { font: "atelier", headingFont: "", bodyFont: "" }, label: "Switched typography to Instrument Serif + Jakarta" });
  } else if (/\b(mono(?:space)?|jetbrains|tech\s+font|code\s+font)\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { font: "tech", headingFont: "", bodyFont: "" }, label: "Switched typography to JetBrains Mono + Clean" });
  } else if (/\b(montserrat|playfair|bold\s+uppercase)\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { font: "editorial", headingFont: "", bodyFont: "" }, label: "Switched typography to Montserrat + Playfair" });
  }

  if (/\b(brutal(?:ist)?|hard\s+shadow|offset\s+shadow)\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { surfaceStyle: "brutal" }, label: "Applied Neo-Brutalist surface style" });
  } else if (/\b(elevated|soft\s+shadow|floating\s+cards?)\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { surfaceStyle: "elevated" }, label: "Applied Soft Elevated card surfaces" });
  } else if (/\b(hairline|flat\s+border|crisp\s+border)\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { surfaceStyle: "hairline" }, label: "Applied Editorial Hairline borders" });
  }

  if (/\b(sharp\s+corners?|square\s+corners?|boxy)\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { radius: "6px" }, label: "Set corner radius to Sharp (6px)" });
  } else if (/\b(soft\s+corners?|very\s+rounded|pill\s+cards?)\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { radius: "32px" }, label: "Set corner radius to Soft (32px)" });
  } else if (/\b(smooth\s+corners?|medium\s+rounded)\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { radius: "20px" }, label: "Set corner radius to Smooth (20px)" });
  }

  if (/\b(use|switch\s+to|enable)\s+(?:a\s+)?(?:sticky\s+)?sidebar(?:\s+layout)?\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { shell: "sidebar" }, label: "Switched page shell to Sticky Sidebar" });
  } else if (/\b(top[\s-]?down|standard\s+layout|remove\s+sidebar)\b/i.test(prompt)) {
    cmds.push({ type: "update_theme", patch: { shell: "standard" }, label: "Switched page shell to Top-Down standard" });
  }

  return cmds;
}

export const regexMeyuProvider: MeyuCommandProvider = {
  name: "meyu-regex-v2",

  async processPrompt(rawPrompt: string): Promise<MeyuReply> {
    const prompt = rawPrompt.trim();
    const state = useEditorStore.getState();

    // A. Undo / Redo
    if (/^\s*(undo|revert|go\s+back|ctrl\+?z)\b/i.test(prompt)) {
      const res = executeEditorCommands([{ type: "undo" }]);
      return res.mutated
        ? { text: "Done! I've stepped back to your previous canvas state.", receipts: res.receipts, allowUndo: false, mood: "working", status: "Reverted previous action" }
        : { text: "You're already at the earliest point in your current editing history.", receipts: [], allowUndo: false, mood: "confused", status: "Ready" };
    }
    if (/^\s*(redo|ctrl\+?y)\b/i.test(prompt)) {
      const res = executeEditorCommands([{ type: "redo" }]);
      return res.mutated
        ? { text: "Restored! I've re-applied that edit.", receipts: res.receipts, allowUndo: false, mood: "working", status: "Restored edit" }
        : { text: "There's nothing further ahead to redo right now.", receipts: [], allowUndo: false, mood: "confused", status: "Ready" };
    }

    // B. Device & Preview Mode
    if (/\b(mobile\s+(?:view|mode|layout|preview)|switch\s+to\s+mobile)\b/i.test(prompt)) {
      const res = executeEditorCommands([{ type: "set_device", device: "mobile" }]);
      return { text: "Switched the canvas to **Mobile** layout so you can inspect or fine-tune touch spacing.", receipts: res.receipts, allowUndo: false, mood: "working", status: "Mobile canvas" };
    }
    if (/\b(desktop\s+(?:view|mode|layout)|switch\s+to\s+desktop)\b/i.test(prompt)) {
      const res = executeEditorCommands([{ type: "set_device", device: "desktop" }]);
      return { text: "Switched back to the **Desktop** canvas.", receipts: res.receipts, allowUndo: false, mood: "working", status: "Desktop canvas" };
    }
    if (/\b(enter|open|switch\s+to)\s+preview\b/i.test(prompt)) {
      const res = executeEditorCommands([{ type: "set_edit_mode", editMode: "preview" }]);
      return { text: "Preview mode is active! Ask me anytime to return to Edit mode.", receipts: res.receipts, allowUndo: false, mood: "presenting", status: "Preview mode" };
    }
    if (/\b(back\s+to\s+edit|edit\s+mode)\b/i.test(prompt)) {
      const res = executeEditorCommands([{ type: "set_edit_mode", editMode: "edit" }]);
      return { text: "Back in **Edit mode** — ready for your next change.", receipts: res.receipts, allowUndo: false, mood: "working", status: "Edit mode" };
    }

    // C. Status / Help
    if (/^\s*(help|what\s+can\s+you\s+do|status|what\s+sections|summarize|review)\b/i.test(prompt)) {
      const list = state.sections.length
        ? state.sections.map((s, idx) => `${idx + 1}. ${s.type}`).join(", ")
        : "none yet (blank canvas)";
      return {
        text: `Your canvas currently has **${state.sections.length} section(s)**: ${list}.\nTheme: **${state.theme.font}** typography, **${state.theme.surfaceStyle}** cards, **${state.theme.shell}** shell.\nTry asking me:\n• "Design a light bento portfolio for Maya Chen, product designer"\n• "Add an experience timeline and contact section"\n• "Change accent color to #4E7276 and use serif font"\n• "Delete this section" or "Clear the canvas"`,
        receipts: [],
        allowUndo: false,
        mood: "presenting",
        status: "Ready to design",
      };
    }

    // C2. Side-by-side Split Row
    if (/\b(side[\s-]?by[\s-]?side|split\s+row|combine\s+.+\s+(?:into|in)\s+one|pair\s+.+\s+(?:and|with)|next\s+to\s+each\s+other|put\s+.+\s+next\s+to)\b/i.test(prompt)) {
      const mentioned = findMentionedSections(prompt).filter(
        (m) => !["navbar", "pill-nav", "statement-footer", "os-desktop"].includes(m.type)
      );
      const left = mentioned[0]?.type ?? "projects";
      const right = mentioned[1]?.type ?? "about";
      const res = executeEditorCommands([{ type: "pair_split_row", leftType: left, rightType: right, leftSpan: 7, rightSpan: 5 }]);
      return {
        text: `Done! I placed **${left} (60%)** and **${right} (40%)** side-by-side in one split row.`,
        receipts: res.receipts,
        allowUndo: true,
        mood: "celebrating",
        status: "Paired two sections side-by-side",
      };
    }

    // D. Clear canvas
    if (/\b(clear(?:\s+all|\s+the\s+canvas|\s+page|\s+everything)?|start\s+(?:over|from\s+blank|fresh)|wipe\s+canvas|delete\s+everything|remove\s+all\s+sections)\b/i.test(prompt)) {
      const res = executeEditorCommands([{ type: "clear_canvas" }]);
      return {
        text: "All clear! I've reset your workspace to a fresh blank canvas. Tell me what you'd like to build next.",
        receipts: res.receipts,
        allowUndo: true,
        mood: "encouraging",
        status: "Canvas cleared",
      };
    }

    // E. Full Portfolio Build
    const wantsFullBuild =
      /\b(design|create|build|generate|make|craft|set\s+up)\b/i.test(prompt) &&
      /\b(portfolio|site|website|page|layout|template)\b/i.test(prompt);

    if (wantsFullBuild) {
      const roleKey = extractRole(prompt) || "engineer";
      const arch =
        extractArchitecture(prompt) ||
        (roleKey === "creative" ? "masonry" : roleKey === "designer" ? "bento" : "editorial");
      const nameObj = extractPersonName(prompt) || { first: "Alex", last: "Rivera" };
      const themeCmds = collectThemeCommands(prompt);
      const defaultPal =
        themeCmds.length === 0
          ? /\b(light|clean|minimal)\b/i.test(prompt)
            ? MEYU_PALETTES.meyuLight
            : MEYU_PALETTES.meyuDark
          : undefined;
      const mentioned = findMentionedSections(prompt).map((m) => m.type);

      const res = executeEditorCommands([
        {
          type: "build_portfolio",
          arch,
          firstName: nameObj.first,
          lastName: nameObj.last,
          roleKey,
          extraSectionTypes: mentioned,
          customPalette: defaultPal,
        },
        ...themeCmds,
      ]);

      return {
        text: `I've designed a fresh **${arch}** portfolio for **${nameObj.first}${nameObj.last ? ` ${nameObj.last}` : ""}**! Double-click any text on the canvas to edit directly, drag elements freely, or ask me for tweaks.`,
        receipts: res.receipts,
        allowUndo: true,
        mood: "celebrating",
        status: `Designed ${arch} portfolio`,
      };
    }

    // F. Delete / Remove Operations (uses unified state.selectedSectionId!)
    if (/\b(delete|remove|drop|hide|get\s+rid\s+of)\b/i.test(prompt)) {
      const delCmds: EditorCommand[] = [];
      if (/\b(free\s+elements?|floating|stickers?|badges?)\b/i.test(prompt)) {
        delCmds.push({ type: "delete_free_elements" });
      }
      if (/\b(last|bottom)\s+section\b/i.test(prompt)) {
        delCmds.push({ type: "delete_section_edge", edge: "last" });
      } else if (/\b(first|top)\s+section\b/i.test(prompt)) {
        delCmds.push({ type: "delete_section_edge", edge: "first" });
      } else if (/\b(this|selected|current)\s+(section|block)\b/i.test(prompt) && state.selectedSectionId) {
        delCmds.push({ type: "delete_section_by_id", id: state.selectedSectionId });
      }

      for (const entry of findMentionedSections(prompt)) {
        delCmds.push({ type: "delete_sections_by_type", sectionType: entry.type, label: entry.label });
      }

      if (delCmds.length === 0 && /\bskill\b/i.test(prompt)) {
        delCmds.push({ type: "remove_last_skill" });
      }

      const res = executeEditorCommands(delCmds);
      if (res.mutated) {
        return { text: "Removed! Your canvas is updated cleanly.", receipts: res.receipts, allowUndo: true, mood: "working", status: "Updated canvas" };
      }
      return {
        text: 'I couldn\'t find that section on your current canvas. Ask **"what sections do I have?"** to see everything currently on your page.',
        receipts: [],
        allowUndo: false,
        mood: "confused",
        status: "Ready",
      };
    }

    // G–J. Composable Edits
    const commands: EditorCommand[] = [];

    // Reorder / Move
    if (/\b(move|reorder|put|place)\b/i.test(prompt)) {
      const mentioned = findMentionedSections(prompt);
      if (mentioned.length >= 1) {
        if (/\b(top|first|beginning)\b/i.test(prompt)) {
          commands.push({ type: "move_section", sectionType: mentioned[0].type, position: "top" });
        } else if (/\b(bottom|end|last)\b/i.test(prompt)) {
          commands.push({ type: "move_section", sectionType: mentioned[0].type, position: "bottom" });
        } else if (mentioned.length >= 2) {
          commands.push({
            type: "move_section_relative",
            sectionType: mentioned[0].type,
            anchorType: mentioned[1].type,
            placement: /\b(after|below|under)\b/i.test(prompt) ? "after" : "before",
          });
        }
      }
    }

    // Add items / freeform / sections
    if (/\b(add|insert|include|put|create|drop)\b/i.test(prompt)) {
      const projMatch = prompt.match(/\bproject\s+(?:called|named|titled)\s+["']?([^".,\n]+)["']?/i);
      if (projMatch) {
        commands.push({ type: "add_project_item", title: projMatch[1].trim() });
      }
      const skillMatch =
        prompt.match(/\bskill\s+(?:called\s+)?["']?([a-zA-Z0-9+#./ -]{2,28})["']?/i) ||
        prompt.match(/\badd\s+["']?([a-zA-Z0-9+#./ -]{2,24})["']?\s+to\s+(?:my\s+)?skills\b/i);
      if (skillMatch && !/\bsection\b/i.test(skillMatch[1])) {
        commands.push({ type: "add_skill_item", skill: skillMatch[1].trim() });
      }
      if (commands.length === 0 && /\b(floating|freeform|draggable|sticker|badge|button)\b/i.test(prompt)) {
        const quoteText = prompt.match(/(?:saying|text|label|titled|called)\s+["']?([^"'\n]+)["']?/i)?.[1]?.trim();
        if (/\bbutton\b/i.test(prompt)) commands.push({ type: "add_free_element", kind: "button", props: quoteText ? { text: quoteText } : {} });
        else if (/\b(badge|sticker)\b/i.test(prompt)) commands.push({ type: "add_free_element", kind: "badge", props: quoteText ? { text: quoteText } : {} });
        else if (/\bcard\b/i.test(prompt)) commands.push({ type: "add_free_element", kind: "card", props: quoteText ? { title: quoteText } : {} });
        else if (/\b(image|photo)\b/i.test(prompt)) commands.push({ type: "add_free_element", kind: "image" });
        else if (/\b(text|heading|note)\b/i.test(prompt)) commands.push({ type: "add_free_element", kind: "text", props: quoteText ? { text: quoteText } : {} });
      }
      if (commands.length === 0) {
        for (const entry of findMentionedSections(prompt)) {
          commands.push({ type: "add_section", sectionType: entry.type, label: entry.label });
        }
      }
    }

    // Identity, Contact, Handle, Bio, Hero layout, Columns
    const nameObj = extractPersonName(prompt);
    const roleKey = /\b(role|title|profession|for\s+a|as\s+a|make\s+me\s+a)\b/i.test(prompt)
      ? extractRole(prompt)
      : null;
    if (nameObj || roleKey) {
      commands.push({
        type: "update_identity",
        firstName: nameObj?.first,
        lastName: nameObj?.last,
        roleKey: roleKey ?? undefined,
      });
    }

    const emailMatch = prompt.match(/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/);
    const locMatch = prompt.match(/(?:location|based\s+in|city|from)\s+(?:to\s+)?["']?([A-Za-z][A-Za-z\s,.-]{2,36})["']?/i);
    const availMatch = prompt.match(/(?:availability|status)\s+(?:to\s+)?["']?([^"'\n.]{3,48})["']?/i);
    if (emailMatch || (locMatch && /\b(location|based|city|change|set|update)\b/i.test(prompt)) || availMatch) {
      commands.push({
        type: "update_contact",
        email: emailMatch?.[1],
        location: locMatch && /\b(location|based|city|change|set|update)\b/i.test(prompt) ? locMatch[1].trim().replace(/\.$/, "") : undefined,
        availability: availMatch?.[1]?.trim(),
      });
    }

    const handleMatch = prompt.match(/(?:handle|url|slug|link)\s+(?:to\s+)?(?:portforyow\.com\/)?([a-zA-Z0-9-_]{2,24})/i);
    if (handleMatch) commands.push({ type: "set_handle", handle: handleMatch[1] });

    const bioMatch = prompt.match(/(?:change|set|update|rewrite)\s+(?:my\s+)?(?:bio|subtitle|tagline|headline)\s+to\s+["']?([^"'\n]+)["']?/i);
    if (bioMatch) commands.push({ type: "update_bio", text: bioMatch[1].trim() });

    if (/\b(split\s+hero|hero\s+(?:to\s+)?split)\b/i.test(prompt)) {
      commands.push({ type: "set_hero_layout", layout: "split" });
    } else if (/\b(center(?:ed)?\s+hero|hero\s+(?:to\s+)?center(?:ed)?)\b/i.test(prompt)) {
      commands.push({ type: "set_hero_layout", layout: "centered" });
    }

    const colMatch = prompt.match(/\b([234])\s+columns?\b/i);
    if (colMatch) {
      commands.push({
        type: "set_grid_columns",
        targetType: /\bskill/i.test(prompt) ? "skills" : "projects",
        columns: parseInt(colMatch[1], 10),
      });
    }

    // Theme & Palette overrides
    commands.push(...collectThemeCommands(prompt));

    // Quick template switch (ALL 15 templates supported!)
    if (commands.length === 0) {
      const arch = extractArchitecture(prompt);
      if (arch && /\b(switch|use|try|change\s+layout|make\s+it|apply)\b/i.test(prompt)) {
        const tplId = ARCH_TO_TEMPLATE[arch];
        if (tplId) {
          commands.push({ type: "apply_template", templateId: tplId });
        }
      }
    }

    if (commands.length > 0) {
      const res = executeEditorCommands(commands);
      if (res.mutated) {
        return {
          text: "All set! I've updated your portfolio live on the canvas. Want to adjust anything else?",
          receipts: res.receipts,
          allowUndo: true,
          mood: "celebrating",
          status: "Updated live canvas",
        };
      }
    }

    return {
      text: 'I\'d love to help with that! Try being a little more specific about what to design or change — for example:\n• **"Design a dark bento portfolio for Maya Lin, product designer"**\n• **"Add an about section and contact form"**\n• **"Switch to terminal CLI"** or **"Switch to Meyu icy teal theme"**\n• **"Change my email to hello@studio.com"**\n• **"Delete this section"**',
      receipts: [],
      allowUndo: false,
      mood: "confused",
      status: "Ready to design on live canvas",
    };
  },
};
