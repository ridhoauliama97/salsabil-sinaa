import { useEffect, useRef } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { NewsRow } from "@/features/konten/api";
import { CoverField } from "@/features/konten/cover-field";
import { useCreateNews, useUpdateNews } from "@/features/konten/hooks";
import { ListTextarea } from "@/features/konten/list-textarea";
import { PublishControls } from "@/features/konten/publish-controls";
import {
  NEWS_CATEGORY_OPTIONS,
  NEWS_DEFAULTS,
  newsSchema,
  toNewsFormValues,
  toNewsInput,
  type NewsFormValues,
} from "@/features/konten/schema";
import { fieldA11y } from "@/lib/form";
import { slugify } from "@/lib/slug";

interface NewsFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null creates; a row edits. */
  news: NewsRow | null;
  onSaved: () => void;
}

/** Create/edit dialog for a berita entry (SPEC §5.14, tab Berita). */
export function NewsForm({ open, onOpenChange, news, onSaved }: NewsFormProps) {
  const createNews = useCreateNews();
  const updateNews = useUpdateNews();
  const slugEdited = useRef(false);

  const form = useForm<NewsFormValues>({
    resolver: zodResolver(newsSchema),
    defaultValues: NEWS_DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;
    // Editing keeps the slug (the public link may already be shared); creating
    // auto-fills it from the title until the admin edits the slug field.
    slugEdited.current = Boolean(news);
    form.reset(news ? toNewsFormValues(news) : NEWS_DEFAULTS);
  }, [open, news, form]);

  const isPublished = form.watch("is_published");

  const onSubmit = async (values: NewsFormValues) => {
    try {
      const input = toNewsInput(values);
      if (news) {
        await updateNews.mutateAsync({ id: news.id, input });
        toast.success("Berita diperbarui.");
      } else {
        await createNews.mutateAsync(input);
        toast.success(input.is_published ? "Berita diterbitkan." : "Draf berita disimpan.");
      }
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      toast.error("Gagal menyimpan berita.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const errors = form.formState.errors;
  const busy = createNews.isPending || updateNews.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{news ? "Ubah Berita" : "Tambah Berita"}</DialogTitle>
          <DialogDescription>
            Berita tampil di halaman publik Berita sesuai waktu terbitnya.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField label="Judul" htmlFor="news-title" error={errors.title?.message} required>
            <Input
              {...fieldA11y("news-title", undefined, errors.title?.message)}
              {...form.register("title", {
                onChange: (event) => {
                  if (!slugEdited.current) {
                    form.setValue("slug", slugify(event.target.value as string));
                  }
                },
              })}
              disabled={busy}
              placeholder="Contoh: Juara Musabaqah Hifzil Qur'an"
            />
          </FormField>

          <FormField
            label="Slug"
            htmlFor="news-slug"
            error={errors.slug?.message}
            hint="Dipakai pada tautan halaman. Huruf kecil, angka, dan tanda hubung."
            required
          >
            <Input
              {...fieldA11y("news-slug", undefined, errors.slug?.message)}
              {...form.register("slug", {
                onChange: () => {
                  slugEdited.current = true;
                },
              })}
              disabled={busy}
            />
          </FormField>

          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormField
                label="Kategori"
                htmlFor="news-category"
                error={errors.category?.message}
                required
              >
                <Select value={field.value} onValueChange={field.onChange} disabled={busy}>
                  <SelectTrigger {...fieldA11y("news-category")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NEWS_CATEGORY_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            )}
          />

          <FormField
            label="Ringkasan"
            htmlFor="news-excerpt"
            error={errors.excerpt?.message}
            hint="Satu atau dua kalimat yang tampil di daftar berita."
          >
            <Textarea
              {...fieldA11y("news-excerpt", undefined, errors.excerpt?.message)}
              {...form.register("excerpt")}
              rows={2}
              disabled={busy}
            />
          </FormField>

          <Controller
            control={form.control}
            name="body"
            render={({ field }) => (
              <ListTextarea
                id="news-body"
                label="Isi Berita"
                hint="Satu baris untuk satu paragraf."
                rows={6}
                value={field.value}
                onChange={field.onChange}
                disabled={busy}
              />
            )}
          />

          <Controller
            control={form.control}
            name="cover_url"
            render={({ field }) => (
              <CoverField
                value={field.value ?? ""}
                onChange={field.onChange}
                folder="berita"
                disabled={busy}
              />
            )}
          />

          <FormField label="Penulis" htmlFor="news-author" error={errors.author?.message}>
            <Input
              {...fieldA11y("news-author", undefined, errors.author?.message)}
              {...form.register("author")}
              disabled={busy}
              placeholder="Contoh: Tim Media Salsabil"
            />
          </FormField>

          <PublishControls
            idPrefix="news"
            isPublished={isPublished}
            publishedAt={form.watch("published_at") ?? ""}
            onPublishedChange={(value) =>
              form.setValue("is_published", value, { shouldValidate: true })
            }
            onPublishedAtChange={(value) => form.setValue("published_at", value)}
            error={errors.published_at?.message}
            disabled={busy}
          />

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
