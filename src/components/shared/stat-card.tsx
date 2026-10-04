import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type StatTone = "default" | "success" | "warning" | "destructive" | "info" | "accent";

const TONE_CLASS: Record<StatTone, string> = {
  default: "text-primary bg-primary/10",
  success: "text-success bg-success/10",
  warning: "text-warning bg-warning/10",
  destructive: "text-destructive bg-destructive/10",
  info: "text-info bg-info/10",
  accent: "text-accent-foreground bg-accent/15",
};

interface StatCardProps {
  label: string;
  value: string | number;
  /** Context line under the value, e.g. "3 kelas aktif". */
  hint?: string;
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  tone?: StatTone;
  /** Percentage change rendered as a trend chip. */
  trend?: { value: number; label?: string };
  loading?: boolean;
  className?: string;
}

/** Dashboard metric tile (SPEC §5.1). */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  trend,
  loading = false,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <p className="text-2xl font-bold tabular-nums sm:text-3xl">{value}</p>
          )}
          {hint && !loading ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
          {trend && !loading ? (
            <p
              className={cn(
                "text-xs font-medium tabular-nums",
                trend.value >= 0 ? "text-success" : "text-destructive",
              )}
            >
              {trend.value >= 0 ? "▲" : "▼"} {Math.abs(trend.value)}%{" "}
              <span className="font-normal text-muted-foreground">
                {trend.label ?? "dibanding bulan lalu"}
              </span>
            </p>
          ) : null}
        </div>
        {Icon ? (
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
              TONE_CLASS[tone],
            )}
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
