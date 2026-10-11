import { useEffect, useMemo, useState } from "react";
import { Loader2, UserMinus, UserRoundPlus } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAddHalaqahMember,
  useHalaqahCandidates,
  useHalaqahDetail,
  useHalaqahMembers,
  useRemoveHalaqahMember,
} from "@/features/halaqah/hooks";
import type { HalaqahMember } from "@/features/halaqah/api";

interface HalaqahDetailProps {
  halaqahId: string | null;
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

function formatDate(value: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(date);
}

/**
 * Detail view with membership management (SPEC §5.5: assign musyrif, assign
 * santri).
 *
 * Fetches by id like every other module's detail dialog, so the profile always
 * reflects the current database state and works for a row on any page.
 */
export function HalaqahDetail({ halaqahId, onOpenChange }: HalaqahDetailProps) {
  const { data: halaqah, isLoading } = useHalaqahDetail(halaqahId);
  const { data: members, isLoading: membersLoading } = useHalaqahMembers(halaqahId);
  const { data: candidates } = useHalaqahCandidates();
  const addMember = useAddHalaqahMember();
  const removeMember = useRemoveHalaqahMember();

  const [selectedId, setSelectedId] = useState<string>("");
  const [removing, setRemoving] = useState<HalaqahMember | null>(null);

  // Reset the pick state when another halaqah is opened or the list changes.
  useEffect(() => {
    setSelectedId("");
  }, [halaqahId, members?.length]);

  /**
   * Candidates minus current members. The unique (halaqah_id, student_id)
   * constraint would reject duplicates anyway, but showing only eligible
   * options keeps the mistake out of the UI.
   */
  const eligible = useMemo(() => {
    const taken = new Set((members ?? []).map((member) => member.student.id));
    return (candidates ?? []).filter((candidate) => !taken.has(candidate.id));
  }, [candidates, members]);

  const handleAdd = async () => {
    if (!halaqah || !selectedId) return;
    try {
      await addMember.mutateAsync({ halaqahId: halaqah.id, studentId: selectedId });
      toast.success("Santri ditambahkan ke halaqah.");
      setSelectedId("");
    } catch (error) {
      toast.error("Gagal menambahkan anggota.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    }
  };

  const handleRemove = async () => {
    if (!removing) return;
    await removeMember.mutateAsync(removing.id);
    toast.success(`${removing.student.full_name} dikeluarkan dari halaqah.`);
    setRemoving(null);
  };

  return (
    <Dialog open={Boolean(halaqahId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detail Halaqah</DialogTitle>
          <DialogDescription>Profil halaqah dan daftar anggotanya.</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : !halaqah ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Data halaqah tidak ditemukan atau tidak dapat diakses.
          </p>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-lg font-bold">{halaqah.name}</p>
              {halaqah.unit?.code ? (
                <span className="rounded-sm bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  {halaqah.unit.code}
                </span>
              ) : null}
            </div>

            <dl>
              <Row label="Musyrif" value={halaqah.musyrif?.full_name ?? "-"} />
              <Row label="Tahun ajaran" value={halaqah.academicYear?.name ?? "-"} />
              <Row label="Ruang" value={halaqah.room ?? "-"} />
              <Row
                label="Terisi / kapasitas"
                value={`${members?.length ?? halaqah.memberCount} / ${halaqah.capacity ?? "tanpa batas"}`}
              />
            </dl>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Anggota ({members?.length ?? 0})
              </h3>

              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <Select
                  value={selectedId || undefined}
                  onValueChange={setSelectedId}
                  disabled={addMember.isPending}
                >
                  <SelectTrigger aria-label="Pilih santri untuk ditambahkan">
                    <SelectValue
                      placeholder={
                        eligible.length > 0 ? "Pilih santri…" : "Semua santri sudah jadi anggota"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {eligible.map((candidate) => (
                      <SelectItem key={candidate.id} value={candidate.id}>
                        {candidate.full_name} ({candidate.nis})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  onClick={() => void handleAdd()}
                  disabled={!selectedId || addMember.isPending}
                >
                  {addMember.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserRoundPlus className="h-4 w-4" />
                  )}
                  Tambah
                </Button>
              </div>

              {membersLoading ? (
                <div className="mt-3 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ) : members && members.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {members.map((member) => (
                    <li
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2"
                    >
                      <div className="flex items-center gap-3">
                        {member.student.photo_url ? (
                          <img
                            src={member.student.photo_url}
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
                            {member.student.full_name.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{member.student.full_name}</p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {member.student.nis} · bergabung {formatDate(member.joined_at)}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setRemoving(member)}
                        aria-label={`Keluarkan ${member.student.full_name} dari halaqah`}
                        className="text-destructive hover:text-destructive"
                      >
                        <UserMinus className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                  Belum ada santri yang ditautkan ke halaqah ini.
                </p>
              )}
            </section>
          </div>
        )}
      </DialogContent>

      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Keluarkan dari Halaqah?"
        description={
          <>
            <p>
              <strong>{removing?.student.full_name}</strong> akan dikeluarkan dari{" "}
              <strong>{halaqah?.name}</strong>.
            </p>
            <p className="text-muted-foreground">
              Santri tetap terdaftar; hanya keanggotaan halaqahnya yang berakhir. Data hafalan tidak
              ikut terhapus.
            </p>
          </>
        }
        confirmLabel="Keluarkan"
        loading={removeMember.isPending}
        onConfirm={handleRemove}
      />
    </Dialog>
  );
}
