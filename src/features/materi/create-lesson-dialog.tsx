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
import { useCreateLesson, useLessonFormOptions } from "@/features/materi/hooks";
import {
  LESSON_FORM_DEFAULTS,
  LESSON_STATUS_LABELS,
  lessonSchema,
  toLessonInput,
  type LessonFormValues,
} from "@/features/materi/schema";

/** Sentinel for "no selection" in a shadcn Select, which cannot hold "". */
const NONE = "__none__";

interface CreateLessonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/**
 * Fast lesson entry (SPEC §5.7, follows the setoran fast path of SPEC §8).
 *
 * "Simpan & Tambah Lagi" keeps the shared lesson fields — judul, level, guru,
 * tanggal, status — and resets only the Santri, so one row of the class can be
 * recorded without reopening the dialog.
 */
export function CreateLessonDialog({ open, onOpenChange, onSaved }: CreateLessonDialogProps) {
  const createLesson = useCreateLesson();
  const { data: options } = useLessonFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<LessonFormValues>({
    resolver: zodResolver(lessonSchema),
    defaultValues: LESSON_FORM_DEFAULTS,
  });

  const onSubmit = async (values: LessonFormValues, continueEntry: boolean) => {
    setSubmitting(true);
    try {
      await createLesson.mutateAsync(toLessonInput(values));
      toast.success("Catatan pelajaran tersimpan.");
      if (continueEntry) {
        // Fast path: keep the lesson-level fields, reset the per-student ones.
        form.reset({
          ...LESSON_FORM_DEFAULTS,
          lesson_title: values.lesson_title,
          iqra_level: values.iqra_level,
          jilid_level: values.jilid_level,
          lesson_date: values.lesson_date,
          teacher_id: values.teacher_id,
          status: values.status,
        });
      } else {
        onOpenChange(false);
      }
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan catatan pelajaran.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (open) form.reset(LESSON_FORM_DEFAULTS);
  }, [open, form]);

  const errors = form.formState.errors;
  const busy = submitting || createLesson.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Catat Pelajaran MDA/TPA</DialogTitle>
          <DialogDescription>
            Catat progres pelajaran per Santri: level Iqra/Jilid dan statusnya.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((values) => onSubmit(values, false))}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Santri"
            htmlFor="new-lesson_student_id"
            error={errors.student_id?.message}
            required
          >
            <Select
              value={form.watch("student_id") || NONE}
              onValueChange={(value) =>
                form.setValue("student_id", value === NONE ? "" : value, { shouldDirty: true })
              }
              disabled={busy}
            >
              <SelectTrigger id="new-lesson_student_id">
                <SelectValue placeholder="Pilih Santri" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Pilih Santri</SelectItem>
                {(options?.students ?? []).map((student) => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.full_name}
                    {student.className ? ` — ${student.className}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField
            label="Judul Pelajaran"
            htmlFor="new-lesson_title"
            error={errors.lesson_title?.message}
            required
          >
            <Input
              {...fieldA11y("new-lesson_title", undefined, errors.lesson_title?.message)}
              {...form.register("lesson_title")}
              disabled={busy}
              placeholder="Iqra jilid 3: makhraj"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Level Iqra (opsional)"
              htmlFor="new-iqra_level"
              error={errors.iqra_level?.message}
              hint="Contoh: Iqra 3"
            >
              <Input
                {...fieldA11y(
                  "new-iqra_level",
                  "Contoh: Iqra 3",
                  errors.iqra_level?.message,
                )}
                {...form.register("iqra_level")}
                disabled={busy}
                placeholder="Iqra 3"
              />
            </FormField>

            <FormField
              label="Jilid (opsional)"
              htmlFor="new-jilid_level"
              error={errors.jilid_level?.message}
              hint="1–6"
            >
              <Input
                {...fieldA11y("new-jilid_level", "1–6", errors.jilid_level?.message)}
                {...form.register("jilid_level")}
                disabled={busy}
                inputMode="numeric"
                placeholder="3"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Status"
              htmlFor="new-lesson_status"
              error={errors.status?.message}
              required
            >
              <Select
                value={form.watch("status")}
                onValueChange={(value) =>
                  form.setValue("status", value as LessonFormValues["status"], {
                    shouldDirty: true,
                  })
                }
                disabled={busy}
              >
                <SelectTrigger id="new-lesson_status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    Object.entries(LESSON_STATUS_LABELS) as [LessonFormValues["status"], string][]
                  ).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField
              label="Tanggal Pelajaran"
              htmlFor="new-lesson_date"
              error={errors.lesson_date?.message}
              required
            >
              <Input
                {...fieldA11y("new-lesson_date", undefined, errors.lesson_date?.message)}
                {...form.register("lesson_date")}
                disabled={busy}
                type="date"
              />
            </FormField>
          </div>

          <FormField
            label="Guru"
            htmlFor="new-lesson_teacher"
            error={errors.teacher_id?.message}
          >
            <Select
              value={form.watch("teacher_id") || NONE}
              onValueChange={(value) =>
                form.setValue("teacher_id", value === NONE ? "" : value, { shouldDirty: true })
              }
              disabled={busy}
            >
              <SelectTrigger id="new-lesson_teacher">
                <SelectValue placeholder="Pilih guru (opsional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Tanpa guru</SelectItem>
                {(options?.teachers ?? []).map((teacher) => (
                  <SelectItem key={teacher.id} value={teacher.id}>
                    {teacher.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Catatan" htmlFor="new-lesson_notes" error={errors.notes?.message}>
            <Textarea
              {...fieldA11y("new-lesson_notes", undefined, errors.notes?.message)}
              {...form.register("notes")}
              disabled={busy}
              rows={2}
              placeholder="Catatan pelajaran (opsional)"
            />
          </FormField>

          <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Batal
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={form.handleSubmit((values) => onSubmit(values, true))}
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Simpan & Tambah Lagi
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Simpan
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
