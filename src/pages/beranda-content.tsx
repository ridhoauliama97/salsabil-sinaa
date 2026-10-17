import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, GraduationCap, Quote } from "lucide-react";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { SectionTitle } from "@/components/shared/section-title";
import { StatusBadge } from "@/components/shared/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  useActivities,
  useNews,
  useSiteStats,
  useTestimonials,
  useUnitPrograms,
  FALLBACK_STATS,
} from "@/lib/content-api";
import { formatIdr, formatTanggal } from "@/lib/format";
import { useCountUp } from "@/hooks/use-count-up";

/** Landing statistics come from the `public_site_stats()` RPC via
 * `useSiteStats` (see below) — a security-definer aggregate so anon visitors
 * never touch the staff-gated student tables (migration 0017). */
function Stat({ target, label, hint }: { target: number; label: string; hint: string }) {
  const { value, ref } = useCountUp(target);
  return (
    <div
      ref={(node) => {
        ref(node);
      }}
      className="space-y-1 text-center"
    >
      <p className="text-3xl font-bold tabular-nums text-primary sm:text-4xl">{value}+</p>
      <p className="text-sm font-semibold">{label}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

/**
 * Everything on Beranda below the hero (SPEC §3): statistics, unit cards,
 * featured activities, latest news, and wali testimonials — all backed by the
 * `content-api` database hooks (migration 0016), falling back to the seeded
 * static content when credentials are absent locally.
 *
 * This page is its own chunk on purpose: the hero is the LCP element, and the
 * database hooks here would otherwise pull `@tanstack/react-query` onto the
 * critical path the Lighthouse budget measures (SPEC §7).
 */
export default function BerandaContent() {
  const { data: units } = useUnitPrograms();
  const { data: activities } = useActivities();
  const { data: news } = useNews();
  const { data: testimonials } = useTestimonials();

  // Statistics: realtime from public_site_stats(); the fallback constants keep
  // the page presentable while loading or without credentials.
  const { data: stats } = useSiteStats();
  const statsData = stats ?? {
    ...FALLBACK_STATS,
    teachingYears: new Date().getFullYear() - FALLBACK_STATS.foundedYear,
  };
  const statList = [
    { label: "Santri aktif", target: statsData.santriCount, hint: "RA, TPA, dan MDA" },
    { label: "Ustadz & ustadzah", target: statsData.teacherCount, hint: "Tahfiz dan diniyah" },
    { label: "Halaqah", target: statsData.halaqahCount, hint: "Musyrif tetap" },
    {
      label: "Tahun mengajar",
      target: statsData.teachingYears,
      hint: `Berdiri sejak ${statsData.foundedYear}`,
    },
  ];

  return (
    <>
      {/* Statistics */}
      <section className="container space-y-6">
        <SectionTitle
          eyebrow="Salsabil Sinaa"
          description="Angka yang tumbuh bersama setiap setoran hafalan Santri."
        >
          Sekolah dalam Angka
        </SectionTitle>
        <div className="grid grid-cols-2 gap-4 rounded-xl border bg-card p-6 sm:gap-6 lg:grid-cols-4">
          {statList.map((stat) => (
            <Stat key={stat.label} {...stat} />
          ))}
        </div>
      </section>

      {/* Units */}
      <section className="container space-y-6">
        <SectionTitle
          eyebrow="Program"
          description="Tiga unit pendidikan dengan satu tujuan: generasi yang bertaqwa, berilmu, dan beramal sholeh."
        >
          Unit Pendidikan
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(units ?? Array.from({ length: 3 }, () => null)).map((unit, index) =>
            unit ? (
              <Card key={unit.id} className="transition-shadow hover:shadow-md">
                <CardContent className="space-y-3 p-5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {unit.code}
                    </p>
                    <h3 className="text-lg font-bold">{unit.name}</h3>
                  </div>
                  <p className="line-clamp-3 text-sm text-muted-foreground">{unit.summary}</p>
                  <p className="text-xs text-muted-foreground">
                    Usia {unit.ageRange} · {formatIdr(unit.tuition)}/bulan
                  </p>
                  <Button asChild variant="link" className="h-auto p-0 text-sm">
                    <Link to={`/program/${unit.slug}`}>
                      Selengkapnya
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Skeleton key={`skeleton-${index}`} className="h-48" />
            ),
          )}
        </div>
      </section>

      {/* Featured activities */}
      <section className="container space-y-6">
        <SectionTitle
          eyebrow="Kegiatan"
          description="Rutinitas harian yang menyusun ritme hafalan dan ibadah."
        >
          Kegiatan Unggulan
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          {(activities ?? Array.from({ length: 3 }, () => null))
            .slice(0, 3)
            .map((activity, index) =>
              activity ? (
                <Link
                  key={activity.id}
                  to={`/kegiatan/${activity.slug}`}
                  className="group overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
                >
                  <div className="relative">
                    <img
                      src={activity.cover ?? ""}
                      alt=""
                      loading="lazy"
                      width={1200}
                      height={800}
                      className="aspect-[3/2] w-full object-cover"
                    />
                    <span className="absolute left-3 top-3">
                      <StatusBadge category="activity" value={activity.category} />
                    </span>
                  </div>
                  <CardContent className="space-y-2 p-5">
                    <h3 className="font-bold group-hover:text-primary">{activity.title}</h3>
                    <p className="line-clamp-2 text-sm text-muted-foreground">{activity.excerpt}</p>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      {activity.schedule}
                    </p>
                  </CardContent>
                </Link>
              ) : (
                <Skeleton key={`skeleton-activity-${index}`} className="h-64" />
              ),
            )}
        </div>
        <div>
          <Button asChild variant="outline" size="sm">
            <Link to="/kegiatan">
              Semua Kegiatan
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Latest news */}
      <section className="container space-y-6">
        <SectionTitle eyebrow="Berita" description="Kabar terbaru dari rumah tahfiz.">
          Berita Terbaru
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          {(news ?? Array.from({ length: 3 }, () => null)).slice(0, 3).map((item, index) =>
            item ? (
              <Link
                key={item.id}
                to={`/berita/${item.slug}`}
                className="group overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
              >
                <img
                  src={item.cover ?? ""}
                  alt=""
                  loading="lazy"
                  width={1200}
                  height={800}
                  className="aspect-[3/2] w-full object-cover"
                />
                <CardContent className="space-y-2 p-5">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-primary">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatTanggal(item.publishedAt)}</span>
                  </div>
                  <h3 className="font-bold leading-snug group-hover:text-primary">{item.title}</h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{item.excerpt}</p>
                </CardContent>
              </Link>
            ) : (
              <Skeleton key={`skeleton-news-${index}`} className="h-64" />
            ),
          )}
        </div>
        <div>
          <Button asChild variant="outline" size="sm">
            <Link to="/berita">
              Semua Berita
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container space-y-6">
        <SectionTitle eyebrow="Testimoni" description="Suara wali Santri tentang perjalanannya.">
          Kata Wali Santri
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          {(testimonials ?? Array.from({ length: 3 }, () => null)).map((testimonial, index) =>
            testimonial ? (
              <Card key={testimonial.id}>
                <CardContent className="space-y-3 p-5">
                  <Quote className="h-5 w-5 text-accent" aria-hidden="true" />
                  <p className="text-sm font-medium">{testimonial.highlight}</p>
                  <p className="text-xs text-muted-foreground">
                    {testimonial.name} — Wali dari {testimonial.childName} · {testimonial.program}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Skeleton key={`skeleton-testimonial-${index}`} className="h-40" />
            ),
          )}
        </div>
      </section>

      {/* CTA banner */}
      <section className="container pb-4">
        <PublicPageHero
          eyebrow="PPDB"
          title="Daftarkan putra-putri Anda"
          description="Pendaftaran online untuk RA, TPA, dan MDA. Panitia menghubungi wali setelah berkas masuk."
        >
          <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90">
            <Link to="/ppdb">
              Mulai Pendaftaran
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </PublicPageHero>
      </section>
    </>
  );
}
