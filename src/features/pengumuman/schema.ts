import { z } from "zod";

import type { AnnouncementInput, AnnouncementRow } from "@/features/pengumuman/api";
import { publishStamp, toDateTimeLocal } from "@/lib/form";

/**
 * Validation for the Pengumuman create/edit dialog (SPEC §5.13). Messages are
 * plain Indonesian and surface inline through `FormField`.
 *
 * `published_at` is edited as a `datetime-local` string (the viewer's own
 * timezone) and converted to ISO once, in `toAnnouncementInput`.
 */

export const announcementSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Judul minimal 3 karakter.")
    .max(150, "Judul maksimal 150 karakter."),
  body: z.string().trim().max(1000, "Isi maksimal 1000 karakter.").optional(),
  target_roles: z.array(z.enum(["admin", "ustadz", "wali_santri"])),
  target_units: z.array(z.string()),
  is_published: z.boolean(),
  published_at: z.string().optional(),
});

export type AnnouncementFormValues = z.infer<typeof announcementSchema>;

export const ANNOUNCEMENT_DEFAULTS: AnnouncementFormValues = {
  title: "",
  body: "",
  target_roles: [],
  target_units: [],
  is_published: false,
  published_at: "",
};

/** Map form values onto the API payload; publishing without a date stamps now. */
export function toAnnouncementInput(
  values: AnnouncementFormValues,
  now: Date = new Date(),
): AnnouncementInput {
  return {
    title: values.title.trim(),
    body: values.body && values.body.trim() !== "" ? values.body.trim() : null,
    target_roles: values.target_roles,
    target_units: values.target_units,
    is_published: values.is_published,
    published_at: publishStamp(values.is_published, values.published_at, now),
  };
}

/** Row → form values, so an empty column edits as an empty input. */
export function toAnnouncementFormValues(row: AnnouncementRow): AnnouncementFormValues {
  return {
    title: row.title,
    body: row.body ?? "",
    target_roles: row.target_roles,
    target_units: row.target_units,
    is_published: row.is_published,
    published_at: toDateTimeLocal(row.published_at),
  };
}
