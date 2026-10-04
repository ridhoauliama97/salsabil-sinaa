import { cn } from "@/lib/utils";

interface SectionTitleProps {
  children: React.ReactNode;
  description?: string;
  className?: string;
  /** Small label rendered above the heading. */
  eyebrow?: string;
}

/**
 * Heading + supporting copy for a block of content inside a page.
 * Uses h2 by default so it never competes with the page's h1.
 */
export function SectionTitle({ children, description, className, eyebrow }: SectionTitleProps) {
  return (
    <div className={cn("space-y-1", className)}>
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">{eyebrow}</p>
      ) : null}
      <h2 className="text-xl font-bold sm:text-2xl">{children}</h2>
      {description ? (
        <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}
