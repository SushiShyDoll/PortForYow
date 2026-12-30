import type {
  PresignedReadRequest,
  PresignedReadResult,
  PresignedUploadRequest,
  PresignedUploadResult,
  StorageAdapter,
  StorageHeadResult,
  StorageOperationMetrics,
} from "./StorageAdapter";

interface StoredObject {
  bytes: Uint8Array;
  contentType: string;
  etag: string;
  createdAt: number;
}

interface SignedTicket {
  method: "PUT" | "GET";
  objectKey: string;
  contentType?: string;
  contentLength?: number;
  expiresAtMs: number;
  responseContentDisposition?: string;
  responseContentType?: string;
}

/**
 * Isolated in-memory StorageAdapter used for Phase 2A unit tests and local `wrangler dev`
 * without requiring live Cloudflare R2 credentials.
 *
 * Enforces signed ticket expiration, exact PUT key scoping, and Class A/B op tracking.
 */
export class MemoryStorageAdapter implements StorageAdapter {
  public readonly providerName = "memory_r2_mock";
  private readonly objects = new Map<string, StoredObject>();
  private readonly tickets = new Map<string, SignedTicket>();
  private readonly baseUrl: string;
  private readonly metrics?: StorageOperationMetrics;
  private clockOffsetMs = 0;

