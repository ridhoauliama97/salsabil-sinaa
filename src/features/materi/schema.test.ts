import { describe, expect, it } from "vitest";

import {
  LESSON_FORM_DEFAULTS,
  lessonSchema,
  toLessonFormValues,
  toLessonInput,
} from "@/features/materi/schema";

const validLesson = {
  student_id: "student-uuid-1",
  lesson_title: "Iqra jilid 3: makhraj",
  iqra_level: "Iqra 3",
  jilid_level: "3",
  lesson_date: "2026-10-11",
  teacher_id: "teacher-uuid-1",
  status: "selesai" as const,
  notes: "",
};

describe("lessonSchema", () => {
  it("accepts a minimal valid entry", () => {
    const result = lessonSchema.safeParse(validLesson);
    expect(result.success).toBe(true);
  });

  it("rejects an unknown Santri", () => {
    const result = lessonSchema.safeParse({ ...validLesson, student_id: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a blank title", () => {
    const result = lessonSchema.safeParse({ ...validLesson, lesson_title: "   " });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("wajib diisi");
  });

  it("requires at least one level (Iqra or Jilid)", () => {
    const result = lessonSchema.safeParse({
      ...validLesson,
      iqra_level: "",
      jilid_level: undefined,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("posisi Santri tercatat");
  });

  it("accepts jilid-only entries", () => {
    const result = lessonSchema.safeParse({ ...validLesson, iqra_level: "" });
    expect(result.success).toBe(true);
  });

  it("rejects a jilid outside 1–6", () => {
    const result = lessonSchema.safeParse({ ...validLesson, jilid_level: "7" });
    expect(result.success).toBe(false);
  });

  it("rejects a non-numeric jilid", () => {
    const result = lessonSchema.safeParse({ ...validLesson, jilid_level: "tiga" });
    expect(result.success).toBe(false);
  });

  it("rejects a blank lesson date", () => {
    const result = lessonSchema.safeParse({ ...validLesson, lesson_date: "" });
    expect(result.success).toBe(false);
  });
});

describe("toLessonInput", () => {
  it("converts blank optional strings to null", () => {
    const input = toLessonInput({
      student_id: "student-uuid-1",
      lesson_title: "Bab thaharah",
      iqra_level: "",
      jilid_level: undefined,
      lesson_date: "2026-10-11",
      teacher_id: "",
      status: "selesai" as const,
      notes: "",
    });

    expect(input.iqra_level).toBeNull();
    expect(input.jilid_level).toBeNull();
    expect(input.teacher_id).toBeNull();
    expect(input.notes).toBeNull();
  });

  it("converts a jilid string to a number", () => {
    const input = toLessonInput(validLesson);
    expect(input.jilid_level).toBe(3);
    expect(input.iqra_level).toBe("Iqra 3");
  });

  it("trims notes", () => {
    const input = toLessonInput({ ...validLesson, notes: "  Lancar  " });
    expect(input.notes).toBe("Lancar");
  });
});

describe("toLessonFormValues", () => {
  it("round-trips through toLessonInput", () => {
    const values = toLessonFormValues(toLessonInput(validLesson));

    expect(values.student_id).toBe(validLesson.student_id);
    expect(values.lesson_title).toBe(validLesson.lesson_title);
    expect(values.jilid_level).toBe(validLesson.jilid_level);
  });

  it("maps null optionals back to empty strings", () => {
    const values = toLessonFormValues({
      student_id: "student-uuid-1",
      lesson_title: "Bab thaharah",
      iqra_level: null,
      jilid_level: null,
      lesson_date: "2026-10-11",
      teacher_id: null,
      status: "belum" as const,
      notes: null,
    });

    expect(values.iqra_level).toBe("");
    expect(values.jilid_level).toBeUndefined();
    expect(values.teacher_id).toBe("");
    expect(values.notes).toBe("");
  });

  it("starts from usable defaults", () => {
    expect(LESSON_FORM_DEFAULTS.status).toBe("selesai");
    expect(LESSON_FORM_DEFAULTS.lesson_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
