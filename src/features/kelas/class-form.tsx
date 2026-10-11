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
import type { ClassRow } from "@/features/kelas/api";
import { useClassFormOptions, useUpdateClass } from "@/features/kelas/hooks";
import {
  CLASS_FORM_DEFAULTS,
  classSchema,
  toClassInput,
  type ClassFormValues,
} from "@/features/kelas/schema";

/** Sentinel for "no selection" in a shadcn Select, which cannot hold "". */
const NONE = "__none__";

interface ClassFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing (this module has no create path); absent otherwise. */
  kelas: ClassRow | null;
  onSaved: () => void;
}

/**
 * Edit flow for one kelas (SPEC §5.4).
 *
 * The dialog is created through `CreateClassDialog`, which validates the same
 * schema; this form only opens for an existing row.
 */
export function ClassForm({ open, onOpenChange, kelas, onSaved }: ClassFormProps) {
  const updateClass = useUpdateClass();
  const { data: options } = useClassFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<ClassFormValues>({
    resolver: zodResolver(classSchema),
    defaultValues: CLASS_FORM_DEFAULTS,
  });

  // Reset the form whenever the dialog opens so stale values never leak between
  // records.
  useEffect(() => {
    if (!open) return;
    form.reset(
      kelas
        ? {
            name: kelas.name,
            unit_id: kelas.unit_id,
            academic_year_id: kelas.academic_year_id,
            capacity: kelas.capacity === null ? "" : String(kelas.capacity),
            wali_kelas_id: kelas.wali_kelas_id ?? "",
          }
        : CLASS_FORM_DEFAULTS,
    );
  }, [open, kelas, form]);

  const onSubmit = async (values: ClassFormValues) => {
    if (!kelas) return;
    setSubmitting(true);
    try {
      await updateClass.mutateAsync({ id: kelas.id, input: toClassInput(values) });
      toast.success("Data kelas diperbarui.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan perubahan.", {
        description:
          error instanceof Error ? error.message : "Nama kelas mungkin sudah dipakai di unit ini.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || updateClass.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Ubah Data Kelas</DialogTitle>
          <DialogDescription>
            Perubahan langsung tersimpan dan tercatat di log aktivitas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField label="Nama Kelas" htmlFor="name" error={errors.name?.message} required>
            <Input
              {...fieldA11y("name", undefined, errors.name?.message)}
              {...form.register("name")}
              disabled={busy}
              placeholder="Kelas A"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Unit" htmlFor="unit_id" error={errors.unit_id?.message} required>
              <Select
                value={form.watch("unit_id")}
                onValueChange={(value) => form.setValue("unit_id", value, { shouldValidate: true })}
                disabled={busy}
              >
                <SelectTrigger id="unit_id" aria-invalid={Boolean(errors.unit_id)}>
                  <SelectValue placeholder="Pilih unit" />
                </SelectTrigger>
                <SelectContent>
                  {(options?.units ?? []).map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField
              label="Tahun Ajaran"
              htmlFor="academic_year_id"
              error={errors.academic_year_id?.message}
              required
            >
              <Select
                value={form.watch("academic_year_id")}
                onValueChange={(value) =>
                  form.setValue("academic_year_id", value, { shouldValidate: true })
                }
                disabled={busy}
              >
                <SelectTrigger
                  id="academic_year_id"
                  aria-invalid={Boolean(errors.academic_year_id)}
                >
                  <SelectValue placeholder="Pilih tahun ajaran" />
                </SelectTrigger>
                <SelectContent>
                  {(options?.academicYears ?? []).map((year) => (
                    <SelectItem key={year.id} value={year.id}>
                      {year.name}
                      {year.isActive ? " (aktif)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Kapasitas"
              htmlFor="capacity"
              error={errors.capacity?.message}
              hint="Kosongkan jika tidak dibatasi."
            >
              <Input
                {...fieldA11y(
                  "capacity",
                  "Kosongkan jika tidak dibatasi.",
                  errors.capacity?.message,
                )}
                {...form.register("capacity")}
                disabled={busy}
                inputMode="numeric"
                placeholder="20"
              />
            </FormField>

            <FormField
              label="Wali Kelas"
              htmlFor="wali_kelas_id"
              error={errors.wali_kelas_id?.message}
            >
              <Select
                value={form.watch("wali_kelas_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("wali_kelas_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="wali_kelas_id">
                  <SelectValue placeholder="Pilih wali kelas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa wali kelas</SelectItem>
                  {(options?.teachers ?? []).map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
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
              Simpan Perubahan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
