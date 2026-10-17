import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { Seo } from "@/components/shared/seo";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PAYMENT_METHOD_LABELS } from "@/features/keuangan/api";
import { useInvoice, useInvoicePayments } from "@/features/keuangan/hooks";
import { formatBulan, formatIdr, formatTanggal } from "@/lib/format";
import { SITE } from "@/lib/site";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-2 py-1 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

/**
 * Printable payment receipt for one invoice (SPEC §5.11 "printable receipt").
 *
 * Deliberately rendered outside the admin layout so the printed sheet carries
 * only the receipt; the toolbar hides itself via `print:hidden`.
 */
export default function Kwitansi() {
  const { invoiceId } = useParams<{ invoiceId: string }>();
  const { data: invoice, isLoading } = useInvoice(invoiceId ?? null);
  const { data: payments, isLoading: paymentsLoading } = useInvoicePayments(invoiceId ?? null);

  const remaining = invoice ? Math.max(invoice.amount - invoice.paid_amount, 0) : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-8 print:max-w-none print:p-0">
      <Seo
        title={`Kwitansi ${invoice?.invoice_number ?? ""}`.trim()}
        description="Kwitansi pembayaran SPP Salsabil Sinaa."
        path={`/admin/tagihan/${invoiceId ?? ""}/kwitansi`}
      />

      <div className="flex items-center justify-between print:hidden">
        <Button variant="outline" asChild>
          <Link to="/admin/tagihan">
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Link>
        </Button>
        <Button onClick={() => window.print()} disabled={!invoice}>
          <Printer className="h-4 w-4" />
          Cetak
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3 rounded-lg border p-8">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : !invoice ? (
        <EmptyState
          title="Tagihan tidak ditemukan"
          description="Kwitansi hanya bisa dibuka dari daftar tagihan."
          action={
            <Button variant="outline" asChild>
              <Link to="/admin/tagihan">Kembali ke Tagihan</Link>
            </Button>
          }
        />
      ) : (
        <article className="rounded-lg border bg-card p-6 shadow-sm sm:p-8 print:rounded-none print:border-0 print:bg-transparent print:p-0 print:shadow-none">
          <header className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-0.5">
              <p className="text-lg font-bold tracking-tight">{SITE.name}</p>
              <p className="text-sm text-muted-foreground">{SITE.address}</p>
              <p className="text-sm text-muted-foreground">
                {SITE.phone} · {SITE.email}
              </p>
            </div>
            <div className="text-right">
              <h1 className="text-xl font-bold tracking-tight">KWITANSI</h1>
              <p className="font-mono text-xs text-muted-foreground">{invoice.invoice_number}</p>
            </div>
          </header>

          <div className="grid gap-4 py-4 sm:grid-cols-2">
            <div>
              <Row label="Telah diterima dari" value={invoice.student?.full_name ?? "-"} />
              <Row
                label="NIS / Kelas"
                value={`${invoice.student?.nis ?? "-"}${
                  invoice.student?.class_name ? ` · ${invoice.student.class_name}` : ""
                }`}
              />
              <Row label="Unit" value={invoice.student?.unit_code ?? "-"} />
            </div>
            <div>
              <Row label="Jenis biaya" value={invoice.feeType?.name ?? "-"} />
              <Row label="Periode" value={formatBulan(invoice.period)} />
              <Row
                label="Jatuh tempo"
                value={invoice.due_date ? formatTanggal(invoice.due_date) : "-"}
              />
              <Row
                label="Status"
                value={<StatusBadge category="payment" value={invoice.status} />}
              />
            </div>
          </div>

          <dl className="grid grid-cols-3 gap-2 rounded-md border bg-muted/40 px-4 py-3 text-sm print:bg-transparent">
            <div>
              <dt className="text-muted-foreground">Nominal tagihan</dt>
              <dd className="text-base font-semibold">{formatIdr(invoice.amount)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Terbayar</dt>
              <dd className="text-base font-semibold text-success">
                {formatIdr(invoice.paid_amount)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Sisa</dt>
              <dd className="text-base font-semibold">{formatIdr(remaining)}</dd>
            </div>
          </dl>

          <section className="pt-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Rincian Pembayaran
            </h2>
            {paymentsLoading ? (
              <Skeleton className="mt-2 h-16 w-full" />
            ) : (payments ?? []).length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">Belum ada pembayaran.</p>
            ) : (
              <table className="mt-2 w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="py-2 pr-2 font-medium">
                      Tanggal
                    </th>
                    <th scope="col" className="py-2 pr-2 font-medium">
                      Metode
                    </th>
                    <th scope="col" className="py-2 pr-2 font-medium">
                      Referensi
                    </th>
                    <th scope="col" className="py-2 text-right font-medium">
                      Jumlah
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(payments ?? []).map((payment) => (
                    <tr key={payment.id} className="border-b last:border-b-0">
                      <td className="py-2 pr-2">{formatTanggal(payment.paid_at)}</td>
                      <td className="py-2 pr-2">{PAYMENT_METHOD_LABELS[payment.method]}</td>
                      <td className="py-2 pr-2 text-muted-foreground">
                        {payment.reference ?? "-"}
                      </td>
                      <td className="py-2 text-right font-medium">{formatIdr(payment.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <footer className="mt-10 flex justify-end">
            <div className="text-center text-sm">
              <p className="text-muted-foreground">
                Dicetak {formatTanggal(new Date().toISOString())}
              </p>
              <p className="mt-4 font-medium">Petugas Keuangan</p>
              <div className="h-16" aria-hidden="true" />
              <p className="border-t px-8 pt-1">(…………………………)</p>
            </div>
          </footer>
        </article>
      )}
    </div>
  );
}
