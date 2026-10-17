import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNewsItem } from "@/lib/content-api";
import { formatTanggal } from "@/lib/format";

/**
 * Berita detail (/berita/:slug, SPEC §3): hero, meta line (category, date,
 * author), cover, and article paragraphs.
 */
export default function BeritaDetail() {
  const { slug = "" } = useParams();
  const { data: item, isLoading } = useNewsItem(slug);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-4">
        <PublicPageHero eyebrow="Berita" title="…" />
        <div className="container space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="container space-y-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Berita tidak ditemukan</h1>
        <p className="text-sm text-muted-foreground">
          Berita dengan halaman <code className="font-mono text-xs">/{slug}</code> belum
          dipublikasi.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link to="/berita">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Daftar Berita
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <article className="pb-4">
      <Seo
        title={`${item.title} — Salsabil Sinaa`}
        description={item.excerpt}
        path={`/berita/${item.slug}`}
      />

      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="container relative flex flex-col gap-3 py-10 sm:py-14">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-primary-foreground">
            <span className="rounded-full border border-primary-foreground/40 px-3 py-1 font-semibold uppercase tracking-wide">
              {item.category}
            </span>
            <span aria-hidden="true">·</span>
            <time dateTime={item.publishedAt}>{formatTanggal(item.publishedAt)}</time>
            <span aria-hidden="true">·</span>
            <span>Oleh {item.author}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
            {item.title}
          </h1>
          <p className="max-w-2xl text-sm text-primary-foreground sm:text-base">
            {item.excerpt}
          </p>
        </div>
      </section>

      <div className="container grid gap-8 py-10 lg:grid-cols-2 lg:items-start">
        <img
          src={item.cover ?? ""}
          alt={`Ilustrasi ${item.title}`}
          loading="eager"
          fetchPriority="high"
          width={1200}
          height={800}
          className="rounded-xl border object-cover"
        />
        <div className="space-y-4">
          {item.body.map((paragraph) => (
            <p key={paragraph} className="text-sm leading-relaxed sm:text-base text-foreground/90">
              {paragraph}
            </p>
          ))}
          <Button asChild variant="outline" size="sm">
            <Link to="/berita">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Semua Berita
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
