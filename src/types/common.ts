/**
 * Domain vocabulary shared across modules (SPEC: single source of truth so
 * Indonesian labels and status values never drift between screens).
 *
 * These unions mirror the enum values planned for the Supabase schema (§6);
 * update them together with the migration.
 */

export type Role = "admin" | "ustadz" | "wali_santri";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  ustadz: "Ustadz/Ustadzah",
  wali_santri: "Wali Santri",
};

/** The three teaching units of the school. */
export type UnitCode = "RA" | "TPA" | "MDA";

export const UNIT_LABELS: Record<UnitCode, string> = {
  RA: "RA (Raudhatul Athfal)",
  TPA: "TPA (Taman Pendidikan Al-Qur'an)",
  MDA: "MDA (Madrasah Diniyah Awaliyah)",
};

export const UNIT_SHORT_LABELS: Record<UnitCode, string> = {
  RA: "RA",
  TPA: "TPA",
  MDA: "MDA",
};

export type StudentStatus = "aktif" | "lulus" | "nonaktif";

export const STUDENT_STATUS_LABELS: Record<StudentStatus, string> = {
  aktif: "Aktif",
  lulus: "Lulus",
  nonaktif: "Nonaktif",
};

export type AttendanceStatus = "hadir" | "izin" | "sakit" | "alpha";

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  hadir: "Hadir",
  izin: "Izin",
  sakit: "Sakit",
  alpha: "Alpha",
};

export type MemorizationType = "ziyadah" | "murojaah" | "tilawah";

export const MEMORIZATION_TYPE_LABELS: Record<MemorizationType, string> = {
  ziyadah: "Ziyadah",
  murojaah: "Murojaah",
  tilawah: "Tilawah",
};

export type MemorizationQuality = "lancar" | "cukup" | "perlu_diulang";

export const MEMORIZATION_QUALITY_LABELS: Record<MemorizationQuality, string> = {
  lancar: "Lancar",
  cukup: "Cukup",
  perlu_diulang: "Perlu Diulang",
};

export type AdmissionStatus = "baru" | "diproses" | "diterima" | "ditolak";

export const ADMISSION_STATUS_LABELS: Record<AdmissionStatus, string> = {
  baru: "Baru",
  diproses: "Diproses",
  diterima: "Diterima",
  ditolak: "Ditolak",
};

export type PaymentStatus = "lunas" | "belum" | "sebagian";

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  lunas: "Lunas",
  belum: "Belum Lunas",
  sebagian: "Sebagian",
};

export type ActivityCategory = "tahfiz" | "ibadah" | "pembelajaran" | "event";

export const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  tahfiz: "Tahfiz",
  ibadah: "Ibadah",
  pembelajaran: "Pembelajaran",
  event: "Event / Lomba",
};
