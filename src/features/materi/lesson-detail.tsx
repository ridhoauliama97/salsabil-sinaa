import { CalendarDays, Layers } from "lucide-react";

import { ToneBadge } from "@/components/shared/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useStudentLessonProgress } from "@/features/materi/hooks";
import type { LessonRow } from "@/features/materi/api";
import { LESSON_STATUS_LABELS } from "@/features/materi/schema";

interface LessonDetailProps {
  /** Santri id; null closes the dialog. */
  studentId: string | null;
  onOpenChange: (open: boolean) => void;
}

/**
 * Per-Santri lesson detail (SPEC §5.7, non-graded): the Santri's current
 * position in the Iqra/Jilid track plus the lesson timeline. Levels are
 * "latest reached by date" — there are no scores to grade.
 */
export function LessonDetail({ studentId, onOpenChange }: LessonDetailProps) {
  const {
    data: progress,
    isLoading,
    isError,
    error,
    refetch,
  } = useStudentLessonProgress(studentId);

  return (
    <Dialog open={Boolean(studentId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Progres Materi Santri</DialogTitle>
          <DialogDescription>Posisi terakhir dan riwayat pelajaran (non-graded).</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : isError ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error instanceof Error ? error.message : "Gagal memuat progres."}{" "}
            <button
              type="button"
              className="text-primary underline-offset-4 hover:underline"
              onClick={() => void refetch()}
            >
              Muat Ulang
            </button>
          </p>
        ) : !progress ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Data Santri tidak ditemukan atau tidak dapat diakses.
          </p>
        ) : (
          <div className="space-y-6">
            {/* Posisi saat ini */}
            <div className="space-y-2">
              <p className="text-lg font-bold">{progress.student.full_name}</p>
              <p className="text-sm text-muted-foreground">
                {progress.student.nis}
                {progress.student.className ? ` · ${progress.student.className}` : ""}
                {progress.student.unitCode ? ` · ${progress.student.unitCode}` : ""}
              </p>

              <p className="mt-4 flex items-center gap-2 text-sm font-semibold">
                <Layers className="h-4 w-4 text-primary" />
                Posisi Saat Ini
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {progress.latestIqra ? (
                  <ToneBadge tone="primary">{progress.latestIqra}</ToneBadge>
                ) : null}
                {progress.latestJilid !== null ? (
                  <ToneBadge tone="info">Jilid {progress.latestJilid}</ToneBadge>
                ) : null}
                <span className="text-xs text-muted-foreground">
                  {progress.completedLessons} dari {progress.totalLessons} pelajaran selesai
                </span>
              </div>
              {progress.totalLessons === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Belum ada catatan pelajaran untuk Santri ini.
                </p>
              ) : null}
            </div>

            {/* Timeline */}
            <div className="space-y-3">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <CalendarDays className="h-4 w-4 text-primary" />
                Riwayat Pelajaran
              </p>
              {progress.history.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada catatan pelajaran.</p>
              ) : (
                <ol className="relative space-y-4 border-l pl-6">
                  {progress.history.map((record) => (
                    <LessonTimelineItem key={record.id} record={record} />
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function LessonTimelineItem({ record }: { record: LessonRow }) {
  return (
    <li className="relative">
      <span
        className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary"
        aria-hidden="true"
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-sm font-medium">{record.lesson_date}</span>
        <span className="text-sm">{record.lesson_title}</span>
        {record.iqra_level ? (
          <span className="text-xs text-muted-foreground">{record.iqra_level}</span>
        ) : null}
        {record.jilid_level !== null ? (
          <span className="text-xs text-muted-foreground">Jilid {record.jilid_level}</span>
        ) : null}
        <ToneBadge
          tone={
            record.status === "selesai" ? "success" : record.status === "mulai" ? "info" : "neutral"
          }
        >
          {LESSON_STATUS_LABELS[record.status]}
        </ToneBadge>
      </div>
      {record.notes ? <p className="mt-0.5 text-xs text-muted-foreground">{record.notes}</p> : null}
    </li>
  );
}
