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
import { Textarea } from "@/components/ui/textarea";
import type { FeeTypeRow } from "@/features/keuangan/api";
import { useFinanceFormOptions, useUpdateFeeType } from "@/features/keuangan/hooks";
import {
  ALL_UNITS,
  FEE_TYPE_FORM_DEFAULTS,
  feeTypeSchema,
  toFeeTypeInput,
  type FeeTypeFormValues,
} from "@/features/keuangan/schema";

interface FeeTypeFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing; absent when creating. */
  feeType?: FeeTypeRow | null;
  onSaved: () => void;
}

/** Edit flow for a Jenis Biaya (SPEC §5.11). */
export function FeeTypeForm({ open, onOpenChange, feeType, onSaved }: FeeTypeFormProps) {
  const updateFeeType = useUpdateFeeType();
  const { data: options } = useFinanceFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<FeeTypeFormValues>({
    resolver: zodResolver(feeTypeSchema),
    defaultValues: FEE_TYPE_FORM_DEFAULTS,
  });

  // Reset the form whenever the dialog opens so stale values never leak between
  // records.
  useEffect(() => {
    if (!open) return;
    form.reset(
      feeType
        ? {
            code: feeType.code,
            name: feeType.name,
            description: feeType.description ?? "",
            amount: String(feeType.amount),
            frequency: feeType.frequency,
            unit_id: feeType.unit_id ?? ALL_UNITS,
            is_active: feeType.is_active,
          }
        : FEE_TYPE_FORM_DEFAULTS,
    );
  }, [open, feeType, form]);

  const onSubmit = async (values: FeeTypeFormValues) => {
    if (!feeType) return; // create goes through CreateFeeTypeDialog
    setSubmitting(true);
    try {
      await updateFeeType.mutateAsync({ id: feeType.id, input: toFeeTypeInput(values) });
      toast.success("Jenis biaya diperbarui.");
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
  const busy = submitting || updateFeeType.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ubah Jenis Biaya</DialogTitle>
          <DialogDescription>
            Perubahan berlaku untuk tagihan berikutnya; tagihan lama tidak ikut berubah.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="flex items-center justify-between rounded-md border px-4 py-3">
            <div className="space-y-0.5">
              <p className="text-sm font-medium">Status Aktif</p>
              <p className="text-xs text-muted-foreground">
                Jenis biaya nonaktif tidak muncul saat generate tagihan.
              </p>
            </div>
            <Switch
              checked={form.watch("is_active")}
              onCheckedChange={(checked) =>
                form.setValue("is_active", checked, { shouldDirty: true })
              }
              disabled={busy}
              aria-label="Status aktif jenis biaya"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Kode" htmlFor="code" error={errors.code?.message} required>
              <Input
                {...fieldA11y("code", undefined, errors.code?.message)}
                {...form.register("code")}
                disabled={busy}
                placeholder="SPP-RA"
                className="uppercase"
              />
            </FormField>

            <FormField
              label="Frekuensi"
              htmlFor="frequency"
              error={errors.frequency?.message}
              required
            >
              <Select
                value={form.watch("frequency")}
                onValueChange={(value) =>
                  form.setValue("frequency", value as FeeTypeFormValues["frequency"], {
                    shouldValidate: true,
                  })
                }
                disabled={busy}
              >
                <SelectTrigger id="frequency" aria-invalid={Boolean(errors.frequency)}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bulanan">Bulanan</SelectItem>
                  <SelectItem value="sekali">Sekali Bayar</SelectItem>
                  <SelectItem value="tahunan">Tahunan</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField label="Nama" htmlFor="name" error={errors.name?.message} required>
            <Input
              {...fieldA11y("name", undefined, errors.name?.message)}
              {...form.register("name")}
              disabled={busy}
              placeholder="SPP RA"
            />
          </FormField>

          <FormField
            label="Nominal"
            htmlFor="amount"
            error={errors.amount?.message}
            hint="Rupiah penuh, tanpa titik atau koma."
            required
          >
            <Input
              {...fieldA11y(
                "amount",
                "Rupiah penuh, tanpa titik atau koma.",
                errors.amount?.message,
              )}
              {...form.register("amount")}
              disabled={busy}
              inputMode="numeric"
              placeholder="250000"
            />
          </FormField>

          <FormField
            label="Unit"
            htmlFor="unit_id"
            error={errors.unit_id?.message}
            hint="Pilih satu unit bila biaya hanya berlaku di sana."
          >
            <Select
              value={form.watch("unit_id") || ALL_UNITS}
              onValueChange={(value) => form.setValue("unit_id", value, { shouldValidate: true })}
              disabled={busy}
            >
              <SelectTrigger id="unit_id">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_UNITS}>Semua unit</SelectItem>
                {(options?.units ?? []).map((unit) => (
                  <SelectItem key={unit.id} value={unit.id}>
                    {unit.code} — {unit.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Keterangan" htmlFor="description" error={errors.description?.message}>
            <Textarea
              {...fieldA11y("description", undefined, errors.description?.message)}
              {...form.register("description")}
              disabled={busy}
              rows={2}
              placeholder="Opsional"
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
