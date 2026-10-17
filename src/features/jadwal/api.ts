import { supabase } from "@/lib/supabase";

/**
 * Data access for the Jadwal module (SPEC §5.8).
 *
 * The weekly grid is not paginated: a school timetable is bounded (a handful
 * of rows per day), and the grid needs the whole filtered set at once to lay
 * out columns. Conflict detection lives in the database trigger (0006), so a
 * double-booked insert surfaces as an error the form surfaces to the user.
 */

export interface ScheduleRow {
  id: string;
  title: string;
  unit_id: string | null;
  class_id: string | null;
  halaqah_id: string | null;
  teacher_id: string | null;
  /** 0 = Sunday .. 6 = Saturday, matching JS `getDay()`. */
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string | null;
  academic_year_id: string | null;
  unit: { id: string; code: string; name: string } | null;
  class: { id: string; name: string } | null;
  halaqah: { id: string; name: string } | null;
  teacher: { id: string; full_name: string } | null;
  academicYear: { id: string; name: string } | null;
}

export interface ScheduleFilters {
  dayOfWeek?: number;
  unitId?: string;
  classId?: string;
  halaqahId?: string;
  teacherId?: string;
  academicYearId?: string;
}

const SELECT = `
  id, title, unit_id, class_id, halaqah_id, teacher_id, day_of_week, start_time,
  end_time, room, academic_year_id,
  units ( id, code, name ),
  classes ( id, name ),
  halaqah ( id, name ),
  teachers ( id, full_name ),
  academic_years ( id, name )
`;

/** PostgREST wraps every embedded relation in an array, possibly nested. */
type Relation<T> = T | T[] | null | undefined;

function one<T>(value: Relation<T>): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/** A row as the untyped Supabase client hands it over: every column is `any`. */
type RawRow = Record<string, unknown>;

function toScheduleRow(row: RawRow): ScheduleRow {
  const unit = one<{ id: string; code: string; name: string }>(row.units as never);
  const kelas = one<{ id: string; name: string }>(row.classes as never);
  const halaqah = one<{ id: string; name: string }>(row.halaqah as never);
  const teacher = one<{ id: string; full_name: string }>(row.teachers as never);
  const academicYear = one<{ id: string; name: string }>(row.academic_years as never);

  return {
    id: row.id as string,
    title: row.title as string,
    unit_id: (row.unit_id ?? null) as string | null,
    class_id: (row.class_id ?? null) as string | null,
    halaqah_id: (row.halaqah_id ?? null) as string | null,
    teacher_id: (row.teacher_id ?? null) as string | null,
    day_of_week: row.day_of_week as number,
    start_time: row.start_time as string,
    end_time: row.end_time as string,
    room: (row.room ?? null) as string | null,
    academic_year_id: (row.academic_year_id ?? null) as string | null,
    unit,
    class: kelas,
    halaqah,
    teacher,
    academicYear,
  };
}

/** Every timetable row matching the filters, ordered for the grid. */
export async function listSchedules(filters: ScheduleFilters = {}): Promise<ScheduleRow[]> {
  let query = supabase
    .from("schedules")
    .select(SELECT)
    .order("day_of_week", { ascending: true })
    .order("start_time", { ascending: true });

  if (filters.dayOfWeek !== undefined) {
    query = query.eq("day_of_week", filters.dayOfWeek);
  }
  if (filters.unitId) {
    query = query.eq("unit_id", filters.unitId);
  }
  if (filters.classId) {
    query = query.eq("class_id", filters.classId);
  }
  if (filters.halaqahId) {
    query = query.eq("halaqah_id", filters.halaqahId);
  }
  if (filters.teacherId) {
    query = query.eq("teacher_id", filters.teacherId);
  }
  if (filters.academicYearId) {
    query = query.eq("academic_year_id", filters.academicYearId);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data ?? []).map((row) => toScheduleRow(row as unknown as RawRow));
}

export interface ScheduleFormOptions {
  units: { id: string; code: string; name: string }[];
  classes: { id: string; name: string; unitId: string; unitLabel: string }[];
  halaqah: { id: string; name: string }[];
  teachers: { id: string; full_name: string }[];
  academicYears: { id: string; name: string; isActive: boolean }[];
}

/** Everything the create/edit form needs for its selects. */
export async function fetchScheduleFormOptions(): Promise<ScheduleFormOptions> {
  const [units, classes, halaqah, teachers, academicYears] = await Promise.all([
    supabase.from("units").select("id, code, name").order("code"),
    supabase.from("classes").select("id, name, unit_id").order("name"),
    supabase.from("halaqah").select("id, name").order("name"),
    supabase.from("teachers").select("id, full_name").eq("is_active", true).order("full_name"),
    supabase
      .from("academic_years")
      .select("id, name, is_active")
      .order("start_date", { ascending: false }),
  ]);

  for (const result of [units, classes, halaqah, teachers, academicYears]) {
    if (result.error) throw result.error;
  }

  const unitCodeById = new Map(
    (units.data ?? []).map((row) => [row.id as string, row.code as string]),
  );

  return {
    units: (units.data ?? []).map((row) => ({
      id: row.id as string,
      code: row.code as string,
      name: row.name as string,
    })),
    classes: (classes.data ?? []).map((row) => {
      const unitCode = unitCodeById.get(row.unit_id as string) ?? "";
      return {
        id: row.id as string,
        name: row.name as string,
        unitId: row.unit_id as string,
        unitLabel: unitCode ? `${unitCode} : ${row.name}` : (row.name as string),
      };
    }),
    halaqah: (halaqah.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
    })),
    teachers: (teachers.data ?? []).map((row) => ({
      id: row.id as string,
      full_name: row.full_name as string,
    })),
    academicYears: (academicYears.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      isActive: Boolean(row.is_active),
    })),
  };
}

export type ScheduleInput = {
  title: string;
  unit_id?: string | null;
  class_id?: string | null;
  halaqah_id?: string | null;
  teacher_id?: string | null;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room?: string | null;
  academic_year_id?: string | null;
};

export async function createSchedule(input: ScheduleInput): Promise<void> {
  const { error } = await supabase.from("schedules").insert(input);
  if (error) throw error;
}

export async function updateSchedule(id: string, input: ScheduleInput): Promise<void> {
  const { error } = await supabase.from("schedules").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteSchedule(id: string): Promise<void> {
  const { error } = await supabase.from("schedules").delete().eq("id", id);
  if (error) throw error;
}
