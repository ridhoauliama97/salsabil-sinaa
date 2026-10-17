import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useSaveSchoolContact, useSchoolContact } from "@/features/konten/hooks";
import {
  SCHOOL_CONTACT_DEFAULTS,
  schoolContactSchema,
  toSchoolContactFormValues,
  toSchoolContactInput,
  type SchoolContactFormValues,
} from "@/features/konten/schema";
import { fieldA11y } from "@/lib/form";

/**
 * Contact columns of `school_settings` for the Kontak tab.
 *
 * Pengaturan owns the identity columns (name, tagline, logo, bank); this form
 * writes only its own six columns, so the two editors never fight over a row.
 */
export function ContactInfoForm() {
  const query = useSchoolContact();
  const save = useSaveSchoolContact();

  const form = useForm<SchoolContactFormValues>({
    resolver: zodResolver(schoolContactSchema),
    defaultValues: SCHOOL_CONTACT_DEFAULTS,
  });

  useEffect(() => {
    if (!query.isSuccess) return;
    if (form.formState.isDirty) return;
    form.reset(toSchoolContactFormValues(query.data));
  }, [query.isSuccess, query.data, form]);

  const onSubmit = async (values: SchoolContactFormValues) => {
    try {
      await save.mutateAsync(toSchoolContactInput(values));
      toast.success("Informasi kontak disimpan.");
      form.reset(values);
    } catch (cause) {
      toast.error("Gagal menyimpan informasi kontak.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const errors = form.formState.errors;
  const busy = save.isPending;

  if (query.isPending) {
    return <Skeleton className="h-72 w-full" />;
  }

  if (query.isError) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm">
        Gagal memuat informasi kontak. Muat ulang halaman untuk mencoba lagi.
      </p>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Informasi Kontak</CardTitle>
        <CardDescription>
          Tampil di halaman Kontak, footer, dan tombol WhatsApp situs.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField label="Alamat" htmlFor="contact-address" error={errors.address?.message}>
            <Textarea
              {...fieldA11y("contact-address", undefined, errors.address?.message)}
              {...form.register("address")}
              rows={2}
              disabled={busy}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Telepon" htmlFor="contact-phone" error={errors.phone?.message}>
              <Input
                {...fieldA11y("contact-phone", undefined, errors.phone?.message)}
                {...form.register("phone")}
                disabled={busy}
                placeholder="08xxxxxxxxxx"
              />
            </FormField>

            <FormField label="Email" htmlFor="contact-email" error={errors.email?.message}>
              <Input
                {...fieldA11y("contact-email", undefined, errors.email?.message)}
                type="email"
                {...form.register("email")}
                disabled={busy}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Situs Web"
              htmlFor="contact-website"
              error={errors.website?.message}
              hint="Mulai dengan https://."
            >
              <Input
                {...fieldA11y("contact-website", undefined, errors.website?.message)}
                {...form.register("website")}
                disabled={busy}
                placeholder="https://"
              />
            </FormField>

            <FormField
              label="Tautan WhatsApp"
              htmlFor="contact-whatsapp_url"
              error={errors.whatsapp_url?.message}
              hint="Contoh: https://wa.me/628123456789."
            >
              <Input
                {...fieldA11y("contact-whatsapp_url", undefined, errors.whatsapp_url?.message)}
                {...form.register("whatsapp_url")}
                disabled={busy}
                placeholder="https://wa.me/"
              />
            </FormField>
          </div>

          <FormField
            label="Tautan Peta"
            htmlFor="contact-map_embed_url"
            error={errors.map_embed_url?.message}
            hint="Tautan sematan peta (Google Maps embed) untuk halaman Kontak."
          >
            <Input
              {...fieldA11y("contact-map_embed_url", undefined, errors.map_embed_url?.message)}
              {...form.register("map_embed_url")}
              disabled={busy}
              placeholder="https://www.google.com/maps/embed?..."
            />
          </FormField>

          <div className="flex justify-end">
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
