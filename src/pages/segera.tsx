import { Clock } from "lucide-react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

interface SegeraProps {
  title: string;
  description?: string;
}

/**
 * Placeholder for routes whose module is built in a later delivery step
 * (SPEC §9). Keeping a real page here means navigation and the error states can
 * be exercised without shipping half-finished modules.
 */
export function Segera({ title, description }: SegeraProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <EmptyState
        icon={Clock}
        title="Modul sedang dibangun"
        description="Halaman ini akan diisi pada tahap berikutnya."
        action={
          <Link
            to="/"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Kembali ke Beranda
          </Link>
        }
      />
    </div>
  );
}
