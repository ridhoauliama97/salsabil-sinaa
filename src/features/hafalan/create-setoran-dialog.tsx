import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { fieldA11y } from "@/lib/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCreateSetoran, useSetoranFormOptions, useSurahs } from "@/features/hafalan/hooks";
import {
  createSetoranSchema,
  SETORAN_FORM_DEFAULTS,
  toSetoranInput,
  type SetoranFormValues,
} from "@/features/hafalan/schema";
import { MEMORIZATION_QUALITY_LABELS, MEMORIZATION_TYPE_LABELS } from "@/types/common";

/** Sentinel for "no selection" in a shadcn Select, which cannot hold "". */
const NONE = "__none__";

interface CreateSetoranDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/**
 * Fast setoran entry (SPEC §8: Santri → surah → ayat range → status → simpan).
 *
 * "Simpan & Tambah Lagi" keeps the surah/type/quality/juz selections — the
 * fields a musyrif repeats for a whole row of Santri — and resets only the
 * per-student fields, so a full class can be recorded without reopening the
 * dialog.
 */
export function CreateSetoranDialog({ open, onOpenChange, onSaved }: CreateSetoranDialogProps) {
  const createSetoran = useCreateSetoran();
  const { data: options } = useSetoranFormOptions();
  const { data: surahs } = useSurahs();
  const [submitting, setSubmitting] = useState(false);

  // The surah's real ayah count drives range validation, but useForm captures
  // its resolver once — so the schema is rebuilt behind a ref that the wrapper
  // reads at validation time. 0 means "none picked".
  const ayahCountRef = useRef<number | null>(null);

  const form = useForm<SetoranFormValues>({
    resolver: async (values, context, resolverOptions) => {
      const validator = zodResolver(createSetoranSchema(ayahCountRef.current));
      return validator(values, context, resolverOptions);
    },
    defaultValues: SETORAN_FORM_DEFAULTS,
  });

  const watchedSurahId = form.watch("surah_id");
  const watchedSurahNumber = Number(watchedSurahId);
  const selectedSurahId =
    Number.isInteger(watchedSurahNumber) && watchedSurahNumber > 0 ? watchedSurahNumber : 0;
  const ayahCount = surahs?.find((surah) => surah.id === selectedSurahId)?.ayah_count ?? null;

  // Effects flush before any submit, so validation always sees the current count.
  useEffect(() => {
    ayahCountRef.current = ayahCount;
  }, [ayahCount]);

  // When the surah changes, clamp the ayah range so a stale `to_ayah` from a
  // longer surah can never slip past validation. Both fields are strings by
  // the schema's convention, so compare as numbers.
  useEffect(() => {
    if (ayahCount === null) return;
    const current = Number(form.getValues("to_ayah"));
    if (current > ayahCount) {
      form.setValue("to_ayah", String(ayahCount), { shouldDirty: true });
    }
  }, [ayahCount, form]);

  useEffect(() => {
    if (open) form.reset(SETORAN_FORM_DEFAULTS);
  }, [open, form]);

  const onSubmit = async (values: SetoranFormValues, continueEntry: boolean) => {
    setSubmitting(true);
    try {
      await createSetoran.mutateAsync(toSetoranInput(values));
      toast.success("Setoran tersimpan.");
      if (continueEntry) {
        // Fast path: keep surah/type/quality/juz, reset the per-student fields.
        form.reset({
          ...SETORAN_FORM_DEFAULTS,
          surah_id: values.surah_id,
          type: values.type,
          quality: values.quality,
          juz: values.juz,
        });
      } else {
        onOpenChange(false);
      }
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan setoran.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createSetoran.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Catat Setoran</DialogTitle>
          <DialogDescription>
            Catat hafalan Santri: Ziyadah, Murojaah, atau Tilawah.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((values) => onSubmit(values, false))}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Santri"
            htmlFor="new-student_id"
            error={errors.student_id?.message}
            required
          >
            <Select
              value={form.watch("student_id") || NONE}
              onValueChange={(value) =>
                form.setValue("student_id", value === NONE ? "" : value, { shouldDirty: true })
              }
              disabled={busy}
            >
              <SelectTrigger id="new-student_id">
                <SelectValue placeholder="Pilih Santri" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Pilih Santri</SelectItem>
                {(options?.students ?? []).map((student) => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.full_name}
                    {student.halaqahName ? ` — ${student.halaqahName}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Surah"
              htmlFor="new-surah_id"
              error={errors.surah_id?.message}
              required
            >
              <Select
                value={form.watch("surah_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("surah_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="new-surah_id">
                  <SelectValue placeholder="Pilih surah" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Pilih surah</SelectItem>
                  {(surahs ?? []).map((surah) => (
                    <SelectItem key={surah.id} value={String(surah.id)}>
                      {surah.id}. {surah.latin_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Juz" htmlFor="new-juz" error={errors.juz?.message}>
              <Select
                value={form.watch("juz") || NONE}
                onValueChange={(value) =>
                  form.setValue("juz", value === NONE ? undefined : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="new-juz">
                  <SelectValue placeholder="Pilih juz (opsional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa juz</SelectItem>
                  {Array.from({ length: 30 }, (_, index) => index + 1).map((juz) => (
                    <SelectItem key={juz} value={String(juz)}>
                      Juz {juz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Ayat Dari"
              htmlFor="new-from_ayah"
              error={errors.from_ayah?.message}
              required
            >
              <Input
                {...fieldA11y("new-from_ayah", undefined, errors.from_ayah?.message)}
                {...form.register("from_ayah")}
                disabled={busy}
                inputMode="numeric"
                placeholder="1"
              />
            </FormField>
            <FormField
              label="Ayat Sampai"
              htmlFor="new-to_ayah"
              error={errors.to_ayah?.message}
              hint={ayahCount ? `Surah ini ${ayahCount} ayat.` : undefined}
              required
            >
              <Input
                {...fieldA11y("new-to_ayah", undefined, errors.to_ayah?.message)}
                {...form.register("to_ayah")}
                disabled={busy}
                inputMode="numeric"
                placeholder={ayahCount ? String(ayahCount) : "7"}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Jenis Setoran"
              htmlFor="new-type"
              error={errors.type?.message}
              required
            >
              <Select
                value={form.watch("type")}
                onValueChange={(value) =>
                  form.setValue("type", value as SetoranFormValues["type"], { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="new-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    Object.entries(MEMORIZATION_TYPE_LABELS) as [
                      SetoranFormValues["type"],
                      string,
                    ][]
                  ).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField
              label="Kualitas"
              htmlFor="new-quality"
              error={errors.quality?.message}
              required
            >
              <Select
                value={form.watch("quality")}
                onValueChange={(value) =>
                  form.setValue("quality", value as SetoranFormValues["quality"], {
                    shouldDirty: true,
                  })
                }
                disabled={busy}
              >
                <SelectTrigger id="new-quality">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    Object.entries(MEMORIZATION_QUALITY_LABELS) as [
                      SetoranFormValues["quality"],
                      string,
                    ][]
                  ).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Tanggal Setoran"
              htmlFor="new-record_date"
              error={errors.record_date?.message}
              required
            >
              <Input
                {...fieldA11y("new-record_date", undefined, errors.record_date?.message)}
                {...form.register("record_date")}
                disabled={busy}
                type="date"
              />
            </FormField>

            <FormField
              label="Catatan Oleh"
              htmlFor="new-recorded_by"
              error={errors.recorded_by?.message}
            >
              <Select
                value={form.watch("recorded_by") || NONE}
                onValueChange={(value) =>
                  form.setValue("recorded_by", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="new-recorded_by">
                  <SelectValue placeholder="Pilih ustadz (opsional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa catatan</SelectItem>
                  {(options?.teachers ?? []).map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField label="Catatan" htmlFor="new-notes" error={errors.notes?.message}>
            <Textarea
              {...fieldA11y("new-notes", undefined, errors.notes?.message)}
              {...form.register("notes")}
              disabled={busy}
              rows={2}
              placeholder="Catatan khusus untuk setoran ini (opsional)"
            />
          </FormField>

          <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Batal
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={form.handleSubmit((values) => onSubmit(values, true))}
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Simpan & Tambah Lagi
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Simpan
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
