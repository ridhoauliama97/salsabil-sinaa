import { createBrowserRouter } from "react-router-dom";

import { AdminLayout } from "@/layouts/admin-layout";
import { AuthLayout } from "@/layouts/auth-layout";
import { PublicLayout } from "@/layouts/public-layout";
import { ErrorPage } from "@/pages/error-page";
import { NotFound } from "@/pages/not-found";
import { Segera } from "@/pages/segera";
import { FLAT_ADMIN_NAV, type AdminNavItem } from "@/lib/nav";

/**
 * Route table (SPEC §3, §7). Every route is `lazy`, so each page lands in its
 * own chunk and the initial download stays small.
 *
 * Public and admin routes other than the dashboard are still placeholders —
 * they are built in the later steps of SPEC §9.
 */
export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import("@/pages/beranda")).default }),
      },
      {
        path: "tentang",
        element: (
          <Segera title="Tentang" description="Profil, sejarah, dan daftar ustadz/ustadzah." />
        ),
      },
      {
        path: "visi-misi",
        element: (
          <Segera title="Visi & Misi" description="Visi, misi, tujuan, dan nilai sekolah." />
        ),
      },
      {
        path: "program",
        element: <Segera title="Program" description="RA, TPA, MDA, dan program tahfiz." />,
      },
      {
        path: "kegiatan",
        element: <Segera title="Kegiatan" description="Kegiatan harian, mingguan, dan Lombanya." />,
      },
      {
        path: "berita",
        element: <Segera title="Berita" description="Kabar terbaru dari sekolah." />,
      },
      {
        path: "galeri",
        element: <Segera title="Galeri" description="Dokumentasi kegiatan sekolah." />,
      },
      {
        path: "ppdb",
        element: <Segera title="PPDB" description="Informasi dan pendaftaran online." />,
      },
      {
        path: "kontak",
        element: <Segera title="Kontak" description="Alamat, telepon, dan formulir kontak." />,
      },
    ],
  },
  {
    path: "login",
    element: <AuthLayout />,
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import("@/pages/login")).default }),
      },
    ],
  },
  {
    path: "admin",
    element: <AdminLayout />,
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import("@/pages/admin/dashboard")).default }),
      },
      // Placeholder route per admin module — swapped for the real module as its
      // delivery step arrives.
      ...FLAT_ADMIN_NAV.filter((item) => item.to !== "/admin").map((item: AdminNavItem) => ({
        path: item.to.replace(/^\/admin\/?/, ""),
        element: <Segera title={item.label} />,
      })),
    ],
    errorElement: <ErrorPage title="Gagal memuat halaman admin" />,
  },
  {
    path: "*",
    element: <NotFound />,
  },
]);
