import "server-only";
import sharp from "sharp";

/** Uploaded avatars are stored as 512×512 WebP, metadata stripped. */
export const AVATAR_SIZE = 512;
/** The client sends an already cropped/resized image; anything bigger is refused. */
export const MAX_UPLOAD_BYTES = 900_000;
const MIN_SIDE = 64;

export type PhotoError = "notImage" | "tooLarge" | "tooSmall";
type Format = "jpeg" | "png" | "webp";

/** Identify the file by its first bytes, never by its name or the browser's MIME type. */
export function sniff(b: Uint8Array): Format | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return "png";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}

/**
 * Validate and normalise an uploaded photo: real JPEG/PNG/WebP only, rotated by its EXIF
 * orientation, centre-cropped to a square, resized to 512×512 and re-encoded as WebP.
 * sharp drops all metadata (EXIF incl. GPS, XMP, ICC → sRGB) unless asked to keep it.
 */
export async function toAvatar(input: Uint8Array): Promise<{ ok: true; webp: Buffer } | { ok: false; error: PhotoError }> {
  if (input.byteLength > MAX_UPLOAD_BYTES) return { ok: false, error: "tooLarge" };
  const format = sniff(input);
  if (!format) return { ok: false, error: "notImage" };
  try {
    const img = sharp(input, { limitInputPixels: 40_000_000, failOn: "error", animated: false });
    const meta = await img.metadata();
    if (meta.format !== format) return { ok: false, error: "notImage" };
    if (!meta.width || !meta.height || Math.min(meta.width, meta.height) < MIN_SIDE) return { ok: false, error: "tooSmall" };
    const webp = await img
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: "cover", position: "centre" })
      .webp({ quality: 82 })
      .toBuffer();
    return { ok: true, webp };
  } catch {
    return { ok: false, error: "notImage" };
  }
}
