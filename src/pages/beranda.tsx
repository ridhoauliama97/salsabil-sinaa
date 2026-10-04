import { Link } from "react-router-dom";
import { ArrowRight, BookOpenCheck, GraduationCap, Users } from "lucide-react";

import { IslamicPattern } from "@/components/shared/islamic-pattern";
import { Logo } from "@/components/shared/logo";
import { SectionTitle } from "@/components/shared/section-title";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { loadArabicFont } from "@/lib/fonts";
import { SITE } from "@/lib/site";

const UNITS = [
  {
    code: "RA",
    name: "Raudhatul Athfal",
    description: "Pembelajaran Al-Qur'an untuk usia 4–6 tahun dengan pendekatan bermain.",
    icon: GraduationCap,
  },
  {
    code: "TPA",
    name: "Taman Pendidikan Al-Qur'an",
    description: "Menguatkan hafalan dan bacaan Al-Qur'an untuk anak-anak dan remaja.",
    icon: BookOpenCheck,
  },
  {
    code: "MDA",
    name: "Madrasah Diniyah Awaliyah",
    description: "Pendidikan diniyah komprehensif untuk remaja.",
    icon: Users,
  },
];

/**
 * Step 1 scope: a hero that proves the design system (tokens, pattern overlay,
 * Arabic type, primary/secondary actions). The full homepage — statistics,
 * testimonials, latest news — is Step 2 and must not be built yet.
 */
export default function Beranda() {
  // Amiri is code-split; only pull it in once Arabic text is actually rendered.
  void loadArabicFont();

  return (
    <div className="space-y-16">
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <IslamicPattern className="text-primary-foreground" intensity={0.16} />
        <div className="container relative grid gap-8 py-16 sm:py-20 lg:grid-cols-2 lg:items-center lg:py-24">
          <div className="space-y-6">
            <Logo size={56} className="[&_span]:text-primary-foreground" />
            <p className="arabic text-xl" dir="rtl" lang="ar">
              {SITE.bismillah}
            </p>
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              {SITE.name}
            </h1>
            <p className="max-w-xl text-base opacity-90 sm:text-lg">{SITE.tagline}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                <Link to="/ppdb">
                  Daftar Santri Baru
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <Link to="/program">Pelajari Program</Link>
              </Button>
            </div>
          </div>
          <div className="hidden lg:block" aria-hidden="true" />
        </div>
      </section>

      <section className="container space-y-6">
        <SectionTitle
          eyebrow="Program"
          description="Tiga unit pendidikan dengan satu tujuan: membentuk generasi yang bertaqwa, berilmu, dan beramal sholeh."
        >
          Unit Pendidikan
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {UNITS.map((unit) => (
            <Card key={unit.code}>
              <CardContent className="space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <unit.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {unit.code}
                  </p>
                  <h3 className="text-lg font-bold">{unit.name}</h3>
                </div>
                <p className="text-sm text-muted-foreground">{unit.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