  constructor(baseUrl = "http://127.0.0.1:8787/api/v1/mock-r2", metrics?: StorageOperationMetrics) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.metrics = metrics;
  }

  public advanceClockMs(deltaMs: number): void {
    this.clockOffsetMs += deltaMs;
  }

  public nowMs(): number {
    return Date.now() + this.clockOffsetMs;
  }

  async createPresignedUploadUrl(req: PresignedUploadRequest): Promise<PresignedUploadResult> {
    const token = crypto.randomUUID().replace(/-/g, "");
    const expiresAtMs = this.nowMs() + req.expiresInSeconds * 1000;
    this.tickets.set(token, {
      method: "PUT",
      objectKey: req.objectKey,
      contentType: req.contentType,
      contentLength: req.contentLength,
      expiresAtMs,
    });
    return {
      url: `${this.baseUrl}/put/${token}`,
      method: "PUT",
      requiredHeaders: {
        "Content-Type": req.contentType,
        "Content-Length": String(req.contentLength),
      },
      expiresAt: new Date(expiresAtMs).toISOString(),
    };
  }

  async createPresignedReadUrl(req: PresignedReadRequest): Promise<PresignedReadResult> {
    const token = crypto.randomUUID().replace(/-/g, "");
    const expiresAtMs = this.nowMs() + req.expiresInSeconds * 1000;
    this.tickets.set(token, {
      method: "GET",
      objectKey: req.objectKey,
      expiresAtMs,
      responseContentDisposition: req.responseContentDisposition,
      responseContentType: req.responseContentType,
    });
    return {
      url: `${this.baseUrl}/get/${token}`,
      expiresAt: new Date(expiresAtMs).toISOString(),
    };
  }

  /**
   * Simulates a browser direct PUT against a signed URL token.
   */
  public handleMockPut(
    token: string,
    bytes: Uint8Array,
    contentType?: string
  ): { status: number; error?: string; etag?: string } {
    const ticket = this.tickets.get(token);
    if (!ticket || ticket.method !== "PUT") {
      return { status: 403, error: "INVALID_SIGNATURE" };
    }
    if (this.nowMs() > ticket.expiresAtMs) {
      return { status: 403, error: "PRESIGNED_URL_EXPIRED" };
    }
    if (ticket.contentLength !== undefined && bytes.byteLength !== ticket.contentLength) {
      return { status: 400, error: "CONTENT_LENGTH_MISMATCH" };
    }
    this.metrics?.onClassAOp?.(1);
    const etag = `"mock-${crypto.randomUUID().slice(0, 12)}"`;
    this.objects.set(ticket.objectKey, {
      bytes: new Uint8Array(bytes),
      contentType: contentType || ticket.contentType || "application/octet-stream",
      etag,
      createdAt: this.nowMs(),
    });
    return { status: 200, etag };
  }

  /**
   * Simulates a browser GET against a signed read URL token.
   */
  public handleMockGet(token: string): {
    status: number;
    bytes?: Uint8Array;
    contentType?: string;
    contentDisposition?: string;
    error?: string;
  } {
    const ticket = this.tickets.get(token);
    if (!ticket || ticket.method !== "GET") {
      return { status: 403, error: "INVALID_SIGNATURE" };
    }
    if (this.nowMs() > ticket.expiresAtMs) {
      return { status: 403, error: "PRESIGNED_URL_EXPIRED" };
    }
    const obj = this.objects.get(ticket.objectKey);
    if (!obj) return { status: 404, error: "NOT_FOUND" };
    this.metrics?.onClassBOp?.(1);
    return {
      status: 200,
      bytes: new Uint8Array(obj.bytes),
      contentType: ticket.responseContentType || obj.contentType,
      contentDisposition: ticket.responseContentDisposition || "inline",
    };
  }

  public putDirectForTest(objectKey: string, bytes: Uint8Array, contentType: string): void {
    this.objects.set(objectKey, {
      bytes: new Uint8Array(bytes),
      contentType,
      etag: `"test-${crypto.randomUUID().slice(0, 8)}"`,
      createdAt: this.nowMs(),
    });
  }

  public hasObject(objectKey: string): boolean {
    return this.objects.has(objectKey);
  }

  public listKeys(): string[] {
    return Array.from(this.objects.keys()).sort();
  }

  async headObject(objectKey: string): Promise<StorageHeadResult> {
    this.metrics?.onClassBOp?.(1);
    const obj = this.objects.get(objectKey);
    if (!obj) return { exists: false };
    return {
      exists: true,
      contentLength: obj.bytes.byteLength,
      contentType: obj.contentType,
      etag: obj.etag,
    };
  }

  private onBeforeCopyHook?: (sourceKey: string) => void;

  public setBeforeCopyHookForTest(hook?: (sourceKey: string) => void): void {
    this.onBeforeCopyHook = hook;
  }

  async getObjectRange(
    objectKey: string,
    offset: number,
    length: number,
    expectedEtag?: string
  ): Promise<Uint8Array | null> {
    this.metrics?.onClassBOp?.(1);
    const obj = this.objects.get(objectKey);
    if (!obj) return null;
    if (expectedEtag && obj.etag !== expectedEtag) return null;
    return obj.bytes.slice(offset, offset + length);
  }

  async copyObject(
    sourceKey: string,
    destinationKey: string,
    contentType: string,
    expectedEtag?: string,
    expectedSize?: number
  ): Promise<void> {
    this.onBeforeCopyHook?.(sourceKey);
    this.metrics?.onClassBOp?.(1);
    const src = this.objects.get(sourceKey);
    if (!src) {
      throw new Error(`Source object not found: ${sourceKey}`);
    }
    if (expectedEtag && src.etag !== expectedEtag) {
      throw new Error("ETAG_MISMATCH: Source object changed between validation and promotion");
    }
    if (expectedSize !== undefined && src.bytes.byteLength !== expectedSize) {
      throw new Error("SIZE_MISMATCH: Source object size changed between validation and promotion");
    }
    this.metrics?.onClassAOp?.(1);
    this.objects.set(destinationKey, {
      bytes: new Uint8Array(src.bytes),
      contentType,
      etag: `"final-${crypto.randomUUID().slice(0, 12)}"`,
      createdAt: this.nowMs(),
    });
  }

  async deleteObject(objectKey: string): Promise<void> {
    this.metrics?.onClassAOp?.(1);
    this.objects.delete(objectKey);
  }
}
