import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ACCEPTED_IMAGE_TYPES, compressImage, formatBytes, MAX_UPLOAD_BYTES } from "@/lib/image";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  value: File | null;
  onChange: (file: File | null) => void;
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  /** Square preview, as used for Santri photos. */
  previewClassName?: string;
  disabled?: boolean;
}

/**
 * Image picker with a client-side preview (SPEC §2, §7). Files are downscaled to
 * WebP in the browser before the caller uploads them.
 *
 * Usable by keyboard and by pointer: the whole tile is a `<label>` wrapping a
 * visually-hidden file input, plus an explicit drag-and-drop target.
 */
export function FileUpload({
  value,
  onChange,
  label = "Unggah foto",
  hint,
  error,
  className,
  previewClassName = "h-32 w-32",
  disabled = false,
}: FileUploadProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Revoke the object URL when the file changes or the component unmounts so we
  // don't leak blobs.
  useEffect(() => {
    if (!value) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        toast.error("Format gambar tidak didukung", {
          description: "Gunakan berkas JPG, PNG, WEBP, atau AVIF.",
        });
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error("Ukuran gambar terlalu besar", {
          description: `Maksimal ${formatBytes(MAX_UPLOAD_BYTES)}. Gambar akan dikompres otomatis jika masih bisa diproses.`,
        });
      }

      setBusy(true);
      try {
        const compressed = await compressImage(file);
        onChange(compressed);
        if (compressed.size < file.size) {
          toast.success("Gambar dikompres", {
            description: `${formatBytes(file.size)} → ${formatBytes(compressed.size)}`,
          });
        }
      } catch {
        toast.error("Gagal memproses gambar", { description: "Coba pilih gambar lain." });
      } finally {
        setBusy(false);
      }
    },
    [onChange],
  );

  const clear = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className={cn("space-y-2", className)}>
      <span className={cn("text-sm font-medium", error && "text-destructive")}>{label}</span>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (disabled) return;
          void handleFile(event.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-lg border border-dashed p-4 text-center transition-colors",
          dragging && "border-primary bg-primary/5",
          error ? "border-destructive" : "border-input",
        )}
      >
        {previewUrl ? (
          <div className="flex items-center gap-4">
            <img
              src={previewUrl}
              alt="Pratinjau gambar yang dipilih"
              className={cn("rounded-md object-cover", previewClassName)}
            />
            <div className="space-y-2 text-left">
              <p className="max-w-[12rem] truncate text-sm font-medium">{value?.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(value?.size ?? 0)}</p>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={clear}
                disabled={disabled}
              >
                <Trash2 className="h-4 w-4" />
                Hapus
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div
              className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground"
              aria-hidden="true"
            >
              {busy ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <ImagePlus className="h-6 w-6" />
              )}
            </div>
            <div className="space-y-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => inputRef.current?.click()}
                disabled={disabled || busy}
              >
                <UploadCloud className="h-4 w-4" />
                Pilih gambar
              </Button>
              <p className="text-xs text-muted-foreground">atau seret ke area ini</p>
            </div>
          </>
        )}

        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          className="sr-only"
          disabled={disabled || busy}
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
      </div>

      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
