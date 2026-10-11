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
import type { HalaqahRow } from "@/features/halaqah/api";
import { useHalaqahFormOptions, useUpdateHalaqah } from "@/features/halaqah/hooks";
import {
  HALAQAH_FORM_DEFAULTS,
  halaqahSchema,
  toHalaqahInput,
  type HalaqahFormValues,
} from "@/features/halaqah/schema";

/** Sentinel for "no selection" in a shadcn Select, which cannot hold "". */
const NONE = "__none__";

interface HalaqahFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing (this module has no edit-only path); absent otherwise. */
  halaqah: HalaqahRow | null;
  onSaved: () => void;
}

/**
 * Edit flow for one halaqah (SPEC §5.5).
 *
 * Created through `CreateHalaqahDialog`; this form only opens for an existing
 * row, so the name-unique conflict surfaces as an API error toast.
 */
export function HalaqahForm({ open, onOpenChange, halaqah, onSaved }: HalaqahFormProps) {
  const updateHalaqah = useUpdateHalaqah();
  const { data: options } = useHalaqahFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<HalaqahFormValues>({
    resolver: zodResolver(halaqahSchema),
    defaultValues: HALAQAH_FORM_DEFAULTS,
  });

  // Reset the form whenever the dialog opens so stale values never leak between
  // records.
  useEffect(() => {
    if (!open) return;
    form.reset(
      halaqah
        ? {
            name: halaqah.name,
            unit_id: halaqah.unit_id ?? "",
            academic_year_id: halaqah.academic_year_id ?? "",
            musyrif_id: halaqah.musyrif_id ?? "",
            capacity: halaqah.capacity === null ? "" : String(halaqah.capacity),
            room: halaqah.room ?? "",
            is_active: halaqah.is_active,
          }
        : HALAQAH_FORM_DEFAULTS,
    );
  }, [open, halaqah, form]);

  const onSubmit = async (values: HalaqahFormValues) => {
    if (!halaqah) return;
    setSubmitting(true);
    try {
      await updateHalaqah.mutateAsync({ id: halaqah.id, input: toHalaqahInput(values) });
      toast.success("Data halaqah diperbarui.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan perubahan.", {
        description: error instanceof Error ? error.message : "Nama halaqah mungkin sudah dipakai.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || updateHalaqah.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Ubah Data Halaqah</DialogTitle>
          <DialogDescription>
            Perubahan langsung tersimpan dan tercatat di log aktivitas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>

          {/* Status first so it is visible without scrolling the whole form. */}
          <div className="flex items-center justify-between rounded-md border px-4 py-3">
            <div className="space-y-0.5">
              <p className="text-sm font-medium">Status Aktif</p>
              <p className="text-xs text-muted-foreground">
                Halaqah nonaktif tidak muncul di daftar penugasan baru.
              </p>
            </div>
            <Switch
              checked={form.watch("is_active")}
              onCheckedChange={(checked) =>
                form.setValue("is_active", checked, { shouldDirty: true })
              }
              disabled={busy}
              aria-label="Status aktif halaqah"
            />
          </div>
          <FormField label="Nama Halaqah" htmlFor="name" error={errors.name?.message} required>
            <Input
              {...fieldA11y("name", undefined, errors.name?.message)}
              {...form.register("name")}
              disabled={busy}
              placeholder="Halaqah Al-Fath"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Musyrif" htmlFor="musyrif_id" error={errors.musyrif_id?.message}>
              <Select
                value={form.watch("musyrif_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("musyrif_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="musyrif_id">
                  <SelectValue placeholder="Pilih musyrif" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa musyrif</SelectItem>
                  {(options?.teachers ?? []).map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Unit" htmlFor="unit_id" error={errors.unit_id?.message}>
              <Select
                value={form.watch("unit_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("unit_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="unit_id">
                  <SelectValue placeholder="Pilih unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa unit</SelectItem>
                  {(options?.units ?? []).map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.code}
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
                placeholder="15"
              />
            </FormField>

            <FormField label="Ruang" htmlFor="room" error={errors.room?.message}>
              <Input
                {...fieldA11y("room", undefined, errors.room?.message)}
                {...form.register("room")}
                disabled={busy}
                placeholder="Ruang 1"
              />
            </FormField>
          </div>

          <FormField
            label="Tahun Ajaran"
            htmlFor="academic_year_id"
            error={errors.academic_year_id?.message}
          >
            <Select
              value={form.watch("academic_year_id") || NONE}
              onValueChange={(value) =>
                form.setValue("academic_year_id", value === NONE ? "" : value, {
                  shouldDirty: true,
                })
              }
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
