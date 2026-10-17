import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  CalendarDays,
  CircleCheckBig,
  ClipboardCheck,
  Loader2,
  Send,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { SectionTitle } from "@/components/shared/section-title";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { fieldA11y } from "@/lib/form";
import { formatTanggal } from "@/lib/format";
import { useAdmission, usePrograms, useSubmitAdmission } from "@/lib/content-api";

/** The DB stores a display date; keep the input type=date friendly. */
const ppdbSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Nama lengkap wajib diisi.")
    .max(80, "Nama lengkap maksimal 80 karakter."),
  nickname: z.string().trim().max(40, "Nama panggilan maksimal 40 karakter.").optional(),
  gender: z.enum(["L", "P"], { message: "Pilih jenis kelamin." }),
  birthPlace: z.string().trim().max(40).optional(),
  birthDate: z.string().min(1, "Tanggal lahir wajib diisi."),
  previousSchool: z.string().trim().max(60).optional(),
  unitId: z.string().min(1, "Pilih unit terlebih dahulu."),
  guardianName: z
    .string()
    .trim()
    .min(1, "Nama wali wajib diisi.")
    .max(80, "Nama wali maksimal 80 karakter."),
  guardianPhone: z
    .string()
    .trim()
    .min(9, "Nomor telepon minimal 9 digit.")
    .max(16, "Nomor telepon maksimal 16 digit."),
  guardianEmail: z.string().trim().email("Format email belum benar.").optional().or(z.literal("")),
  address: z.string().trim().max(200, "Alamat maksimal 200 karakter.").optional(),
  notes: z.string().trim().max(200, "Catatan maksimal 200 karakter.").optional(),
});

type PpdbFormValues = z.infer<typeof ppdbSchema>;

const NONE = "__none__";

const PPDB_FORM_DEFAULTS: PpdbFormValues = {
  fullName: "",
  nickname: "",
  gender: "L",
  birthPlace: "",
  birthDate: "",
  previousSchool: "",
  unitId: "",
  guardianName: "",
  guardianPhone: "",
  guardianEmail: "",
  address: "",
  notes: "",
};

