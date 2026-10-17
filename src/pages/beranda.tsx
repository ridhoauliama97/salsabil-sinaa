import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { IslamicPattern } from "@/components/shared/islamic-pattern";
import { Logo } from "@/components/shared/logo";
import { Seo } from "@/components/shared/seo";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { SITE } from "@/lib/site";

/**
 * Statistics, unit cards, activities, news, testimonials and the PPDB banner,
 * code-split so first paint does not wait for the database hooks — see the
 * module for the reasoning (SPEC §7).
 */
const BerandaContent = lazy(() => import("@/pages/beranda-content"));

/**
 * The landed homepage (SPEC §3). The hero renders from constants and is the
 * LCP element; everything below it streams in from its own chunk. The hero's
 * Bismillah is set in the platform's Arabic face on purpose: pulling the Amiri
 * webfont in here put a 106 kB download on the LCP path (SPEC §7).
 */
export default function Beranda() {
  return (
    <div className="space-y-16 sm:space-y-20">
      <Seo title="Beranda — Salsabil Sinaa" description={SITE.tagline} path="/" />

      {/* Hero */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <IslamicPattern className="text-primary-foreground" intensity={0.16} />
        <div className="container relative grid gap-8 py-16 sm:py-20 lg:grid-cols-2 lg:items-center lg:py-24">
          <div className="space-y-6">
            <Logo size={56} className="[&_span]:text-primary-foreground" />
            <p className="font-arabic-system text-xl leading-loose" dir="rtl" lang="ar">
              {SITE.bismillah}
            </p>
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              {SITE.name}
            </h1>
            <p className="max-w-xl text-base opacity-90 sm:text-lg">{SITE.tagline}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                <Link to="/ppdb">
                  Daftar Santri Baru
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <Link to="/program">Pelajari Program</Link>
              </Button>
            </div>
          </div>
          <div className="hidden lg:block" aria-hidden="true" />
        </div>
      </section>

      <Suspense
        fallback={
          <div className="container space-y-4" aria-hidden="true">
            <Skeleton className="h-56 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        }
      >
        <BerandaContent />
      </Suspense>
    </div>
  );
}
