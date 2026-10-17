import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchSchoolIdentity,
  removeSchoolLogo,
  setSchoolLogo,
  updateSchoolIdentity,
  uploadSchoolLogo,
  type SchoolIdentityInput,
} from "./api";

export const schoolIdentityKeys = {
  detail: ["school-identity"] as const,
};

/** The school_settings row behind the Pengaturan form. */
export function useSchoolIdentity() {
  return useQuery({
    queryKey: schoolIdentityKeys.detail,
    queryFn: fetchSchoolIdentity,
  });
}

function useInvalidateIdentity() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: schoolIdentityKeys.detail });
    // The public navbar, footer and login read the same row through content-api.
    client.invalidateQueries({ queryKey: ["content"] });
  };
}

export function useUpdateSchoolIdentity() {
  const invalidate = useInvalidateIdentity();
  return useMutation({
    mutationFn: (input: SchoolIdentityInput) => updateSchoolIdentity(input),
    onSuccess: invalidate,
  });
}

/**
 * Upload a new logo, point school_settings at it, then best-effort delete the
 * object it replaced — a failure to clean up must never fail the upload.
 */
export function useUploadSchoolLogo() {
  const invalidate = useInvalidateIdentity();
  return useMutation({
    mutationFn: async ({ file, currentUrl }: { file: File; currentUrl: string | null }) => {
      const url = await uploadSchoolLogo(file);
      await setSchoolLogo(url);
      if (currentUrl) await removeSchoolLogo(currentUrl).catch(() => undefined);
      return url;
    },
    onSuccess: invalidate,
  });
}

export function useRemoveSchoolLogo() {
  const invalidate = useInvalidateIdentity();
  return useMutation({
    mutationFn: async (currentUrl: string | null) => {
      await setSchoolLogo(null);
      if (currentUrl) await removeSchoolLogo(currentUrl).catch(() => undefined);
    },
    onSuccess: invalidate,
  });
}
