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
import type { SetoranRow } from "@/features/hafalan/api";
import { useSetoranFormOptions, useSurahs, useUpdateSetoran } from "@/features/hafalan/hooks";
import {
  createSetoranSchema,
  toSetoranFormValues,
  toSetoranInput,
  type SetoranFormValues,
} from "@/features/hafalan/schema";
import { MEMORIZATION_QUALITY_LABELS, MEMORIZATION_TYPE_LABELS } from "@/types/common";

const NONE = "__none__";

interface SetoranFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing; the list row already carries every field needed. */
  setoran: SetoranRow | null;
  onSaved: () => void;
}

/**
 * Edit flow for one setoran (SPEC §5.6).
 *
 * Uses the same `createSetoranSchema` as the create dialog, so the ayah-range
 * and juz rules stay identical across both paths.
 */
export function SetoranForm({ open, onOpenChange, setoran, onSaved }: SetoranFormProps) {
  const updateSetoran = useUpdateSetoran();
  const { data: options } = useSetoranFormOptions();
  const { data: surahs } = useSurahs();
  const [submitting, setSubmitting] = useState(false);

  // Same ref-driven resolver as the create dialog: the ayah count comes from
  // the watched surah, which useForm cannot reference while creating it.
  const ayahCountRef = useRef<number | null>(null);

  const form = useForm<SetoranFormValues>({
    resolver: async (values, context, resolverOptions) => {
      const validator = zodResolver(createSetoranSchema(ayahCountRef.current));
      return validator(values, context, resolverOptions);
    },
    defaultValues: {
      student_id: "",
      halaqah_id: "",
      surah_id: "",
      type: "ziyadah",
      quality: "lancar",
      from_ayah: "1",
      to_ayah: "7",
      juz: undefined,
      record_date: new Date().toISOString().slice(0, 10),
      recorded_by: "",
      notes: "",
    },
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

  useEffect(() => {
    if (!open) return;
    form.reset(
      setoran
        ? toSetoranFormValues({
            student_id: setoran.student_id,
            halaqah_id: setoran.halaqah_id,
            surah_id: setoran.surah_id,
            type: setoran.type,
            quality: setoran.quality ?? "lancar",
            from_ayah: setoran.from_ayah,
            to_ayah: setoran.to_ayah,
            juz: setoran.juz,
            record_date: setoran.record_date,
            recorded_by: setoran.recorded_by,
            notes: setoran.notes,
          })
        : {
            student_id: "",
            halaqah_id: "",
            surah_id: "",
            type: "ziyadah",
            quality: "lancar",
            from_ayah: "1",
            to_ayah: "7",
            juz: undefined,
            record_date: new Date().toISOString().slice(0, 10),
            recorded_by: "",
            notes: "",
          },
    );
  }, [open, setoran, form]);

  const onSubmit = async (values: SetoranFormValues) => {
    if (!setoran) return;
    setSubmitting(true);
    try {
      await updateSetoran.mutateAsync({ id: setoran.id, input: toSetoranInput(values) });
      toast.success("Setoran diperbarui.");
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
  const busy = submitting || updateSetoran.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Ubah Setoran</DialogTitle>
          <DialogDescription>
            Perubahan langsung tersimpan dan tercatat di log aktivitas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField
            label="Santri"
            htmlFor="edit-student_id"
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
              <SelectTrigger id="edit-student_id">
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
              htmlFor="edit-surah_id"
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
                <SelectTrigger id="edit-surah_id">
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

            <FormField label="Juz" htmlFor="edit-juz" error={errors.juz?.message}>
              <Select
                value={form.watch("juz") || NONE}
                onValueChange={(value) =>
                  form.setValue("juz", value === NONE ? undefined : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="edit-juz">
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
              htmlFor="edit-from_ayah"
              error={errors.from_ayah?.message}
              required
            >
              <Input
                {...fieldA11y("edit-from_ayah", undefined, errors.from_ayah?.message)}
                {...form.register("from_ayah")}
                disabled={busy}
                inputMode="numeric"
                placeholder="1"
              />
            </FormField>
            <FormField
              label="Ayat Sampai"
              htmlFor="edit-to_ayah"
              error={errors.to_ayah?.message}
              hint={ayahCount ? `Surah ini ${ayahCount} ayat.` : undefined}
              required
            >
              <Input
                {...fieldA11y("edit-to_ayah", undefined, errors.to_ayah?.message)}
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
              htmlFor="edit-type"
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
                <SelectTrigger id="edit-type">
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
              htmlFor="edit-quality"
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
                <SelectTrigger id="edit-quality">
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
              htmlFor="edit-record_date"
              error={errors.record_date?.message}
              required
            >
              <Input
                {...fieldA11y("edit-record_date", undefined, errors.record_date?.message)}
                {...form.register("record_date")}
                disabled={busy}
                type="date"
              />
            </FormField>

            <FormField
              label="Catatan Oleh"
              htmlFor="edit-recorded_by"
              error={errors.recorded_by?.message}
            >
              <Select
                value={form.watch("recorded_by") || NONE}
                onValueChange={(value) =>
                  form.setValue("recorded_by", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="edit-recorded_by">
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

          <FormField label="Catatan" htmlFor="edit-notes" error={errors.notes?.message}>
            <Textarea
              {...fieldA11y("edit-notes", undefined, errors.notes?.message)}
              {...form.register("notes")}
              disabled={busy}
              rows={2}
              placeholder="Catatan khusus untuk setoran ini (opsional)"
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
              Simpan Perubahan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
