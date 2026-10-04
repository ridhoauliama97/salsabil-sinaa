import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  ADMISSION_STATUS_LABELS,
  ACTIVITY_CATEGORY_LABELS,
  ATTENDANCE_STATUS_LABELS,
  MEMORIZATION_QUALITY_LABELS,
  MEMORIZATION_TYPE_LABELS,
  PAYMENT_STATUS_LABELS,
  STUDENT_STATUS_LABELS,
  UNIT_SHORT_LABELS,
  type UnitCode,
} from "@/types/common";

type Tone = "neutral" | "success" | "warning" | "destructive" | "info" | "primary";

const TONE_CLASS: Record<Tone, string> = {
  neutral: "border-border bg-muted text-muted-foreground",
  success: "border-transparent bg-success/15 text-success",
  warning: "border-transparent bg-warning/15 text-warning",
  destructive: "border-transparent bg-destructive/15 text-destructive",
  info: "border-transparent bg-info/15 text-info",
  primary: "border-transparent bg-primary/15 text-primary",
};

/**
 * Single mapping from every domain status value to its Indonesian label and
 * visual tone. Adding a status here is the only place that needs to change.
 */
const STATUS_MAP = {
  student: {
    aktif: { label: STUDENT_STATUS_LABELS.aktif, tone: "success" },
    lulus: { label: STUDENT_STATUS_LABELS.lulus, tone: "info" },
    nonaktif: { label: STUDENT_STATUS_LABELS.nonaktif, tone: "neutral" },
  },
  attendance: {
    hadir: { label: ATTENDANCE_STATUS_LABELS.hadir, tone: "success" },
    izin: { label: ATTENDANCE_STATUS_LABELS.izin, tone: "info" },
    sakit: { label: ATTENDANCE_STATUS_LABELS.sakit, tone: "warning" },
    alpha: { label: ATTENDANCE_STATUS_LABELS.alpha, tone: "destructive" },
  },
  quality: {
    lancar: { label: MEMORIZATION_QUALITY_LABELS.lancar, tone: "success" },
    cukup: { label: MEMORIZATION_QUALITY_LABELS.cukup, tone: "warning" },
    perlu_diulang: { label: MEMORIZATION_QUALITY_LABELS.perlu_diulang, tone: "destructive" },
  },
  admission: {
    baru: { label: ADMISSION_STATUS_LABELS.baru, tone: "info" },
    diproses: { label: ADMISSION_STATUS_LABELS.diproses, tone: "warning" },
    diterima: { label: ADMISSION_STATUS_LABELS.diterima, tone: "success" },
    ditolak: { label: ADMISSION_STATUS_LABELS.ditolak, tone: "destructive" },
  },
  payment: {
    lunas: { label: PAYMENT_STATUS_LABELS.lunas, tone: "success" },
    belum: { label: PAYMENT_STATUS_LABELS.belum, tone: "destructive" },
    sebagian: { label: PAYMENT_STATUS_LABELS.sebagian, tone: "warning" },
  },
  memorizationType: {
    ziyadah: { label: MEMORIZATION_TYPE_LABELS.ziyadah, tone: "primary" },
    murojaah: { label: MEMORIZATION_TYPE_LABELS.murojaah, tone: "info" },
    tilawah: { label: MEMORIZATION_TYPE_LABELS.tilawah, tone: "neutral" },
  },
  activity: {
    tahfiz: { label: ACTIVITY_CATEGORY_LABELS.tahfiz, tone: "primary" },
    ibadah: { label: ACTIVITY_CATEGORY_LABELS.ibadah, tone: "info" },
    pembelajaran: { label: ACTIVITY_CATEGORY_LABELS.pembelajaran, tone: "neutral" },
    event: { label: ACTIVITY_CATEGORY_LABELS.event, tone: "warning" },
  },
} as const satisfies Record<string, Record<string, { label: string; tone: Tone }>>;

type Category = keyof typeof STATUS_MAP;

type Value<C extends Category> = keyof (typeof STATUS_MAP)[C];

interface StatusBadgeProps<C extends Category> {
  category: C;
  value: Value<C>;
  className?: string;
}

/**
 * Renders a domain status as a colour-coded badge. Callers never pass raw
 * colours — only a category + value pair, so labels stay consistent.
 *
 * The generic keeps call sites honest (`value` must belong to `category`); the
 * lookup is cast because TS cannot correlate two generic keys through the
 * nested `as const` map.
 */
export function StatusBadge<C extends Category>({
  category,
  value,
  className,
}: StatusBadgeProps<C>) {
  const map = STATUS_MAP[category] as Record<string, { label: string; tone: Tone }>;
  const entry = map[value as string];
  if (!entry) return null;

  return (
    <Badge
      variant="outline"
      className={cn("whitespace-nowrap font-medium", TONE_CLASS[entry.tone], className)}
    >
      {entry.label}
    </Badge>
  );
}

interface UnitBadgeProps {
  unit: UnitCode;
  className?: string;
}

/** Compact unit chip (RA / TPA / MDA). */
export function UnitBadge({ unit, className }: UnitBadgeProps) {
  return (
    <Badge variant="secondary" className={cn("font-semibold", className)}>
      {UNIT_SHORT_LABELS[unit]}
    </Badge>
  );
}

/** Standalone badge for an arbitrary status not covered by a category above. */
export function ToneBadge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("whitespace-nowrap font-medium", TONE_CLASS[tone], className)}
    >
      {children}
    </Badge>
  );
}
