import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** Page title, rendered as the h1. */
  title: string;
  description?: string;
  /** Actions (usually a single primary Button — SPEC §8: one primary per screen). */
  actions?: React.ReactNode;
  className?: string;
}

/** Top-of-page header shared by every admin module and public page. */
export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn("flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between", className)}
    >
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description ? (
          <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}
