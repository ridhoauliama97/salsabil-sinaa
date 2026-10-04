import { Link, isRouteErrorResponse, useRouteError } from "react-router-dom";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Route-level error boundary. Renders for both loader/action errors (as
 * `isRouteErrorResponse`) and unexpected exceptions.
 */
export function ErrorPage({ title = "Terjadi kesalahan" }: { title?: string }) {
  const error = useRouteError();

  const message = isRouteErrorResponse(error)
    ? error.status === 404
      ? "Halaman yang Anda cari tidak ditemukan."
      : `Permintaan gagal dengan status ${error.status}.`
    : error instanceof Error
      ? error.message
      : "Kesalahan tidak diketahui.";

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardContent className="space-y-4 p-6 text-center">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"
            aria-hidden="true"
          >
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold">{title}</h1>
            <p className="text-sm text-muted-foreground">{message}</p>
          </div>
          <div className="flex justify-center gap-2">
            <Button asChild variant="outline">
              <Link to="/">Kembali ke Beranda</Link>
            </Button>
            <Button asChild>
              <Link to="/admin">Buka Dashboard</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
