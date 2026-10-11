import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { fieldA11y } from "@/lib/form";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { TeacherRow } from "@/features/ustadz/api";
import { useUpdateTeacher } from "@/features/ustadz/hooks";
import {
  TEACHER_FORM_DEFAULTS,
  teacherSchema,
  toTeacherInput,
  type TeacherFormValues,
} from "@/features/ustadz/schema";

interface TeacherFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing; absent when creating. */
  teacher?: TeacherRow | null;
  onSaved: () => void;
}

/**
 * Edit flow for an Ustadz/Ustadzah (SPEC §5.3).
 *
 * Photo upload lives in the detail dialog — same split as the Santri module,
 * because a new row has no id yet and the storage path needs one.
 */
export function TeacherForm({ open, onOpenChange, teacher, onSaved }: TeacherFormProps) {
  const updateTeacher = useUpdateTeacher();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<TeacherFormValues>({
    resolver: zodResolver(teacherSchema),
    defaultValues: TEACHER_FORM_DEFAULTS,
  });

  // Reset the form whenever the dialog opens so stale values never leak between
  // records.
  useEffect(() => {
    if (!open) return;
    form.reset(
      teacher
        ? {
            full_name: teacher.full_name,
            gender: teacher.gender ?? "L",
            phone: teacher.phone ?? "",
            title: teacher.title ?? "",
            // The DB stores an array; the form edits it as a comma-separated list.
            expertise: teacher.expertise.join(", "),
            bio: teacher.bio ?? "",
            is_active: teacher.is_active,
          }
        : TEACHER_FORM_DEFAULTS,
    );
  }, [open, teacher, form]);

  const onSubmit = async (values: TeacherFormValues) => {
    if (!teacher) return; // create is handled by the page (needs a new id first)
    setSubmitting(true);
    try {
      await updateTeacher.mutateAsync({
        id: teacher.id,
        input: { ...toTeacherInput(values), photo_url: teacher.photo_url },
      });
      toast.success("Data Ustadz diperbarui.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan perubahan.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || updateTeacher.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ubah Data Ustadz</DialogTitle>
          <DialogDescription>
            Perubahan langsung tersimpan dan tercatat di log aktivitas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
          {/* Status first so it is visible without scrolling the whole form. */}
          <div className="flex items-center justify-between rounded-md border px-4 py-3">
            <div className="space-y-0.5">
              <p className="text-sm font-medium">Status Aktif</p>
              <p className="text-xs text-muted-foreground">
                Ustadz nonaktif tidak muncul di daftar penugasan baru.
              </p>
            </div>
            <Switch
              checked={form.watch("is_active")}
              onCheckedChange={(checked) =>
                form.setValue("is_active", checked, { shouldDirty: true })
              }
              disabled={busy}
              aria-label="Status aktif ustadz"
            />
          </div>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Identitas
            </h3>

            <FormField
              label="Nama Lengkap"
              htmlFor="full_name"
              error={errors.full_name?.message}
              required
            >
              <Input
                {...fieldA11y("full_name", undefined, errors.full_name?.message)}
                {...form.register("full_name")}
                disabled={busy}
                placeholder="Nama lengkap ustadz/ustadzah"
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Jenis Kelamin"
                htmlFor="gender"
                error={errors.gender?.message}
                required
              >
                <Select
                  value={form.watch("gender")}
                  onValueChange={(value) =>
                    form.setValue("gender", value as "L" | "P", { shouldValidate: true })
                  }
                  disabled={busy}
                >
                  <SelectTrigger id="gender" aria-invalid={Boolean(errors.gender)}>
                    <SelectValue placeholder="Pilih" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="L">Laki-laki</SelectItem>
                    <SelectItem value="P">Perempuan</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>

              <FormField label="No. Telepon" htmlFor="phone" error={errors.phone?.message}>
                <Input
                  {...fieldA11y("phone", undefined, errors.phone?.message)}
                  {...form.register("phone")}
                  disabled={busy}
                  type="tel"
                  placeholder="0812 3456 7890"
                />
              </FormField>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Peran dan Keahlian
            </h3>

            <FormField
              label="Gelar / Jabatan"
              htmlFor="title"
              error={errors.title?.message}
              hint="Misal: Musyrif Halaqah, Wali Kelas RA-A, Bendahara."
            >
              <Input
                {...fieldA11y(
                  "title",
                  "Misal: Musyrif Halaqah, Wali Kelas RA-A, Bendahara.",
                  errors.title?.message,
                )}
                {...form.register("title")}
                disabled={busy}
              />
            </FormField>

            <FormField
              label="Bidang Keahlian"
              htmlFor="expertise"
              error={errors.expertise?.message}
              hint="Pisahkan dengan koma. Misal: Tahfiz, Iqra, Fiqih, Bahasa Arab."
            >
              <Input
                {...fieldA11y(
                  "expertise",
                  "Pisahkan dengan koma. Misal: Tahfiz, Iqra, Fiqih, Bahasa Arab.",
                  errors.expertise?.message,
                )}
                {...form.register("expertise")}
                disabled={busy}
                placeholder="Tahfiz, Iqra, Fiqih"
              />
            </FormField>

            <FormField label="Biografi Singkat" htmlFor="bio" error={errors.bio?.message}>
              <Textarea
                {...fieldA11y("bio", undefined, errors.bio?.message)}
                {...form.register("bio")}
                disabled={busy}
                rows={3}
              />
            </FormField>

          </section>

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
              Simpan Perubahan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
