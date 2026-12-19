import fs from "node:fs";
import path from "node:path";
import { env } from "@/lib/env";

export type PutMeta = { contentType: string };

export type StoredObject = { stream: ReadableStream<Uint8Array>; size: number; mtime: Date };

/**
 * Storage abstraction for uploaded files. Only LocalDiskDriver exists today;
 * an S3/R2 driver can implement the same interface later. All app code goes
 * through `storage()`.
 */
export interface StorageDriver {
  put(key: string, file: Buffer, meta: PutMeta): Promise<void>;
  delete(key: string): Promise<void>;
  url(key: string): string;
  /** Optional: read support for drivers whose files are served by this app. */
  get?(key: string): Promise<StoredObject | null>;
}

/** Keys look like 2026/12/<uuid>.webp or 2026/12/<uuid>-thumb.webp. */
export const KEY_PATTERN = /^\d{4}\/\d{2}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:-thumb)?\.(?:webp|gif)$/;

export class LocalDiskDriver implements StorageDriver {
  constructor(
    private root: string,
    private publicPrefix = "/uploads",
  ) {}

  /** Resolves a key inside the root, rejecting anything that could escape it. */
  private resolve(key: string): string {
    if (!KEY_PATTERN.test(key)) throw new Error("Invalid storage key");
    const full = path.resolve(/*turbopackIgnore: true*/ this.root, key);
    if (!full.startsWith(this.root + path.sep)) throw new Error("Path traversal");
    return full;
  }

  async put(key: string, file: Buffer): Promise<void> {
    const full = this.resolve(key);
    await fs.promises.mkdir(path.dirname(full), { recursive: true });
    // Write to a temp file then rename, so readers never see partial files.
    const tmp = `${full}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmp, file);
    await fs.promises.rename(tmp, full);
  }

  async delete(key: string): Promise<void> {
    await fs.promises.rm(this.resolve(key), { force: true });
  }

  url(key: string): string {
    return `${this.publicPrefix}/${key}`;
  }

  async get(key: string): Promise<StoredObject | null> {
    let full: string;
    try {
      full = this.resolve(key);
    } catch {
      return null;
    }
    try {
      const stat = await fs.promises.stat(full);
      if (!stat.isFile()) return null;
      const nodeStream = fs.createReadStream(full);
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          nodeStream.on("data", (chunk) => controller.enqueue(new Uint8Array(chunk as Buffer)));
          nodeStream.on("end", () => controller.close());
          nodeStream.on("error", (e) => controller.error(e));
        },
        cancel() {
          nodeStream.destroy();
        },
      });
      return { stream, size: stat.size, mtime: stat.mtime };
    } catch {
      return null;
    }
  }
}

let driver: StorageDriver | undefined;

export function storage(): StorageDriver {
  driver ??= new LocalDiskDriver(env().uploadDir);
  return driver;
}
