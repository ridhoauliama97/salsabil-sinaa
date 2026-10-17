import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { FileUpload } from "@/components/shared/file-upload";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useRemoveSchoolLogo,
  useSchoolIdentity,
  useUpdateSchoolIdentity,
  useUploadSchoolLogo,
} from "@/features/pengaturan/hooks";
import {
  SCHOOL_IDENTITY_DEFAULTS,
  schoolIdentitySchema,
  toSchoolIdentityFormValues,
  toSchoolIdentityInput,
  type SchoolIdentityFormValues,
} from "@/features/pengaturan/schema";
import { fieldA11y } from "@/lib/form";
import { LOGO_SRC } from "@/components/shared/logo";

/**
 * The Pengaturan screen: school identity, logo and the payment account
 * (SPEC §5.16). Contact details live in the Kontak content module — this form
 * only ever sends the columns it owns.
 */
export function SchoolIdentityForm() {
  const { data, isLoading, isError, error, refetch } = useSchoolIdentity();
  const updateIdentity = useUpdateSchoolIdentity();
  const uploadLogo = useUploadSchoolLogo();
  const removeLogo = useRemoveSchoolLogo();
  const [removeOpen, setRemoveOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<SchoolIdentityFormValues>({
    resolver: zodResolver(schoolIdentitySchema),
    defaultValues: SCHOOL_IDENTITY_DEFAULTS,
  });

  // The row arrives after mount; reset once it is there (and again after a
  // successful save refetches the query).
  useEffect(() => {
    if (data) form.reset(toSchoolIdentityFormValues(data));
  }, [data, form]);

  const onSubmit = async (values: SchoolIdentityFormValues) => {
    setSubmitting(true);
    try {
      await updateIdentity.mutateAsync(toSchoolIdentityInput(values));
      toast.success("Pengaturan sekolah disimpan.");
    } catch (cause) {
      toast.error("Gagal menyimpan pengaturan.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogoPick = async (file: File) => {
    try {
      await uploadLogo.mutateAsync({ file, currentUrl: data?.logo_url ?? null });
      toast.success("Logo sekolah diperbarui.");
    } catch (cause) {
      toast.error("Gagal mengunggah logo.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const confirmRemoveLogo = async () => {
    try {
      await removeLogo.mutateAsync(data?.logo_url ?? null);
      toast.success("Logo sekolah dihapus.");
    } catch (cause) {
      toast.error("Gagal menghapus logo.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    } finally {
      setRemoveOpen(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        title="Gagal memuat pengaturan sekolah"
        description={error instanceof Error ? error.message : "Coba muat ulang."}
        action={
          <Button variant="outline" onClick={() => void refetch()}>
            Muat Ulang
          </Button>
        }
      />
    );
  }

  if (!data) {
    return (
      <EmptyState
        title="Baris pengaturan belum ada"
        description="Jalankan migrasi seed (npm run db:push) untuk membuat baris school_settings."
      />
    );
  }

  const errors = form.formState.errors;
  const busy = submitting || updateIdentity.isPending;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Identitas Sekolah</CardTitle>
          <CardDescription>
            Nama dan tagline ini tampil di navbar, footer, dan judul halaman situs.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField
            label="Nama Sekolah"
            htmlFor="settings-name"
            error={errors.name?.message}
            required
          >
            <Input
              {...fieldA11y("settings-name", undefined, errors.name?.message)}
              {...form.register("name")}
              disabled={busy}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Nama Singkat"
              htmlFor="settings-short_name"
              error={errors.short_name?.message}
              hint="Dipakai pada judul halaman, mis. “Berita · Salsabil Sinaa”."
            >
              <Input
                {...fieldA11y("settings-short_name", undefined, errors.short_name?.message)}
                {...form.register("short_name")}
                disabled={busy}
              />
            </FormField>

            <FormField label="Tagline" htmlFor="settings-tagline" error={errors.tagline?.message}>
              <Input
                {...fieldA11y("settings-tagline", undefined, errors.tagline?.message)}
                {...form.register("tagline")}
                disabled={busy}
              />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Logo Sekolah</CardTitle>
          <CardDescription>
            Tampil di navbar, footer, dan halaman login. Format gambar apa pun yang didukung akan
            dikompres otomatis.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <img
              src={data.logo_url || LOGO_SRC}
              alt="Logo sekolah saat ini"
              width={72}
              height={72}
              loading="lazy"
              decoding="async"
              className="h-20 w-20 rounded-md border bg-muted/40 object-contain p-1"
            />
            <div className="space-y-1 text-sm">
              <p className="font-medium">
                {data.logo_url ? "Logo unggahan" : "Logo bawaan (placeholder)"}
              </p>
              <p className="text-muted-foreground">
                {data.logo_url
                  ? "Unggah baru untuk mengganti, atau hapus untuk kembali ke logo bawaan."
                  : "Unggah logo resmi sekolah untuk menggantikan placeholder."}
              </p>
            </div>
          </div>

          <FileUpload
            value={null}
            onChange={(file) => {
              if (file) void handleLogoPick(file);
            }}
            label="Unggah logo baru"
            previewClassName="h-20 w-20"
            disabled={uploadLogo.isPending}
          />

          {data.logo_url ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setRemoveOpen(true)}
              disabled={removeLogo.isPending}
            >
              <Trash2 className="h-4 w-4" />
              Hapus Logo
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Rekening Pembayaran</CardTitle>
          <CardDescription>
            Info rekening untuk instruksi pembayaran SPP (opsional).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Nama Bank"
              htmlFor="settings-bank_name"
              error={errors.bank_name?.message}
            >
              <Input
                {...fieldA11y("settings-bank_name", undefined, errors.bank_name?.message)}
                {...form.register("bank_name")}
                disabled={busy}
                placeholder="Contoh: Bank Syariah Indonesia"
              />
            </FormField>

            <FormField
              label="Nomor Rekening"
              htmlFor="settings-bank_account_number"
              error={errors.bank_account_number?.message}
            >
              <Input
                {...fieldA11y(
                  "settings-bank_account_number",
                  undefined,
                  errors.bank_account_number?.message,
                )}
                {...form.register("bank_account_number")}
                disabled={busy}
              />
            </FormField>
          </div>

          <FormField
            label="Nama Pemilik Rekening"
            htmlFor="settings-bank_account_name"
            error={errors.bank_account_name?.message}
          >
            <Input
              {...fieldA11y(
                "settings-bank_account_name",
                undefined,
                errors.bank_account_name?.message,
              )}
              {...form.register("bank_account_name")}
              disabled={busy}
            />
          </FormField>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Simpan Pengaturan
        </Button>
      </div>

      <ConfirmDialog
        open={removeOpen}
        onOpenChange={setRemoveOpen}
        title="Hapus logo sekolah?"
        destructive
        confirmLabel="Hapus"
        loading={removeLogo.isPending}
        description="Logo akan diganti dengan logo bawaan dan berkas unggahan dihapus."
        onConfirm={confirmRemoveLogo}
      />
    </form>
  );
}
