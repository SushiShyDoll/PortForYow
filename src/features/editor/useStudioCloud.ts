import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  extractAssetReferencesFromDocumentV2,
  migrateV1ToV2,
} from "@/domain/document/migrations";
import { useAuth } from "@/features/auth/AuthContext";
import { AutosaveController } from "@/features/editor/autosaveController";
import { resolveTemplateId } from "@/features/portfolios/templateRegistry";
import { deleteLocalDraft, loadLocalDraft, saveLocalDraft } from "@/services/storage/draftDb";
import { slugifyHandle } from "@/services/supabase/auth";
import {
  PortfolioAssetOwnershipError,
  PortfolioRevisionConflictError,
  portfoliosService,
} from "@/services/supabase/portfolios";
import { useEditorStore } from "@/stores/editorStore";
import type { CreatePortfolioInput, PortfolioRecord, PortfolioStatus } from "@/types/supabase";

const DRAFT_STORAGE_KEY = "pf_pending_studio_draft_v1";

export interface PendingSaveConflict {
  portfolioId: string;
  currentRevision?: number;
  currentUpdatedAt?: string;
}

export function useStudioCloud() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const isSavingRef = useRef(false);
  const hydratedKeyRef = useRef<string | null>(null);
  const autosaveRef = useRef<AutosaveController | null>(null);
  const [pendingConflict, setPendingConflict] = useState<PendingSaveConflict | null>(null);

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
    async (
      opts: { statusOverride?: PortfolioStatus; silent?: boolean; forceOverwrite?: boolean } = {}
    ): Promise<PortfolioRecord | null> => {
      if (isSavingRef.current) return null;
      const store = useEditorStore.getState();

      if (!user) {
        await saveLocalDraft(DRAFT_STORAGE_KEY, buildPayload());
        navigate(`/login?next=${encodeURIComponent("/studio?restoreDraft=1")}`);
        return null;
      }

      isSavingRef.current = true;
      store.setSyncStatus("saving");
      try {
        const payload = buildPayload(
          opts.statusOverride ? { status: opts.statusOverride } : {}
        );
        const snap = store.serializeSnapshot();
        const v2ForRefs = migrateV1ToV2(snap, {
          documentId: store.activePortfolioId || "draft_local",
          templateId: payload.template_id ?? null,
          description: payload.description ?? "",
        });
        const assetRefs = extractAssetReferencesFromDocumentV2(v2ForRefs);

        let saved: PortfolioRecord;
        if (store.activePortfolioId) {
          saved = await portfoliosService.saveAtomic(store.activePortfolioId, payload, {
            expectedRevision: store.activeRecord?.doc_revision,
            expectedUpdatedAt: store.activeRecord?.updated_at,
            schemaVersion: store.activeRecord?.schema_version ?? 1,
            assetRefs,
            forceOverwrite: opts.forceOverwrite,
          });
        } else {
          saved = await portfoliosService.create(payload);
          store.setActivePortfolioId(saved.id);
          store.setCloudRecord(saved);
          // If the newly created portfolio already contains R2 asset refs, sync atomically
          if (assetRefs.length > 0) {
            saved = await portfoliosService.saveAtomic(saved.id, payload, {
              expectedRevision: saved.doc_revision,
              expectedUpdatedAt: saved.updated_at,
              schemaVersion: saved.schema_version ?? 1,
              assetRefs,
            });
            store.setCloudRecord(saved);
          }
          setSearchParams({ id: saved.id }, { replace: true });
        }

        setPendingConflict(null);
        store.setCloudRecord(saved);
        store.setSyncStatus("saved");
        void deleteLocalDraft(DRAFT_STORAGE_KEY);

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
        if (err instanceof PortfolioRevisionConflictError && store.activePortfolioId) {
          store.setSyncStatus("error");
          setPendingConflict({
            portfolioId: store.activePortfolioId,
            currentRevision: err.currentRevision,
            currentUpdatedAt: err.currentUpdatedAt,
          });
          return null;
        }
        store.setSyncStatus("error");
        store.showToast({
          pose: "confused",
          tone: "error",
          title:
            err instanceof PortfolioAssetOwnershipError
              ? "Asset verification blocked save"
              : "Cloud save failed",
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

  const resolveConflictKeepLocal = useCallback(async () => {
    setPendingConflict(null);
    await saveToCloud({ forceOverwrite: true });
  }, [saveToCloud]);

  const resolveConflictReloadRemote = useCallback(async () => {
    const id = pendingConflict?.portfolioId ?? useEditorStore.getState().activePortfolioId;
    setPendingConflict(null);
    if (!id) return;
    try {
      const latest = await portfoliosService.get(id);
      const store = useEditorStore.getState();
      store.setCloudRecord(latest);
      store.hydrateFromRecord(latest);
      store.showToast({
        pose: "presenting",
        tone: "info",
        title: "Reloaded latest cloud version",
        message: "Your canvas is now synced with the newest saved revision.",
        duration: 3000,
      });
    } catch (err) {
      useEditorStore.getState().showToast({
        pose: "confused",
        tone: "error",
        title: "Couldn't reload remote copy",
        message: err instanceof Error ? err.message : "Try refreshing the page.",
        duration: 4000,
      });
    }
  }, [pendingConflict]);

  const resolveConflictSaveAsCopy = useCallback(async () => {
    setPendingConflict(null);
    const store = useEditorStore.getState();
    try {
      const payload = buildPayload({
        name: `${store.title || "Untitled PortForYow"} (Copy)`.slice(0, 120),
        handle: `${store.handle || "my-portfolio"}-copy`,
        status: "draft",
      });
      const created = await portfoliosService.create(payload);
      store.setActivePortfolioId(created.id);
      store.setCloudRecord(created);
      store.setSyncStatus("saved");
      setSearchParams({ id: created.id }, { replace: true });
      store.showToast({
        pose: "celebrating",
        tone: "success",
        title: "Saved as new copy",
        message: `Created "${created.name}" without overwriting the other session.`,
        duration: 3400,
      });
    } catch (err) {
      store.showToast({
        pose: "confused",
        tone: "error",
        title: "Couldn't save copy",
        message: err instanceof Error ? err.message : "Please try again.",
        duration: 4000,
      });
    }
  }, [buildPayload, setSearchParams]);

  // Bootstrap URL params (?embed=1, ?id=, ?initTemplate=, ?restoreDraft=1, ?template=, ?mode=)
  useEffect(() => {
    const embed = searchParams.get("embed") === "1";
    const id = searchParams.get("id");
    const initTemplate = searchParams.get("initTemplate");
    const restoreDraft = searchParams.get("restoreDraft") === "1";
    const templateParam = searchParams.get("template");
    const modeParam = searchParams.get("mode");
    const devParam = searchParams.get("device");

    // Built-in Showcase template embeds (?embed=1) never require authentication, cloud saves,
    // or R2 access — hydrate immediately without waiting for Supabase authLoading.
    if (embed) {
      const embedKey = `embed|${templateParam ?? ""}|${devParam ?? "desktop"}`;
      if (hydratedKeyRef.current === embedKey) return;
      hydratedKeyRef.current = embedKey;

      const store = useEditorStore.getState();
      store.setIsEmbed(true);
      const resolved = resolveTemplateId(templateParam);
      if (resolved) {
        store.applyTemplate(resolved);
        store.setDevice(devParam === "mobile" ? "mobile" : "desktop");
        store.setEditMode("preview");
      }
      return;
    }

    if (authLoading) return;

    const bootKey = `${embed}|${id}|${initTemplate}|${restoreDraft}|${templateParam}|${modeParam}|${user?.id ?? "anon"}`;
    if (hydratedKeyRef.current === bootKey) return;
    hydratedKeyRef.current = bootKey;

    const store = useEditorStore.getState();
    store.setIsEmbed(false);

    // Case 1: Opening a cloud portfolio by ?id=
    if (id) {
      if (!user) {
        const nextUrl = `/studio?${searchParams.toString()}`;
        navigate(`/login?next=${encodeURIComponent(nextUrl)}`, { replace: true });
        return;
      }

      // Skip redundant cloud re-fetch when this exact portfolio was just created/saved in memory
      if (store.activePortfolioId === id && store.activeRecord?.id === id && !initTemplate) {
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

    // Case 2: Returning from login with an IndexedDB-stashed draft
    if (restoreDraft && user) {
      void loadLocalDraft<Partial<PortfolioRecord>>(DRAFT_STORAGE_KEY).then((env) => {
        if (!env?.payload) return;
        void deleteLocalDraft(DRAFT_STORAGE_KEY);
        store.hydrateFromRecord(env.payload);
        void saveToCloud();
      });
      return;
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

  // Debounced autosave (1.5s idle, 10s max-wait) for authenticated cloud-backed portfolios
  useEffect(() => {
    const ctrl = new AutosaveController({
      debounceMs: 1500,
      maxWaitMs: 10_000,
      isBlocked: () => {
        const s = useEditorStore.getState();
        return (
          s.isEmbed ||
          !user ||
          !s.activePortfolioId ||
          s.activeTransaction !== null ||
          s.syncStatus === "saving" ||
          pendingConflict !== null
        );
      },
      onSave: async () => {
        await saveToCloud({ silent: true });
      },
    });
    autosaveRef.current = ctrl;

    let prevRevision = useEditorStore.getState().documentRevision;
    const unsub = useEditorStore.subscribe((state) => {
      if (state.documentRevision !== prevRevision) {
        prevRevision = state.documentRevision;
        if (!state.isEmbed && user && state.activePortfolioId && state.syncStatus === "dirty") {
          ctrl.notifyDirty();
        }
      }
    });

    return () => {
      unsub();
      ctrl.dispose();
      autosaveRef.current = null;
    };
  }, [user, saveToCloud, pendingConflict]);

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      const s = useEditorStore.getState();
      if (s.isEmbed) return;
      if (s.syncStatus === "dirty" || s.syncStatus === "saving") {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  return {
    saveToCloud,
    pendingConflict,
    resolveConflictKeepLocal,
    resolveConflictReloadRemote,
    resolveConflictSaveAsCopy,
    dismissConflict: () => setPendingConflict(null),
  };
}
