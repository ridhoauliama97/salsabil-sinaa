import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAboutContent, useSaveAboutContent } from "@/features/konten/hooks";
import { ListTextarea } from "@/features/konten/list-textarea";
import { ObjectRows } from "@/features/konten/object-rows";
import {
  ABOUT_DEFAULTS,
  aboutSchema,
  toAboutFormValues,
  toAboutInput,
  type AboutFormValues,
} from "@/features/konten/schema";
import { fieldA11y } from "@/lib/form";

/**
 * The satu-baris editor behind the Tentang tab (about_content).
 *
 * The row is reset only while the form is untouched, so a background refetch
 * cannot wipe what the admin is typing.
 */
export function AboutForm() {
  const query = useAboutContent();
  const save = useSaveAboutContent();

  const form = useForm<AboutFormValues>({
    resolver: zodResolver(aboutSchema),
    defaultValues: ABOUT_DEFAULTS,
  });

  useEffect(() => {
    if (!query.isSuccess) return;
    if (form.formState.isDirty) return;
    form.reset(toAboutFormValues(query.data));
  }, [query.isSuccess, query.data, form]);

  const onSubmit = async (values: AboutFormValues) => {
    try {
      await save.mutateAsync(toAboutInput(values));
      toast.success("Konten Tentang disimpan.");
      form.reset(values);
    } catch (cause) {
      toast.error("Gagal menyimpan konten Tentang.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const errors = form.formState.errors;
  const busy = save.isPending;

  if (query.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm">
        Gagal memuat konten Tentang. Muat ulang halaman untuk mencoba lagi.
      </p>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Identitas Halaman</CardTitle>
          <CardDescription>
            Tagline dan profil singkat yang tampil di halaman Tentang.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField
            label="Tagline"
            htmlFor="about-tagline"
            error={errors.tagline?.message}
            hint="Satu kalimat di bawah judul halaman."
          >
            <Input
              {...fieldA11y("about-tagline", undefined, errors.tagline?.message)}
              {...form.register("tagline")}
              disabled={busy}
            />
          </FormField>

          <Controller
            control={form.control}
            name="profile"
            render={({ field }) => (
              <ListTextarea
                id="about-profile"
                label="Profil Singkat"
                hint="Satu baris untuk satu paragraf."
                rows={4}
                value={field.value}
                onChange={field.onChange}
                disabled={busy}
              />
            )}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sejarah Singkat</CardTitle>
          <CardDescription>Lini masa perjalanan sekolah.</CardDescription>
        </CardHeader>
        <CardContent>
          <Controller
            control={form.control}
            name="history"
            render={({ field }) => (
              <ObjectRows
                id="about-history"
                label="Lini Masa"
                fields={[
                  { name: "year", label: "Tahun" },
                  { name: "title", label: "Judul" },
                  { name: "description", label: "Keterangan", span: "full" },
                ]}
                rows={field.value}
                blank={{ year: "", title: "", description: "" }}
                onChange={field.onChange}
                disabled={busy}
              />
            )}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pimpinan</CardTitle>
          <CardDescription>Sambutan singkat pimpinan Rumah Tahfiz.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Nama"
              htmlFor="about-leadership-name"
              error={errors.leadership?.name?.message}
            >
              <Input
                {...fieldA11y("about-leadership-name", undefined, errors.leadership?.name?.message)}
                {...form.register("leadership.name")}
                disabled={busy}
              />
            </FormField>

            <FormField
              label="Jabatan"
              htmlFor="about-leadership-role"
              error={errors.leadership?.role?.message}
            >
              <Input
                {...fieldA11y("about-leadership-role", undefined, errors.leadership?.role?.message)}
                {...form.register("leadership.role")}
                disabled={busy}
              />
            </FormField>
          </div>

          <FormField
            label="Sambutan"
            htmlFor="about-leadership-message"
            error={errors.leadership?.message?.message}
            hint="Maksimal 600 karakter."
          >
            <Textarea
              {...fieldA11y(
                "about-leadership-message",
                undefined,
                errors.leadership?.message?.message,
              )}
              {...form.register("leadership.message")}
              rows={3}
              disabled={busy}
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fasilitas</CardTitle>
          <CardDescription>Sarana yang tersedia di sekolah.</CardDescription>
        </CardHeader>
        <CardContent>
          <Controller
            control={form.control}
            name="facilities"
            render={({ field }) => (
              <ObjectRows
                id="about-facilities"
                label="Daftar Fasilitas"
                fields={[
                  { name: "name", label: "Nama" },
                  { name: "description", label: "Keterangan", span: "full" },
                ]}
                rows={field.value}
                blank={{ name: "", description: "" }}
                onChange={field.onChange}
                disabled={busy}
              />
            )}
          />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Simpan Perubahan
        </Button>
      </div>
    </form>
  );
}
