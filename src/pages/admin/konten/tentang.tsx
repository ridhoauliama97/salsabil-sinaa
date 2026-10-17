import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { AboutForm } from "@/features/konten/about-form";

export default function Tentang() {
  return (
    <div className="space-y-6">
      <Seo
        title="Konten Tentang"
        description="Kelola profil, sejarah, sambutan pimpinan, dan fasilitas halaman Tentang."
        path="/admin/konten/tentang"
      />

      <PageHeader
        title="Konten Tentang"
        description="Profil, sejarah, sambutan pimpinan, dan fasilitas yang tampil di halaman Tentang."
      />

      <AboutForm />
    </div>
  );
}
