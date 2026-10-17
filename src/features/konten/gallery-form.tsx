import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { GalleryRow } from "@/features/konten/api";
import { CoverField } from "@/features/konten/cover-field";
import { useCreateGalleryItem, useUpdateGalleryItem } from "@/features/konten/hooks";
import {
  GALLERY_CATEGORY_OPTIONS,
  GALLERY_DEFAULTS,
  GALLERY_TONE_OPTIONS,
  gallerySchema,
  toGalleryFormValues,
  toGalleryInput,
  type GalleryFormValues,
} from "@/features/konten/schema";
import { fieldA11y } from "@/lib/form";

interface GalleryFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null creates; a row edits. */
  item: GalleryRow | null;
  onSaved: () => void;
}

/**
 * Create/edit dialog for one galeri photo. The picture itself lives outside the
 * schema: it is uploaded first and `image_url` is stitched in on submit, which
 * keeps the zod shape free of File objects.
 */
export function GalleryForm({ open, onOpenChange, item, onSaved }: GalleryFormProps) {
  const createItem = useCreateGalleryItem();
  const updateItem = useUpdateGalleryItem();
  const [imageUrl, setImageUrl] = useState("");

  const form = useForm<GalleryFormValues>({
    resolver: zodResolver(gallerySchema),
    defaultValues: GALLERY_DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;
    form.reset(item ? toGalleryFormValues(item) : GALLERY_DEFAULTS);
    setImageUrl(item?.image_url ?? "");
  }, [open, item, form]);

  const onSubmit = async (values: GalleryFormValues) => {
    if (imageUrl.trim() === "") {
      toast.error("Unggah gambar terlebih dahulu.");
      return;
    }

    try {
      const input = toGalleryInput(values, imageUrl);
      if (item) {
        await updateItem.mutateAsync({ id: item.id, input });
        toast.success("Foto galeri diperbarui.");
      } else {
        await createItem.mutateAsync(input);
        toast.success("Foto galeri ditambahkan.");
      }
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      toast.error("Gagal menyimpan foto galeri.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const errors = form.formState.errors;
  const busy = createItem.isPending || updateItem.isPending;
  const isPublished = form.watch("is_published");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? "Ubah Foto Galeri" : "Tambah Foto Galeri"}</DialogTitle>
          <DialogDescription>
            Foto tampil di halaman publik Galeri; nuansa mengatur tingkat kepekatan warna.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <CoverField value={imageUrl} onChange={setImageUrl} folder="galeri" disabled={busy} />

          <FormField label="Judul" htmlFor="gallery-title" error={errors.title?.message} required>
            <Input
              {...fieldA11y("gallery-title", undefined, errors.title?.message)}
              {...form.register("title")}
              disabled={busy}
              placeholder="Contoh: Murojaah pagi"
            />
          </FormField>

          <FormField label="Keterangan" htmlFor="gallery-caption" error={errors.caption?.message}>
            <Textarea
              {...fieldA11y("gallery-caption", undefined, errors.caption?.message)}
              {...form.register("caption")}
              rows={2}
              disabled={busy}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormField
                  label="Kategori"
                  htmlFor="gallery-category"
                  error={errors.category?.message}
                  required
                >
                  <Select value={field.value} onValueChange={field.onChange} disabled={busy}>
                    <SelectTrigger {...fieldA11y("gallery-category")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GALLERY_CATEGORY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              )}
            />

            <Controller
              control={form.control}
              name="tone"
              render={({ field }) => (
                <FormField label="Nuansa" htmlFor="gallery-tone" error={errors.tone?.message}>
                  <Select value={field.value} onValueChange={field.onChange} disabled={busy}>
                    <SelectTrigger {...fieldA11y("gallery-tone")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GALLERY_TONE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              )}
            />
          </div>

          <FormField
            label="Urutan"
            htmlFor="gallery-sort_order"
            error={errors.sort_order?.message}
            hint="Angka kecil tampil lebih dahulu."
          >
            <Input
              {...fieldA11y("gallery-sort_order", undefined, errors.sort_order?.message)}
              {...form.register("sort_order")}
              inputMode="numeric"
              disabled={busy}
            />
          </FormField>

          <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
            <div className="space-y-1">
              <Label htmlFor="gallery-is_published">Tampilkan</Label>
              <p className="text-xs text-muted-foreground">
                Foto tersembunyi tidak tampil di situs.
              </p>
            </div>
            <Switch
              id="gallery-is_published"
              checked={isPublished}
              onCheckedChange={(value) => form.setValue("is_published", value)}
              disabled={busy}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Batal
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
