import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { fieldA11y } from "@/lib/form";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateHalaqah, useHalaqahFormOptions } from "@/features/halaqah/hooks";
import {
  HALAQAH_FORM_DEFAULTS,
  halaqahSchema,
  toHalaqahInput,
  type HalaqahFormValues,
} from "@/features/halaqah/schema";

const NONE = "__none__";

interface CreateHalaqahDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/**
 * Create flow, kept separate from `HalaqahForm` by module convention (matches
 * the Santri, Ustadz and Kelas splits). Validation is the same `halaqahSchema`.
 */
export function CreateHalaqahDialog({ open, onOpenChange, onSaved }: CreateHalaqahDialogProps) {
  const createHalaqah = useCreateHalaqah();
  const { data: options } = useHalaqahFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<HalaqahFormValues>({
    resolver: zodResolver(halaqahSchema),
    defaultValues: HALAQAH_FORM_DEFAULTS,
  });

  useEffect(() => {
    if (open) form.reset(HALAQAH_FORM_DEFAULTS);
  }, [open, form]);

  const onSubmit = async (values: HalaqahFormValues) => {
    setSubmitting(true);
    try {
      await createHalaqah.mutateAsync(toHalaqahInput(values));
      toast.success("Halaqah baru ditambahkan.", {
        description: values.name,
      });
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan data halaqah.", {
        description: error instanceof Error ? error.message : "Nama halaqah mungkin sudah dipakai.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createHalaqah.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Tambah Halaqah</DialogTitle>
          <DialogDescription>
            Nama halaqah harus unik. Santri dapat ditambahkan setelah disimpan.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField label="Nama Halaqah" htmlFor="new-name" error={errors.name?.message} required>
            <Input
              {...fieldA11y("new-name", undefined, errors.name?.message)}
              {...form.register("name")}
              disabled={busy}
              placeholder="Halaqah Al-Fath"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Musyrif" htmlFor="new-musyrif_id" error={errors.musyrif_id?.message}>
              <Select
                value={form.watch("musyrif_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("musyrif_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="new-musyrif_id">
                  <SelectValue placeholder="Pilih musyrif" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa musyrif</SelectItem>
                  {(options?.teachers ?? []).map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Unit" htmlFor="new-unit_id" error={errors.unit_id?.message}>
              <Select
                value={form.watch("unit_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("unit_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="new-unit_id">
                  <SelectValue placeholder="Pilih unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa unit</SelectItem>
                  {(options?.units ?? []).map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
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
