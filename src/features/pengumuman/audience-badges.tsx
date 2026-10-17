import { ToneBadge } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils";
import { ROLE_LABELS, type Role } from "@/types/common";

interface AudienceBadgesProps {
  targetRoles: Role[];
  targetUnits: string[];
  /** Unit id → short code, built from the units query. */
  unitCodes: Map<string, string>;
  className?: string;
}

/**
 * Audience chips for an announcement. Empty roles + units mean "everyone" —
 * the same convention the announcements table documents (0008_website.sql).
 */
export function AudienceBadges({
  targetRoles,
  targetUnits,
  unitCodes,
  className,
}: AudienceBadgesProps) {
  if (targetRoles.length === 0 && targetUnits.length === 0) {
    return <ToneBadge tone="info">Semua</ToneBadge>;
  }

  return (
    <span className={cn("flex flex-wrap items-center gap-1", className)}>
      {targetRoles.map((role) => (
        <ToneBadge key={role} tone="neutral">
          {ROLE_LABELS[role]}
        </ToneBadge>
      ))}
      {targetUnits.map((unitId) => (
        <ToneBadge key={unitId} tone="primary">
          {unitCodes.get(unitId) ?? "Unit"}
        </ToneBadge>
      ))}
    </span>
  );
}
