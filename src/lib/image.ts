export interface CompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  /** 0–1 JPEG/WebP quality. */
  quality?: number;
  /** Give up (return the original) above this size, in bytes. */
  maxBytes?: number;
}

const DEFAULTS: Required<CompressOptions> = {
  maxWidth: 1280,
  maxHeight: 1280,
  quality: 0.82,
  maxBytes: 5 * 1024 * 1024,
};

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export { formatBytes };

/**
 * Downscale and re-encode an image in the browser before it is sent to Supabase
 * Storage (SPEC §7: compress uploads client-side).
 *
 * Returns the original file untouched when compression is impossible or would
 * not help — never throws for a merely-uncompressible file, so callers can treat
 * the return value as "the best version to upload".
 */
export async function compressImage(file: File, options: CompressOptions = {}): Promise<File> {
  const { maxWidth, maxHeight, quality, maxBytes } = { ...DEFAULTS, ...options };

  if (file.size <= maxBytes && file.type !== "image/png" && file.type !== "image/jpeg") {
    return file;
  }

  // SVG has no meaningful raster re-encoding path here.
  if (file.type === "image/svg+xml") return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file; // Unsupported/corrupt — let the server validate.
  }

  const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  try {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );
    if (!blob) return file;

    // Only keep the result if it actually saved bytes.
    if (blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } finally {
    bitmap.close();
  }
}
