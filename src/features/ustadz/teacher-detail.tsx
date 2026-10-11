import { useEffect, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import { FileUpload } from "@/components/shared/file-upload";
import { ToneBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useTeacher, useUploadTeacherPhoto } from "@/features/ustadz/hooks";

interface TeacherDetailProps {
  teacherId: string | null;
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

/**
 * Detail view for an Ustadz/Ustadzah (SPEC §5.3).
 *
 * Fetches the row by id rather than accepting it as a prop, so the profile
 * always reflects the current database state and works for a teacher on any page.
 */
export function TeacherDetail({ teacherId, onOpenChange }: TeacherDetailProps) {
  const { data: teacher, isLoading } = useTeacher(teacherId);
  const uploadPhoto = useUploadTeacherPhoto();
  const [photo, setPhoto] = useState<File | null>(null);

  useEffect(() => {
    setPhoto(null);
  }, [teacherId]);

  const handleUpload = async () => {
    if (!teacher || !photo) return;
    try {
      await uploadPhoto.mutateAsync({
        teacherId: teacher.id,
        file: photo,
        currentUrl: teacher.photo_url,
      });
      toast.success("Foto diperbarui.");
    } catch (error) {
      toast.error("Gagal mengunggah foto.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    }
  };

  return (
    <Dialog open={Boolean(teacherId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detail Ustadz</DialogTitle>
          <DialogDescription>Profil, gelar, dan bidang keahlian.</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : !teacher ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Data Ustadz tidak ditemukan atau tidak dapat diakses.
          </p>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex flex-col items-center gap-2">
                {teacher.photo_url ? (
                  <img
                    src={teacher.photo_url}
                    alt={`Foto ${teacher.full_name}`}
                    width={96}
                    height={96}
                    className="h-24 w-24 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className="flex h-24 w-24 items-center justify-center rounded-full bg-muted text-2xl font-bold text-muted-foreground"
                    aria-hidden="true"
                  >
                    {teacher.full_name.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="flex-1 space-y-3">
                <div>
                  <p className="text-lg font-bold">{teacher.full_name}</p>
                  {teacher.title ? (
                    <p className="text-sm text-muted-foreground">{teacher.title}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <ToneBadge tone={teacher.is_active ? "success" : "neutral"}>
                    {teacher.is_active ? "Aktif" : "Nonaktif"}
                  </ToneBadge>
                  {teacher.gender ? (
                    <span className="text-sm text-muted-foreground">
                      {teacher.gender === "L" ? "Laki-laki" : "Perempuan"}
                    </span>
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
              <Row
                label="No. telepon"
                value={
                  teacher.phone ? (
                    <a
                      href={`tel:${teacher.phone}`}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {teacher.phone}
                    </a>
                  ) : (
                    "-"
                  )
                }
              />
              <Row label="Gelar / jabatan" value={teacher.title || "-"} />
              <Row label="Akun login" value={teacher.user_id ? "Terhubung" : "Belum ada"} />
            </dl>

            {teacher.expertise.length > 0 ? (
              <section>
                <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Bidang Keahlian
                </h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {teacher.expertise.map((item) => (
                    <li key={item}>
                      <ToneBadge tone="info">{item}</ToneBadge>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {teacher.bio ? (
              <section>
                <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Biografi
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm">{teacher.bio}</p>
              </section>
            ) : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
