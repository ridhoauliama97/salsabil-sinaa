import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { FileUpload } from "@/components/shared/file-upload";
import { Button } from "@/components/ui/button";
import type { WebsiteImageFolder } from "@/features/konten/api";
import { useUploadWebsiteImage } from "@/features/konten/hooks";

interface CoverFieldProps {
  /** Current `cover_url` value; empty string means no picture. */
  value: string;
  onChange: (value: string) => void;
  folder: WebsiteImageFolder;
  disabled?: boolean;
}

/**
 * Cover picture for berita/kegiatan. Uploading writes the object first and
 * then points the column at its public URL; "Hapus" only clears the column
 * (the stored object is harmless and cheap to leave behind).
 */
export function CoverField({ value, onChange, folder, disabled }: CoverFieldProps) {
  const upload = useUploadWebsiteImage();
  const [error, setError] = useState<string | null>(null);

  const handlePick = async (file: File | null) => {
    if (!file) return;
    setError(null);
    try {
      const url = await upload.mutateAsync({ file, folder });
      onChange(url);
      toast.success("Gambar diunggah.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal mengunggah gambar.");
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Gambar Sampul</p>

      {value ? (
        <div className="flex items-start gap-3">
          <img
            src={value}
            alt="Pratinjau gambar sampul"
            width={128}
            height={80}
            decoding="async"
            className="h-20 w-32 rounded-md border bg-muted/40 object-cover"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange("")}
            disabled={disabled || upload.isPending}
          >
            <Trash2 className="h-4 w-4" />
            Hapus
          </Button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Belum ada gambar sampul.</p>
      )}

      <FileUpload
        value={null}
        onChange={(file) => {
          if (file) void handlePick(file);
        }}
        label={value ? "Ganti gambar" : "Unggah gambar"}
        previewClassName="h-16 w-24"
        disabled={disabled || upload.isPending}
      />

      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
