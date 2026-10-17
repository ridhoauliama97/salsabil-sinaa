import { useEffect, useMemo, useState } from "react";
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
import { useCreateStudent, useStudentFormOptions } from "@/features/santri/hooks";
import {
  STUDENT_FORM_DEFAULTS,
  studentSchema,
  toStudentInput,
  type StudentFormValues,
} from "@/features/santri/schema";
import { STUDENT_STATUS_LABELS, type StudentStatus } from "@/types/common";

const NONE = "__none__";

interface CreateStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/**
 * Create flow, kept separate from `StudentForm` because it does not have a row
 * id yet — which the photo path needs — and its field set is shorter.
 */
export function CreateStudentDialog({ open, onOpenChange, onSaved }: CreateStudentDialogProps) {
  const { data: options } = useStudentFormOptions();
  const createStudent = useCreateStudent();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: STUDENT_FORM_DEFAULTS,
  });

  const academicYearId = form.watch("academic_year_id");

  useEffect(() => {
    if (open) form.reset(STUDENT_FORM_DEFAULTS);
  }, [open, form]);

  const availableClasses = useMemo(() => {
    const all = options?.classes ?? [];
    const filtered = !academicYearId
      ? all
      : all.filter((item) => item.academicYearId === academicYearId);
    // Sort by unit code, then class name so groups read naturally.
    return [...filtered].sort((a, b) => {
      if (a.unitCode !== b.unitCode) return a.unitCode.localeCompare(b.unitCode);
      return a.name.localeCompare(b.name);
    });
  }, [options, academicYearId]);

  const onSubmit = async (values: StudentFormValues) => {
    setSubmitting(true);
    try {
      await createStudent.mutateAsync(toStudentInput(values));
      toast.success("Santri baru ditambahkan.", {
        description: `${values.full_name} (${values.nis})`,
      });
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan data Santri.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createStudent.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Tambah Santri</DialogTitle>
          <DialogDescription>
            Data wajib diisi. NIS harus unik dan tidak dapat diubah setelah disimpan.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="NIS" htmlFor="new-nis" error={errors.nis?.message} required>
              <Input
                {...fieldA11y("new-nis", undefined, errors.nis?.message)}
                {...form.register("nis")}
                disabled={busy}
                placeholder="NIS002"
              />
            </FormField>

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
          </div>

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
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Tempat Lahir"
              htmlFor="new-birth_place"
              error={errors.birth_place?.message}
            >
              <Input
                {...fieldA11y("new-birth_place", undefined, errors.birth_place?.message)}
                {...form.register("birth_place")}
                disabled={busy}
              />
            </FormField>

            <FormField
              label="Tanggal Lahir"
              htmlFor="new-birth_date"
              error={errors.birth_date?.message}
            >
              <Input
                {...fieldA11y("new-birth_date", undefined, errors.birth_date?.message)}
                type="date"
                {...form.register("birth_date")}
                disabled={busy}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Tahun Ajaran" htmlFor="new-academic_year_id">
              <Select
                value={form.watch("academic_year_id") || NONE}
                onValueChange={(value) => {
                  form.setValue("academic_year_id", value === NONE ? "" : value, {
                    shouldDirty: true,
                  });
                  form.setValue("class_id", "", { shouldDirty: true });
                }}
                disabled={busy}
              >
                <SelectTrigger id="new-academic_year_id">
                  <SelectValue placeholder="Pilih tahun ajaran" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa tahun ajaran</SelectItem>
                  {(options?.academicYears ?? []).map((year) => (
                    <SelectItem key={year.id} value={year.id}>
                      {year.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Kelas" htmlFor="new-class_id" error={errors.class_id?.message}>
              <Select
                value={form.watch("class_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("class_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="new-class_id">
                  <SelectValue placeholder="Pilih kelas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa kelas</SelectItem>
                  {availableClasses.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.unitLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField label="Status" htmlFor="new-status" error={errors.status?.message} required>
            <Select
              value={form.watch("status")}
              onValueChange={(value) =>
                form.setValue("status", value as StudentStatus, { shouldValidate: true })
              }
              disabled={busy}
            >
              <SelectTrigger id="new-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(STUDENT_STATUS_LABELS) as StudentStatus[]).map((value) => (
                  <SelectItem key={value} value={value}>
                    {STUDENT_STATUS_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
