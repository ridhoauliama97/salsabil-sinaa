import { Loader2 } from "lucide-react";

import { ToneBadge } from "@/components/shared/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  AUDIT_ACTION_LABELS,
  auditTableLabel,
  changedFields,
  formatFieldValue,
} from "@/features/log-aktivitas/api";
import { useAuditLogDetail } from "@/features/log-aktivitas/hooks";
import { formatWaktu } from "@/lib/format";

const ACTION_TONES = {
  insert: "success",
  update: "info",
  delete: "destructive",
} as const;

interface AuditDetailProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  logId: number | null;
}

/** One log entry with its before/after field changes. */
export function AuditDetail({ open, onOpenChange, logId }: AuditDetailProps) {
  const { data, isLoading } = useAuditLogDetail(open ? logId : null);
  const changes = data ? changedFields(data.before_data, data.after_data) : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detail Aktivitas</DialogTitle>
          <DialogDescription>
            {data ? formatWaktu(data.created_at) : "Memuat catatan…"}
          </DialogDescription>
        </DialogHeader>

        {isLoading || !data ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Memuat detail…
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <ToneBadge tone={ACTION_TONES[data.action]}>
                {AUDIT_ACTION_LABELS[data.action]}
              </ToneBadge>
              <ToneBadge tone="neutral">{auditTableLabel(data.table_name)}</ToneBadge>
            </div>

            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Pelaku</dt>
                <dd>{data.actor_email ?? "Sistem"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">ID Data</dt>
                <dd className="break-all font-mono text-xs">{data.row_id ?? "—"}</dd>
              </div>
            </dl>

            <Separator />

            {changes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Tidak ada perubahan nilai yang tercatat pada baris ini.
              </p>
            ) : (
              <div className="space-y-3">
                {changes.map((change) => (
                  <div key={change.key} className="rounded-lg border">
                    <p className="border-b bg-muted/40 px-3 py-1.5 font-mono text-xs font-semibold">
                      {change.key}
                    </p>
                    <div className="grid gap-2 px-3 py-2 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-muted-foreground">Sebelum</p>
                        <p className="whitespace-pre-wrap break-words">
                          {formatFieldValue(change.before)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Sesudah</p>
                        <p className="whitespace-pre-wrap break-words">
                          {formatFieldValue(change.after)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
