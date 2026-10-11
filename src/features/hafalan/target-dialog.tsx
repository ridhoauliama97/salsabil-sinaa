import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { fieldA11y } from "@/lib/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { HafalanTarget } from "@/features/hafalan/api";
import { useCreateTarget, useUpdateTarget } from "@/features/hafalan/hooks";
import {
  TARGET_FORM_DEFAULTS,
  targetSchema,
  toTargetInput,
  type TargetFormValues,
} from "@/features/hafalan/schema";

const NONE = "__none__";

interface TargetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: string;
  /** Existing target when editing; null when creating. */
  target: HafalanTarget | null;
  onSaved: () => void;
}

/**
 * Target hafalan per Santri (SPEC §5.6). A santri has at most one target row
 * at a time in the UI — editing replaces it — though the table allows more.
 */
export function TargetDialog({ open, onOpenChange, studentId, target, onSaved }: TargetDialogProps) {
  const createTarget = useCreateTarget();
  const updateTarget = useUpdateTarget();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<TargetFormValues>({
    resolver: zodResolver(targetSchema),
    defaultValues: TARGET_FORM_DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      target
        ? {
            target_juz: String(target.target_juz),
            target_ayat: target.target_ayat != null ? String(target.target_ayat) : undefined,
            start_date: target.start_date,
            due_date: target.due_date ?? "",
            notes: target.notes ?? "",
          }
        : TARGET_FORM_DEFAULTS,
    );
  }, [open, target, form]);

  const onSubmit = async (values: TargetFormValues) => {
    setSubmitting(true);
    try {
      const input = toTargetInput(values);
      if (target) {
        await updateTarget.mutateAsync({ id: target.id, input });
      } else {
        await createTarget.mutateAsync({ student_id: studentId, ...input });
      }
      toast.success(target ? "Target hafalan diperbarui." : "Target hafalan ditambahkan.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan target.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createTarget.isPending || updateTarget.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{target ? "Ubah Target Hafalan" : "Atur Target Hafalan"}</DialogTitle>
          <DialogDescription>
            Target diukur dalam juz (1–30). Progress dihitung dari setoran Lancar
            atau Cukup.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Target Juz"
              htmlFor="target_juz"
              error={errors.target_juz?.message}
              required
            >
              <Select
                value={form.watch("target_juz") || NONE}
                onValueChange={(value) =>
                  form.setValue("target_juz", value === NONE ? "1" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="target_juz">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 30 }, (_, index) => index + 1).map((juz) => (
                    <SelectItem key={juz} value={String(juz)}>
                      Juz {juz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField
              label="Target Ayat (opsional)"
              htmlFor="target_ayat"
              error={errors.target_ayat?.message}
            >
              <Input
                {...fieldA11y("target_ayat", undefined, errors.target_ayat?.message)}
                {...form.register("target_ayat")}
                disabled={busy}
                inputMode="numeric"
                placeholder="Semua ayat"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Tanggal Mulai"
              htmlFor="start_date"
              error={errors.start_date?.message}
            >
              <Input
                {...fieldA11y("start_date", undefined, errors.start_date?.message)}
                {...form.register("start_date")}
                disabled={busy}
                type="date"
              />
            </FormField>

            <FormField
              label="Tanggal Selesai"
              htmlFor="due_date"
              error={errors.due_date?.message}
              hint="Kosongkan jika tidak ada batas waktu."
            >
              <Input
                {...fieldA11y(
                  "due_date",
                  "Kosongkan jika tidak ada batas waktu.",
                  errors.due_date?.message,
                )}
                {...form.register("due_date")}
                disabled={busy}
                type="date"
              />
            </FormField>
          </div>

          <FormField label="Catatan" htmlFor="target-notes" error={errors.notes?.message}>
            <Textarea
              {...fieldA11y("target-notes", undefined, errors.notes?.message)}
              {...form.register("notes")}
              disabled={busy}
              rows={2}
              placeholder="Catatan target (opsional)"
            />
          </FormField>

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
