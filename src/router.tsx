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
  "/admin/hafalan",
  "/admin/absensi",
  "/admin/jadwal",
  "/admin/materi",
  "/admin/keuangan",
  "/admin/tagihan",
  "/admin/ppdb",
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
 * All nine public pages read the Supabase content tables (migration 0016);
 * detail routes live one segment below their list routes.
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
        lazy: async () => ({ Component: (await import("@/pages/tentang")).default }),
      },
      {
        path: "visi-misi",
        lazy: async () => ({ Component: (await import("@/pages/visi-misi")).default }),
      },
      {
        path: "program",
        lazy: async () => ({ Component: (await import("@/pages/program")).default }),
      },
      {
        // Program detail lives one level below the list route.
        path: "program/:slug",
        lazy: async () => ({ Component: (await import("@/pages/program-detail")).default }),
      },
      {
        path: "kegiatan",
        lazy: async () => ({ Component: (await import("@/pages/kegiatan")).default }),
      },
      {
        path: "kegiatan/:slug",
        lazy: async () => ({ Component: (await import("@/pages/kegiatan-detail")).default }),
      },
      {
        path: "berita",
        lazy: async () => ({ Component: (await import("@/pages/berita")).default }),
      },
      {
        path: "berita/:slug",
        lazy: async () => ({ Component: (await import("@/pages/berita-detail")).default }),
      },
      {
        path: "galeri",
        lazy: async () => ({ Component: (await import("@/pages/galeri")).default }),
      },
      {
        path: "ppdb",
        lazy: async () => ({ Component: (await import("@/pages/ppdb")).default }),
      },
      {
        path: "kontak",
        lazy: async () => ({ Component: (await import("@/pages/kontak")).default }),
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
        // Printable receipt for one invoice. Deliberately outside the admin
        // layout so the printed sheet carries only the kwitansi.
        path: "admin/tagihan/:invoiceId/kwitansi",
        lazy: async () => ({ Component: (await import("@/pages/admin/kwitansi")).default }),
      },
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
            // SPEC §5.6: setoran entry, per-santri progress, halaqah recap.
            path: "hafalan",
            lazy: async () => ({ Component: (await import("@/pages/admin/hafalan")).default }),
          },
          {
            // SPEC §5.9: daily attendance sheet and monthly recap.
            path: "absensi",
            lazy: async () => ({ Component: (await import("@/pages/admin/absensi")).default }),
          },
          {
            // SPEC §5.8: weekly timetable grid with conflict detection.
            path: "jadwal",
            lazy: async () => ({ Component: (await import("@/pages/admin/jadwal")).default }),
          },
          {
            // SPEC §5.7: non-graded MDA/TPA lesson tracking (delivery-order gap
            // in §9 — see the AGENTS.md note).
            path: "materi",
            lazy: async () => ({ Component: (await import("@/pages/admin/materi")).default }),
          },
          {
            // SPEC §5.11: fee types and the monthly finance recap.
            path: "keuangan",
            lazy: async () => ({ Component: (await import("@/pages/admin/keuangan")).default }),
          },
          {
            // SPEC §5.11: invoice worklist, payments and arrears.
            path: "tagihan",
            lazy: async () => ({ Component: (await import("@/pages/admin/tagihan")).default }),
          },
          {
            // SPEC §5.12: online admission review and conversion to santri.
            path: "ppdb",
            lazy: async () => ({ Component: (await import("@/pages/admin/ppdb")).default }),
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
