/**
 * IndexedDB-backed local draft store for unsaved Studio portfolios.
 * Replaces ~5 MB `sessionStorage` limits with durable local draft recovery,
 * gracefully falling back to `sessionStorage` when IndexedDB is unavailable.
 */

const DB_NAME = "portforyow_studio_drafts_v1";
const DB_VERSION = 1;
const STORE_NAME = "drafts";

export interface StoredDraftEnvelope<T = unknown> {
  key: string;
  updatedAt: number;
  payload: T;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined" && indexedDB !== null;
}

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB draft store."));
  });
}

export async function saveLocalDraft<T>(key: string, payload: T): Promise<void> {
  const envelope: StoredDraftEnvelope<T> = {
    key,
    updatedAt: Date.now(),
    payload,
  };

  if (hasIndexedDb()) {
    try {
      const db = await openDraftDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(envelope);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("IndexedDB write failed"));
      });
      db.close();
      return;
    } catch {
      // Fall through to sessionStorage fallback
    }
  }

  try {
    sessionStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export async function loadLocalDraft<T>(key: string): Promise<StoredDraftEnvelope<T> | null> {
  if (hasIndexedDb()) {
    try {
      const db = await openDraftDb();
      const result = await new Promise<StoredDraftEnvelope<T> | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve((req.result as StoredDraftEnvelope<T> | undefined) ?? null);
        req.onerror = () => reject(req.error ?? new Error("IndexedDB read failed"));
      });
      db.close();
      if (result) return result;
    } catch {
      // Fall through to sessionStorage fallback
    }
  }

  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraftEnvelope<T> | T;
    if (parsed && typeof parsed === "object" && "payload" in parsed && "updatedAt" in parsed) {
      return parsed as StoredDraftEnvelope<T>;
    }
    return { key, updatedAt: Date.now(), payload: parsed as T };
  } catch {
    return null;
  }
}

export async function deleteLocalDraft(key: string): Promise<void> {
  if (hasIndexedDb()) {
    try {
      const db = await openDraftDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("IndexedDB delete failed"));
      });
      db.close();
    } catch {
      // Ignore cleanup errors
    }
  }

  try {
    sessionStorage.removeItem(key);
  } catch {
    // Ignore
  }
}
