import { useState } from "react";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { SectionTitle } from "@/components/shared/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useGallery, type GalleryItem } from "@/lib/content-api";
import { cn } from "@/lib/utils";

/** Masonry column count per breakpoint; tone adds a subtle tint variation. */
const TONE_CLASS: Record<number, string> = {
  0: "",
  1: "saturate-[.92]",
  2: "saturate-[1.06]",
  3: "saturate-[1.1]",
};

function GalleryTile({
  item,
  onOpen,
  priority = false,
}: {
  item: GalleryItem;
  onOpen: (item: GalleryItem) => void;
  /** First tile — the largest contentful paint here, so it loads eagerly. */
  priority?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={cn(
        "group block w-full overflow-hidden rounded-lg border bg-card text-left transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        TONE_CLASS[item.tone],
      )}
      aria-label={`Perbesar ${item.title}`}
    >
      <img
        src={item.image ?? ""}
        alt=""
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        width={1200}
        height={900}
        className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <div className="space-y-0.5 p-3">
        <p className="truncate text-sm font-semibold">{item.title}</p>
        <p className="truncate text-xs text-muted-foreground">{item.caption}</p>
      </div>
    </button>
  );
}

/**
 * Galeri (SPEC §3): CSS-columns masonry with a Dialog lightbox. Keyboard and
 * screen-reader users get named buttons instead of raw <img> anchors.
 */
export default function Galeri() {
  const { data: gallery, isLoading } = useGallery();
  const [open, setOpen] = useState<GalleryItem | null>(null);

  const columns = isLoading || !gallery ? Array.from({ length: 8 }, () => null) : gallery;

  return (
    <div className="space-y-10 pb-4">
      <Seo
        title="Galeri — Salsabil Sinaa"
        description="Dokumentasi kegiatan, fasilitas, dan prestasi sekolah."
        path="/galeri"
      />

      <PublicPageHero
        eyebrow="Galeri"
        title="Galeri Kegiatan"
        description="Gambar dari beragam kegiatan dan fasilitas. Klik gambar untuk membuka versi besar."
      />

      <section className="container space-y-6">
        <SectionTitle eyebrow="Dokumentasi" description="Klik gambar untuk melihat versi besar.">
          Foto & Kegiatan
        </SectionTitle>

        <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 [&>*]:mb-4">
          {columns.map((item, index) =>
            item ? (
              <GalleryTile
                key={item.id}
                item={item as GalleryItem}
                onOpen={setOpen}
                priority={index === 0}
              />
            ) : (
              <Skeleton key={`skeleton-gallery-${index}`} className="h-48 w-full" />
            ),
          )}
        </div>

        {!isLoading && (gallery ?? []).length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Belum ada foto yang dipublikasi.
          </p>
        ) : null}
      </section>

      {/* Lightbox */}
      <Dialog open={Boolean(open)} onOpenChange={(next) => next === false && setOpen(null)}>
        <DialogContent className="max-w-2xl">
          <DialogTitle className="text-base">{open?.title}</DialogTitle>
          {open ? (
            <img
              src={open.image ?? ""}
              alt={open.title}
              width={1200}
              height={900}
              className="w-full rounded-lg border object-contain"
            />
          ) : null}
          {open?.caption ? <p className="text-sm text-muted-foreground">{open.caption}</p> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
