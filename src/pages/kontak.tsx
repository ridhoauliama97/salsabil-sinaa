import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CircleCheckBig,
  Clock,
  Home,
  Loader2,
  Mail,
  Phone,
  Send,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { SectionTitle } from "@/components/shared/section-title";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { fieldA11y } from "@/lib/form";
import { useSchoolSettings, useSubmitContactMessage } from "@/lib/content-api";

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(80, "Nama maksimal 80 karakter."),
  email: z.string().trim().email("Format email belum benar."),
  phone: z
    .string()
    .trim()
    .max(16, "Nomor maksimal 16 digit.")
    .optional(),
  subject: z.string().trim().max(80, "Subjek maksimal 80 karakter.").optional(),
  message: z
    .string()
    .trim()
    .min(1, "Pesan wajib diisi.")
    .max(500, "Pesan maksimal 500 karakter."),
});

type ContactFormValues = z.infer<typeof contactSchema>;

const CONTACT_FORM_DEFAULTS: ContactFormValues = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

function ContactForm() {
  const submitContact = useSubmitContactMessage();

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: CONTACT_FORM_DEFAULTS,
  });

  const errors = form.formState.errors;
  const busy = submitContact.isPending;

  const onSubmit = async (values: ContactFormValues) => {
    await submitContact.mutateAsync({
      name: values.name,
      email: values.email,
      phone: values.phone || null,
      subject: values.subject || null,
      message: values.message,
    });
    toast.success("Pesan terkirim.", {
      description: "Sekolah membalas lewat email atau telepon yang Anda cantumkan.",
    });
    form.reset(CONTACT_FORM_DEFAULTS);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Nama" htmlFor="kon-nama" error={errors.name?.message} required>
          <Input
            {...fieldA11y("kon-nama", undefined, errors.name?.message)}
            {...form.register("name")}
            disabled={busy}
            placeholder="Nama Anda / wali Santri"
          />
        </FormField>
        <FormField label="Email" htmlFor="kon-email" error={errors.email?.message} required>
          <Input
            {...fieldA11y("kon-email", undefined, errors.email?.message)}
            {...form.register("email")}
            disabled={busy}
            inputMode="email"
            placeholder="email@contoh.id"
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Telepon (opsional)" htmlFor="kon-phone" error={errors.phone?.message}>
          <Input
            {...fieldA11y("kon-phone", undefined, errors.phone?.message)}
            {...form.register("phone")}
            disabled={busy}
            inputMode="tel"
            placeholder="08xx…"
          />
        </FormField>
        <FormField label="Subjek (opsional)" htmlFor="kon-subject" error={errors.subject?.message}>
          <Input
            {...fieldA11y("kon-subject", undefined, errors.subject?.message)}
            {...form.register("subject")}
            disabled={busy}
            placeholder="Tentang apa pesan ini"
          />
        </FormField>
      </div>

      <FormField label="Pesan" htmlFor="kon-message" error={errors.message?.message} required>
        <Textarea
          {...fieldA11y("kon-message", undefined, errors.message?.message)}
          {...form.register("message")}
          disabled={busy}
          rows={4}
          placeholder="Tulis pertanyaan atau kunjungan yang Anda inginkan…"
        />
      </FormField>

      <Button type="submit" disabled={busy} className="w-full sm:w-auto">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        Kirim Pesan
      </Button>
    </form>
  );
}

/**
 * Kontak page (SPEC §3): school info from `school_settings`, embedded map,
 * WhatsApp CTA and the contact form writing to `contact_messages`.
 */
export default function Kontak() {
  const { data: settings, isLoading } = useSchoolSettings();

  const contactCards = [
    { icon: Home, label: "Alamat", value: settings?.address ?? null },
    { icon: Phone, label: "Telepon", value: settings?.phone ?? null },
    { icon: Mail, label: "Email", value: settings?.email ?? null },
    { icon: Smartphone, label: "WhatsApp", value: settings?.whatsappUrl ?? null },
  ] as const;

  return (
    <div className="space-y-10 pb-4">
      <Seo
        title="Kontak — Salsabil Sinaa"
        description="Alamat, telepon, email, dan formulir pesan untuk sekolah."
        path="/kontak"
      />

      <PublicPageHero
        eyebrow="Kontak"
        title="Hubungi Kami"
        description="Pertanyaan PPDB, kunjungan, atau kerja sama dapat dikirim melalui formulir di bawah."
      />

      <section className="container grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-start">
        <div className="space-y-6">
          <SectionTitle eyebrow="Info" description="Cara tercepat menghubungi pihak sekolah.">
            Informasi Sekolah
          </SectionTitle>

          <div className="grid gap-3 sm:grid-cols-2">
            {contactCards.map((card) => (
              <Card key={card.label}>
                <CardContent className="flex items-start gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <card.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs text-muted-foreground">{card.label}</p>
                    {isLoading ? (
                      <Skeleton className="h-4 w-24" />
                    ) : card.value ? (
                      <p className="break-words text-sm font-medium">{card.value}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">-</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {settings?.whatsappUrl ? (
            <Button asChild className="bg-success text-success-foreground hover:bg-success/90">
              <a href={settings.whatsappUrl} target="_blank" rel="noreferrer noopener">
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                Chat WhatsApp
              </a>
            </Button>
          ) : null}

          {/* Embed map */}
          {!isLoading && settings?.mapEmbedUrl ? (
            <div className="overflow-hidden rounded-xl border">
              <iframe
                src={settings.mapEmbedUrl}
                title="Lokasi sekolah di peta"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-64 w-full border-0"
              />
            </div>
          ) : isLoading ? (
            <Skeleton className="h-10 w-40" />
          ) : null}
        </div>

        <div className="space-y-6">
          <SectionTitle eyebrow="Formulir" description="Balasan dikirim ke email atau telepon.">
            Kirim Pesan
          </SectionTitle>
          <Card>
            <CardContent className="p-6">
              <ContactForm />
            </CardContent>
          </Card>

          <div className="flex items-start gap-3 rounded-lg border bg-muted/40 p-4 text-sm">
            <CircleCheckBig className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <p className="text-muted-foreground">
              Pesan masuk langsung dicatat ke daftar email sekolah agar tidak terlewat.
            </p>
          </div>
        </div>
      </section>

      {/* Kunjungan note */}
      <div className="container pb-4">
        <div className="flex items-start gap-3 rounded-lg border p-4 text-sm">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-muted-foreground">
            Telepon: <strong className="text-foreground">{settings?.phone ?? "-"}</strong> aktif
            saat hari kerja mengikuti jam halaqah dan kelas.
          </p>
        </div>
      </div>
    </div>
  );
}
