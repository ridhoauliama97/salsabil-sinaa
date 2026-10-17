import { Compass, Flag, Target } from "lucide-react";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { SectionTitle } from "@/components/shared/section-title";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useVision } from "@/lib/content-api";

/**
 * Visi & Misi (SPEC §3): vision statement, mission checklist, objectives and
 * the value cards. Content is the single-row `vision_content` (0016).
 */
export default function VisiMisi() {
  const { data: vision, isLoading } = useVision();
  const v = vision;
  const values = Array.isArray(v?.values) ? (v?.values ?? []) : [];

  return (
    <div className="space-y-16 pb-4">
      <Seo
        title="Visi & Misi — Salsabil Sinaa"
        description="Visi, misi, tujuan, dan nilai yang memandu setiap setoran dan pembinaan."
        path="/visi-misi"
      />

      <PublicPageHero
        eyebrow="Visi & Misi"
        title="Visi & Misi"
        description="Satu arah untuk semua unit: bertaqwa, berilmu, beramal sholeh."
      />

      {/* Visi */}
      <section className="container space-y-6">
        <SectionTitle eyebrow="Visi" description="Satu kalimat yang pegang segalanya.">
          Visi
        </SectionTitle>
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="flex items-start gap-4 p-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Target className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-lg font-semibold leading-relaxed sm:text-xl">{v?.vision}</p>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Misi */}
      <section className="container space-y-6">
        <SectionTitle eyebrow="Misi" description="Langkah kerja yang dijalankan setiap hari.">
          Misi
        </SectionTitle>
        <ol className="grid gap-3 sm:grid-cols-2">
          {(isLoading ? Array.from({ length: 5 }, () => null) : (v?.mission ?? [])).map(
            (item, index) =>
              item ? (
                <li key={item} className="flex items-start gap-3 rounded-lg border bg-card p-4">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <p className="text-sm leading-relaxed">{item}</p>
                </li>
              ) : (
                <li key={`skeleton-mission-${index}`}>
                  <Skeleton className="h-14 w-full" />
                </li>
              ),
          )}
        </ol>
      </section>

      {/* Tujuan */}
      <section className="container space-y-6">
        <SectionTitle eyebrow="Tujuan" description="Yang praktis terukur pada tiap Santri.">
          Tujuan
        </SectionTitle>
        <ul className="grid gap-3 sm:grid-cols-2">
          {(isLoading ? Array.from({ length: 5 }, () => null) : (v?.objectives ?? [])).map(
            (item, index) =>
              item ? (
                <li key={item} className="flex items-start gap-3 p-3">
                  <Compass className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <p className="text-sm">{item}</p>
                </li>
              ) : (
                <li key={`skeleton-objective-${index}`}>
                  <Skeleton className="h-10 w-full" />
                </li>
              ),
          )}
        </ul>
      </section>

      {/* Nilai */}
      <section className="container space-y-6">
        <SectionTitle eyebrow="Nilai" description="Sikap yang ditanam di dalam setiap kegiatan.">
          Nilai
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(isLoading || values.length === 0 ? Array.from({ length: 5 }, () => null) : values).map(
            (entry, index) =>
              entry ? (
                <Card key={entry.title}>
                  <CardContent className="space-y-2 p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/15 text-accent-foreground">
                      <Flag className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="font-bold">{entry.title}</p>
                    <p className="text-sm text-muted-foreground">{entry.description}</p>
                  </CardContent>
                </Card>
              ) : (
                <Skeleton key={`skeleton-value-${index}`} className="h-32" />
              ),
          )}
        </div>
      </section>
    </div>
  );
}
