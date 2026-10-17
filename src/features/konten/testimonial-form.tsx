import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { TestimonialRow } from "@/features/konten/api";
import { useCreateTestimonial, useUpdateTestimonial } from "@/features/konten/hooks";
import {
  TESTIMONIAL_DEFAULTS,
  testimonialSchema,
  toTestimonialFormValues,
  toTestimonialInput,
  type TestimonialFormValues,
} from "@/features/konten/schema";
import { fieldA11y } from "@/lib/form";

interface TestimonialFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null creates; a row edits. */
  testimonial: TestimonialRow | null;
  onSaved: () => void;
}

/**
 * Create/edit dialog for a testimoni (SPEC §5.14, beranda). Modelled as a
 * short highlight, not a quote — see the content limitation in AGENTS.md.
 */
export function TestimonialForm({
  open,
  onOpenChange,
  testimonial,
  onSaved,
}: TestimonialFormProps) {
  const createTestimonial = useCreateTestimonial();
  const updateTestimonial = useUpdateTestimonial();

  const form = useForm<TestimonialFormValues>({
    resolver: zodResolver(testimonialSchema),
    defaultValues: TESTIMONIAL_DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;
    form.reset(testimonial ? toTestimonialFormValues(testimonial) : TESTIMONIAL_DEFAULTS);
  }, [open, testimonial, form]);

  const onSubmit = async (values: TestimonialFormValues) => {
    try {
      const input = toTestimonialInput(values);
      if (testimonial) {
        await updateTestimonial.mutateAsync({ id: testimonial.id, input });
        toast.success("Testimoni diperbarui.");
      } else {
        await createTestimonial.mutateAsync(input);
        toast.success("Testimoni ditambahkan.");
      }
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      toast.error("Gagal menyimpan testimoni.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const errors = form.formState.errors;
  const busy = createTestimonial.isPending || updateTestimonial.isPending;
  const isPublished = form.watch("is_published");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{testimonial ? "Ubah Testimoni" : "Tambah Testimoni"}</DialogTitle>
          <DialogDescription>
            Testimoni tampil di beranda sebagai highlight singkat dari wali santri.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField
            label="Highlight"
            htmlFor="testimonial-highlight"
            error={errors.highlight?.message}
            hint="Satu kalimat singkat, maksimal 240 karakter."
            required
          >
            <Textarea
              {...fieldA11y("testimonial-highlight", undefined, errors.highlight?.message)}
              {...form.register("highlight")}
              rows={3}
              disabled={busy}
            />
          </FormField>

          <FormField label="Nama" htmlFor="testimonial-name" error={errors.name?.message} required>
            <Input
              {...fieldA11y("testimonial-name", undefined, errors.name?.message)}
              {...form.register("name")}
              disabled={busy}
              placeholder="Contoh: Ibu Aisyah"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Hubungan"
              htmlFor="testimonial-relation"
              error={errors.relation?.message}
              hint="Contoh: Wali Santri."
            >
              <Input
                {...fieldA11y("testimonial-relation", undefined, errors.relation?.message)}
                {...form.register("relation")}
                disabled={busy}
              />
            </FormField>

            <FormField
              label="Nama Anak"
              htmlFor="testimonial-child_name"
              error={errors.child_name?.message}
            >
              <Input
                {...fieldA11y("testimonial-child_name", undefined, errors.child_name?.message)}
                {...form.register("child_name")}
                disabled={busy}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Program"
              htmlFor="testimonial-program"
              error={errors.program?.message}
              hint="Contoh: MDA atau RA."
            >
              <Input
                {...fieldA11y("testimonial-program", undefined, errors.program?.message)}
                {...form.register("program")}
                disabled={busy}
              />
            </FormField>

            <FormField
              label="Urutan"
              htmlFor="testimonial-sort_order"
              error={errors.sort_order?.message}
            >
              <Input
                {...fieldA11y("testimonial-sort_order", undefined, errors.sort_order?.message)}
                {...form.register("sort_order")}
                inputMode="numeric"
                disabled={busy}
              />
            </FormField>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
            <div className="space-y-1">
              <Label htmlFor="testimonial-is_published">Tampilkan</Label>
              <p className="text-xs text-muted-foreground">
                Testimoni tersembunyi tidak tampil di beranda.
              </p>
            </div>
            <Switch
              id="testimonial-is_published"
              checked={isPublished}
              onCheckedChange={(value) => form.setValue("is_published", value)}
              disabled={busy}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Batal
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
