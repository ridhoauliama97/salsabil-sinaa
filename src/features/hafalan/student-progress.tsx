import { useEffect, useMemo, useState } from "react";
import { BookOpenCheck, CalendarDays, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ProgressRing } from "@/components/shared/progress-ring";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TargetDialog } from "@/features/hafalan/target-dialog";
import { useDeleteTarget, useStudentProgress, useSurahs } from "@/features/hafalan/hooks";
import { JUZ_COUNT, surahsOfJuz } from "@/features/hafalan/juz";
import type { SetoranRow } from "@/features/hafalan/api";
import { loadArabicFont } from "@/lib/fonts";

interface StudentProgressProps {
  studentId: string;
  studentName: string;
}

/**
 * Per-santri hafalan view (SPEC §5.6): total juz ring, a 114-surah checklist
 * grouped by juz, the active target, and the recent-setoran timeline.
 *
 * The checklist merges the static 114-surah list with the progress map from
 * `useStudentProgress`; surahs without a record render as "belum".
 */
export function StudentProgress({ studentId, studentName }: StudentProgressProps) {
  const { data: progress, isLoading, isError, error, refetch } = useStudentProgress(studentId);
  const { data: surahs } = useSurahs();
  const deleteTarget = useDeleteTarget();
  const [targetOpen, setTargetOpen] = useState(false);

  // Surah names render in Arabic; load the Amiri subset for this view too so a
  // deep-link straight into Hafalan still renders the script in Amiri (SPEC §7).
  useEffect(() => {
    void loadArabicFont();
  }, []);

  const surahIds = useMemo(() => (surahs ?? []).map((surah) => surah.id), [surahs]);

  const checklist = useMemo(() => {
    if (!progress || !surahs) return [];

    return Array.from({ length: JUZ_COUNT }, (_, index) => {
      const juz = index + 1;
      const ids = surahsOfJuz(juz, surahIds);
      const items = ids
        .map((id) => surahs.find((surah) => surah.id === id))
        .filter((surah): surah is NonNullable<typeof surah> => Boolean(surah))
        .map((surah) => {
          const state = progress.surahProgress[surah.id] ?? null;
          return {
            id: surah.id,
            latinName: surah.latin_name,
            arabicName: surah.arabic_name,
            status: state?.status ?? ("belum" as const),
            bestQuality: state?.bestQuality ?? null,
            lastDate: state?.lastDate ?? null,
          };
        });
      return { juz, items };
    });
  }, [progress, surahs, surahIds]);

  const handleDeleteTarget = async () => {
    if (!progress?.target) return;
    await deleteTarget.mutateAsync(progress.target.id);
    toast.success("Target hafalan dihapus.");
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-40 animate-pulse rounded-lg bg-muted" />
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (isError || !progress) {
    return (
      <Card>
        <CardContent className="pt-6 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Data progres tidak ditemukan."}
          <Button variant="outline" size="sm" className="ml-4" onClick={() => void refetch()}>
            Muat Ulang
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Ringkasan: ring juz + target */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex items-center justify-center p-6">
          <ProgressRing
            value={progress.completedJuz}
            max={30}
            size={140}
            thickness={12}
            caption={`${progress.completedJuz} dari 30 juz`}
          />
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4 text-primary" />
              Target Hafalan
            </CardTitle>
            {progress.target ? (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setTargetOpen(true)}>
                  Ubah
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => void handleDeleteTarget()}
                  disabled={deleteTarget.isPending}
                  aria-label="Hapus target"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setTargetOpen(true)}>
                Atur Target
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {progress.target ? (
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Target</dt>
                  <dd className="font-medium">
                    Juz {progress.target.target_juz}
                    {progress.target.target_ayat ? `, ayat ${progress.target.target_ayat}` : ""}
                  </dd>
                </div>
                {progress.target.due_date ? (
                  <div>
                    <dt className="text-xs text-muted-foreground">Batas Waktu</dt>
                    <dd className="font-medium">{progress.target.due_date}</dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-xs text-muted-foreground">Total Setoran</dt>
                  <dd className="font-medium">{progress.totalSetoran} kali</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Surah Selesai</dt>
                  <dd className="font-medium">{progress.completedSurah} dari 114 surah</dd>
                </div>
                {progress.target.notes ? (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">Catatan</dt>
                    <dd>{progress.target.notes}</dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum ada target. Atur target juz agar progres {studentName} terukur.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Checklist surah per juz */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpenCheck className="h-4 w-4 text-primary" />
            Daftar Hafalan per Juz
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" className="space-y-1">
            {checklist.map(({ juz, items }) => {
              const done = items.filter((item) => item.status === "selesai").length;
              return (
                <AccordionItem key={juz} value={`juz-${juz}`} className="border-b-0">
                  <AccordionTrigger className="rounded-md px-3 py-2 hover:bg-muted/50">
                    <span className="flex w-full items-center justify-between text-sm">
                      <span className="font-medium">
                        Juz {juz}
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          {items.length} surah
                        </span>
                      </span>
                      <span
                        className={
                          done === items.length
                            ? "text-xs font-semibold text-success"
                            : "text-xs text-muted-foreground"
                        }
                      >
                        {done}/{items.length} selesai
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="px-3 pb-3 pt-1">
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className={
                            item.status === "selesai"
                              ? "rounded-md border border-success/40 bg-success/10 px-3 py-2"
                              : item.status === "berjalan"
                                ? "rounded-md border border-warning/40 bg-warning/10 px-3 py-2"
                                : "rounded-md border px-3 py-2"
                          }
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-medium">
                              {item.id}. {item.latinName}
                            </span>
                            <span
                              className="arabic text-sm text-muted-foreground"
                              dir="rtl"
                              lang="ar"
                            >
                              {item.arabicName}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between gap-2">
                            <span className="text-xs text-muted-foreground">
                              {item.status === "selesai"
                                ? "Selesai"
                                : item.status === "berjalan"
                                  ? "Sedang dihafal"
                                  : "Belum dimulai"}
                            </span>
                            {item.bestQuality ? (
                              <StatusBadge category="quality" value={item.bestQuality} />
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </CardContent>
      </Card>

      {/* Timeline setoran terakhir */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="h-4 w-4 text-primary" />
            Riwayat Setoran Terakhir
          </CardTitle>
        </CardHeader>
        <CardContent>
          {progress.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada setoran tercatat.</p>
          ) : (
            <ol className="relative space-y-4 border-l pl-6">
              {progress.history.map((record) => (
                <TimelineItem key={record.id} record={record} />
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      <TargetDialog
        open={targetOpen}
        onOpenChange={setTargetOpen}
        studentId={studentId}
        target={progress.target}
        onSaved={() => void refetch()}
      />
    </div>
  );
}

function TimelineItem({ record }: { record: SetoranRow }) {
  return (
    <li className="relative">
      <span
        className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary"
        aria-hidden="true"
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-sm font-medium">{record.record_date}</span>
        {record.surah ? (
          <span className="text-sm">
            {record.surah.latin_name} ({record.from_ayah}–{record.to_ayah})
            {record.juz ? ` · Juz ${record.juz}` : ""}
          </span>
        ) : null}
        {record.quality ? (
          <StatusBadge category="quality" value={record.quality} />
        ) : (
          <span className="text-xs text-muted-foreground">Belum dinilai</span>
        )}
      </div>
      {record.notes ? <p className="mt-0.5 text-xs text-muted-foreground">{record.notes}</p> : null}
    </li>
  );
}
