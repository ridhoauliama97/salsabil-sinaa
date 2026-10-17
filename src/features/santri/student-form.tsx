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
import { Textarea } from "@/components/ui/textarea";
import type { StudentRow } from "@/features/santri/api";
import { useStudentFormOptions, useUpdateStudent } from "@/features/santri/hooks";
import {
  STUDENT_FORM_DEFAULTS,
  studentSchema,
  toStudentInput,
  type StudentFormValues,
} from "@/features/santri/schema";
import { STUDENT_STATUS_LABELS, type StudentStatus } from "@/types/common";

/** Sentinel for "no selection" in a shadcn Select, which cannot hold "". */
const NONE = "__none__";

interface StudentFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing; absent when creating. */
  student?: StudentRow | null;
  onSaved: () => void;
}

export function StudentForm({ open, onOpenChange, student, onSaved }: StudentFormProps) {
  const isEdit = Boolean(student);
  const { data: options } = useStudentFormOptions();
  const updateStudent = useUpdateStudent();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: STUDENT_FORM_DEFAULTS,
  });

  const academicYearId = form.watch("academic_year_id");

  // Reset the form whenever the dialog opens so stale values never leak between
  // records.
  useEffect(() => {
    if (!open) return;
    form.reset(
      student
        ? {
            nis: student.nis,
            full_name: student.full_name,
            nickname: student.nickname ?? "",
            gender: student.gender,
            birth_place: student.birth_place ?? "",
            birth_date: student.birth_date ?? "",
            status: student.status,
            class_id: student.class_id ?? "",
            academic_year_id: student.academic_year_id ?? "",
            address: student.address ?? "",
            notes: student.notes ?? "",
          }
        : STUDENT_FORM_DEFAULTS,
    );
  }, [open, student, form]);

  // Classes are scoped to the chosen academic year so a stale class from another
  // year cannot be attached. Sorted by unit code, then class name.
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
    if (!student) return; // create is handled by the page (needs a new id first)
    setSubmitting(true);
    try {
      await updateStudent.mutateAsync({
        id: student.id,
        input: { ...toStudentInput(values), photo_url: student.photo_url },
      });
      toast.success("Data Santri diperbarui.");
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
  const busy = submitting || updateStudent.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ubah Data Santri</DialogTitle>
          <DialogDescription>
            Perubahan langsung tersimpan dan tercatat di log aktivitas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Identitas
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="NIS" htmlFor="nis" error={errors.nis?.message} required>
                <Input
                  {...fieldA11y("nis", undefined, errors.nis?.message)}
                  {...form.register("nis")}
                  disabled={busy}
                  placeholder="NIS001"
                />
              </FormField>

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
                  placeholder="Nama lengkap Santri"
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Nama Panggilan" htmlFor="nickname" error={errors.nickname?.message}>
                <Input
                  {...fieldA11y("nickname", undefined, errors.nickname?.message)}
                  {...form.register("nickname")}
                  disabled={busy}
                />
              </FormField>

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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Tempat Lahir"
                htmlFor="birth_place"
                error={errors.birth_place?.message}
              >
                <Input
                  {...fieldA11y("birth_place", undefined, errors.birth_place?.message)}
                  {...form.register("birth_place")}
                  disabled={busy}
                />
              </FormField>

              <FormField
                label="Tanggal Lahir"
                htmlFor="birth_date"
                error={errors.birth_date?.message}
              >
                <Input
                  {...fieldA11y("birth_date", undefined, errors.birth_date?.message)}
                  type="date"
                  {...form.register("birth_date")}
                  disabled={busy}
                />
              </FormField>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Kelas dan Status
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Tahun Ajaran" htmlFor="academic_year_id">
                <Select
                  value={form.watch("academic_year_id") || NONE}
                  onValueChange={(value) => {
                    form.setValue("academic_year_id", value === NONE ? "" : value, {
                      shouldDirty: true,
                    });
                    // Clearing the year invalidates the class; clear it too.
                    form.setValue("class_id", "", { shouldDirty: true });
                  }}
                  disabled={busy}
                >
                  <SelectTrigger id="academic_year_id">
                    <SelectValue placeholder="Pilih tahun ajaran" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Tanpa tahun ajaran</SelectItem>
                    {(options?.academicYears ?? []).map((year) => (
                      <SelectItem key={year.id} value={year.id}>
                        {year.name}
                        {year.isActive ? " (aktif)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>

              <FormField
                label="Kelas"
                htmlFor="class_id"
                error={errors.class_id?.message}
                hint={academicYearId ? "Kelas untuk tahun ajaran terpilih." : undefined}
              >
                <Select
                  value={form.watch("class_id") || NONE}
                  onValueChange={(value) =>
                    form.setValue("class_id", value === NONE ? "" : value, { shouldDirty: true })
                  }
                  disabled={busy}
                >
                  <SelectTrigger id="class_id">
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

            <FormField label="Status" htmlFor="status" error={errors.status?.message} required>
              <Select
                value={form.watch("status")}
                onValueChange={(value) =>
                  form.setValue("status", value as StudentStatus, { shouldValidate: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(STUDENT_STATUS_LABELS) as StudentStatus[]).map((status) => (
                    <SelectItem key={status} value={status}>
                      {STUDENT_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Kontak
            </h3>
            <FormField label="Alamat" htmlFor="address" error={errors.address?.message}>
              <Textarea
                {...fieldA11y("address", undefined, errors.address?.message)}
                {...form.register("address")}
                disabled={busy}
                rows={3}
              />
            </FormField>
            <FormField label="Catatan" htmlFor="notes" error={errors.notes?.message}>
              <Textarea
                {...fieldA11y("notes", undefined, errors.notes?.message)}
                {...form.register("notes")}
                disabled={busy}
                rows={2}
              />
            </FormField>
          </section>

          {!isEdit ? (
            <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              Foto dapat diunggah setelah data Santri disimpan.
            </p>
          ) : null}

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
