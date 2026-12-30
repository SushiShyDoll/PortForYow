/**
 * Provider-independent object storage contract for PortForYow Asset Engine.
 * Editor UI and API routes depend ONLY on this interface, never directly on R2/S3 SDKs.
 */

export interface PresignedUploadRequest {
  objectKey: string;
  contentType: string;
  contentLength: number;
  expiresInSeconds: number;
}

export interface PresignedUploadResult {
  url: string;
  method: "PUT";
  requiredHeaders: Record<string, string>;
  expiresAt: string;
}

export interface PresignedReadRequest {
  objectKey: string;
  expiresInSeconds: number;
  responseContentType?: string;
  responseContentDisposition?: string;
}

export interface PresignedReadResult {
  url: string;
  expiresAt: string;
}

export interface StorageHeadResult {
  exists: boolean;
  contentLength?: number;
  contentType?: string;
  etag?: string;
}

export interface StorageOperationMetrics {
  onClassAOp?: (count: number) => void;
  onClassBOp?: (count: number) => void;
}

export interface StorageAdapter {
  readonly providerName: string;

  createPresignedUploadUrl(req: PresignedUploadRequest): Promise<PresignedUploadResult>;
  createPresignedReadUrl(req: PresignedReadRequest): Promise<PresignedReadResult>;
  headObject(objectKey: string): Promise<StorageHeadResult>;
  getObjectRange(
    objectKey: string,
    offset: number,
    length: number,
    expectedEtag?: string
  ): Promise<Uint8Array | null>;
  copyObject(
    sourceKey: string,
    destinationKey: string,
    contentType: string,
    expectedEtag?: string,
    expectedSize?: number
  ): Promise<void>;
  deleteObject(objectKey: string): Promise<void>;
}

/**
 * Minimal structural subset of Cloudflare Workers' native `R2Bucket` binding
 * so TypeScript stays zero-dependency across Vitest and Wrangler.
 */
export interface R2ObjectLike {
  key: string;
  size: number;
  etag?: string;
  httpMetadata?: {
    contentType?: string;
    contentDisposition?: string;
    cacheControl?: string;
  };
}

export interface R2ObjectBodyLike extends R2ObjectLike {
  arrayBuffer(): Promise<ArrayBuffer>;
  body: ReadableStream<Uint8Array>;
}

export interface R2BucketLike {
  head(key: string): Promise<R2ObjectLike | null>;
  get(
    key: string,
    options?: {
      range?: { offset: number; length: number };
      onlyIf?: { etagMatches?: string };
    }
  ): Promise<R2ObjectBodyLike | null>;
  put(
    key: string,
    value: ArrayBuffer | Uint8Array | ReadableStream<Uint8Array> | string,
    options?: {
      httpMetadata?: {
        contentType?: string;
        contentDisposition?: string;
        cacheControl?: string;
      };
    }
  ): Promise<R2ObjectLike | null>;
  delete(keys: string | string[]): Promise<void>;
}
