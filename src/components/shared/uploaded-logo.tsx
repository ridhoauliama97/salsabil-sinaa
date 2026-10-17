import { useSchoolSettings } from "@/lib/content-api";

/**
 * The owner-uploaded logo (Pengaturan → `school_settings.logo_url`), if any.
 *
 * Rendered inside `Logo`'s Suspense boundary so this module — and the
 * `content-api`/react-query code it pulls — loads after the first paint instead
 * of sitting on the critical path of the public site (SPEC §7).
 */
export function UploadedLogo({ size }: { size: number }) {
  const { data } = useSchoolSettings();

  if (!data?.logoUrl) return null;

  return (
    <img
      src={data.logoUrl}
      alt=""
      width={size}
      height={size}
      className="absolute inset-0 h-full w-full rounded-md object-contain"
    />
  );
}
