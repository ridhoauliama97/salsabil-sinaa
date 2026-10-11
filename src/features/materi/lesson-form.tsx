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
import type { LessonRow } from "@/features/materi/api";
import { useLessonFormOptions, useUpdateLesson } from "@/features/materi/hooks";
import {
  LESSON_FORM_DEFAULTS,
  LESSON_STATUS_LABELS,
  lessonSchema,
  toLessonFormValues,
  toLessonInput,
  type LessonFormValues,
} from "@/features/materi/schema";

const NONE = "__none__";

interface LessonFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing; the list row already carries every field needed. */
  lesson: LessonRow | null;
  onSaved: () => void;
}

/** Edit flow for one lesson record (SPEC §5.7). */
export function LessonForm({ open, onOpenChange, lesson, onSaved }: LessonFormProps) {
  const updateLesson = useUpdateLesson();
  const { data: options } = useLessonFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<LessonFormValues>({
    resolver: zodResolver(lessonSchema),
    defaultValues: LESSON_FORM_DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      lesson
        ? toLessonFormValues({
            student_id: lesson.student_id,
            lesson_title: lesson.lesson_title,
            iqra_level: lesson.iqra_level,
            jilid_level: lesson.jilid_level,
            lesson_date: lesson.lesson_date,
            teacher_id: lesson.teacher_id,
            status: lesson.status,
            notes: lesson.notes,
          })
        : LESSON_FORM_DEFAULTS,
    );
  }, [open, lesson, form]);

  const onSubmit = async (values: LessonFormValues) => {
    if (!lesson) return;
    setSubmitting(true);
    try {
      await updateLesson.mutateAsync({ id: lesson.id, input: toLessonInput(values) });
      toast.success("Catatan pelajaran diperbarui.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan perubahan.", {
        description: error instanceof Error ? error.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || updateLesson.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Ubah Catatan Pelajaran</DialogTitle>
          <DialogDescription>
            Perubahan langsung tersimpan dan tercatat di log aktivitas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField
            label="Santri"
            htmlFor="edit-lesson_student_id"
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
              <SelectTrigger id="edit-lesson_student_id">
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
            htmlFor="edit-lesson_title"
            error={errors.lesson_title?.message}
            required
          >
            <Input
              {...fieldA11y("edit-lesson_title", undefined, errors.lesson_title?.message)}
              {...form.register("lesson_title")}
              disabled={busy}
              placeholder="Iqra jilid 3: makhraj"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Level Iqra (opsional)"
              htmlFor="edit-iqra_level"
              error={errors.iqra_level?.message}
              hint="Contoh: Iqra 3"
            >
              <Input
                {...fieldA11y("edit-iqra_level", "Contoh: Iqra 3", errors.iqra_level?.message)}
                {...form.register("iqra_level")}
                disabled={busy}
                placeholder="Iqra 3"
              />
            </FormField>

            <FormField
              label="Jilid (opsional)"
              htmlFor="edit-jilid_level"
              error={errors.jilid_level?.message}
              hint="1–6"
            >
              <Input
                {...fieldA11y("edit-jilid_level", "1–6", errors.jilid_level?.message)}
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
              htmlFor="edit-lesson_status"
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
                <SelectTrigger id="edit-lesson_status">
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
              htmlFor="edit-lesson_date"
              error={errors.lesson_date?.message}
              required
            >
              <Input
                {...fieldA11y("edit-lesson_date", undefined, errors.lesson_date?.message)}
                {...form.register("lesson_date")}
                disabled={busy}
                type="date"
              />
            </FormField>
          </div>

          <FormField
            label="Guru"
            htmlFor="edit-lesson_teacher"
            error={errors.teacher_id?.message}
          >
            <Select
              value={form.watch("teacher_id") || NONE}
              onValueChange={(value) =>
                form.setValue("teacher_id", value === NONE ? "" : value, { shouldDirty: true })
              }
              disabled={busy}
            >
              <SelectTrigger id="edit-lesson_teacher">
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

          <FormField label="Catatan" htmlFor="edit-lesson_notes" error={errors.notes?.message}>
            <Textarea
              {...fieldA11y("edit-lesson_notes", undefined, errors.notes?.message)}
              {...form.register("notes")}
              disabled={busy}
              rows={2}
              placeholder="Catatan pelajaran (opsional)"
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
              Simpan Perubahan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
