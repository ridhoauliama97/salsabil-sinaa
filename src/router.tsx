import { createBrowserRouter } from "react-router-dom";

import { PublicLayout } from "@/layouts/public-layout";
import Beranda from "@/pages/beranda";
import { RoleGuard } from "@/components/auth/role-guard";
import { ErrorPage } from "@/pages/error-page";
import { NotFound } from "@/pages/not-found";
import { ADMIN_CONTENT_MODULES } from "@/lib/nav";

/**
 * Lazy loader per public tab for the admin content modules (§5.14), keyed by
 * the tab path. Every entry in `PUBLIC_NAV_LINKS` must have one — the loop
 * below throws at startup otherwise (mirrors the CONTENT_TAB_ICONS check in
 * nav.test.ts).
 */
const CONTENT_PAGES: Record<string, () => Promise<{ default: React.ComponentType }>> = {
  "/": () => import("@/pages/admin/konten/beranda"),
  "/tentang": () => import("@/pages/admin/konten/tentang"),
  "/visi-misi": () => import("@/pages/admin/konten/visi-misi"),
  "/program": () => import("@/pages/admin/konten/program"),
  "/kegiatan": () => import("@/pages/admin/konten/kegiatan"),
  "/berita": () => import("@/pages/admin/konten/berita"),
  "/galeri": () => import("@/pages/admin/konten/galeri"),
  "/ppdb": () => import("@/pages/admin/konten/ppdb"),
  "/kontak": () => import("@/pages/admin/konten/kontak"),
};

for (const module of ADMIN_CONTENT_MODULES) {
  if (!CONTENT_PAGES[module.tab]) {
    throw new Error(`Tidak ada halaman admin konten untuk tab ${module.tab}`);
  }
}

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
        // The landing route is imported eagerly: it is the first paint on `/`,
        // and a lazy chunk would add a whole network level to FCP (SPEC §7).
        index: true,
        element: <Beranda />,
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
    lazy: async () => ({ Component: (await import("@/layouts/auth-layout")).AuthLayout }),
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
        lazy: async () => ({ Component: (await import("@/layouts/admin-layout")).AdminLayout }),
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import("@/pages/admin/dashboard")).default }),
          },
          {
            // SPEC §5.2: santri records.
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
            // SPEC §5.13: announcements targeted at roles and units.
            path: "pengumuman",
            lazy: async () => ({ Component: (await import("@/pages/admin/pengumuman")).default }),
          },
          {
            // SPEC §5.14: admin index for the per-tab content modules.
            path: "konten",
            lazy: async () => ({
              Component: (await import("@/pages/admin/konten/overview")).default,
            }),
          },
          // One module per public navbar tab (SPEC §5.14).
          ...ADMIN_CONTENT_MODULES.map((module) => ({
            path: module.to.slice("/admin/".length),
            lazy: async () => ({ Component: (await CONTENT_PAGES[module.tab]()).default }),
          })),
          {
            // SPEC §5.16: academic years with one active row.
            path: "tahun-ajaran",
            lazy: async () => ({
              Component: (await import("@/pages/admin/tahun-ajaran")).default,
            }),
          },
          {
            // SPEC §5.15: accounts, roles and activation.
            path: "pengguna",
            lazy: async () => ({ Component: (await import("@/pages/admin/pengguna")).default }),
          },
          {
            // SPEC §5.16: school identity, logo and bank details.
            path: "pengaturan",
            lazy: async () => ({ Component: (await import("@/pages/admin/pengaturan")).default }),
          },
          {
            // SPEC §5.17: append-only audit trail.
            path: "log-aktivitas",
            lazy: async () => ({
              Component: (await import("@/pages/admin/log-aktivitas")).default,
            }),
          },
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
