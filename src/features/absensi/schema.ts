import { z } from "zod";

/**
 * Validation for the attendance sheet (SPEC §5.9).
 *
 * The sheet is a per-subject status map rather than a single record, so the
 * schema validates the shared fields (date, kind, context) and the status
 * union; each row's status is one of the four enum values.
 */
export const attendanceSheetSchema = z.object({
  date: z.string().min(1, "Tanggal absensi wajib diisi."),
  kind: z.enum(["santri", "ustadz"]),
  classId: z.string().optional(),
  halaqahId: z.string().optional(),
});

export type AttendanceSheetValues = z.infer<typeof attendanceSheetSchema>;

export const ATTENDANCE_SHEET_DEFAULTS: AttendanceSheetValues = {
  date: new Date().toISOString().slice(0, 10),
  kind: "santri",
  classId: "",
  halaqahId: "",
};

/** One sheet row: the subject's status for the day. */
export const attendanceEntrySchema = z.object({
  subjectId: z.string().min(1),
  status: z.enum(["hadir", "izin", "sakit", "alpha"]),
  notes: z.string().trim().max(200, "Catatan maksimal 200 karakter.").optional(),
});

export type AttendanceEntryValues = z.infer<typeof attendanceEntrySchema>;

export const ATTENDANCE_ENTRY_DEFAULTS: AttendanceEntryValues = {
  subjectId: "",
  status: "hadir",
  notes: "",
};
