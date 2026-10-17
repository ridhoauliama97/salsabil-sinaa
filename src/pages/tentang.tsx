import { useQuery } from "@tanstack/react-query";
import { Quote, Sparkles } from "lucide-react";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { SectionTitle } from "@/components/shared/section-title";
import { ToneBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabaseReady } from "@/lib/supabase-env";
import { restGet, restSelect } from "@/lib/postgrest-rest";
import { useAbout } from "@/lib/content-api";

interface TeacherRow {
  id: string;
  full_name: string;
  title: string | null;
  gender: string | null;
  expertise: string[];
  bio: string | null;
}

function useTeachers() {
  return useQuery({
    queryKey: ["content", "teachers"],
    // RLS: `teachers` is public-read (SPEC 0010) — this is the Tentang roster.
    // Read through the plain-REST client (issue #16 lever 1): no supabase-js
    // on the public path.
    queryFn: async (): Promise<TeacherRow[]> => {
      if (!supabaseReady) return [];
      const rows = await restGet<Record<string, unknown>>("teachers", {
        select: restSelect("id, full_name, title, gender, expertise, bio"),
        order: "full_name.asc",
      });
      return rows.map((row) => ({
        id: row.id as string,
        full_name: row.full_name as string,
        title: (row.title ?? null) as string | null,
        gender: (row.gender ?? null) as string | null,
        expertise: (row.expertise ?? []) as string[],
        bio: (row.bio ?? null) as string | null,
      }));
    },
    staleTime: 5 * 60_000,
  });
}

/**
 * Tentang (SPEC §3): profile, history timeline, facilities, kepimpinan
 * greeting, and the public teacher roster. All copy comes from the DB
 * (migration 0016 + teachers rows); skeletons keep the layout stable while
 * the queries resolve.
 */
export default function Tentang() {
  const { data: about, isLoading } = useAbout();
  const { data: teachers } = useTeachers();

  return (
    <div className="space-y-16 pb-4">
      <Seo
        title="Tentang — Salsabil Sinaa"
        description="Profil, sejarah, fasilitas, dan pengajar Rumah Tahfiz Qur'an Salsabil Sinaa."
        path="/tentang"
      />

      <PublicPageHero
        eyebrow="Tentang"
        title="Tentang Salsabil Sinaa"
        description="Rumah tahfiz dengan tiga unit pendidikan dan pengasuhan yang mengenal setiap Santri."
      />

      {/* Profil */}
      <section className="container space-y-6">
        <SectionTitle eyebrow="Profil" description="Identitas sekolah dalam beberapa kalimat.">
          Profil Sekolah
        </SectionTitle>
        <Card>
          <CardContent className="space-y-3 p-6">
            {about
              ? about.profile.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-sm leading-relaxed text-muted-foreground sm:text-base"
                  >
                    {paragraph}
                  </p>
                ))
              : Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-4 w-full" />
                ))}
          </CardContent>
        </Card>
      </section>

      {/* Sejarah */}
      <section className="container space-y-6">
        <SectionTitle
          eyebrow="Sejarah"
          description="Perjalanan sekolah dari satu halaqah menjadi tiga unit."
        >
          Sejarah Singkat
        </SectionTitle>
        <ol className="relative space-y-6 border-l pl-6">
          {(isLoading ? Array.from({ length: 5 }, () => null) : (about?.history ?? [])).map(
            (entry, index) =>
              entry ? (
                <li key={`${entry.year}-${index}`} className="relative">
                  <span
                    className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary"
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-mono text-sm font-bold text-primary">{entry.year}</span>
                    <span className="font-semibold">{entry.title}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{entry.description}</p>
                </li>
              ) : (
                <li key={`skeleton-history-${index}`}>
                  <Skeleton className="h-10 w-full" />
                </li>
              ),
          )}
        </ol>
      </section>

      {/* Fasilitas */}
      <section className="container space-y-6">
        <SectionTitle eyebrow="Fasilitas" description="Dukungan ruang untuk belajar dan bermain.">
          Fasilitas
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(isLoading ? Array.from({ length: 6 }, () => null) : (about?.facilities ?? [])).map(
            (facility, index) =>
              facility ? (
                <Card key={facility.id}>
                  <CardContent className="flex items-start gap-3 p-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-semibold">{facility.name}</p>
                      <p className="text-sm text-muted-foreground">{facility.description}</p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Skeleton key={`skeleton-facility-${index}`} className="h-20" />
              ),
          )}
        </div>
      </section>

      {/* Sambutan pimpinan */}
      <section className="container space-y-6">
        <SectionTitle eyebrow="Sambutan" description="Dari pimpinan sekolah untuk wali Santri.">
          Sambutan Pimpinan
        </SectionTitle>
        {isLoading || !about ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="space-y-3 p-6">
              <Quote className="h-6 w-6 text-primary" aria-hidden="true" />
              <p className="text-sm leading-relaxed sm:text-base">{about.leadership.message}</p>
              <div className="space-y-0.5 pt-1">
                <p className="font-semibold">{about.leadership.name}</p>
                <p className="text-sm text-muted-foreground">{about.leadership.role}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Ustadz & ustadzah */}
      <section className="container space-y-6">
        <SectionTitle
          eyebrow="Pengajar"
          description="Daftar ustadz dan ustadzah yang mendampingi halaqah dan kelas."
        >
          Ustadz & Ustadzah
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(teachers ?? Array.from({ length: 6 }, () => null)).map((teacher, index) =>
            teacher ? (
              <Card key={teacher.id}>
                <CardContent className="space-y-2 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-sm font-bold text-primary">
                    {teacher.full_name
                      .slice(0, 2)
                      .replace("Ust", "")
                      .trim()
                      .slice(0, 1)
                      .toUpperCase() || teacher.full_name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="space-y-0.5">
                    <p className="font-semibold leading-snug">{teacher.full_name}</p>
                    {teacher.title ? (
                      <p className="text-xs text-muted-foreground">{teacher.title}</p>
                    ) : null}
                  </div>
                  {teacher.expertise.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {teacher.expertise.slice(0, 3).map((skill) => (
                        <ToneBadge key={skill} tone="neutral">
                          {skill}
                        </ToneBadge>
                      ))}
                    </div>
                  ) : null}
                  {teacher.bio ? (
                    <p className="text-xs text-muted-foreground">{teacher.bio}</p>
                  ) : null}
                </CardContent>
              </Card>
            ) : (
              <Skeleton key={`skeleton-teacher-${index}`} className="h-44" />
            ),
          )}
        </div>
      </section>
    </div>
  );
}
