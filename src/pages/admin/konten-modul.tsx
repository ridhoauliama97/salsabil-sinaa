import { Link } from "react-router-dom";
import { PencilLine } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { contentFieldsFor } from "@/lib/content-fields";
import { CONTENT_ADMIN_ROOT, CONTENT_ROUTE_BY_TAB } from "@/lib/nav";

interface ContentModuleProps {
  /** Public tab this module owns, e.g. "/berita". */
  tab: string;
  /** Tab label for headings. */
  title: string;
}

/**
 * Placeholder for one admin content module (SPEC §5.14).
 *
 * The page content for every public tab is authored and edited here rather than
 * in code, so each module states the fields it will own. CRUD arrives with the
 * Konten Website module (Step 7); until then the screen is intentionally empty.
 */
export function ContentModule({ tab, title }: ContentModuleProps) {
  const fields = contentFieldsFor(tab);

  return (
    <div className="space-y-6">
      <Seo
        title={`Konten ${title}`}
        description={`Pengelolaan konten halaman ${title}.`}
        path="/admin/konten"
      />
      <PageHeader
        title={`Konten ${title}`}
        description={`Konten halaman ${title} dikelola di sini.`}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Data yang dikelola</CardTitle>
          <CardDescription>Kolom yang tersedia pada modul ini.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-wrap gap-2">
            {fields.map((field) => (
              <li
                key={field}
                className="rounded-md border bg-secondary px-2.5 py-1 text-sm font-medium text-secondary-foreground"
              >
                {field}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <EmptyState
        icon={PencilLine}
        title="Modul belum dibuat"
        description="Formulir pengelolaan konten akan tersedia pada tahap pengisian konten website."
        action={
          <Link
            to={CONTENT_ADMIN_ROOT}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Kembali ke daftar konten
          </Link>
        }
      />
    </div>
  );
}

interface ContentOverviewProps {
  modules: { to: string; label: string }[];
}

/** Index screen listing every per-tab content module. */
export function ContentOverview({ modules }: ContentOverviewProps) {
  return (
    <div className="space-y-6">
      <Seo
        title="Konten Website"
        description="Pengelolaan konten halaman publik."
        path="/admin/konten"
      />
      <PageHeader
        title="Konten Website"
        description="Setiap tab halaman publik memiliki modul pengelolaan sendiri."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((module) => (
          <Link
            key={module.to}
            to={module.to}
            className="rounded-lg border p-4 transition-colors hover:border-primary hover:bg-accent/5"
          >
            <p className="font-medium">{module.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export { CONTENT_ROUTE_BY_TAB };
