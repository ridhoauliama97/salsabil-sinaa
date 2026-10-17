import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ADMIN_CONTENT_MODULES } from "@/lib/nav";

/** What each module owns, keyed by the public tab path (§5.14). */
const MODULE_NOTES: Record<string, string> = {
  "/": "Testimoni beranda; teks hero dan statistik mengikuti data Santri, Ustadz, dan Halaqah.",
  "/tentang": "Profil, sejarah, sambutan pimpinan, dan fasilitas sekolah.",
  "/visi-misi": "Visi, misi, tujuan, dan nilai-nilai sekolah.",
  "/program": "Program RA/TPA/MDA: jadwal, target hafalan, metode, dan biaya.",
  "/kegiatan": "Agenda kegiatan dengan jadwal, lokasi, dan peserta.",
  "/berita": "Berita dan pengumuman situs dengan kategori dan waktu terbit.",
  "/galeri": "Foto galeri beserta kategori, keterangan, dan nuansa warna.",
  "/ppdb": "Informasi pembukaan PPDB, syarat, alur, dan FAQ.",
  "/kontak": "Alamat, telepon, email, peta, dan pesan masuk dari pengunjung.",
};

/** Index screen listing every per-tab content module. */
export default function KontenOverview() {
  return (
    <div className="space-y-6">
      <Seo
        title="Konten Website"
        description="Pengelolaan konten halaman publik."
        path="/admin/konten"
      />
      <PageHeader
        title="Konten Website"
        description="Setiap tab halaman publik memiliki modul pengelolaan sendiri. Perubahan langsung tampil di situs."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ADMIN_CONTENT_MODULES.map((module) => {
          const Icon = module.icon;
          return (
            <Card key={module.to} className="flex flex-col">
              <CardHeader className="space-y-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <CardTitle className="text-base">{module.label}</CardTitle>
                <CardDescription>
                  {MODULE_NOTES[module.tab] ?? "Konten halaman publik."}
                </CardDescription>
              </CardHeader>
              <CardContent className="mt-auto">
                <Link
                  to={module.to}
                  className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Kelola
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
