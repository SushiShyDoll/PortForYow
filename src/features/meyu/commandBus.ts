import {
  buildPortfolioByArchitecture,
  createSection,
  ROLE_DATA,
} from "@/features/editor/sectionFactory";
import { getTemplateById } from "@/features/portfolios/templateRegistry";
import { slugifyHandle } from "@/services/supabase/auth";
import { useEditorStore } from "@/stores/editorStore";
import type { EditorDevice, EditorMode, ThemeConfig } from "@/types/editor";
import type { PaletteKey, TemplateId } from "@/types/template";

export type EditorCommand =
  | { type: "undo" }
  | { type: "redo" }
  | { type: "set_device"; device: EditorDevice }
  | { type: "set_edit_mode"; editMode: EditorMode }
  | { type: "clear_canvas" }
  | { type: "apply_template"; templateId: TemplateId | string }
  | {
      type: "build_portfolio";
      arch: string;
      firstName: string;
      lastName: string;
      roleKey: string;
      extraSectionTypes?: string[];
      customPalette?: Partial<ThemeConfig>;
    }
  | { type: "add_section"; sectionType: string; label?: string }
  | { type: "delete_section_by_id"; id: string }
  | { type: "delete_sections_by_type"; sectionType: string; label?: string }
  | { type: "delete_section_edge"; edge: "first" | "last" }
  | { type: "delete_free_elements" }
  | { type: "move_section"; sectionType: string; position: "top" | "bottom" }
  | {
      type: "move_section_relative";
      sectionType: string;
      anchorType: string;
      placement: "before" | "after";
    }
  | { type: "pair_split_row"; leftType: string; rightType: string; leftSpan?: number; rightSpan?: number }
  | { type: "add_free_element"; kind: string; props?: Record<string, unknown> }
  | { type: "apply_palette"; paletteKey: PaletteKey | string }
  | { type: "update_theme"; patch: Partial<ThemeConfig>; label?: string }
  | { type: "update_identity"; firstName?: string; lastName?: string; roleKey?: string }
  | { type: "update_contact"; email?: string; location?: string; availability?: string }
  | { type: "set_handle"; handle: string }
  | { type: "update_bio"; text: string }
  | { type: "set_hero_layout"; layout: "split" | "centered" }
  | { type: "set_grid_columns"; targetType: "projects" | "skills"; columns: number }
  | { type: "add_project_item"; title: string }
  | { type: "add_skill_item"; skill: string }
  | { type: "remove_last_skill" };

export interface CommandExecutionResult {
  mutated: boolean;
  receipts: string[];
}

/**
 * Shared command execution interface for both the local regex parser and
 * future LLM-powered structured tool-calling providers (e.g. Gemini).
 */
