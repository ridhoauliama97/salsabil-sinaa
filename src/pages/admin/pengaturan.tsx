import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { SchoolIdentityForm } from "@/features/pengaturan/school-identity-form";

export default function Pengaturan() {
  return (
    <div className="space-y-6">
      <Seo
        title="Pengaturan"
        description="Identitas sekolah, logo, dan rekening pembayaran."
        path="/admin/pengaturan"
      />

      <PageHeader
        title="Pengaturan"
        description="Identitas sekolah, logo, dan info rekening. Info kontak diatur di Konten Website → Kontak."
      />

      <SchoolIdentityForm />
    </div>
  );
}
