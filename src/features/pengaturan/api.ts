import { supabase } from "@/lib/supabase";

/**
 * Data access for school identity + payment account (SPEC §5.16).
 *
 * The Pengaturan module owns name, tagline, logo and bank account. Contact
 * details (address, phone, …) belong to the Kontak content module — each module
 * updates only its own columns, so the two screens never fight over the row.
 */

export interface SchoolIdentityRow {
  id: number;
  name: string;
  short_name: string | null;
  tagline: string | null;
  logo_url: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_account_name: string | null;
}

const SELECT = `id, name, short_name, tagline, logo_url, bank_name,
  bank_account_number, bank_account_name`;

export async function fetchSchoolIdentity(): Promise<SchoolIdentityRow | null> {
  const { data, error } = await supabase
    .from("school_settings")
    .select(SELECT)
    .eq("id", 1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as unknown as Record<string, unknown>;
  return {
    id: row.id as number,
    name: (row.name ?? "") as string,
    short_name: (row.short_name ?? null) as string | null,
    tagline: (row.tagline ?? null) as string | null,
    logo_url: (row.logo_url ?? null) as string | null,
    bank_name: (row.bank_name ?? null) as string | null,
    bank_account_number: (row.bank_account_number ?? null) as string | null,
    bank_account_name: (row.bank_account_name ?? null) as string | null,
  };
}

export type SchoolIdentityInput = Omit<SchoolIdentityRow, "id" | "logo_url">;

/** The single school_settings row always carries id = 1 (0003 constraint). */
export async function updateSchoolIdentity(input: SchoolIdentityInput): Promise<void> {
  const { error } = await supabase.from("school_settings").update(input).eq("id", 1);
  if (error) throw error;
}

/** Patch only the logo column, so the identity form never has to send it. */
export async function setSchoolLogo(logoUrl: string | null): Promise<void> {
  const { error } = await supabase
    .from("school_settings")
    .update({ logo_url: logoUrl })
    .eq("id", 1);
  if (error) throw error;
}

export const BRANDING_BUCKET = "branding";

/** Upload a logo into the public `branding` bucket; resolves with its URL. */
export async function uploadSchoolLogo(file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `logo/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from(BRANDING_BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: true });

  if (error) throw error;

  const { data } = supabase.storage.from(BRANDING_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/** Best-effort delete of the previous logo object (never fails the caller). */
export async function removeSchoolLogo(logoUrl: string | null): Promise<void> {
  const prefix = `/storage/v1/object/public/${BRANDING_BUCKET}/`;
  if (!logoUrl || !logoUrl.includes(prefix)) return;
  const path = logoUrl.slice(logoUrl.indexOf(prefix) + prefix.length);
  await supabase.storage.from(BRANDING_BUCKET).remove([path]);
}
