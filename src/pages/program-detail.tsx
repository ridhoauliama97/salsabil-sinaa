import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Wallet,
} from "lucide-react";

import { PublicPageHero } from "@/components/shared/public-page-hero";
import { Seo } from "@/components/shared/seo";
import { SectionTitle } from "@/components/shared/section-title";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useProgram } from "@/lib/content-api";
import { formatIdr } from "@/lib/format";

/**
 * Program detail (/program/:slug, SPEC §3): full description, method, targets,
 * schedule and fees. Data comes from `useProgram` (content-api → programs).
 */
export default function ProgramDetail() {
  const { slug = "" } = useParams();
  const { data: program, isLoading } = useProgram(slug);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-4">
        <PublicPageHero eyebrow="Program" title="…" />
        <div className="container space-y-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  if (!program) {
    return <NotFoundInline slug={slug} />;
  }

  const facts = [
    { icon: GraduationCap, label: "Usia", value: program.ageRange },
    { icon: CalendarDays, label: "Jadwal", value: program.schedule },
    { icon: Wallet, label: "Biaya", value: `${formatIdr(program.tuition)} / bulan` },
  ];

  return (
    <div className="space-y-10 pb-4">
      <Seo
        title={`${program.name} — Salsabil Sinaa`}
        description={program.summary}
        path={`/program/${program.slug}`}
      />

      <PublicPageHero
        eyebrow={`Program · ${program.code}`}
        title={program.name}
        description={program.summary}
      />

      <section className="container space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/program">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Semua Program
          </Link>
        </Button>

        {/* Fakta ringkas */}
        <div className="grid gap-4 sm:grid-cols-3">
          {facts.map((fact) => (
            <Card key={fact.label}>
              <CardContent className="flex items-start gap-3 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <fact.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs text-muted-foreground">{fact.label}</p>
                  <p className="text-sm font-semibold leading-snug">{fact.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Deskripsi */}
        <Card>
          <CardContent className="p-6">
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {program.description}
            </p>
          </CardContent>
        </Card>

        {/* Metode & target */}
        <SectionTitle eyebrow="Kurikulum" description="Cara kami menghafalkan dan membimbing.">
          Metode & Target
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="space-y-2 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Metode
              </p>
              <p className="font-semibold">{program.method}</p>
              <p className="text-sm text-muted-foreground">
                Target hafalan: {program.targetHafalan}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Sorotan
              </p>
              <ul className="space-y-1.5">
                {program.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-success"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Fitur lengkap */}
        <SectionTitle eyebrow="Fitur" description="Semua yang diterima di program ini.">
          Fitur Program
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {program.features.map((feature) => (
            <div key={feature} className="rounded-lg border bg-card p-4 text-sm">
              {feature}
            </div>
          ))}
        </div>

        {/* Biaya & CTA */}
        <Card className="border-accent/30 bg-accent/5">
          <CardContent className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                SPP {program.name} — {program.tuitionNote}
              </p>
              <p className="text-2xl font-bold">{formatIdr(program.tuition)}/bulan</p>
            </div>
            <Button
              asChild
              size="lg"
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              <Link to="/ppdb">
                Daftar di Program Ini
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function NotFoundInline({ slug }: { slug: string }) {
  return (
    <div className="container space-y-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Program tidak ditemukan</h1>
      <p className="text-sm text-muted-foreground">
        Program dengan alamat <code className="font-mono text-xs">/{slug}</code> belum dipublikasi.
      </p>
      <Button asChild variant="outline" size="sm">
        <Link to="/program">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Daftar Program
        </Link>
      </Button>
    </div>
  );
}
