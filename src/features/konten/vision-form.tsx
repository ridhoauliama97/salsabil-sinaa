import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ListTextarea } from "@/features/konten/list-textarea";
import { ObjectRows } from "@/features/konten/object-rows";
import { useSaveVisionContent, useVisionContent } from "@/features/konten/hooks";
import {
  VISION_DEFAULTS,
  toVisionFormValues,
  toVisionInput,
  visionSchema,
  type VisionFormValues,
} from "@/features/konten/schema";
import { fieldA11y } from "@/lib/form";

/** The satu-baris editor behind the Visi & Misi tab (vision_content). */
export function VisionForm() {
  const query = useVisionContent();
  const save = useSaveVisionContent();

  const form = useForm<VisionFormValues>({
    resolver: zodResolver(visionSchema),
    defaultValues: VISION_DEFAULTS,
  });

  useEffect(() => {
    if (!query.isSuccess) return;
    if (form.formState.isDirty) return;
    form.reset(toVisionFormValues(query.data));
  }, [query.isSuccess, query.data, form]);

  const onSubmit = async (values: VisionFormValues) => {
    try {
      await save.mutateAsync(toVisionInput(values));
      toast.success("Visi & Misi disimpan.");
      form.reset(values);
    } catch (cause) {
      toast.error("Gagal menyimpan Visi & Misi.", {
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
        Gagal memuat konten Visi & Misi. Muat ulang halaman untuk mencoba lagi.
      </p>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Visi</CardTitle>
          <CardDescription>Cita-cita besar sekolah dalam satu kalimat.</CardDescription>
        </CardHeader>
        <CardContent>
          <FormField label="Visi" htmlFor="vision-vision" error={errors.vision?.message}>
            <Textarea
              {...fieldA11y("vision-vision", undefined, errors.vision?.message)}
              {...form.register("vision")}
              rows={3}
              disabled={busy}
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Misi</CardTitle>
          <CardDescription>Langkah nyata yang menopang visi.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Controller
            control={form.control}
            name="mission"
            render={({ field }) => (
              <ListTextarea
                id="vision-mission"
                label="Butir Misi"
                hint="Satu baris untuk satu butir."
                rows={4}
                value={field.value}
                onChange={field.onChange}
                disabled={busy}
              />
            )}
          />

          <Controller
            control={form.control}
            name="objectives"
            render={({ field }) => (
              <ListTextarea
                id="vision-objectives"
                label="Tujuan"
                hint="Satu baris untuk satu tujuan."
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
          <CardTitle>Nilai-Nilai</CardTitle>
          <CardDescription>Nilai yang dipegang dalam keseharian sekolah.</CardDescription>
        </CardHeader>
        <CardContent>
          <Controller
            control={form.control}
            name="values"
            render={({ field }) => (
              <ObjectRows
                id="vision-values"
                label="Daftar Nilai"
                fields={[
                  { name: "title", label: "Nama Nilai" },
                  { name: "description", label: "Keterangan", span: "full" },
                ]}
                rows={field.value}
                blank={{ title: "", description: "" }}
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
