import { createBrowserRouter } from "react-router-dom";

import { AdminLayout } from "@/layouts/admin-layout";
import { AuthLayout } from "@/layouts/auth-layout";
import { PublicLayout } from "@/layouts/public-layout";
import { RoleGuard } from "@/components/auth/role-guard";
import { ErrorPage } from "@/pages/error-page";
import { NotFound } from "@/pages/not-found";
import { Segera } from "@/pages/segera";
import { ContentModule, ContentOverview } from "@/pages/admin/konten-modul";
import {
  ADMIN_CONTENT_MODULES,
  ADMIN_CONTENT_NAV,
  FLAT_ADMIN_NAV,
  type AdminNavItem,
} from "@/lib/nav";

/** Admin modules that still render the generic placeholder. */
/** Modules with a real page today; the rest still render the placeholder. */
const IMPLEMENTED_ADMIN_MODULES = new Set([
  "/admin",
  "/admin/santri",
  "/admin/ustadz",
  "/admin/unit-kelas",
  "/admin/halaqah",
]);

const PENDING_ADMIN_MODULES: AdminNavItem[] = FLAT_ADMIN_NAV.filter(
  (item) =>
    !IMPLEMENTED_ADMIN_MODULES.has(item.to) &&
    !ADMIN_CONTENT_NAV.some((content) => content.to === item.to),
);

/**
 * Route table (SPEC §3, §7). Every page is code-split so the initial download
 * stays small.
 *
 * Public pages other than Beranda are still placeholders — their content is
 * authored in the admin modules (`/admin/konten/*`) and filled in as each is
 * built.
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
        element: <Segera title="Kegiatan" description="Kegiatan harian, mingguan, dan lombanya." />,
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
    // SPEC §4: role-based guards. Admin only for now; the ustadz and
    // wali_santri dashboards slot in beside it as they are built.
    element: <RoleGuard allow={["admin"]} />,
    children: [
      {
        path: "admin",
        element: <AdminLayout />,
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import("@/pages/admin/dashboard")).default }),
          },
          {
            // First fully implemented module (SPEC §5.2); the rest are placeholders.
            path: "santri",
            lazy: async () => ({ Component: (await import("@/pages/admin/santri")).default }),
          },
          {
            // SPEC §5.3: ustadz, ustadzah and staff management.
            path: "ustadz",
            lazy: async () => ({ Component: (await import("@/pages/admin/ustadz")).default }),
          },
          {
            // SPEC §5.4: unit & kelas management (roster lives on the detail dialog).
            path: "unit-kelas",
            lazy: async () => ({ Component: (await import("@/pages/admin/unit-kelas")).default }),
          },
          {
            // SPEC §5.5: halaqah groups with musyrif and member assignment.
            path: "halaqah",
            lazy: async () => ({ Component: (await import("@/pages/admin/halaqah")).default }),
          },
          {
            path: "konten",
            element: <ContentOverview modules={ADMIN_CONTENT_NAV} />,
          },
          // One module per public navbar tab (SPEC §5.14).
          ...ADMIN_CONTENT_MODULES.map((module) => ({
            path: module.to.slice("/admin/".length),
            element: <ContentModule tab={module.tab} title={module.label} />,
          })),
          // Remaining admin modules, replaced as their delivery step arrives.
          ...PENDING_ADMIN_MODULES.filter((item) => item.to !== "/admin").map((item) => ({
            path: item.to.slice("/admin/".length),
            element: <Segera title={item.label} />,
          })),
        ],
        errorElement: <ErrorPage title="Gagal memuat halaman admin" />,
      },
    ],
  },
  {
    path: "*",
    element: <NotFound />,
  },
]);
