import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, GraduationCap, Users, Wallet } from "lucide-react";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { SectionTitle } from "@/components/shared/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePrograms, type Program } from "@/lib/content-api";
import { formatIdr } from "@/lib/format";

function iconForProgram(code: string) {
  if (code === "RA") return GraduationCap;
  if (code === "MDA") return BookOpen;
  return Users;
}

function ProgramCard({ program }: { program: Program }) {
  const Icon = iconForProgram(program.code);
  return (
    <Card className="flex flex-col transition-shadow hover:shadow-md">
      <CardContent className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
            {program.code}
          </span>
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold">{program.name}</h3>
          <p className="line-clamp-2 text-sm text-muted-foreground">{program.summary}</p>
        </div>
        <dl className="space-y-1.5 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <dd>Usia {program.ageRange}</dd>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <dd className="line-clamp-1">{program.schedule}</dd>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            <dd>{formatIdr(program.tuition)} / bulan</dd>
          </div>
        </dl>
        <Button asChild variant="outline" size="sm" className="mt-auto w-full">
          <Link to={`/program/${program.slug}`}>
            Detail Program
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

/** Program list (SPEC §3): every unit plus the Tahfiz track. */
export default function ProgramList() {
  const { data: programs, isLoading } = usePrograms();

  return (
    <div className="space-y-10 pb-4">
      <Seo
        title="Program — Salsabil Sinaa"
        description="RA, TPA, MDA, dan jalur Tahfiz dengan metode dan target hafalan terukur."
        path="/program"
      />

      <PublicPageHero
        eyebrow="Program"
        title="Program Pendidikan"
        description="Empat jalur belajar: bermain untuk usia dini, penguatan bacaan, pendidikan diniyah remaja, dan tahfiz penuh."
      />

      <section className="container space-y-6">
        <SectionTitle
          eyebrow="Pilihan"
          description="Pilih jalur yang paling mendekati kebutuhan anak Anda."
        >
          Daftar Program
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(isLoading ? Array.from({ length: 4 }, () => null) : (programs ?? [])).map(
            (program, index) =>
              program ? (
                <ProgramCard key={program.id} program={program} />
              ) : (
                <Skeleton key={`skeleton-program-${index}`} className="h-80" />
              ),
          )}
        </div>
      </section>
    </div>
  );
}
