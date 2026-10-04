import { Link } from "react-router-dom";
import { FileQuestion } from "lucide-react";

import { Button } from "@/components/ui/button";

/** 404 page for unmatched routes. */
export function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <div
        className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground"
        aria-hidden="true"
      >
        <FileQuestion className="h-7 w-7" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="text-2xl font-bold">Halaman tidak ditemukan</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Alamat yang Anda tuju tidak tersedia atau sudah dipindahkan.
        </p>
      </div>
      <Button asChild>
        <Link to="/">Kembali ke Beranda</Link>
      </Button>
    </div>
  );
}
