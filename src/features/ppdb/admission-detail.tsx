import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, UserRoundPlus } from "lucide-react";
import { toast } from "sonner";

import { StatusBadge, ToneBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdmissionStatus } from "@/types/common";
import { ConvertAdmissionDialog } from "@/features/ppdb/convert-admission-dialog";
import { useAdmission, useUpdateAdmissionStatus } from "@/features/ppdb/hooks";
import { formatTanggal } from "@/lib/format";

interface AdmissionDetailProps {
  admissionId: string | null;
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

/** Review + conversion dialog for one PPDB applicant (SPEC §5.12). */
export function AdmissionDetail({ admissionId, onOpenChange }: AdmissionDetailProps) {
  const { data: admission, isLoading } = useAdmission(admissionId);
  const updateStatus = useUpdateAdmissionStatus();
  const [converting, setConverting] = useState(false);

  const changeStatus = async (status: AdmissionStatus) => {
    if (!admission) return;
    try {
      await updateStatus.mutateAsync({ id: admission.id, status });
      toast.success(`Status ${admission.full_name} menjadi ${status}.`);
    } catch (error) {
      toast.error("Gagal mengubah status pendaftar.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    }
  };

  const status = admission?.status;
  const busy = updateStatus.isPending;

  return (
    <>
      <Dialog open={Boolean(admissionId)} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detail Pendaftar</DialogTitle>
            <DialogDescription>
              {admission ? admission.registration_number : "Memuat data pendaftar…"}
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 7 }).map((_, index) => (
                <Skeleton key={index} className="h-8 w-full" />
              ))}
            </div>
          ) : !admission ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Pendaftar tidak ditemukan.
            </p>
          ) : (
            <div className="space-y-4">
              <dl>
                <Row label="Nama Lengkap" value={admission.full_name} />
                <Row label="Nama Panggilan" value={admission.nickname ?? "-"} />
                <Row
                  label="Jenis Kelamin"
                  value={admission.gender === "L" ? "Laki-laki" : "Perempuan"}
                />
                <Row
                  label="Tempat / Tgl Lahir"
                  value={
                    [
                      admission.birth_place,
                      admission.birth_date ? formatTanggal(admission.birth_date) : null,
                    ]
                      .filter(Boolean)
                      .join(", ") || "-"
                  }
                />
                <Row label="Sekolah Asal" value={admission.previous_school ?? "-"} />
                <Row label="Unit Tujuan" value={admission.unit?.name ?? "-"} />
                <Row
                  label="Wali"
                  value={`${admission.guardian_name} · ${admission.guardian_phone}`}
                />
                <Row label="Email Wali" value={admission.guardian_email ?? "-"} />
                <Row label="Alamat" value={admission.address ?? "-"} />
                {admission.notes ? <Row label="Catatan" value={admission.notes} /> : null}
                <Row
                  label="Status"
                  value={<StatusBadge category="admission" value={admission.status} />}
                />
                <Row label="Tanggal Daftar" value={formatTanggal(admission.created_at)} />
                <Row
                  label="Ditinjau"
                  value={
                    admission.reviewed_at
                      ? `${formatTanggal(admission.reviewed_at)}${
                          admission.reviewedBy ? ` · ${admission.reviewedBy.full_name}` : ""
                        }`
                      : "-"
                  }
                />
                {admission.student_id ? (
                  <Row
                    label="Data Santri"
                    value={
                      <Link
                        to="/admin/santri"
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        Sudah dikonversi — buka Data Santri
                      </Link>
                    }
                  />
                ) : null}
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                <div className="flex flex-wrap gap-2">
                  {status === "baru" ? (
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => void changeStatus("diproses")}
                    >
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      Tandai Diproses
                    </Button>
                  ) : null}
                  {status !== "diterima" ? (
                    <Button disabled={busy} onClick={() => void changeStatus("diterima")}>
                      Terima
                    </Button>
                  ) : null}
                  {status !== "ditolak" && status !== "diterima" ? (
                    <Button
                      variant="outline"
                      className="text-destructive hover:text-destructive"
                      disabled={busy}
                      onClick={() => void changeStatus("ditolak")}
                    >
                      Tolak
                    </Button>
                  ) : null}
                </div>

                {status === "diterima" ? (
                  admission.student_id ? (
                    <ToneBadge tone="success">Sudah menjadi santri</ToneBadge>
                  ) : (
                    <Button onClick={() => setConverting(true)}>
                      <UserRoundPlus className="h-4 w-4" />
                      Jadikan Santri
                    </Button>
                  )
                ) : null}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConvertAdmissionDialog
        open={converting}
        onOpenChange={setConverting}
        admission={admission ?? null}
        onSaved={() => undefined}
      />
    </>
  );
}
