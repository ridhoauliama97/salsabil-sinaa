import { useState } from "react";
import { Link } from "react-router-dom";
import { Printer, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { PAYMENT_METHOD_LABELS } from "@/features/keuangan/api";
import { CreatePaymentDialog } from "@/features/keuangan/create-payment-dialog";
import {
  useDeletePayment,
  useInvoice,
  useInvoicePayments,
  usePaymentProofUrl,
} from "@/features/keuangan/hooks";
import { formatBulan, formatIdr, formatTanggal } from "@/lib/format";

interface InvoiceDetailProps {
  invoiceId: string | null;
  onOpenChange: (open: boolean) => void;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b py-2 last:border-b-0 sm:flex-row sm:gap-4">
      <dt className="text-sm text-muted-foreground sm:w-40 sm:shrink-0">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

/** Signed-URL link to a proof stored in the private payment-proofs bucket. */
function PaymentProofLink({ path }: { path: string }) {
  const { data: url, isLoading, isError } = usePaymentProofUrl(path);

  if (isLoading) return <span className="text-xs text-muted-foreground">Memuat bukti…</span>;
  if (isError || !url)
    return <span className="text-xs text-muted-foreground">Bukti tidak dapat dibuka</span>;

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="text-xs font-medium text-primary underline-offset-4 hover:underline"
    >
      Lihat bukti
    </a>
  );
}

/**
 * Detail view for one tagihan (SPEC §5.11): amounts, status, payment history,
 * the "catat pembayaran" action and a link to the printable receipt.
 */
export function InvoiceDetail({ invoiceId, onOpenChange }: InvoiceDetailProps) {
  const { data: invoice, isLoading } = useInvoice(invoiceId);
  const { data: payments, isLoading: paymentsLoading } = useInvoicePayments(invoiceId);
  const deletePayment = useDeletePayment();

  const [paying, setPaying] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const remaining = invoice ? Math.max(invoice.amount - invoice.paid_amount, 0) : 0;
  const deletingPayment = (payments ?? []).find((payment) => payment.id === deleting) ?? null;

  const confirmDelete = async () => {
    if (!deleting) return;
    await deletePayment.mutateAsync(deleting);
    toast.success("Pembayaran dihapus.");
    setDeleting(null);
  };

  return (
    <>
      <Dialog open={Boolean(invoiceId)} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detail Tagihan</DialogTitle>
            <DialogDescription>
              {invoice ? invoice.invoice_number : "Memuat tagihan…"}
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-8 w-full" />
              ))}
            </div>
          ) : !invoice ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Tagihan tidak ditemukan.
            </p>
          ) : (
            <div className="space-y-6">
              <dl>
                <Row label="Santri" value={invoice.student?.full_name ?? "-"} />
                <Row
                  label="NIS / Kelas"
                  value={
                    invoice.student
                      ? `${invoice.student.nis}${
                          invoice.student.class_name ? ` · ${invoice.student.class_name}` : ""
                        }${invoice.student.unit_code ? ` (${invoice.student.unit_code})` : ""}`
                      : "-"
                  }
                />
                <Row label="Jenis Biaya" value={invoice.feeType?.name ?? "-"} />
                <Row label="Periode" value={formatBulan(invoice.period)} />
                <Row
                  label="Jatuh Tempo"
                  value={invoice.due_date ? formatTanggal(invoice.due_date) : "-"}
                />
                <Row
                  label="Status"
                  value={<StatusBadge category="payment" value={invoice.status} />}
                />
                <Row label="Nominal" value={formatIdr(invoice.amount)} />
                <Row label="Terbayar" value={formatIdr(invoice.paid_amount)} />
                <Row
                  label="Sisa"
                  value={
                    remaining > 0 ? (
                      <span className="font-semibold text-destructive">{formatIdr(remaining)}</span>
                    ) : (
                      <span className="text-success">Lunas</span>
                    )
                  }
                />
                {invoice.notes ? <Row label="Catatan" value={invoice.notes} /> : null}
              </dl>

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    Riwayat Pembayaran
                  </h3>
                  {invoice.paid_amount > 0 ? (
                    <span className="text-xs text-muted-foreground">
                      Total {formatIdr(invoice.paid_amount)}
                    </span>
                  ) : null}
                </div>

                {paymentsLoading ? (
                  <Skeleton className="h-16 w-full" />
                ) : (payments ?? []).length === 0 ? (
                  <p className="rounded-md border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">
                    Belum ada pembayaran tercatat.
                  </p>
                ) : (
                  <ul className="divide-y rounded-md border">
                    {(payments ?? []).map((payment) => (
                      <li key={payment.id} className="flex items-start justify-between gap-3 p-3">
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-medium">
                            {formatIdr(payment.amount)}{" "}
                            <span className="font-normal text-muted-foreground">
                              · {PAYMENT_METHOD_LABELS[payment.method]}
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatTanggal(payment.paid_at)}
                            {payment.reference ? ` · ${payment.reference}` : ""}
                            {payment.receiver ? ` · diterima ${payment.receiver.full_name}` : ""}
                          </p>
                          {payment.notes ? (
                            <p className="text-xs text-muted-foreground">{payment.notes}</p>
                          ) : null}
                          {payment.proof_url ? <PaymentProofLink path={payment.proof_url} /> : null}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleting(payment.id)}
                          aria-label={`Hapus pembayaran ${formatIdr(payment.amount)}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <DialogFooter className="gap-2 sm:justify-between">
                <Button variant="outline" asChild>
                  <Link
                    to={`/admin/tagihan/${invoice.id}/kwitansi`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Printer className="h-4 w-4" />
                    Cetak Kwitansi
                  </Link>
                </Button>
                <Button onClick={() => setPaying(true)} disabled={remaining <= 0}>
                  <Wallet className="h-4 w-4" />
                  Catat Pembayaran
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <CreatePaymentDialog
        open={paying}
        onOpenChange={setPaying}
        invoice={invoice ?? null}
        onSaved={() => undefined}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus Pembayaran?"
        destructive
        confirmLabel="Hapus"
        loading={deletePayment.isPending}
        description={
          <>
            <p>
              Pembayaran <strong>{deletingPayment ? formatIdr(deletingPayment.amount) : ""}</strong>{" "}
              akan dihapus permanen.
            </p>
            <p className="text-muted-foreground">
              Status tagihan dihitung ulang otomatis dari sisa pembayaran.
            </p>
          </>
        }
        onConfirm={confirmDelete}
      />
    </>
  );
}
