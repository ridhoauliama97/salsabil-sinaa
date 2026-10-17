import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { AdmissionForm } from "@/features/konten/admission-form";

export default function Ppdb() {
  return (
    <div className="space-y-6">
      <Seo
        title="Konten PPDB"
        description="Kelola informasi pembukaan, syarat, alur, dan FAQ halaman PPDB."
        path="/admin/konten/ppdb"
      />

      <PageHeader
        title="Konten PPDB"
        description="Informasi pembukaan, syarat, berkas, alur, dan FAQ yang tampil di halaman PPDB. Pendaftar masuk sendiri diperiksa pada modul PPDB."
      />

      <AdmissionForm />
    </div>
  );
}