export function executeEditorCommands(commands: EditorCommand[]): CommandExecutionResult {
  const store = useEditorStore.getState();
  const receipts: string[] = [];
  let mutated = false;

  // Wrap multi-command document mutations in a single atomic transaction so
  // one Meyu prompt produces exactly one undoable step (while excluding undo/redo).
  const hasDocMutations = commands.some(
    (c) => c.type !== "undo" && c.type !== "redo" && c.type !== "set_device" && c.type !== "set_edit_mode"
  );
  const openedBatchTx = hasDocMutations && !store.activeTransaction;
  if (openedBatchTx) {
    store.beginTransaction("Meyu AI Edit", "ai");
  }

  try {
    for (const cmd of commands) {
    switch (cmd.type) {
      case "undo": {
        if (store.undo()) {
          receipts.push("Undid last change");
          mutated = true;
        }
        break;
      }
      case "redo": {
        if (store.redo()) {
          receipts.push("Redid change");
          mutated = true;
        }
        break;
      }
      case "set_device": {
        store.setDevice(cmd.device);
        receipts.push(`Switched to ${cmd.device === "mobile" ? "Mobile" : "Desktop"} canvas`);
        break;
      }
      case "set_edit_mode": {
        store.setEditMode(cmd.editMode);
        receipts.push(
          cmd.editMode === "preview" ? "Opened live Preview mode" : "Returned to Edit mode"
        );
        break;
      }
      case "clear_canvas": {
        store.startFromBlank();
        receipts.push("Cleared canvas to blank page");
        mutated = true;
        break;
      }
      case "apply_template": {
        const tpl = getTemplateById(cmd.templateId);
        if (tpl && store.applyTemplate(tpl.id)) {
          receipts.push(`Applied ${tpl.name} architecture`);
          mutated = true;
        }
        break;
      }
      case "build_portfolio": {
        const built = buildPortfolioByArchitecture(
          cmd.arch,
          cmd.firstName,
          cmd.lastName || "Studio",
          cmd.roleKey,
          null
        );
        const sections = [...built.sections];
        for (const extra of cmd.extraSectionTypes ?? []) {
          if (!sections.some((s) => s.type === extra)) {
            sections.push(createSection(extra));
            receipts.push(`Included ${extra} section`);
          }
        }
        const fullName = `${cmd.firstName}${cmd.lastName ? ` ${cmd.lastName}` : ""}`;
        useEditorStore.setState((s) => ({
          mode: "ai",
          modeLabel: "Meyu AI Design",
          title: `${fullName} — Portfolio`,
          handle: slugifyHandle(`${cmd.firstName}-${cmd.lastName || "studio"}`, "my-portfolio"),
          sidebarData: built.sidebarData,
          sections,
          freeElements: [],
          elementOverrides: { desktop: {}, mobile: {} },
          richTextMap: {},
          inlineTextMap: {},
          groups: [],
          selectedSectionId: sections[0]?.id ?? null,
          selectedElementIds: [],
          launcherOpen: false,
          theme: {
            ...s.theme,
            shell: built.shell,
            ...(cmd.customPalette ?? {}),
          },
        }));
        store.recordHistory();
        receipts.unshift(`Generated ${cmd.arch} portfolio (${sections.length} sections)`);
        mutated = true;
        break;
      }
      case "add_section": {
        store.addSection(cmd.sectionType);
        receipts.push(`Added ${cmd.label || cmd.sectionType} section`);
        mutated = true;
        break;
      }
      case "delete_section_by_id": {
        const target = useEditorStore.getState().sections.find((s) => s.id === cmd.id);
        if (target && !target.data?.locked && store.deleteSection(cmd.id)) {
          receipts.push(`Deleted selected ${target.type} section`);
          mutated = true;
        }
        break;
      }
      case "delete_sections_by_type": {
        const before = useEditorStore.getState().sections;
        const targets = before.filter((s) => s.type === cmd.sectionType && !s.data?.locked);
        if (targets.length > 0) {
          for (const target of targets) {
            store.deleteSection(target.id);
          }
          receipts.push(`Removed ${cmd.label || cmd.sectionType}`);
          mutated = true;
        }
        break;
      }
      case "delete_section_edge": {
        const secs = useEditorStore.getState().sections;
        if (secs.length > 0) {
          const target = cmd.edge === "first" ? secs[0] : secs[secs.length - 1];
          if (!target.data?.locked && store.deleteSection(target.id)) {
            receipts.push(`Deleted ${target.type} section`);
            mutated = true;
          }
        }
        break;
      }
      case "delete_free_elements": {
        const curState = useEditorStore.getState();
        const devOverrides = curState.elementOverrides[curState.device] ?? {};
        const removable = curState.freeElements.filter((f) => !devOverrides[f.id]?.locked);
        if (removable.length > 0) {
          const removeIds = new Set(removable.map((f) => f.id));
          useEditorStore.setState((cur) => ({
            freeElements: cur.freeElements.filter((f) => !removeIds.has(f.id)),
            selectedElementIds: cur.selectedElementIds.filter((id) => !removeIds.has(id)),
          }));
          store.recordHistory("Delete Free Elements", "ai");
          receipts.push(`Removed ${removable.length} freeform element(s)`);
          mutated = true;
        }
        break;
      }
      case "move_section": {
        const secs = [...useEditorStore.getState().sections];
        const idx = secs.findIndex((s) => s.type === cmd.sectionType);
        if (idx >= 0 && !secs[idx].data?.locked) {
          const [item] = secs.splice(idx, 1);
          if (cmd.position === "top") {
            const hasNav = secs[0]?.type === "navbar" || secs[0]?.type === "pill-nav";
            secs.splice(hasNav ? 1 : 0, 0, item);
          } else {
            secs.push(item);
          }
          useEditorStore.setState({ sections: secs });
          store.recordHistory("Move Section", "ai");
          receipts.push(`Moved ${cmd.sectionType} to ${cmd.position}`);
          mutated = true;
        }
        break;
      }
      case "move_section_relative": {
        const secs = [...useEditorStore.getState().sections];
        const idxA = secs.findIndex((s) => s.type === cmd.sectionType);
        if (idxA >= 0 && !secs[idxA].data?.locked) {
          const [item] = secs.splice(idxA, 1);
          const idxB = secs.findIndex((s) => s.type === cmd.anchorType);
          if (idxB >= 0) {
            secs.splice(cmd.placement === "after" ? idxB + 1 : idxB, 0, item);
            useEditorStore.setState({ sections: secs });
            store.recordHistory("Move Section", "ai");
            receipts.push(`Moved ${cmd.sectionType} ${cmd.placement} ${cmd.anchorType}`);
            mutated = true;
          }
        }
        break;
      }
      case "pair_split_row": {
        const leftSpan = cmd.leftSpan ?? 7;
        const rightSpan = cmd.rightSpan ?? 5;
        const secs = [...useEditorStore.getState().sections];
        let left = secs.find((s) => s.type === cmd.leftType);
        let right = secs.find((s) => s.type === cmd.rightType && s !== left);
        if (!left) {
          left = createSection(cmd.leftType, { colSpan: leftSpan });
          secs.push(left);
        } else {
          left = { ...left, data: { ...left.data, colSpan: leftSpan } };
          secs[secs.findIndex((s) => s.id === left!.id)] = left;
        }
        if (!right) {
          right = createSection(cmd.rightType, { colSpan: rightSpan });
          secs.splice(secs.indexOf(left) + 1, 0, right);
        } else {
          right = { ...right, data: { ...right.data, colSpan: rightSpan } };
          const filtered = secs.filter((s) => s.id !== right!.id);
          filtered.splice(filtered.findIndex((s) => s.id === left!.id) + 1, 0, right);
          secs.length = 0;
          secs.push(...filtered);
        }
        useEditorStore.setState({ sections: secs, selectedSectionId: left.id });
        store.recordHistory();
        receipts.push(`Split row: ${cmd.leftType} (${leftSpan}/12) + ${cmd.rightType} (${rightSpan}/12)`);
        mutated = true;
        break;
      }
      case "add_free_element": {
        store.addFreeElement({
          id: `free-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          kind: cmd.kind,
          x: 72 + Math.floor(Math.random() * 48),
          y: 96 + Math.floor(Math.random() * 60),
          ...(cmd.props ?? {}),
        });
        receipts.push(`Dropped freeform ${cmd.kind}`);
        mutated = true;
        break;
      }
      case "apply_palette": {
        store.applyPalette(cmd.paletteKey);
        receipts.push(`Applied ${cmd.paletteKey} palette`);
        mutated = true;
        break;
      }
      case "update_theme": {
        store.updateTheme(cmd.patch, true);
        if (cmd.label) receipts.push(cmd.label);
        mutated = true;
        break;
      }
      case "update_identity": {
        const s = useEditorStore.getState();
        const fullName = cmd.firstName
          ? `${cmd.firstName}${cmd.lastName ? ` ${cmd.lastName}` : ""}`
          : null;
        const mono = cmd.firstName ? cmd.firstName.charAt(0).toUpperCase() : null;
        const roleData = cmd.roleKey ? ROLE_DATA[cmd.roleKey] : null;
        let sections = [...s.sections];
        if (sections.length === 0) {
          sections = [createSection("hero")];
          receipts.push("Created Hero section");
        }
        sections = sections.map((sec) => {
          const nextData = { ...sec.data };
          if (sec.type === "navbar" && mono) nextData.monogram = mono;
          if (sec.type === "hero") {
            if (cmd.firstName) {
              nextData.firstName = cmd.firstName.toUpperCase();
              nextData.lastName = (cmd.lastName || "").toUpperCase();
            }
            if (roleData) {
              nextData.subtitle = roleData.subtitle;
              nextData.identities = [...roleData.identities];
              nextData.quote = roleData.quote;
            }
          }
          if (sec.type === "bento") {
            if (fullName) {
              nextData.name = fullName;
              nextData.initial = mono;
            }
            if (roleData) {
              nextData.role = roleData.subtitle;
              nextData.bio = roleData.shortBio;
            }
          }
          if (sec.type === "dual-hero") {
            if (mono) nextData.initial = mono;
            if (roleData) {
              nextData.leftTag = roleData.dualLeft.tag;
              nextData.leftTitle = roleData.dualLeft.title;
              nextData.leftDesc = roleData.dualLeft.desc;
              nextData.rightTag = roleData.dualRight.tag;
              nextData.rightTitle = roleData.dualRight.title;
              nextData.rightDesc = roleData.dualRight.desc;
            }
          }
          return { ...sec, data: nextData };
        });

        useEditorStore.setState((cur) => ({
          sections,
          ...(fullName
            ? {
                title: `${fullName} — Portfolio`,
                handle: slugifyHandle(fullName, "your-name"),
              }
            : {}),
          sidebarData: {
            ...cur.sidebarData,
            ...(fullName ? { name: fullName, initial: mono ?? cur.sidebarData.initial } : {}),
            ...(roleData ? { role: roleData.subtitle, bio: roleData.shortBio } : {}),
          },
        }));
        store.recordHistory();
        if (fullName) receipts.push(`Updated portfolio name to ${fullName}`);
        if (roleData) receipts.push(`Tailored copy for ${roleData.subtitle}`);
        mutated = true;
        break;
      }
      case "update_contact": {
        const secs = [...useEditorStore.getState().sections];
        let contactIdx = secs.findIndex((s) => s.type === "contact");
        if (cmd.email && contactIdx < 0) {
          secs.push(createSection("contact"));
          contactIdx = secs.length - 1;
        }
        const updated = secs.map((sec) => {
          if (sec.type !== "contact" && sec.type !== "bento") return sec;
          return {
            ...sec,
            data: {
              ...sec.data,
              ...(cmd.email && sec.type === "contact" ? { email: cmd.email } : {}),
              ...(cmd.location ? { location: cmd.location } : {}),
              ...(cmd.availability ? { availability: cmd.availability } : {}),
            },
          };
        });
        useEditorStore.setState({ sections: updated });
        store.recordHistory();
        if (cmd.email) receipts.push(`Updated email to ${cmd.email}`);
        if (cmd.location) receipts.push(`Updated location to ${cmd.location}`);
        if (cmd.availability) receipts.push(`Set availability to "${cmd.availability}"`);
        mutated = true;
        break;
      }
      case "set_handle": {
        const slug = slugifyHandle(cmd.handle, "your-name");
        store.setHandle(slug);
        store.recordHistory();
        receipts.push(`Set URL handle to portforyow.com/${slug}`);
        mutated = true;
        break;
      }
      case "update_bio": {
        const secs = useEditorStore.getState().sections.map((sec) => {
          if (sec.type === "hero") return { ...sec, data: { ...sec.data, subtitle: cmd.text } };
          if (sec.type === "bento") return { ...sec, data: { ...sec.data, bio: cmd.text } };
          if (sec.type === "about") return { ...sec, data: { ...sec.data, bio1: cmd.text } };
          return sec;
        });
        useEditorStore.setState((cur) => ({
          sections: secs,
          sidebarData: { ...cur.sidebarData, bio: cmd.text },
        }));
        store.recordHistory();
        receipts.push("Updated portfolio copy");
        mutated = true;
        break;
      }
      case "set_hero_layout": {
        const hero = useEditorStore.getState().sections.find((s) => s.type === "hero");
        if (hero) {
          store.updateSectionData(hero.id, { layout: cmd.layout }, true);
          receipts.push(`Switched Hero to ${cmd.layout === "split" ? "Split" : "Centered"} layout`);
          mutated = true;
        }
        break;
      }
      case "set_grid_columns": {
        const target = useEditorStore
          .getState()
          .sections.find((s) => s.type === cmd.targetType);
        if (target) {
          const cols = Math.min(3, Math.max(1, cmd.columns));
          store.updateSectionData(target.id, { columns: cols }, true);
          receipts.push(`Set ${target.type} grid to ${cols} columns`);
          mutated = true;
        }
        break;
      }
      case "add_project_item": {
        let secs = [...useEditorStore.getState().sections];
        let idx = secs.findIndex((s) => s.type === "projects");
        if (idx < 0) {
          secs.push(createSection("projects"));
          idx = secs.length - 1;
        }
        const curItems = Array.isArray(secs[idx].data.items) ? [...(secs[idx].data.items as unknown[])] : [];
        curItems.unshift({
          title: cmd.title.toUpperCase(),
          role: "Featured Case Study",
          desc: "Designed and built with attention to craft, responsiveness, and clarity.",
          tags: ["Featured", "2026"],
          status: "live",
          image: "",
        });
        secs[idx] = { ...secs[idx], data: { ...secs[idx].data, items: curItems } };
        useEditorStore.setState({ sections: secs });
        store.recordHistory();
        receipts.push(`Added project "${cmd.title.toUpperCase()}"`);
        mutated = true;
        break;
      }
      case "add_skill_item": {
        let secs = [...useEditorStore.getState().sections];
        let idx = secs.findIndex((s) => s.type === "skills");
        if (idx < 0) {
          secs.push(createSection("skills"));
          idx = secs.length - 1;
        }
        const curItems = Array.isArray(secs[idx].data.items) ? [...(secs[idx].data.items as string[])] : [];
        curItems.unshift(cmd.skill.toUpperCase());
        secs[idx] = { ...secs[idx], data: { ...secs[idx].data, items: curItems } };
        useEditorStore.setState({ sections: secs });
        store.recordHistory();
        receipts.push(`Added skill "${cmd.skill.toUpperCase()}"`);
        mutated = true;
        break;
      }
      case "remove_last_skill": {
        const secs = [...useEditorStore.getState().sections];
        const idx = secs.findIndex((s) => s.type === "skills");
        if (idx >= 0 && Array.isArray(secs[idx].data.items) && (secs[idx].data.items as string[]).length > 0) {
          const items = [...(secs[idx].data.items as string[])];
          const removed = items.pop();
          secs[idx] = { ...secs[idx], data: { ...secs[idx].data, items } };
          useEditorStore.setState({ sections: secs });
          store.recordHistory();
          receipts.push(`Removed skill "${removed}"`);
          mutated = true;
        }
        break;
      }
    }
    }
  } finally {
    if (openedBatchTx) {
      useEditorStore.getState().commitTransaction("Meyu AI Edit", "ai");
    }
  }

  return { mutated, receipts };
}
