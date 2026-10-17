import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { VisionForm } from "@/features/konten/vision-form";

export default function VisiMisi() {
  return (
    <div className="space-y-6">
      <Seo
        title="Konten Visi & Misi"
        description="Kelola visi, misi, tujuan, dan nilai halaman Visi & Misi."
        path="/admin/konten/visi-misi"
      />

      <PageHeader
        title="Konten Visi & Misi"
        description="Visi, misi, tujuan, dan nilai-nilai yang tampil di halaman Visi & Misi."
      />

      <VisionForm />
    </div>
  );
}
