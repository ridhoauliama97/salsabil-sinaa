import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { AnnouncementRow } from "@/features/pengumuman/api";
import {
  useAnnouncementFormOptions,
  useCreateAnnouncement,
  useUpdateAnnouncement,
} from "@/features/pengumuman/hooks";
import {
  ANNOUNCEMENT_DEFAULTS,
  announcementSchema,
  toAnnouncementFormValues,
  toAnnouncementInput,
  type AnnouncementFormValues,
} from "@/features/pengumuman/schema";
import { useAuth } from "@/hooks/use-auth";
import { fieldA11y } from "@/lib/form";
import { ROLE_LABELS, UNIT_LABELS, type Role } from "@/types/common";

const ROLES: Role[] = ["admin", "ustadz", "wali_santri"];

interface PengumumanFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null creates a new announcement; a row edits it. */
  announcement: AnnouncementRow | null;
  onSaved: () => void;
}

/**
 * Create/edit dialog for an announcement (SPEC §5.13). Audience is a set of
 * role + unit checkboxes; leaving both empty means "everyone".
 */
export function PengumumanForm({ open, onOpenChange, announcement, onSaved }: PengumumanFormProps) {
  const { user } = useAuth();
  const createAnnouncement = useCreateAnnouncement();
  const updateAnnouncement = useUpdateAnnouncement();
  const unitsQuery = useAnnouncementFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<AnnouncementFormValues>({
    resolver: zodResolver(announcementSchema),
    defaultValues: ANNOUNCEMENT_DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;
    form.reset(announcement ? toAnnouncementFormValues(announcement) : ANNOUNCEMENT_DEFAULTS);
  }, [open, announcement, form]);

  const isPublished = form.watch("is_published");

  const onSubmit = async (values: AnnouncementFormValues) => {
    setSubmitting(true);
    try {
      const input = toAnnouncementInput(values);
      if (announcement) {
        await updateAnnouncement.mutateAsync({ id: announcement.id, input });
        toast.success("Pengumuman diperbarui.");
      } else {
        await createAnnouncement.mutateAsync({ input, createdBy: user?.id ?? null });
        toast.success(input.is_published ? "Pengumuman diterbitkan." : "Draf pengumuman disimpan.");
      }
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      toast.error("Gagal menyimpan pengumuman.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createAnnouncement.isPending || updateAnnouncement.isPending;
  const units = unitsQuery.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{announcement ? "Ubah Pengumuman" : "Tambah Pengumuman"}</DialogTitle>
          <DialogDescription>
            Pengumuman tampil di beranda dan dasbor sesuai target audiensnya.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField
            label="Judul"
            htmlFor="announcement-title"
            error={errors.title?.message}
            required
          >
            <Input
              {...fieldA11y("announcement-title", undefined, errors.title?.message)}
              {...form.register("title")}
              disabled={busy}
              placeholder="Contoh: Libur Awal Ramadan"
            />
          </FormField>

          <FormField
            label="Isi Pengumuman"
            htmlFor="announcement-body"
            error={errors.body?.message}
            hint="Opsional, maksimal 1000 karakter."
          >
            <Textarea
              {...fieldA11y("announcement-body", undefined, errors.body?.message)}
              {...form.register("body")}
              disabled={busy}
              rows={4}
            />
          </FormField>

          <div className="space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
              <p className="text-sm font-medium">Target Audiens</p>
              <p className="text-xs text-muted-foreground">
                Kosongkan keduanya untuk semua pengguna.
              </p>
            </div>

            <Controller
              control={form.control}
              name="target_roles"
              render={({ field }) => (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Peran Pengguna
                  </p>
                  {ROLES.map((role) => (
                    <Label
                      key={role}
                      className="flex cursor-pointer items-center gap-2 font-normal"
                    >
                      <Checkbox
                        checked={field.value.includes(role)}
                        onCheckedChange={(checked) =>
                          field.onChange(
                            checked
                              ? [...field.value, role]
                              : field.value.filter((item) => item !== role),
                          )
                        }
                        disabled={busy}
                      />
                      {ROLE_LABELS[role]}
                    </Label>
                  ))}
                </div>
              )}
            />

            <Controller
              control={form.control}
              name="target_units"
              render={({ field }) => (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Unit
                  </p>
                  {unitsQuery.isLoading ? (
                    <Skeleton className="h-6 w-40" />
                  ) : (
                    units.map((unit) => (
                      <Label
                        key={unit.id}
                        className="flex cursor-pointer items-center gap-2 font-normal"
                      >
                        <Checkbox
                          checked={field.value.includes(unit.id)}
                          onCheckedChange={(checked) =>
                            field.onChange(
                              checked
                                ? [...field.value, unit.id]
                                : field.value.filter((item) => item !== unit.id),
                            )
                          }
                          disabled={busy}
                        />
                        {UNIT_LABELS[unit.code]}
                      </Label>
                    ))
                  )}
                </div>
              )}
            />
          </div>

          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <Label htmlFor="announcement-published">Terbitkan</Label>
                <p className="text-xs text-muted-foreground">
                  Draf tidak tampil di beranda maupun dasbor.
                </p>
              </div>
              <Controller
                control={form.control}
                name="is_published"
                render={({ field }) => (
                  <Switch
                    id="announcement-published"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={busy}
                  />
                )}
              />
            </div>

            {isPublished ? (
              <FormField
                label="Waktu Terbit"
                htmlFor="announcement-published_at"
                error={errors.published_at?.message}
                hint="Kosongkan untuk memakai waktu sekarang."
              >
                <Input
                  {...fieldA11y(
                    "announcement-published_at",
                    undefined,
                    errors.published_at?.message,
                  )}
                  type="datetime-local"
                  {...form.register("published_at")}
                  disabled={busy}
                />
              </FormField>
            ) : null}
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
