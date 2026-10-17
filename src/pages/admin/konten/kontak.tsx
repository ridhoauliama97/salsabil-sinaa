import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { ContactInfoForm } from "@/features/konten/contact-info-form";
import { ContactMessages } from "@/features/konten/contact-messages";

export default function Kontak() {
  return (
    <div className="space-y-6">
      <Seo
        title="Konten Kontak"
        description="Kelola informasi kontak dan pesan masuk dari halaman Kontak."
        path="/admin/konten/kontak"
      />

      <PageHeader
        title="Konten Kontak"
        description="Alamat, telepon, email, dan peta yang tampil di halaman Kontak, plus pesan masuk dari pengunjung."
      />

      <ContactInfoForm />
      <ContactMessages />
    </div>
  );
}
