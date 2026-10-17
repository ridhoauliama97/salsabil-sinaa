import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";

import { FileUpload } from "@/components/shared/file-upload";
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
import type { InvoiceRow } from "@/features/keuangan/api";
import { useCreatePayment, useFinanceFormOptions } from "@/features/keuangan/hooks";
import {
  PAYMENT_FORM_DEFAULTS,
  paymentSchema,
  toPaymentInput,
  todayIsoDate,
  type PaymentFormValues,
} from "@/features/keuangan/schema";
import { formatIdr, formatTanggal } from "@/lib/format";

interface CreatePaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Invoice the payment belongs to; null keeps the dialog closed. */
  invoice: InvoiceRow | null;
  onSaved: () => void;
}

const NO_TEACHER = "__none__";

/**
 * Record a payment for one invoice (SPEC §5.11): tunai or transfer, optional
 * proof upload. The invoice's `paid_amount`/`status` are recomputed by a DB
 * trigger — never written from here.
 */
export function CreatePaymentDialog({
  open,
  onOpenChange,
  invoice,
  onSaved,
}: CreatePaymentDialogProps) {
  const createPayment = useCreatePayment();
  const { data: options } = useFinanceFormOptions();
  const [submitting, setSubmitting] = useState(false);
  const [proof, setProof] = useState<File | null>(null);

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: PAYMENT_FORM_DEFAULTS,
  });

  const remaining = invoice ? Math.max(invoice.amount - invoice.paid_amount, 0) : 0;

  // Reset whenever the dialog opens for an invoice, so a previous payment's
  // values never leak into the next one.
  useEffect(() => {
    if (!open) return;
    form.reset({
      ...PAYMENT_FORM_DEFAULTS,
      amount: remaining > 0 ? String(remaining) : "",
      paid_at: todayIsoDate(),
    });
    setProof(null);
  }, [open, invoice?.id, remaining, form]);

  const onSubmit = async (values: PaymentFormValues) => {
    if (!invoice) return;

    const amount = Number(values.amount);
    if (amount > remaining) {
      form.setError("amount", {
        message: `Melebihi sisa tagihan (${formatIdr(remaining)}).`,
      });
      return;
    }

    setSubmitting(true);
    try {
      await createPayment.mutateAsync({
        input: toPaymentInput(values, invoice.id),
        proofFile: proof,
      });
      toast.success("Pembayaran dicatat.", {
        description: `${formatIdr(amount)} untuk ${invoice.student?.full_name ?? "santri"}.`,
      });
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan pembayaran.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createPayment.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Catat Pembayaran</DialogTitle>
          <DialogDescription>
            {invoice
              ? `Tagihan ${invoice.invoice_number} — ${invoice.student?.full_name ?? "santri"}`
              : "Pilih tagihan terlebih dahulu."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {invoice ? (
            <dl className="grid grid-cols-2 gap-2 rounded-md border bg-muted/40 p-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Nominal tagihan</dt>
                <dd className="font-medium">{formatIdr(invoice.amount)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Sisa tagihan</dt>
                <dd className="font-semibold text-primary">{formatIdr(remaining)}</dd>
              </div>
              {invoice.due_date ? (
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Jatuh tempo</dt>
                  <dd className="font-medium">{formatTanggal(invoice.due_date)}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Nominal"
              htmlFor="payment-amount"
              error={errors.amount?.message}
              required
            >
              <Input
                {...fieldA11y("payment-amount", undefined, errors.amount?.message)}
                {...form.register("amount")}
                disabled={busy}
                inputMode="numeric"
                placeholder="0"
              />
            </FormField>

            <FormField
              label="Metode"
              htmlFor="payment-method"
              error={errors.method?.message}
              required
            >
              <Select
                value={form.watch("method")}
                onValueChange={(value) =>
                  form.setValue("method", value as PaymentFormValues["method"], {
                    shouldValidate: true,
                  })
                }
                disabled={busy}
              >
                <SelectTrigger id="payment-method" aria-invalid={Boolean(errors.method)}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tunai">Tunai</SelectItem>
                  <SelectItem value="transfer">Transfer</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Tanggal Bayar"
              htmlFor="payment-paid_at"
              error={errors.paid_at?.message}
              required
            >
              <Input
                {...fieldA11y("payment-paid_at", undefined, errors.paid_at?.message)}
                {...form.register("paid_at")}
                type="date"
                disabled={busy}
              />
            </FormField>

            <FormField
              label="Referensi"
              htmlFor="payment-reference"
              error={errors.reference?.message}
            >
              <Input
                {...fieldA11y("payment-reference", undefined, errors.reference?.message)}
                {...form.register("reference")}
                disabled={busy}
                placeholder="No. transfer / kwitansi"
              />
            </FormField>
          </div>

          <FormField
            label="Diterima Oleh"
            htmlFor="payment-received_by"
            error={errors.received_by?.message}
          >
            <Select
              value={form.watch("received_by") || NO_TEACHER}
              onValueChange={(value) =>
                form.setValue("received_by", value === NO_TEACHER ? "" : value, {
                  shouldValidate: true,
                })
              }
              disabled={busy}
            >
              <SelectTrigger id="payment-received_by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_TEACHER}>Tidak dicatat</SelectItem>
                {(options?.teachers ?? []).map((teacher) => (
                  <SelectItem key={teacher.id} value={teacher.id}>
                    {teacher.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Catatan" htmlFor="payment-notes" error={errors.notes?.message}>
            <Textarea
              {...fieldA11y("payment-notes", undefined, errors.notes?.message)}
              {...form.register("notes")}
              disabled={busy}
              rows={2}
              placeholder="Opsional"
            />
          </FormField>

          <FileUpload
            value={proof}
            onChange={setProof}
            label="Bukti Transfer"
            hint="Opsional. JPG, PNG, atau WebP — maksimal 5 MB."
            disabled={busy}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Batal
            </Button>
            <Button type="submit" disabled={busy || remaining <= 0}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}
              Simpan Pembayaran
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
