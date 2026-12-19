import { randomUUID } from "node:crypto";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_WIDTH = 2000;
const THUMB_WIDTH = 400;
const MAX_PIXELS = 50_000_000; // guards against decompression bombs

export type ImageType = "jpeg" | "png" | "webp" | "gif";

/** Identify the real file type from magic bytes (never trust extension or client MIME). */
export function detectImageType(buf: Buffer): ImageType | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  const head6 = buf.subarray(0, 6).toString("latin1");
  if (head6 === "GIF87a" || head6 === "GIF89a") return "gif";
  if (buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  return null;
}

export type ProcessedImage = {
  main: { buf: Buffer; ext: "webp" | "gif"; mime: string; width: number; height: number };
  thumb: { buf: Buffer; width: number; height: number };
};

export async function processImage(input: Buffer, type: ImageType): Promise<ProcessedImage> {
  const meta = await sharp(input, { limitInputPixels: MAX_PIXELS, animated: true }).metadata();
  const animated = (meta.pages ?? 1) > 1;

  let main: ProcessedImage["main"];
  if (type === "gif" && animated) {
    // Animated GIFs are stored as-is (GIFs carry no EXIF); only dimensions are read.
    main = { buf: input, ext: "gif", mime: "image/gif", width: meta.width ?? 0, height: meta.pageHeight ?? meta.height ?? 0 };
  } else {
    // .rotate() applies EXIF orientation; sharp drops all metadata (EXIF/GPS) by default.
    const { data, info } = await sharp(input, { limitInputPixels: MAX_PIXELS, animated })
      .rotate()
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    main = { buf: data, ext: "webp", mime: "image/webp", width: info.width, height: info.pageHeight ?? info.height };
  }

  // Thumbnail from the first frame.
  const { data: thumbBuf, info: thumbInfo } = await sharp(input, { limitInputPixels: MAX_PIXELS })
    .rotate()
    .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
    .webp({ quality: 75 })
    .toBuffer({ resolveWithObject: true });

  return { main, thumb: { buf: thumbBuf, width: thumbInfo.width, height: thumbInfo.height } };
}

/** Storage keys: YYYY/MM/<uuid>.webp (+ -thumb.webp). */
export function newKeys(ext: "webp" | "gif", now = new Date()): { key: string; thumbKey: string } {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const id = randomUUID();
  return { key: `${y}/${m}/${id}.${ext}`, thumbKey: `${y}/${m}/${id}-thumb.webp` };
}
