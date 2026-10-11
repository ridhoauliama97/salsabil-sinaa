import { Users } from "lucide-react";

import { StatusBadge } from "@/components/shared/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useClass, useClassRoster } from "@/features/kelas/hooks";

interface ClassDetailProps {
  classId: string | null;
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
 * Detail view with the kelas roster (SPEC §5.4: wali kelas, roster, capacity).
 *
 * Fetches by id like the Santri/Ustadz detail dialogs, so the profile always
 * reflects the current database state and works for a row on any page.
 */
export function ClassDetail({ classId, onOpenChange }: ClassDetailProps) {
  const { data: kelas, isLoading } = useClass(classId);
  const { data: roster, isLoading: rosterLoading } = useClassRoster(classId);

  return (
    <Dialog open={Boolean(classId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detail Kelas</DialogTitle>
          <DialogDescription>Unit, wali kelas, kapasitas, dan daftar santrinya.</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : !kelas ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Data kelas tidak ditemukan atau tidak dapat diakses.
          </p>
        ) : (
          <div className="space-y-6">
            <div>
              <p className="text-lg font-bold">{kelas.name}</p>
              {kelas.unit?.code ? (
                <p className="text-sm text-muted-foreground">
                  {kelas.unit.code}
                  {kelas.unit.name ? ` · ${kelas.unit.name}` : ""}
                </p>
              ) : null}
            </div>

            <dl>
              <Row label="Tahun ajaran" value={kelas.academicYear?.name ?? "-"} />
              <Row label="Wali kelas" value={kelas.waliKelas?.full_name ?? "-"} />
              <Row
                label="Terisi / kapasitas"
                value={`${roster?.length ?? kelas.studentCount} / ${kelas.capacity ?? "tanpa batas"}`}
              />
            </dl>

            <section>
              <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                <Users className="h-4 w-4" />
                Santri ({roster?.length ?? 0})
              </h3>
              {rosterLoading ? (
                <div className="mt-2 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ) : roster && roster.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {roster.map((student) => (
                    <li
                      key={student.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2"
                    >
                      <div className="flex items-center gap-3">
                        {student.photo_url ? (
                          <img
                            src={student.photo_url}
                            alt=""
                            width={32}
                            height={32}
                            loading="lazy"
                            className="h-8 w-8 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
                            aria-hidden="true"
                          >
                            {student.full_name.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{student.full_name}</p>
                          <p className="font-mono text-xs text-muted-foreground">{student.nis}</p>
                        </div>
                      </div>
                      <StatusBadge category="student" value={student.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Belum ada santri yang ditautkan ke kelas ini.
                </p>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
