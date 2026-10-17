import { z } from "zod";

import type { UserRow } from "@/features/pengguna/api";

/**
 * Validation for the Pengguna edit dialog (SPEC §5.15). Email is read-only —
 * it belongs to `auth.users` and only the CLI can change it.
 */

export const userSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(3, "Nama minimal 3 karakter.")
    .max(120, "Nama maksimal 120 karakter."),
  phone: z
    .string()
    .trim()
    .max(30, "Nomor telepon maksimal 30 karakter.")
    .regex(/^[0-9+ -]*$/, "Nomor telepon hanya boleh angka, spasi, +, dan -.")
    .optional(),
  roles: z.array(z.enum(["admin", "ustadz", "wali_santri"])),
  is_active: z.boolean(),
});

export type UserFormValues = z.infer<typeof userSchema>;

export function toUserFormValues(row: UserRow): UserFormValues {
  return {
    full_name: row.full_name ?? "",
    phone: row.phone ?? "",
    roles: row.roles,
    is_active: row.is_active,
  };
}

export function toUserProfileInput(values: UserFormValues): {
  full_name: string;
  phone: string | null;
} {
  return {
    full_name: values.full_name.trim(),
    phone: values.phone && values.phone.trim() !== "" ? values.phone.trim() : null,
  };
}
