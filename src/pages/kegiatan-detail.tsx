import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, MapPin, UsersRound } from "lucide-react";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useActivity } from "@/lib/content-api";
import { ACTIVITY_CATEGORY_LABELS } from "@/types/common";

/**
 * Kegiatan detail (/kegiatan/:slug, SPEC §3): cover image, category badge,
 * schedule/location/audience facts, and the article paragraphs as <p> rules.
 */
export default function KegiatanDetail() {
  const { slug = "" } = useParams();
  const { data: activity, isLoading } = useActivity(slug);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-4">
        <PublicPageHero eyebrow="Kegiatan" title="…" />
        <div className="container space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="container space-y-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Kegiatan tidak ditemukan</h1>
        <p className="text-sm text-muted-foreground">
          Kegiatan dengan halaman <code className="font-mono text-xs">/{slug}</code> belum
          dipublikasi.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link to="/kegiatan">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Daftar Kegiatan
          </Link>
        </Button>
      </div>
    );
  }

  const facts = [
    { icon: CalendarDays, label: "Jadwal", value: activity.schedule },
    { icon: MapPin, label: "Lokasi", value: activity.location },
    { icon: UsersRound, label: "Peserta", value: activity.audience },
  ];

  return (
    <article className="pb-4">
      <Seo
        title={`${activity.title} — Salsabil Sinaa`}
        description={activity.excerpt}
        path={`/kegiatan/${activity.slug}`}
      />

      {/* Hero with cover */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="container relative flex flex-col gap-3 py-10 sm:py-14">
          <span className="w-fit rounded-full border border-primary-foreground/40 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
            {ACTIVITY_CATEGORY_LABELS[activity.category]}
          </span>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
            {activity.title}
          </h1>
          <p className="max-w-2xl text-sm text-primary-foreground sm:text-base">
            {activity.excerpt}
          </p>
        </div>
      </section>

      <div className="container grid gap-6 py-10 lg:grid-cols-[2fr_1fr] lg:items-start">
        {/* Body + cover */}
        <div className="space-y-6 lg:order-2 lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-xl border">
            <img
              src={activity.cover ?? ""}
              alt={`Kegiatan ${activity.title}`}
              loading="eager"
              fetchPriority="high"
              width={1200}
              height={800}
              className="aspect-[3/2] w-full object-cover"
            />
          </div>
          <Card>
            <CardContent className="space-y-2 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Rincian
              </p>
              <dl className="space-y-2 text-sm">
                {facts.map((fact) => (
                  <div key={fact.label} className="flex items-start gap-2">
                    <fact.icon
                      className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <dt className="font-medium">{fact.label}</dt>
                    <dd className="text-muted-foreground">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
          <Button asChild variant="outline" size="sm">
            <Link to="/kegiatan">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Semua Kegiatan
            </Link>
          </Button>
        </div>

        <div className="space-y-4 lg:order-1">
          {activity.body.map((paragraph) => (
            <p key={paragraph} className="text-sm leading-relaxed sm:text-base text-foreground/90">
              {paragraph}
            </p>
          ))}
        </div>
      </div>
    </article>
  );
}
