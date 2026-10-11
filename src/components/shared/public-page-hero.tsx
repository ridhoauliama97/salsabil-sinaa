import { IslamicPattern } from "@/components/shared/islamic-pattern";

interface PublicPageHeroProps {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}

/**
 * Compact green hero shared by every non-Beranda public page (SPEC §3): keeps
 * the visual rhythm of the landing hero without repeating its full height.
 */
export function PublicPageHero({ eyebrow, title, description, children }: PublicPageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-primary text-primary-foreground">
      <IslamicPattern className="text-primary-foreground" intensity={0.12} />
      <div className="container relative space-y-2 py-10 sm:py-14">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-foreground/75">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">{title}</h1>
        {description ? (
          <p className="max-w-2xl text-sm text-primary-foreground/85 sm:text-base">{description}</p>
        ) : null}
        {children ? <div className="pt-2">{children}</div> : null}
      </div>
    </section>
  );
}
