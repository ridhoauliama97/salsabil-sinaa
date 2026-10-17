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
import { Textarea } from "@/components/ui/textarea";
import { useCreateFeeType, useFinanceFormOptions } from "@/features/keuangan/hooks";
import {
  ALL_UNITS,
  FEE_TYPE_FORM_DEFAULTS,
  feeTypeSchema,
  toFeeTypeInput,
  type FeeTypeFormValues,
} from "@/features/keuangan/schema";

interface CreateFeeTypeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/**
 * Create flow for a Jenis Biaya. Kept separate from `FeeTypeForm` so each
 * dialog owns its field ids ("new-*" here), matching the other modules.
 */
export function CreateFeeTypeDialog({ open, onOpenChange, onSaved }: CreateFeeTypeDialogProps) {
  const createFeeType = useCreateFeeType();
  const { data: options } = useFinanceFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<FeeTypeFormValues>({
    resolver: zodResolver(feeTypeSchema),
    defaultValues: FEE_TYPE_FORM_DEFAULTS,
  });

  useEffect(() => {
    if (open) form.reset({ ...FEE_TYPE_FORM_DEFAULTS, unit_id: ALL_UNITS });
  }, [open, form]);

  const onSubmit = async (values: FeeTypeFormValues) => {
    setSubmitting(true);
    try {
      await createFeeType.mutateAsync(toFeeTypeInput(values));
      toast.success("Jenis biaya ditambahkan.", { description: values.name });
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan jenis biaya.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createFeeType.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tambah Jenis Biaya</DialogTitle>
          <DialogDescription>
            Jenis biaya dipakai saat generate tagihan SPP atau biaya lain.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Kode" htmlFor="new-code" error={errors.code?.message} required>
              <Input
                {...fieldA11y("new-code", undefined, errors.code?.message)}
                {...form.register("code")}
                disabled={busy}
                placeholder="SPP-RA"
                className="uppercase"
              />
            </FormField>

            <FormField
              label="Frekuensi"
              htmlFor="new-frequency"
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
                <SelectTrigger id="new-frequency" aria-invalid={Boolean(errors.frequency)}>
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

          <FormField label="Nama" htmlFor="new-name" error={errors.name?.message} required>
            <Input
              {...fieldA11y("new-name", undefined, errors.name?.message)}
              {...form.register("name")}
              disabled={busy}
              placeholder="SPP RA"
            />
          </FormField>

          <FormField
            label="Nominal"
            htmlFor="new-amount"
            error={errors.amount?.message}
            hint="Rupiah penuh, tanpa titik atau koma."
            required
          >
            <Input
              {...fieldA11y(
                "new-amount",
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
            htmlFor="new-unit_id"
            error={errors.unit_id?.message}
            hint="Pilih satu unit bila biaya hanya berlaku di sana."
          >
            <Select
              value={form.watch("unit_id") || ALL_UNITS}
              onValueChange={(value) => form.setValue("unit_id", value, { shouldValidate: true })}
              disabled={busy}
            >
              <SelectTrigger id="new-unit_id">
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

          <FormField
            label="Keterangan"
            htmlFor="new-description"
            error={errors.description?.message}
          >
            <Textarea
              {...fieldA11y("new-description", undefined, errors.description?.message)}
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
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
