import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ReceiptText } from "lucide-react";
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
import { currentMonth } from "@/features/keuangan/api";
import { useFinanceFormOptions, useGenerateInvoices } from "@/features/keuangan/hooks";
import {
  ALL_UNITS,
  generateInvoicesSchema,
  toGenerateInvoicesInput,
  type GenerateInvoicesFormValues,
} from "@/features/keuangan/schema";
import { formatIdr } from "@/lib/format";

interface GenerateInvoicesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerated: () => void;
}

const GENERATE_DEFAULTS: GenerateInvoicesFormValues = {
  feeTypeId: "",
  month: currentMonth(),
  unitId: ALL_UNITS,
  dueDate: "",
};

/**
 * Mass invoice generation (SPEC §5.11): one jenis biaya, one month, every active
 * santri — santri who already have that bill are skipped by the DB's unique
 * billing index, never duplicated.
 */
export function GenerateInvoicesDialog({
  open,
  onOpenChange,
  onGenerated,
}: GenerateInvoicesDialogProps) {
  const generateInvoices = useGenerateInvoices();
  const { data: options } = useFinanceFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<GenerateInvoicesFormValues>({
    resolver: zodResolver(generateInvoicesSchema),
    defaultValues: GENERATE_DEFAULTS,
  });

  useEffect(() => {
    if (open) form.reset({ ...GENERATE_DEFAULTS, month: currentMonth() });
  }, [open, form]);

  const feeTypeId = form.watch("feeTypeId");
  const activeFeeTypes = (options?.feeTypes ?? []).filter((feeType) => feeType.isActive);
  const selectedFeeType = activeFeeTypes.find((feeType) => feeType.id === feeTypeId) ?? null;
  // A unit-bound fee always bills its own unit; a shared fee can be narrowed.
  const boundUnit = selectedFeeType?.unitId
    ? ((options?.units ?? []).find((unit) => unit.id === selectedFeeType.unitId) ?? null)
    : null;

  const onSubmit = async (values: GenerateInvoicesFormValues) => {
    setSubmitting(true);
    try {
      const result = await generateInvoices.mutateAsync(toGenerateInvoicesInput(values));
      if (result.created === 0) {
        toast.info("Tidak ada tagihan baru.", {
          description:
            result.skipped > 0
              ? `${result.skipped} tagihan sudah ada untuk bulan ini.`
              : "Tidak ada santri aktif yang cocok dengan pilihan ini.",
        });
      } else {
        toast.success(`${result.created} tagihan dibuat.`, {
          description:
            result.skipped > 0 ? `${result.skipped} tagihan dilewati (sudah ada).` : undefined,
        });
      }
      onOpenChange(false);
      onGenerated();
    } catch (error) {
      toast.error("Gagal generate tagihan.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || generateInvoices.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Generate Tagihan</DialogTitle>
          <DialogDescription>
            Tagihan dibuat untuk semua santri aktif pada unit terkait. Tagihan yang sudah ada untuk
            santri, jenis biaya, dan bulan yang sama akan dilewati.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField
            label="Jenis Biaya"
            htmlFor="gen-fee_type"
            error={errors.feeTypeId?.message}
            required
          >
            <Select
              value={form.watch("feeTypeId")}
              onValueChange={(value) => {
                form.setValue("feeTypeId", value, { shouldValidate: true });
                form.setValue("unitId", ALL_UNITS);
              }}
              disabled={busy}
            >
              <SelectTrigger id="gen-fee_type" aria-invalid={Boolean(errors.feeTypeId)}>
                <SelectValue placeholder="Pilih jenis biaya" />
              </SelectTrigger>
              <SelectContent>
                {activeFeeTypes.map((feeType) => (
                  <SelectItem key={feeType.id} value={feeType.id}>
                    {feeType.unitCode
                      ? `${feeType.name} (${feeType.unitCode}) · ${formatIdr(feeType.amount)}`
                      : `${feeType.name} · ${formatIdr(feeType.amount)}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Bulan" htmlFor="gen-month" error={errors.month?.message} required>
              <Input
                {...fieldA11y("gen-month", undefined, errors.month?.message)}
                {...form.register("month")}
                type="month"
                disabled={busy}
              />
            </FormField>

            <FormField
              label="Jatuh Tempo"
              htmlFor="gen-due_date"
              error={errors.dueDate?.message}
              hint="Kosongkan untuk tanggal 10."
            >
              <Input
                {...fieldA11y(
                  "gen-due_date",
                  "Kosongkan untuk tanggal 10.",
                  errors.dueDate?.message,
                )}
                {...form.register("dueDate")}
                type="date"
                disabled={busy}
              />
            </FormField>
          </div>

          {boundUnit ? (
            <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              Jenis biaya ini khusus unit <strong>{boundUnit.code}</strong> — hanya santri unit itu
              yang ditagih.
            </p>
          ) : (
            <FormField
              label="Unit"
              htmlFor="gen-unit_id"
              error={errors.unitId?.message}
              hint="Kosongkan untuk seluruh unit."
            >
              <Select
                value={form.watch("unitId") || ALL_UNITS}
                onValueChange={(value) => form.setValue("unitId", value, { shouldValidate: true })}
                disabled={busy || !selectedFeeType}
              >
                <SelectTrigger id="gen-unit_id">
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
          )}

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
                <ReceiptText className="h-4 w-4" />
              )}
              Generate
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
