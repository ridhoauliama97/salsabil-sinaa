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
import { useCreateClass, useClassFormOptions } from "@/features/kelas/hooks";
import {
  CLASS_FORM_DEFAULTS,
  classSchema,
  toClassInput,
  type ClassFormValues,
} from "@/features/kelas/schema";

const NONE = "__none__";

interface CreateClassDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/**
 * Create flow, kept separate from `ClassForm` by module convention (matches the
 * Santri and Ustadz splits). Validation is the same `classSchema`.
 */
export function CreateClassDialog({ open, onOpenChange, onSaved }: CreateClassDialogProps) {
  const createClass = useCreateClass();
  const { data: options } = useClassFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<ClassFormValues>({
    resolver: zodResolver(classSchema),
    defaultValues: CLASS_FORM_DEFAULTS,
  });

  useEffect(() => {
    if (open) form.reset(CLASS_FORM_DEFAULTS);
  }, [open, form]);

  const onSubmit = async (values: ClassFormValues) => {
    setSubmitting(true);
    try {
      await createClass.mutateAsync(toClassInput(values));
      toast.success("Kelas baru ditambahkan.", {
        description: values.name,
      });
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan data kelas.", {
        description:
          error instanceof Error ? error.message : "Nama kelas mungkin sudah dipakai di unit ini.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createClass.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Tambah Kelas</DialogTitle>
          <DialogDescription>
            Nama kelas harus unik untuk satu unit dan tahun ajaran.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField label="Nama Kelas" htmlFor="new-name" error={errors.name?.message} required>
            <Input
              {...fieldA11y("new-name", undefined, errors.name?.message)}
              {...form.register("name")}
              disabled={busy}
              placeholder="Kelas A"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Unit" htmlFor="new-unit_id" error={errors.unit_id?.message} required>
              <Select
                value={form.watch("unit_id")}
                onValueChange={(value) => form.setValue("unit_id", value, { shouldValidate: true })}
                disabled={busy}
              >
                <SelectTrigger id="new-unit_id" aria-invalid={Boolean(errors.unit_id)}>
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
              htmlFor="new-academic_year_id"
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
                  id="new-academic_year_id"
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
              htmlFor="new-capacity"
              error={errors.capacity?.message}
              hint="Kosongkan jika tidak dibatasi."
            >
              <Input
                {...fieldA11y(
                  "new-capacity",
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
              htmlFor="new-wali_kelas_id"
              error={errors.wali_kelas_id?.message}
            >
              <Select
                value={form.watch("wali_kelas_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("wali_kelas_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="new-wali_kelas_id">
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
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
