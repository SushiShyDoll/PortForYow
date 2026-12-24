import { useCallback, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthContext";
import { resolveTemplateId } from "@/features/portfolios/templateRegistry";
import { slugifyHandle } from "@/services/supabase/auth";
import { portfoliosService } from "@/services/supabase/portfolios";
import { useEditorStore } from "@/stores/editorStore";
import type { CreatePortfolioInput, PortfolioRecord, PortfolioStatus } from "@/types/supabase";

const DRAFT_STORAGE_KEY = "pf_pending_studio_draft_v1";

export function useStudioCloud() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const isSavingRef = useRef(false);
  const hydratedKeyRef = useRef<string | null>(null);

  const buildPayload = useCallback(
    (overrides: Partial<CreatePortfolioInput> = {}): CreatePortfolioInput => {
      const store = useEditorStore.getState();
      const snap = store.serializeSnapshot();
      const title =
        String(overrides.name ?? snap.title ?? store.activeRecord?.name ?? "Untitled PortForYow").trim() ||
        "Untitled PortForYow";
      const handle = slugifyHandle(
        overrides.handle ?? snap.handle ?? store.activeRecord?.handle ?? title
      );
      const theme = snap.theme;

      return {
        name: title,
        handle,
        description: overrides.description ?? store.activeRecord?.description ?? "",
        template_id: overrides.template_id ?? store.activeRecord?.template_id ?? null,
        mode: snap.mode || "blank",
        status: (overrides.status ?? store.activeRecord?.status ?? "draft") as PortfolioStatus,
        theme_bg: theme.bg || "#111111",
        theme_accent: theme.accent || "#4E7276",
        theme_text: theme.text || "#E8E8E8",
        section_count: snap.sections.length,
        data: {
          ...snap,
          title,
          handle,
        } as unknown as Record<string, unknown>,
      };
    },
    []
  );

  const saveToCloud = useCallback(
    async (opts: { statusOverride?: PortfolioStatus; silent?: boolean } = {}): Promise<PortfolioRecord | null> => {
      if (isSavingRef.current) return null;
      const store = useEditorStore.getState();

      if (!user) {
        try {
          sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(buildPayload()));
        } catch {
          // ignore storage quota errors
        }
        navigate(`/login?next=${encodeURIComponent("/studio?restoreDraft=1")}`);
        return null;
      }

      isSavingRef.current = true;
      store.setSyncStatus("saving");
      try {
        const payload = buildPayload(
          opts.statusOverride ? { status: opts.statusOverride } : {}
        );
        let saved: PortfolioRecord;
        if (store.activePortfolioId) {
          saved = await portfoliosService.update(store.activePortfolioId, payload);
        } else {
          saved = await portfoliosService.create(payload);
          store.setActivePortfolioId(saved.id);
          setSearchParams({ id: saved.id }, { replace: true });
        }

        store.setCloudRecord(saved);
        store.setSyncStatus("saved");

        if (!opts.silent) {
          store.showToast({
            pose: "celebrating",
            tone: "success",
            title:
              opts.statusOverride === "published"
                ? "Published & saved to Your PortForYows"
                : "Saved to Your PortForYows",
            message: `"${saved.name}" is synced to your account.`,
            duration: 3000,
          });
        }
        return saved;
      } catch (err) {
        store.setSyncStatus("error");
        store.showToast({
          pose: "confused",
          tone: "error",
          title: "Cloud save failed",
          message:
            err instanceof Error ? err.message : "Couldn't save right now. Try again in a moment.",
          duration: 4200,
        });
        return null;
      } finally {
        isSavingRef.current = false;
      }
    },
    [user, buildPayload, navigate, setSearchParams]
  );

  // Bootstrap URL params (?embed=1, ?id=, ?initTemplate=, ?restoreDraft=1, ?template=, ?mode=)
  useEffect(() => {
    if (authLoading) return;

    const embed = searchParams.get("embed") === "1";
    const id = searchParams.get("id");
    const initTemplate = searchParams.get("initTemplate");
    const restoreDraft = searchParams.get("restoreDraft") === "1";
    const templateParam = searchParams.get("template");
    const modeParam = searchParams.get("mode");
    const devParam = searchParams.get("device");

    const bootKey = `${embed}|${id}|${initTemplate}|${restoreDraft}|${templateParam}|${modeParam}|${user?.id ?? "anon"}`;
    if (hydratedKeyRef.current === bootKey) return;
    hydratedKeyRef.current = bootKey;

    const store = useEditorStore.getState();
    store.setIsEmbed(embed);

    if (embed) {
      const resolved = resolveTemplateId(templateParam);
      if (resolved) {
        store.applyTemplate(resolved);
        if (devParam === "mobile") store.setDevice("mobile");
        store.setEditMode("preview");
      }
      return;
    }

    // Case 1: Opening a cloud portfolio by ?id=
    if (id) {
      if (!user) {
        const nextUrl = `/studio?${searchParams.toString()}`;
        navigate(`/login?next=${encodeURIComponent(nextUrl)}`, { replace: true });
        return;
      }

      store.closeLauncher();
      store.setActivePortfolioId(id);
      portfoliosService
        .get(id)
        .then(async (record) => {
          store.setCloudRecord(record);
          const data = record.data as Record<string, unknown> | undefined;
          const hasSavedCanvas = Boolean(
            data &&
              typeof data === "object" &&
              (Array.isArray(data.sections) || data.theme)
          );

          const resolvedInit = resolveTemplateId(initTemplate);
          if (resolvedInit && !hasSavedCanvas) {
            store.setTitle(record.name || "Untitled PortForYow");
            store.setHandle(record.handle || "my-portfolio");
            store.applyTemplate(resolvedInit, { preserveTitleHandle: true });
            setSearchParams({ id: record.id }, { replace: true });
            await saveToCloud({ silent: true });
          } else {
            store.hydrateFromRecord(record);
          }
        })
        .catch((err) => {
          store.setActivePortfolioId(null);
          store.showToast({
            pose: "confused",
            tone: "error",
            title: "Couldn't open that PortForYow",
            message:
              err instanceof Error
                ? err.message
                : "It may have been deleted or belongs to another account.",
            duration: 4500,
          });
        });
      return;
    }

    // Case 2: Returning from login with a stashed draft
    if (restoreDraft && user) {
      try {
        const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
        if (raw) {
          sessionStorage.removeItem(DRAFT_STORAGE_KEY);
          const draft = JSON.parse(raw) as Partial<PortfolioRecord>;
          store.hydrateFromRecord(draft);
          void saveToCloud();
          return;
        }
      } catch {
        // ignore malformed draft
      }
    }

    // Case 3: Direct template or mode launch
    if (templateParam) {
      const resolved = resolveTemplateId(templateParam);
      if (resolved) {
        store.applyTemplate(resolved);
      } else {
        store.openLauncher("templates");
        store.showToast({
          pose: "confused",
          tone: "error",
          title: "Template not found",
          message: `Meyu couldn't find "${templateParam}" — pick any available starter template instead.`,
        });
      }
      return;
    }

    if (modeParam === "blank") {
      store.startFromBlank();
    } else if (modeParam === "templates") {
      store.openLauncher("templates");
    } else if (modeParam === "surprise") {
      store.openLauncher("surprise");
    } else {
      store.openLauncher("choices");
    }
  }, [authLoading, searchParams, user, navigate, setSearchParams, saveToCloud]);

  // Ctrl+S / Cmd+S cloud save shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveToCloud();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [saveToCloud]);

  return { saveToCloud };
}
