import { useEffect, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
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
import type { ProgramRow } from "@/features/konten/api";
import { useCreateProgram, useUpdateProgram } from "@/features/konten/hooks";
import { ListTextarea } from "@/features/konten/list-textarea";
import {
  PROGRAM_DEFAULTS,
  programSchema,
  toProgramFormValues,
  toProgramInput,
  type ProgramFormValues,
} from "@/features/konten/schema";
import { fieldA11y } from "@/lib/form";
import { slugify } from "@/lib/slug";

interface ProgramFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null creates; a row edits. */
  program: ProgramRow | null;
  onSaved: () => void;
}

/** Create/edit dialog for one program (SPEC §5.14, tab Program). */
export function ProgramForm({ open, onOpenChange, program, onSaved }: ProgramFormProps) {
  const createProgram = useCreateProgram();
  const updateProgram = useUpdateProgram();
  const slugEdited = useRef(false);

  const form = useForm<ProgramFormValues>({
    resolver: zodResolver(programSchema),
    defaultValues: PROGRAM_DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;
    slugEdited.current = Boolean(program);
    form.reset(program ? toProgramFormValues(program) : PROGRAM_DEFAULTS);
  }, [open, program, form]);

  const onSubmit = async (values: ProgramFormValues) => {
    try {
      const input = toProgramInput(values);
      if (program) {
        await updateProgram.mutateAsync({ id: program.id, input });
        toast.success("Program diperbarui.");
      } else {
        await createProgram.mutateAsync(input);
        toast.success("Program ditambahkan.");
      }
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      toast.error("Gagal menyimpan program.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const errors = form.formState.errors;
  const busy = createProgram.isPending || updateProgram.isPending;
  const isActive = form.watch("is_active");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{program ? "Ubah Program" : "Tambah Program"}</DialogTitle>
          <DialogDescription>
            Program tampil di halaman publik Program sebagai kartu unit RA, TPA, atau MDA.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nama" htmlFor="program-name" error={errors.name?.message} required>
              <Input
                {...fieldA11y("program-name", undefined, errors.name?.message)}
                {...form.register("name", {
                  onChange: (event) => {
                    if (!slugEdited.current) {
                      form.setValue("slug", slugify(event.target.value as string));
                    }
                  },
                })}
                disabled={busy}
                placeholder="Contoh: Madrasah Diniyah Awaliyah"
              />
            </FormField>

            <FormField
              label="Kode"
              htmlFor="program-code"
              error={errors.code?.message}
              hint="Singkatan unit, contoh: MDA."
              required
            >
              <Input
                {...fieldA11y("program-code", undefined, errors.code?.message)}
                {...form.register("code")}
                disabled={busy}
              />
            </FormField>
          </div>

          <FormField
            label="Slug"
            htmlFor="program-slug"
            error={errors.slug?.message}
            hint="Dipakai pada tautan halaman. Huruf kecil, angka, dan tanda hubung."
            required
          >
            <Input
              {...fieldA11y("program-slug", undefined, errors.slug?.message)}
              {...form.register("slug", {
                onChange: () => {
                  slugEdited.current = true;
                },
              })}
              disabled={busy}
            />
          </FormField>

          <FormField
            label="Ringkasan"
            htmlFor="program-summary"
            error={errors.summary?.message}
            hint="Satu kalimat yang tampil di kartu program."
          >
            <Textarea
              {...fieldA11y("program-summary", undefined, errors.summary?.message)}
              {...form.register("summary")}
              rows={2}
              disabled={busy}
            />
          </FormField>

          <FormField
            label="Deskripsi"
            htmlFor="program-description"
            error={errors.description?.message}
          >
            <Textarea
              {...fieldA11y("program-description", undefined, errors.description?.message)}
              {...form.register("description")}
              rows={4}
              disabled={busy}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Rentang Usia"
              htmlFor="program-age_range"
              error={errors.age_range?.message}
              hint="Contoh: 6–12 tahun."
            >
              <Input
                {...fieldA11y("program-age_range", undefined, errors.age_range?.message)}
                {...form.register("age_range")}
                disabled={busy}
              />
            </FormField>

            <FormField label="Jadwal" htmlFor="program-schedule" error={errors.schedule?.message}>
              <Input
                {...fieldA11y("program-schedule", undefined, errors.schedule?.message)}
                {...form.register("schedule")}
                disabled={busy}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Target Hafalan"
              htmlFor="program-target_hafalan"
              error={errors.target_hafalan?.message}
              hint="Contoh: 2 juz per tahun."
            >
              <Input
                {...fieldA11y("program-target_hafalan", undefined, errors.target_hafalan?.message)}
                {...form.register("target_hafalan")}
                disabled={busy}
              />
            </FormField>

            <FormField label="Metode" htmlFor="program-method" error={errors.method?.message}>
              <Input
                {...fieldA11y("program-method", undefined, errors.method?.message)}
                {...form.register("method")}
                disabled={busy}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Biaya (Rp)"
              htmlFor="program-tuition"
              error={errors.tuition?.message}
              hint="Isi 0 bila biaya dibicarakan langsung."
              required
            >
              <Input
                {...fieldA11y("program-tuition", undefined, errors.tuition?.message)}
                {...form.register("tuition")}
                inputMode="numeric"
                disabled={busy}
              />
            </FormField>

            <FormField
              label="Catatan Biaya"
              htmlFor="program-tuition_note"
              error={errors.tuition_note?.message}
            >
              <Input
                {...fieldA11y("program-tuition_note", undefined, errors.tuition_note?.message)}
                {...form.register("tuition_note")}
                disabled={busy}
              />
            </FormField>
          </div>

          <Controller
            control={form.control}
            name="highlights"
            render={({ field }) => (
              <ListTextarea
                id="program-highlights"
                label="Poin Unggulan"
                hint="Satu baris untuk satu poin."
                rows={3}
                value={field.value}
                onChange={field.onChange}
                disabled={busy}
              />
            )}
          />

          <Controller
            control={form.control}
            name="features"
            render={({ field }) => (
              <ListTextarea
                id="program-features"
                label="Fitur"
                hint="Satu baris untuk satu fitur."
                rows={3}
                value={field.value}
                onChange={field.onChange}
                disabled={busy}
              />
            )}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Urutan"
              htmlFor="program-sort_order"
              error={errors.sort_order?.message}
              hint="Angka kecil tampil lebih dahulu."
            >
              <Input
                {...fieldA11y("program-sort_order", undefined, errors.sort_order?.message)}
                {...form.register("sort_order")}
                inputMode="numeric"
                disabled={busy}
              />
            </FormField>

            <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
              <div className="space-y-1">
                <Label htmlFor="program-is_active">Aktif</Label>
                <p className="text-xs text-muted-foreground">Program nonaktif disembunyikan.</p>
              </div>
              <Switch
                id="program-is_active"
                checked={isActive}
                onCheckedChange={(value) => form.setValue("is_active", value)}
                disabled={busy}
              />
            </div>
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
