import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, UserRoundPlus } from "lucide-react";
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
import type { AdmissionRow } from "@/features/ppdb/api";
import { useAdmissionFormOptions, useConvertAdmission, useNextNis } from "@/features/ppdb/hooks";
import {
  CONVERSION_FORM_DEFAULTS,
  conversionSchema,
  toConvertAdmissionInput,
  type ConversionFormValues,
} from "@/features/ppdb/schema";

interface ConvertAdmissionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Applicant to convert; null keeps the dialog closed. */
  admission: AdmissionRow | null;
  onSaved: () => void;
}

/**
 * Convert an accepted PPDB applicant into a Santri (SPEC §5.12).
 *
 * Creates the Santri (with the NIS and class the admin picks), the Wali from
 * the applicant's guardian data, links them, and marks the application as
 * accepted + converted. The applicant's unit preseeds the class list.
 */
export function ConvertAdmissionDialog({
  open,
  onOpenChange,
  admission,
  onSaved,
}: ConvertAdmissionDialogProps) {
  const convertAdmission = useConvertAdmission();
  const { data: options } = useAdmissionFormOptions();
  const { data: nisSuggestion } = useNextNis(open);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<ConversionFormValues>({
    resolver: zodResolver(conversionSchema),
    defaultValues: CONVERSION_FORM_DEFAULTS,
  });

  const activeYearId = options?.academicYears.find((year) => year.isActive)?.id ?? "";
  // Read through a ref so the reset effect only runs when the dialog opens, not
  // when the options query happens to resolve later.
  const activeYearRef = useRef(activeYearId);
  useEffect(() => {
    activeYearRef.current = activeYearId;
  }, [activeYearId]);

  useEffect(() => {
    if (!open) return;
    form.reset({ ...CONVERSION_FORM_DEFAULTS, academicYearId: activeYearRef.current });
  }, [open, form]);

  // Fill the NIS suggestion once it arrives, but never overwrite typing.
  useEffect(() => {
    if (!open || !nisSuggestion) return;
    if (!form.getValues("nis")) form.setValue("nis", nisSuggestion);
  }, [open, nisSuggestion, form]);

  const academicYearId = form.watch("academicYearId");
  // Sorted by unit code, then class name, so groups read naturally when the
  // applicant has no unit (every unit's classes are offered then).
  const classes = (options?.classes ?? [])
    .filter(
      (klass) =>
        (!admission?.unit_id || klass.unitCode === admission.unit?.code) &&
        (!academicYearId || !klass.academicYearId || klass.academicYearId === academicYearId),
    )
    .sort((a, b) => {
      if (a.unitCode !== b.unitCode) return a.unitCode.localeCompare(b.unitCode);
      return a.name.localeCompare(b.name);
    });

  const onSubmit = async (values: ConversionFormValues) => {
    if (!admission) return;
    setSubmitting(true);
    try {
      await convertAdmission.mutateAsync(toConvertAdmissionInput(values, admission.id));
      toast.success(`${admission.full_name} kini terdaftar sebagai santri.`, {
        description: `NIS ${values.nis.trim()}`,
      });
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal mengonversi pendaftar.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || convertAdmission.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Jadikan Santri</DialogTitle>
          <DialogDescription>
            Data calon santri dikonversi menjadi data santri aktif beserta wali dan kelasnya.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {admission ? (
            <dl className="space-y-1 rounded-md border bg-muted/40 p-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">No. Registrasi</dt>
                <dd className="font-mono text-xs">{admission.registration_number}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Nama</dt>
                <dd className="font-medium">{admission.full_name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Unit</dt>
                <dd className="font-medium">{admission.unit?.code ?? "-"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Wali</dt>
                <dd className="font-medium">{admission.guardian_name}</dd>
              </div>
            </dl>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="NIS"
              htmlFor="convert-nis"
              error={errors.nis?.message}
              hint="Saran otomatis; boleh diubah."
              required
            >
              <Input
                {...fieldA11y("convert-nis", "Saran otomatis; boleh diubah.", errors.nis?.message)}
                {...form.register("nis")}
                disabled={busy}
                placeholder="022"
              />
            </FormField>

            <FormField
              label="Hubungan Wali"
              htmlFor="convert-relation"
              error={errors.relation?.message}
              required
            >
              <Select
                value={form.watch("relation")}
                onValueChange={(value) =>
                  form.setValue("relation", value as ConversionFormValues["relation"], {
                    shouldValidate: true,
                  })
                }
                disabled={busy}
              >
                <SelectTrigger id="convert-relation" aria-invalid={Boolean(errors.relation)}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ayah">Ayah</SelectItem>
                  <SelectItem value="Ibu">Ibu</SelectItem>
                  <SelectItem value="Wali">Wali</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField
            label="Tahun Ajaran"
            htmlFor="convert-academic_year"
            error={errors.academicYearId?.message}
            required
          >
            <Select
              value={form.watch("academicYearId")}
              onValueChange={(value) => {
                form.setValue("academicYearId", value, { shouldValidate: true });
                form.setValue("classId", "");
              }}
              disabled={busy}
            >
              <SelectTrigger
                id="convert-academic_year"
                aria-invalid={Boolean(errors.academicYearId)}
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

          <FormField
            label="Kelas"
            htmlFor="convert-class"
            error={errors.classId?.message}
            hint={admission?.unit ? `Kelas unit ${admission.unit.code}.` : undefined}
            required
          >
            <Select
              value={form.watch("classId")}
              onValueChange={(value) => form.setValue("classId", value, { shouldValidate: true })}
              disabled={busy || classes.length === 0}
            >
              <SelectTrigger id="convert-class" aria-invalid={Boolean(errors.classId)}>
                <SelectValue placeholder="Pilih kelas" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((klass) => (
                  <SelectItem key={klass.id} value={klass.id}>
                    {klass.unitLabel}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          {classes.length === 0 ? (
            <p className="text-sm text-destructive">
              Belum ada kelas untuk unit dan tahun ajaran ini. Buat kelas dulu di menu Unit &amp;
              Kelas.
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
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserRoundPlus className="h-4 w-4" />
              )}
              Jadikan Santri
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
