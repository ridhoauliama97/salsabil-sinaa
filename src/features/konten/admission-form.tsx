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
import { useAdmissionContent, useSaveAdmissionContent } from "@/features/konten/hooks";
import { ListTextarea } from "@/features/konten/list-textarea";
import { ObjectRows } from "@/features/konten/object-rows";
import {
  ADMISSION_CONTENT_DEFAULTS,
  admissionContentSchema,
  toAdmissionContentFormValues,
  toAdmissionContentInput,
  type AdmissionContentFormValues,
} from "@/features/konten/schema";
import { fieldA11y } from "@/lib/form";

/** The satu-baris editor behind the PPDB tab (admission_content). */
export function AdmissionForm() {
  const query = useAdmissionContent();
  const save = useSaveAdmissionContent();

  const form = useForm<AdmissionContentFormValues>({
    resolver: zodResolver(admissionContentSchema),
    defaultValues: ADMISSION_CONTENT_DEFAULTS,
  });

  useEffect(() => {
    if (!query.isSuccess) return;
    if (form.formState.isDirty) return;
    form.reset(toAdmissionContentFormValues(query.data));
  }, [query.isSuccess, query.data, form]);

  const onSubmit = async (values: AdmissionContentFormValues) => {
    try {
      await save.mutateAsync(toAdmissionContentInput(values));
      toast.success("Konten PPDB disimpan.");
      form.reset(values);
    } catch (cause) {
      toast.error("Gagal menyimpan konten PPDB.", {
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
        Gagal memuat konten PPDB. Muat ulang halaman untuk mencoba lagi.
      </p>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Pembukaan</CardTitle>
          <CardDescription>Informasi gelombang PPDB yang sedang berjalan.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Tahun Ajaran"
              htmlFor="ppdb-academic_year"
              error={errors.academic_year?.message}
              hint="Contoh: 2026/2027."
            >
              <Input
                {...fieldA11y("ppdb-academic_year", undefined, errors.academic_year?.message)}
                {...form.register("academic_year")}
                disabled={busy}
              />
            </FormField>

            <FormField
              label="Dibuka Sampai"
              htmlFor="ppdb-open_until"
              error={errors.open_until?.message}
            >
              <Input
                {...fieldA11y("ppdb-open_until", undefined, errors.open_until?.message)}
                type="date"
                {...form.register("open_until")}
                disabled={busy}
              />
            </FormField>
          </div>

          <FormField
            label="Pembuka"
            htmlFor="ppdb-intro"
            error={errors.intro?.message}
            hint="Kalimat pembuka di halaman PPDB."
          >
            <Textarea
              {...fieldA11y("ppdb-intro", undefined, errors.intro?.message)}
              {...form.register("intro")}
              rows={3}
              disabled={busy}
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Syarat & Berkas</CardTitle>
          <CardDescription>Yang perlu disiapkan calon santri.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Controller
            control={form.control}
            name="requirements"
            render={({ field }) => (
              <ListTextarea
                id="ppdb-requirements"
                label="Syarat Pendaftaran"
                hint="Satu baris untuk satu syarat."
                rows={4}
                value={field.value}
                onChange={field.onChange}
                disabled={busy}
              />
            )}
          />

          <Controller
            control={form.control}
            name="documents"
            render={({ field }) => (
              <ListTextarea
                id="ppdb-documents"
                label="Berkas yang Diserahkan"
                hint="Satu baris untuk satu berkas."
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
          <CardTitle>Alur Pendaftaran</CardTitle>
          <CardDescription>Langkah yang dilalui pendaftar, bernomor otomatis.</CardDescription>
        </CardHeader>
        <CardContent>
          <Controller
            control={form.control}
            name="flow"
            render={({ field }) => (
              <ObjectRows
                id="ppdb-flow"
                label="Daftar Langkah"
                fields={[
                  { name: "title", label: "Judul Langkah" },
                  { name: "description", label: "Keterangan", span: "full" },
                ]}
                rows={field.value}
                blank={{ title: "", description: "" }}
                onChange={field.onChange}
                disabled={busy}
                addLabel="Tambah langkah"
              />
            )}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pertanyaan Umum</CardTitle>
          <CardDescription>Pertanyaan yang sering ditanyakan wali santri.</CardDescription>
        </CardHeader>
        <CardContent>
          <Controller
            control={form.control}
            name="faq"
            render={({ field }) => (
              <ObjectRows
                id="ppdb-faq"
                label="Daftar FAQ"
                hint="Baris yang pertanyaannya kosong diabaikan saat menyimpan."
                fields={[
                  { name: "question", label: "Pertanyaan", span: "full" },
                  { name: "answer", label: "Jawaban", span: "full" },
                ]}
                rows={field.value}
                blank={{ question: "", answer: "" }}
                onChange={field.onChange}
                disabled={busy}
                addLabel="Tambah pertanyaan"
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
