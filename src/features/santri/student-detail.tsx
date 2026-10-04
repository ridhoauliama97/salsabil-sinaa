import { useEffect, useState } from "react";
import { Loader2, Phone, Upload, User } from "lucide-react";
import { toast } from "sonner";

import { FileUpload } from "@/components/shared/file-upload";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useStudent, useStudentGuardians, useUploadStudentPhoto } from "@/features/santri/hooks";

interface StudentDetailProps {
  studentId: string | null;
  onOpenChange: (open: boolean) => void;
}

function formatDate(value: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(date);
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b py-2 last:border-b-0 sm:flex-row sm:gap-4">
      <dt className="text-sm text-muted-foreground sm:w-40 sm:shrink-0">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

/**
 * Detail view with wali information (SPEC §5.2).
 *
 * Fetches the row by id rather than accepting it as a prop, so the profile
 * always reflects the current database state and works for a Santri on any page.
 */
export function StudentDetail({ studentId, onOpenChange }: StudentDetailProps) {
  const { data: student, isLoading: studentLoading } = useStudent(studentId);
  const { data: guardians, isLoading: guardiansLoading } = useStudentGuardians(studentId);
  const uploadPhoto = useUploadStudentPhoto();
  const [photo, setPhoto] = useState<File | null>(null);

  useEffect(() => {
    setPhoto(null);
  }, [studentId]);

  const handleUpload = async () => {
    if (!student || !photo) return;
    try {
      await uploadPhoto.mutateAsync({
        studentId: student.id,
        file: photo,
        currentUrl: student.photo_url,
      });
      toast.success("Foto diperbarui.");
    } catch (error) {
      toast.error("Gagal mengunggah foto.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    }
  };

  return (
    <Dialog open={Boolean(studentId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detail Santri</DialogTitle>
          <DialogDescription>Profil, kelas, dan informasi wali atau walinya.</DialogDescription>
        </DialogHeader>

        {studentLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : !student ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Data Santri tidak ditemukan atau tidak dapat diakses.
          </p>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex flex-col items-center gap-2">
                {student.photo_url ? (
                  <img
                    src={student.photo_url}
                    alt={`Foto ${student.full_name}`}
                    width={96}
                    height={96}
                    className="h-24 w-24 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className="flex h-24 w-24 items-center justify-center rounded-full bg-muted text-2xl font-bold text-muted-foreground"
                    aria-hidden="true"
                  >
                    {student.full_name.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="flex-1 space-y-3">
                <div>
                  <p className="text-lg font-bold">{student.full_name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{student.nis}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge category="student" value={student.status} />
                  {student.classes?.units?.code ? (
                    <span className="text-sm font-semibold">{student.classes.units.code}</span>
                  ) : null}
                </div>

                <FileUpload
                  value={photo}
                  onChange={setPhoto}
                  label="Ganti foto"
                  previewClassName="h-20 w-20"
                  hint="Maksimal 2 MB. Gambar dikompres otomatis sebelum diunggah."
                />
                {photo ? (
                  <Button
                    size="sm"
                    onClick={() => void handleUpload()}
                    disabled={uploadPhoto.isPending}
                  >
                    {uploadPhoto.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    Simpan Foto
                  </Button>
                ) : null}
              </div>
            </div>

            <dl>
              <Row label="Nama panggilan" value={student.nickname || "-"} />
              <Row
                label="Jenis kelamin"
                value={student.gender === "L" ? "Laki-laki" : "Perempuan"}
              />
              <Row
                label="Tempat, tanggal lahir"
                value={`${student.birth_place || "-"}, ${formatDate(student.birth_date)}`}
              />
              <Row label="Unit" value={student.classes?.units?.name || "-"} />
              <Row label="Kelas" value={student.classes?.name || "-"} />
              <Row label="Alamat" value={student.address || "-"} />
              <Row label="Catatan" value={student.notes || "-"} />
            </dl>

            <section>
              <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                <User className="h-4 w-4" />
                Wali Santri
              </h3>
              {guardiansLoading ? (
                <div className="mt-2 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ) : guardians && guardians.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {guardians.map((link) => (
                    <li
                      key={link.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2"
                    >
                      <div>
                        <p className="text-sm font-medium">{link.guardians.full_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {link.guardians.relation || "Wali"}
                          {link.is_primary ? " · wali utama" : ""}
                        </p>
                      </div>
                      {link.guardians.phone ? (
                        <a
                          href={`tel:${link.guardians.phone}`}
                          className="flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {link.guardians.phone}
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Belum ada wali yang ditautkan ke Santri ini.
                </p>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