function RegistrationForm() {
  const { data: programs } = usePrograms();
  const submitAdmission = useSubmitAdmission();
  const [submittedNumber, setSubmittedNumber] = useState<string | null>(null);

  const form = useForm<PpdbFormValues>({
    resolver: zodResolver(ppdbSchema),
    defaultValues: PPDB_FORM_DEFAULTS,
  });

  const errors = form.formState.errors;
  const busy = submitAdmission.isPending;

  const onSubmit = async (values: PpdbFormValues) => {
    const registrationNumber = await submitAdmission.mutateAsync({
      fullName: values.fullName,
      nickname: values.nickname && values.nickname.trim() ? values.nickname.trim() : null,
      gender: values.gender,
      birthPlace: values.birthPlace || null,
      birthDate: values.birthDate || null,
      previousSchool: values.previousSchool || null,
      unitId: values.unitId,
      guardianName: values.guardianName,
      guardianPhone: values.guardianPhone,
      guardianEmail:
        values.guardianEmail && values.guardianEmail.trim() ? values.guardianEmail.trim() : null,
      address: values.address || null,
      notes: values.notes || null,
    });
    toast.success("Pendaftaran terkirim.", {
      description: `Nomor pendaftaran ${registrationNumber}`,
    });
    setSubmittedNumber(registrationNumber);
    form.reset(PPDB_FORM_DEFAULTS);
  };

  return (
    <Card>
      <CardContent className="p-6">
        {submittedNumber ? (
          <div className="space-y-3 text-center">
            <CircleCheckBig className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
            <h3 className="text-lg font-bold">Formulir terkirim</h3>
            <p className="text-sm text-muted-foreground">
              Simpan nomor pendaftaran <strong className="font-mono">{submittedNumber}</strong>{" "}
              untuk mengecek status dengan panitia PPDB.
            </p>
            <Button variant="outline" size="sm" onClick={() => setSubmittedNumber(null)}>
              Daftar lagi
            </Button>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Nama Lengkap"
                htmlFor="ppdb-full-name"
                error={errors.fullName?.message}
                required
              >
                <Input
                  {...fieldA11y("ppdb-full-name", undefined, errors.fullName?.message)}
                  {...form.register("fullName")}
                  disabled={busy}
                  placeholder="Nama lengkap putra/putri Anda"
                />
              </FormField>
              <FormField
                label="Nama Panggilan"
                htmlFor="ppdb-nickname"
                error={errors.nickname?.message}
              >
                <Input
                  {...fieldA11y("ppdb-nickname", undefined, errors.nickname?.message)}
                  {...form.register("nickname")}
                  disabled={busy}
                  placeholder="Panggilan yang dipakai di sekolah"
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Jenis Kelamin"
                htmlFor="ppdb-gender"
                error={errors.gender?.message}
                required
              >
                <Select
                  value={form.watch("gender")}
                  onValueChange={(value) =>
                    form.setValue("gender", value as PpdbFormValues["gender"], {
                      shouldDirty: true,
                    })
                  }
                  disabled={busy}
                >
                  <SelectTrigger id="ppdb-gender">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="L">Laki-laki</SelectItem>
                    <SelectItem value="P">Perempuan</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              <FormField
                label="Tempat Lahir"
                htmlFor="ppdb-birth-place"
                error={errors.birthPlace?.message}
              >
                <Input
                  {...fieldA11y("ppdb-birth-place", undefined, errors.birthPlace?.message)}
                  {...form.register("birthPlace")}
                  disabled={busy}
                  placeholder="Contoh: Bandung"
                />
              </FormField>
              <FormField
                label="Tanggal Lahir"
                htmlFor="ppdb-birth-date"
                error={errors.birthDate?.message}
                required
              >
                <Input
                  {...fieldA11y("ppdb-birth-date", undefined, errors.birthDate?.message)}
                  {...form.register("birthDate")}
                  disabled={busy}
                  type="date"
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Sekolah Sebelumnya"
                htmlFor="ppdb-previous-school"
                error={errors.previousSchool?.message}
              >
                <Input
                  {...fieldA11y("ppdb-previous-school", undefined, errors.previousSchool?.message)}
                  {...form.register("previousSchool")}
                  disabled={busy}
                  placeholder="TK/SD/SMP asal (kosongkan bila belum sekolah)"
                />
              </FormField>
              <FormField
                label="Unit yang Dituju"
                htmlFor="ppdb-unit"
                error={errors.unitId?.message}
                required
              >
                <Select
                  value={form.watch("unitId") || NONE}
                  onValueChange={(value) =>
                    form.setValue("unitId", value === NONE ? "" : value, { shouldDirty: true })
                  }
                  disabled={busy}
                >
                  <SelectTrigger id="ppdb-unit">
                    <SelectValue placeholder="Pilih unit" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Pilih unit</SelectItem>
                    {(programs ?? []).map((program) => (
                      <SelectItem key={program.id} value={program.id}>
                        {program.code} — {program.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Nama Wali"
                htmlFor="ppdb-guardian-name"
                error={errors.guardianName?.message}
                required
              >
                <Input
                  {...fieldA11y("ppdb-guardian-name", undefined, errors.guardianName?.message)}
                  {...form.register("guardianName")}
                  disabled={busy}
                  placeholder="Nama ayah/ibu/wali"
                />
              </FormField>
              <FormField
                label="Telepon Wali"
                htmlFor="ppdb-guardian-phone"
                error={errors.guardianPhone?.message}
                required
              >
                <Input
                  {...fieldA11y("ppdb-guardian-phone", undefined, errors.guardianPhone?.message)}
                  {...form.register("guardianPhone")}
                  disabled={busy}
                  inputMode="tel"
                  placeholder="08xx…"
                />
              </FormField>
              <FormField
                label="Email Wali"
                htmlFor="ppdb-guardian-email"
                error={errors.guardianEmail?.message}
              >
                <Input
                  {...fieldA11y("ppdb-guardian-email", undefined, errors.guardianEmail?.message)}
                  {...form.register("guardianEmail")}
                  disabled={busy}
                  inputMode="email"
                  placeholder="wali@contoh.id"
                />
              </FormField>
            </div>

            <FormField label="Alamat" htmlFor="ppdb-address" error={errors.address?.message}>
              <Textarea
                {...fieldA11y("ppdb-address", undefined, errors.address?.message)}
                {...form.register("address")}
                disabled={busy}
                rows={2}
                placeholder="Alamat tempat tinggal Santri"
              />
            </FormField>

            <FormField label="Catatan" htmlFor="ppdb-notes" error={errors.notes?.message}>
              <Textarea
                {...fieldA11y("ppdb-notes", undefined, errors.notes?.message)}
                {...form.register("notes")}
                disabled={busy}
                rows={2}
                placeholder="Pertanyaan atau catatan untuk panitia (opsional)"
              />
            </FormField>

            <Button type="submit" disabled={busy} className="w-full sm:w-auto">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Kirim Pendaftaran
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * PPDB page (SPEC §3): info panels (requirements, documents, alur, FAQ) from
 * `admission_content`, plus the online registration form writing to
 * `admissions`. Inline field errors follow the admin FormField pattern.
 */
export default function Ppdb() {
  const { data: info, isLoading } = useAdmission();

  const faq = Array.isArray(info?.faq) ? (info?.faq ?? []) : [];
  const flow = Array.isArray(info?.flow) ? (info?.flow ?? []) : [];

  return (
    <div className="space-y-10 pb-4">
      <Seo
        title="PPDB — Salsabil Sinaa"
        description="Penerimaan Santri baru: syarat, berkas, alur, dan formulir online."
        path="/ppdb"
      />

      <PublicPageHero
        eyebrow="PPDB"
        title="Penerimaan Santri Baru"
        description="Pendaftaran online melalui formulir berikut; panitia menghubungi wali setelah berkas lengkap."
      >
        {info?.openUntil ? (
          <div className="w-fit rounded-lg border border-primary-foreground/40 px-4 py-2 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Pendaftaran tahun ajaran {info.academicYear}
            </div>
            <p className="text-primary-foreground">
              Dibuka sampai {formatTanggal(info.openUntil)}
            </p>
          </div>
        ) : null}
      </PublicPageHero>

      {/* Pendaftaran */}
      <section className="container grid gap-8 py-2 lg:grid-cols-[3fr_2fr] lg:items-start">
        <div className="space-y-6">
          <SectionTitle
            eyebrow="Formulir Online"
            description="Isi sekali, kirim; nomor pendaftaran muncul setelahnya."
          >
            Formulir Pendaftaran
          </SectionTitle>
          <RegistrationForm />
        </div>

        <div className="space-y-6">
          {/* Syarat */}
          <Card>
            <CardContent className="space-y-3 p-5">
              <p className="flex items-center gap-2 font-bold">
                <ClipboardCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                Syarat
              </p>
              {isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : (
                <ul className="space-y-2">
                  {(info?.requirements ?? []).map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm">
                      <CircleCheckBig
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Dokumen */}
          <Card>
            <CardContent className="space-y-3 p-5">
              <p className="flex items-center gap-2 font-bold">
                <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                Dokumen yang Diperlukan
              </p>
              {isLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : (
                <ol className="space-y-2">
                  {(info?.documents ?? []).map((item, index) => (
                    <li key={item} className="flex items-center gap-2 text-sm">
                      <span className="tabular-nums text-xs text-muted-foreground">
                        {index + 1}.
                      </span>
                      {item}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          {/* Alur */}
          {isLoading || flow.length === 0 ? null : (
            <Card>
              <CardContent className="space-y-3 p-5">
                <p className="flex items-center gap-2 font-bold">
                  <AlertCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                  Alur Pendaftaran
                </p>
                <ol className="relative space-y-4 border-l pl-6">
                  {flow.map((step) => (
                    <li key={step.step} className="relative">
                      <span
                        className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-semibold">
                        {step.step}. {step.title}
                      </p>
                      <p className="text-xs text-muted-foreground">{step.description}</p>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      {/* FAQ */}
      <section className="container space-y-6 pb-4">
        <SectionTitle eyebrow="FAQ" description="Pertanyaan umum wali Santri baru.">
          Pertanyaan Umum
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          {(isLoading ? Array.from({ length: 4 }, () => null) : faq).map((entry, index) =>
            entry ? (
              <Card key={entry.question}>
                <CardContent className="space-y-1 p-4">
                  <p className="font-semibold">{entry.question}</p>
                  <p className="text-sm text-muted-foreground">{entry.answer}</p>
                </CardContent>
              </Card>
            ) : (
              <Skeleton key={`skeleton-faq-${index}`} className="h-24" />
            ),
          )}
        </div>
      </section>
    </div>
  );
}
