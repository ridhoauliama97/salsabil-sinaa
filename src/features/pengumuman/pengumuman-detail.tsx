import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { ToneBadge } from "@/components/shared/status-badge";
import type { AnnouncementRow } from "@/features/pengumuman/api";
import { AudienceBadges } from "@/features/pengumuman/audience-badges";
import { formatTanggal } from "@/lib/format";

interface PengumumanDetailProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  announcement: AnnouncementRow | null;
  unitCodes: Map<string, string>;
}

/** Read-only view of one announcement, including its audience and dates. */
export function PengumumanDetail({
  open,
  onOpenChange,
  announcement,
  unitCodes,
}: PengumumanDetailProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{announcement?.title ?? "Detail Pengumuman"}</DialogTitle>
          <DialogDescription>
            {announcement?.is_published
              ? `Terbit ${announcement.published_at ? formatTanggal(announcement.published_at) : "sekarang"}`
              : "Masih berupa draf — belum tampil di situs."}
          </DialogDescription>
        </DialogHeader>

        {announcement ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <ToneBadge tone={announcement.is_published ? "success" : "neutral"}>
                {announcement.is_published ? "Terbit" : "Draf"}
              </ToneBadge>
              <AudienceBadges
                targetRoles={announcement.target_roles}
                targetUnits={announcement.target_units}
                unitCodes={unitCodes}
              />
            </div>

            <Separator />

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Isi
              </p>
              <p className="whitespace-pre-wrap text-sm">
                {announcement.body?.trim() ? announcement.body : "Tanpa isi tambahan."}
              </p>
            </div>

            <Separator />

            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Dibuat</dt>
                <dd>{formatTanggal(announcement.created_at)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Terbit</dt>
                <dd>
                  {announcement.published_at ? formatTanggal(announcement.published_at) : "—"}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
