import { Link } from "react-router-dom";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { SectionTitle } from "@/components/shared/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { CardContent } from "@/components/ui/card";
import { useNews, type NewsItem } from "@/lib/content-api";
import { formatTanggal } from "@/lib/format";

function NewsCard({
  item,
  priority = false,
}: {
  item: NewsItem;
  /** First card — the largest contentful paint here, so it loads eagerly. */
  priority?: boolean;
}) {
  return (
    <Link
      to={`/berita/${item.slug}`}
      className="group overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
    >
      <img
        src={item.cover ?? ""}
        alt=""
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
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
        <p className="line-clamp-3 text-sm text-muted-foreground">{item.excerpt}</p>
        <p className="text-xs text-muted-foreground">Oleh {item.author}</p>
      </CardContent>
    </Link>
  );
}

/**
 * Berita index (SPEC §3): published articles, newest first. SPEC pagination
 * (§3) starts with the ten-card grid count that fits one screen; a full
 * paginated list can supersede it as row count grows.
 */
export default function Berita() {
  const { data: news, isLoading } = useNews();
  const rows = (news ?? []).slice(0, 9);

  return (
    <div className="space-y-10 pb-4">
      <Seo
        title="Berita — Salsabil Sinaa"
        description="Kabar kegiatan, pengumuman, dan prestasi Santri."
        path="/berita"
      />

      <PublicPageHero
        eyebrow="Berita"
        title="Berita Sekolah"
        description="Tuliskan, kerjakan, dan dokumentasikan hal-hal penting wali santri."
      />

      <section className="container space-y-6">
        <SectionTitle eyebrow="Terbaru" description="Berita paling baru di deret atas.">
          Semua Berita
        </SectionTitle>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(isLoading ? Array.from({ length: 6 }, () => null) : rows).map((item, index) =>
            item ? (
              <NewsCard key={item.id} item={item} priority={index === 0} />
            ) : (
              <Skeleton key={`skeleton-news-${index}`} className="h-72" />
            ),
          )}
        </div>

        {!isLoading && rows.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Belum ada berita yang dipublikasi.
          </p>
        ) : null}
      </section>
    </div>
  );
}
