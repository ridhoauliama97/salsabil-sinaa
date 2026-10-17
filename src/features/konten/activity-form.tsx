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
import type { ActivityRow } from "@/features/konten/api";
import { CoverField } from "@/features/konten/cover-field";
import { useCreateActivity, useUpdateActivity } from "@/features/konten/hooks";
import { ListTextarea } from "@/features/konten/list-textarea";
import { PublishControls } from "@/features/konten/publish-controls";
import {
  ACTIVITY_CATEGORY_OPTIONS,
  ACTIVITY_DEFAULTS,
  activitySchema,
  toActivityFormValues,
  toActivityInput,
  type ActivityFormValues,
} from "@/features/konten/schema";
import { fieldA11y } from "@/lib/form";
import { slugify } from "@/lib/slug";

interface ActivityFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null creates; a row edits. */
  activity: ActivityRow | null;
  onSaved: () => void;
}

/** Create/edit dialog for a kegiatan entry (SPEC §5.14, tab Kegiatan). */
export function ActivityForm({ open, onOpenChange, activity, onSaved }: ActivityFormProps) {
  const createActivity = useCreateActivity();
  const updateActivity = useUpdateActivity();
  const slugEdited = useRef(false);

  const form = useForm<ActivityFormValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: ACTIVITY_DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;
    slugEdited.current = Boolean(activity);
    form.reset(activity ? toActivityFormValues(activity) : ACTIVITY_DEFAULTS);
  }, [open, activity, form]);

  const isPublished = form.watch("is_published");

  const onSubmit = async (values: ActivityFormValues) => {
    try {
      const input = toActivityInput(values);
      if (activity) {
        await updateActivity.mutateAsync({ id: activity.id, input });
        toast.success("Kegiatan diperbarui.");
      } else {
        await createActivity.mutateAsync(input);
        toast.success(input.is_published ? "Kegiatan diterbitkan." : "Draf kegiatan disimpan.");
      }
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      toast.error("Gagal menyimpan kegiatan.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const errors = form.formState.errors;
  const busy = createActivity.isPending || updateActivity.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{activity ? "Ubah Kegiatan" : "Tambah Kegiatan"}</DialogTitle>
          <DialogDescription>
            Kegiatan tampil di halaman publik Kegiatan dan dapat difilter per kategori.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField label="Judul" htmlFor="activity-title" error={errors.title?.message} required>
            <Input
              {...fieldA11y("activity-title", undefined, errors.title?.message)}
              {...form.register("title", {
                onChange: (event) => {
                  if (!slugEdited.current) {
                    form.setValue("slug", slugify(event.target.value as string));
                  }
                },
              })}
              disabled={busy}
              placeholder="Contoh: Mabit Tahfiz Akhir Pekan"
            />
          </FormField>

          <FormField
            label="Slug"
            htmlFor="activity-slug"
            error={errors.slug?.message}
            hint="Dipakai pada tautan halaman. Huruf kecil, angka, dan tanda hubung."
            required
          >
            <Input
              {...fieldA11y("activity-slug", undefined, errors.slug?.message)}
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
                htmlFor="activity-category"
                error={errors.category?.message}
                required
              >
                <Select value={field.value} onValueChange={field.onChange} disabled={busy}>
                  <SelectTrigger {...fieldA11y("activity-category")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTIVITY_CATEGORY_OPTIONS.map((option) => (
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
            htmlFor="activity-excerpt"
            error={errors.excerpt?.message}
            hint="Satu atau dua kalimat yang tampil di daftar kegiatan."
          >
            <Textarea
              {...fieldA11y("activity-excerpt", undefined, errors.excerpt?.message)}
              {...form.register("excerpt")}
              rows={2}
              disabled={busy}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Jadwal"
              htmlFor="activity-schedule"
              error={errors.schedule?.message}
              hint="Contoh: Setiap Sabtu, 07.00–09.00."
            >
              <Input
                {...fieldA11y("activity-schedule", undefined, errors.schedule?.message)}
                {...form.register("schedule")}
                disabled={busy}
              />
            </FormField>

            <FormField label="Lokasi" htmlFor="activity-location" error={errors.location?.message}>
              <Input
                {...fieldA11y("activity-location", undefined, errors.location?.message)}
                {...form.register("location")}
                disabled={busy}
              />
            </FormField>
          </div>

          <FormField
            label="Peserta"
            htmlFor="activity-audience"
            error={errors.audience?.message}
            hint="Contoh: Santri MDA dan wali santri."
          >
            <Input
              {...fieldA11y("activity-audience", undefined, errors.audience?.message)}
              {...form.register("audience")}
              disabled={busy}
            />
          </FormField>

          <Controller
            control={form.control}
            name="body"
            render={({ field }) => (
              <ListTextarea
                id="activity-body"
                label="Keterangan"
                hint="Satu baris untuk satu paragraf."
                rows={5}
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
                folder="kegiatan"
                disabled={busy}
              />
            )}
          />

          <PublishControls
            idPrefix="activity"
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
