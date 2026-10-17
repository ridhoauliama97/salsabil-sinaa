import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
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
import type { AcademicYearRow } from "@/features/tahun-ajaran/api";
import { useCreateAcademicYear, useUpdateAcademicYear } from "@/features/tahun-ajaran/hooks";
import {
  ACADEMIC_YEAR_DEFAULTS,
  academicYearSchema,
  toAcademicYearInput,
  type AcademicYearFormValues,
} from "@/features/tahun-ajaran/schema";
import { fieldA11y } from "@/lib/form";

interface AcademicYearFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null creates a new year; a row edits it. */
  year: AcademicYearRow | null;
  onSaved: () => void;
}

/**
 * Create/edit dialog for an academic year. Activation is a separate action on
 * the list (only one year may be active), so this form never touches the flag.
 */
export function AcademicYearForm({ open, onOpenChange, year, onSaved }: AcademicYearFormProps) {
  const createYear = useCreateAcademicYear();
  const updateYear = useUpdateAcademicYear();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<AcademicYearFormValues>({
    resolver: zodResolver(academicYearSchema),
    defaultValues: ACADEMIC_YEAR_DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;
    if (year) {
      form.reset({
        name: year.name,
        start_date: year.start_date,
        end_date: year.end_date,
      });
    } else {
      form.reset(ACADEMIC_YEAR_DEFAULTS);
    }
  }, [open, year, form]);

  const onSubmit = async (values: AcademicYearFormValues) => {
    setSubmitting(true);
    try {
      const input = toAcademicYearInput(values);
      if (year) {
        await updateYear.mutateAsync({ id: year.id, input });
        toast.success("Tahun ajaran diperbarui.");
      } else {
        await createYear.mutateAsync(input);
        toast.success("Tahun ajaran ditambahkan.", {
          description: "Aktifkan dari daftar bila sudah mulai berjalan.",
        });
      }
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      toast.error("Gagal menyimpan tahun ajaran.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createYear.isPending || updateYear.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{year ? "Ubah Tahun Ajaran" : "Tambah Tahun Ajaran"}</DialogTitle>
          <DialogDescription>
            Nama unik dan rentang tanggal. Hanya satu tahun ajaran yang dapat aktif.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField
            label="Nama Tahun Ajaran"
            htmlFor="year-name"
            error={errors.name?.message}
            hint="Contoh: 2026/2027"
            required
          >
            <Input
              {...fieldA11y("year-name", "Contoh: 2026/2027", errors.name?.message)}
              {...form.register("name")}
              disabled={busy}
              placeholder="2026/2027"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Tanggal Mulai"
              htmlFor="year-start_date"
              error={errors.start_date?.message}
              required
            >
              <Input
                {...fieldA11y("year-start_date", undefined, errors.start_date?.message)}
                type="date"
                {...form.register("start_date")}
                disabled={busy}
              />
            </FormField>

            <FormField
              label="Tanggal Selesai"
              htmlFor="year-end_date"
              error={errors.end_date?.message}
              required
            >
              <Input
                {...fieldA11y("year-end_date", undefined, errors.end_date?.message)}
                type="date"
                {...form.register("end_date")}
                disabled={busy}
              />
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
