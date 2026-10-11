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
import { useCreateTeacher } from "@/features/ustadz/hooks";
import {
  TEACHER_FORM_DEFAULTS,
  teacherSchema,
  toTeacherInput,
  type TeacherFormValues,
} from "@/features/ustadz/schema";

interface CreateTeacherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/**
 * Create flow, kept separate from `TeacherForm` because it does not have a row
 * id yet — which the photo path needs — and its field set is shorter.
 */
export function CreateTeacherDialog({ open, onOpenChange, onSaved }: CreateTeacherDialogProps) {
  const createTeacher = useCreateTeacher();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<TeacherFormValues>({
    resolver: zodResolver(teacherSchema),
    defaultValues: TEACHER_FORM_DEFAULTS,
  });

  useEffect(() => {
    if (open) form.reset(TEACHER_FORM_DEFAULTS);
  }, [open, form]);

  const onSubmit = async (values: TeacherFormValues) => {
    setSubmitting(true);
    try {
      await createTeacher.mutateAsync(toTeacherInput(values));
      toast.success("Ustadz baru ditambahkan.", {
        description: values.full_name,
      });
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan data Ustadz.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createTeacher.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Tambah Ustadz/Ustadzah</DialogTitle>
          <DialogDescription>
            Data wajib diisi. Foto dapat diunggah setelah data disimpan.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField
            label="Nama Lengkap"
            htmlFor="new-full_name"
            error={errors.full_name?.message}
            required
          >
            <Input
              {...fieldA11y("new-full_name", undefined, errors.full_name?.message)}
              {...form.register("full_name")}
              disabled={busy}
              placeholder="Nama lengkap ustadz/ustadzah"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Jenis Kelamin"
              htmlFor="new-gender"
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
                <SelectTrigger id="new-gender" aria-invalid={Boolean(errors.gender)}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="L">Laki-laki</SelectItem>
                  <SelectItem value="P">Perempuan</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="No. Telepon" htmlFor="new-phone" error={errors.phone?.message}>
              <Input
                {...fieldA11y("new-phone", undefined, errors.phone?.message)}
                {...form.register("phone")}
                disabled={busy}
                type="tel"
                placeholder="0812 3456 7890"
              />
            </FormField>
          </div>

          <FormField
            label="Gelar / Jabatan"
            htmlFor="new-title"
            error={errors.title?.message}
            hint="Misal: Musyrif Halaqah, Wali Kelas RA-A, Bendahara."
          >
            <Input
              {...fieldA11y(
                "new-title",
                "Misal: Musyrif Halaqah, Wali Kelas RA-A, Bendahara.",
                errors.title?.message,
              )}
              {...form.register("title")}
              disabled={busy}
            />
          </FormField>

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
