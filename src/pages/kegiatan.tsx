import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, MapPin } from "lucide-react";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { SectionTitle } from "@/components/shared/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { useActivities, type ActivityItem } from "@/lib/content-api";
import type { ActivityCategory } from "@/types/common";
import { ACTIVITY_CATEGORY_LABELS } from "@/types/common";

type CategoryFilter = ActivityCategory | "all";

const CATEGORIES: CategoryFilter[] = ["all", "tahfiz", "ibadah", "pembelajaran", "event"];

const CATEGORY_LABELS: Record<CategoryFilter, string> = {
  all: "Semua",
  ...ACTIVITY_CATEGORY_LABELS,
};

function ActivityCard({
  activity,
  priority = false,
}: {
  activity: ActivityItem;
  /** First card — the largest contentful paint here, so it loads eagerly. */
  priority?: boolean;
}) {
  return (
    <Link
      to={`/kegiatan/${activity.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
    >
      <div className="relative">
        <img
          src={activity.cover ?? ""}
          alt=""
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          width={1200}
          height={800}
          className="aspect-[3/2] w-full object-cover"
        />
      </div>
      <CardContent className="flex flex-1 flex-col gap-2 p-5">
        <span className="w-fit rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
          {ACTIVITY_CATEGORY_LABELS[activity.category]}
        </span>
        <h3 className="font-bold leading-snug group-hover:text-primary">{activity.title}</h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{activity.excerpt}</p>
        <dl className="mt-auto space-y-1 pt-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <dd>{activity.schedule}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <dd>{activity.location}</dd>
          </div>
        </dl>
      </CardContent>
    </Link>
  );
}

/** Kegiatan index (SPEC §3): filterable grid over published activities. */
export default function Kegiatan() {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const { data: activities, isLoading } = useActivities();

  const filtered = useMemo(() => {
    const rows = activities ?? [];
    if (category === "all") return rows;
    return rows.filter((activity) => activity.category === category);
  }, [activities, category]);

  return (
    <div className="space-y-10 pb-4">
      <Seo
        title="Kegiatan — Salsabil Sinaa"
        description="Kegiatan harian dan acara tahunan: tahfiz, ibadah, pembelajaran, dan lomba."
        path="/kegiatan"
      />

      <PublicPageHero
        eyebrow="Kegiatan"
        title="Kegiatan Sekolah"
        description="Semua kegiatan berjalan dengan target yang terukur dan terhafal bertahap."
      />

      <section className="container space-y-6">
        <SectionTitle
          eyebrow="Jadwal & Acara"
          description="Pilih kategori untuk mempersempit daftar."
        >
          Daftar Kegiatan
        </SectionTitle>

        {/* Kategori */}
        <div
          role="group"
          aria-label="Saring kegiatan berdasarkan kategori"
          className="flex flex-wrap gap-2"
        >
          {CATEGORIES.map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={category === value ? "default" : "outline"}
              onClick={() => setCategory(value)}
            >
              {CATEGORY_LABELS[value]}
              <span className="sr-only">{value === "all" ? "" : `— ${value}`}</span>
            </Button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(isLoading ? Array.from({ length: 6 }, () => null) : filtered).map((activity, index) =>
            activity ? (
              <ActivityCard key={activity.id} activity={activity} priority={index === 0} />
            ) : (
              <Skeleton key={`skeleton-activity-${index}`} className="h-72" />
            ),
          )}
        </div>

        {!isLoading && filtered.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Belum ada kegiatan untuk kategori ini.
          </p>
        ) : null}
      </section>
    </div>
  );
}
