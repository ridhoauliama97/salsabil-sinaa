import { useEffect, useMemo, useState } from "react";
import { Loader2, Save, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAttendanceOptions,
  useAttendanceSubjects,
  useExistingAttendance,
  useSaveAttendanceBatch,
} from "@/features/absensi/hooks";
import { ATTENDANCE_STATUS_LABELS, type AttendanceStatus } from "@/types/common";

const NONE = "__none__";
const ALL = "__all__";

type SheetContext =
  | { type: "class"; unitId: string; classId: string }
  | { type: "halaqah"; halaqahId: string }
  | { type: "all" }
  | null;

interface AttendanceSheetProps {
  onSaved: () => void;
}

/**
 * Daily attendance sheet (SPEC §5.9).
 *
 * The user picks a day, a subject group (a class or a halaqah; ustadz is
 * always the full active list), and the sheet renders one row per subject
 * with the four statuses. Saving upserts the whole sheet, so re-opening a
 * day shows what was recorded and editing it never duplicates rows.
 */
export function AttendanceSheet({ onSaved }: AttendanceSheetProps) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [kind, setKind] = useState<"santri" | "ustadz">("santri");
  const [context, setContext] = useState<SheetContext>({ type: "all" });

  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const { data: options } = useAttendanceOptions();

  const classId = context?.type === "class" ? context.classId : undefined;
  const halaqahId = context?.type === "halaqah" ? context.halaqahId : undefined;

  const subjectsQuery = useAttendanceSubjects({ kind, classId, halaqahId });
  const existingQuery = useExistingAttendance({ date, kind, classId, halaqahId });
  const saveBatch = useSaveAttendanceBatch();

  // Referentially stable so the pre-fill effect and summary memo below do not
  // re-run on every render (the query result is referentially stable already).
  const subjects = useMemo(() => subjectsQuery.data ?? [], [subjectsQuery.data]);

  // Pre-fill the sheet once both the subject list and the day's existing rows
  // have loaded; existing rows win so a saved day renders what was recorded.
  useEffect(() => {
    if (subjectsQuery.isLoading || existingQuery.isLoading) return;

    const nextStatuses: Record<string, AttendanceStatus> = {};
    const nextNotes: Record<string, string> = {};
    const existing = existingQuery.data ?? new Map();

    for (const subject of subjects) {
      const record = existing.get(subject.id);
      nextStatuses[subject.id] = record?.status ?? "hadir";
      nextNotes[subject.id] = record?.notes ?? "";
    }

    setStatuses(nextStatuses);
    setNotes(nextNotes);
  }, [subjectsQuery.isLoading, existingQuery.isLoading, subjects, existingQuery.data]);

  // Reset the draft when the context changes — the subject set is different.
  useEffect(() => {
    setStatuses({});
    setNotes({});
  }, [date, kind, classId, halaqahId]);

  const summary = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = { hadir: 0, izin: 0, sakit: 0, alpha: 0 };
    for (const subject of subjects) {
      counts[statuses[subject.id] ?? "hadir"] += 1;
    }
    return counts;
  }, [statuses, subjects]);

  const classesForUnit = useMemo(
    () =>
      (options?.classes ?? []).filter(
        (kelas) => kelas.unitId === (context as { unitId?: string })?.unitId,
      ),
    [options, context],
  );

  const handleSave = async () => {
    if (subjects.length === 0) {
      toast.info("Tidak ada subjek untuk tanggal ini.");
      return;
    }
    setSaving(true);
    try {
      await saveBatch.mutateAsync({
        date,
        kind,
        classId,
        halaqahId,
        entries: subjects.map((subject) => ({
          subjectId: subject.id,
          status: statuses[subject.id] ?? "hadir",
          notes: notes[subject.id] || null,
        })),
      });
      toast.success(`Absensi ${kind} tanggal ${date} tersimpan.`);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan absensi.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || saveBatch.isPending;
  const loading = subjectsQuery.isLoading || existingQuery.isLoading;

  return (
    <div className="space-y-4">
      {/* Context controls */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label htmlFor="sheet-date" className="text-xs text-muted-foreground">
            Tanggal
          </Label>
          <Input
            id="sheet-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="sheet-kind" className="text-xs text-muted-foreground">
            Jenis
          </Label>
          <Select value={kind} onValueChange={(value) => setKind(value as "santri" | "ustadz")}>
            <SelectTrigger id="sheet-kind" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="santri">Santri</SelectItem>
              <SelectItem value="ustadz">Ustadz/Ustadzah</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {kind === "santri" ? (
          <>
            <div>
              <Label htmlFor="sheet-unit" className="text-xs text-muted-foreground">
                Unit
              </Label>
              <Select
                value={
                  context?.type === "class"
                    ? context.unitId
                    : context?.type === "halaqah"
                      ? "halaqah"
                      : ALL
                }
                onValueChange={(value) => {
                  if (value === ALL) setContext({ type: "all" });
                  else if (value === "halaqah") setContext({ type: "halaqah", halaqahId: "" });
                  else setContext({ type: "class", unitId: value, classId: "" });
                }}
              >
                <SelectTrigger id="sheet-unit" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Semua unit</SelectItem>
                  {(options?.units ?? []).map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.code}
                    </SelectItem>
                  ))}
                  <SelectItem value="halaqah">Per halaqah…</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="sheet-context" className="text-xs text-muted-foreground">
                {context?.type === "halaqah" ? "Halaqah" : "Kelas"}
              </Label>
              {context?.type === "halaqah" ? (
                <Select
                  value={context.halaqahId || NONE}
                  onValueChange={(value) =>
                    setContext({ type: "halaqah", halaqahId: value === NONE ? "" : value })
                  }
                >
                  <SelectTrigger id="sheet-context" className="mt-1">
                    <SelectValue placeholder="Pilih halaqah" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Pilih halaqah</SelectItem>
                    {(options?.halaqah ?? []).map((halaqah) => (
                      <SelectItem key={halaqah.id} value={halaqah.id}>
                        {halaqah.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Select
                  value={context?.type === "class" ? context.classId : NONE}
                  onValueChange={(value) =>
                    setContext({
                      type: "class",
                      unitId: context?.type === "class" ? context.unitId : "",
                      classId: value === NONE ? "" : value,
                    })
                  }
                >
                  <SelectTrigger id="sheet-context" className="mt-1">
                    <SelectValue placeholder="Pilih kelas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Pilih kelas</SelectItem>
                    {classesForUnit.map((kelas) => (
                      <SelectItem key={kelas.id} value={kelas.id}>
                        {kelas.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </>
        ) : (
          <div className="sm:col-span-2">
            <Label className="text-xs text-muted-foreground">Subjek</Label>
            <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              Semua ustadz/ustadzah aktif
            </p>
          </div>
        )}
      </div>

      {/* Summary + save */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
        <div className="flex flex-wrap gap-3 text-sm">
          {(Object.keys(ATTENDANCE_STATUS_LABELS) as AttendanceStatus[]).map((status) => (
            <span key={status} className="flex items-center gap-1.5">
              <span className="font-semibold tabular-nums">{summary[status]}</span>
              <span className="text-muted-foreground">{ATTENDANCE_STATUS_LABELS[status]}</span>
            </span>
          ))}
          <span className="text-muted-foreground">·</span>
          <span className="tabular-nums">{subjects.length} subjek</span>
        </div>
        <Button onClick={() => void handleSave()} disabled={busy || subjects.length === 0}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Simpan Absensi
        </Button>
      </div>

      {/* Sheet rows */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-14 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <p className="rounded-lg border px-4 py-6 text-center text-sm text-muted-foreground">
          Pilih unit/kelas atau halaqah untuk menampilkan daftar {kind}.
        </p>
      ) : (
        <div className="space-y-2">
          {subjects.map((subject) => (
            <div
              key={subject.id}
              className="flex flex-col gap-3 rounded-lg border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{subject.name}</p>
                {subject.nis ? (
                  <p className="text-xs text-muted-foreground">
                    {subject.nis}
                    {subject.className ? ` · ${subject.className}` : ""}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <RadioGroup
                  value={statuses[subject.id] ?? "hadir"}
                  onValueChange={(value) =>
                    setStatuses((current) => ({
                      ...current,
                      [subject.id]: value as AttendanceStatus,
                    }))
                  }
                  className="flex gap-3"
                  aria-label={`Status ${subject.name}`}
                >
                  {(Object.keys(ATTENDANCE_STATUS_LABELS) as AttendanceStatus[]).map((status) => (
                    <div key={status} className="flex items-center gap-1.5">
                      <RadioGroupItem value={status} id={`status-${subject.id}-${status}`} />
                      <Label
                        htmlFor={`status-${subject.id}-${status}`}
                        className="cursor-pointer text-xs"
                      >
                        {ATTENDANCE_STATUS_LABELS[status]}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
                <Input
                  value={notes[subject.id] ?? ""}
                  onChange={(event) =>
                    setNotes((current) => ({ ...current, [subject.id]: event.target.value }))
                  }
                  placeholder="Catatan (opsional)"
                  className="h-8 w-40 text-xs"
                  aria-label={`Catatan ${subject.name}`}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
