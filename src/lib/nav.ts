import {
  BookOpenCheck,
  BookText,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  Globe,
  GraduationCap,
  Home,
  Images,
  LayoutDashboard,
  MapPin,
  Megaphone,
  Newspaper,
  ScrollText,
  Settings,
  Target,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { PUBLIC_NAV_LINKS } from "@/lib/site";

export interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  matchPrefixes?: string[];
}

export interface AdminNavGroup {
  title: string;
  items: AdminNavItem[];
}

/** Admin root for the per-tab content modules. */
export const CONTENT_ADMIN_ROOT = "/admin/konten";

/**
 * Icon per public tab (SPEC §3 navbar).
 *
 * Keyed by the tab's public `to`. `nav.test.ts` asserts this covers every entry in
 * `PUBLIC_NAV_LINKS`, so a new navbar tab cannot ship without an admin module.
 */
export const CONTENT_TAB_ICONS: Record<string, LucideIcon> = {
  "/": Home,
  "/tentang": BookText,
  "/visi-misi": Target,
  "/program": GraduationCap,
  "/kegiatan": CalendarDays,
  "/berita": Newspaper,
  "/galeri": Images,
  "/ppdb": UserPlus,
  "/kontak": MapPin,
};

/**
 * Admin route for a public tab, e.g. `/` -> `/admin/konten/beranda`.
 * The landing tab needs an explicit slug because it has no path segment.
 */
export function contentAdminRoute(tabPath: string): string {
  if (tabPath === "/") return `${CONTENT_ADMIN_ROOT}/beranda`;
  return `${CONTENT_ADMIN_ROOT}${tabPath}`;
}

export interface AdminContentModule {
  /** Public tab this module owns, e.g. "/berita". */
  tab: string;
  label: string;
  to: string;
  icon: LucideIcon;
}

/**
 * One admin content module per public navbar tab (SPEC §3 + SPEC §5.14).
 *
 * Derived from `PUBLIC_NAV_LINKS` rather than hand-listed, so the sidebar,
 * the routes, and the public navbar stay in lockstep by construction.
 */
export const ADMIN_CONTENT_MODULES: AdminContentModule[] = PUBLIC_NAV_LINKS.map((link) => ({
  tab: link.to,
  label: link.label,
  to: contentAdminRoute(link.to),
  icon: CONTENT_TAB_ICONS[link.to] ?? Globe,
}));

/** Sidebar entries for the content modules. */
export const ADMIN_CONTENT_NAV: AdminNavItem[] = ADMIN_CONTENT_MODULES.map(
  ({ label, to, icon }) => ({
    to,
    label,
    icon,
  }),
);

/**
 * Sidebar structure (SPEC §5). Groups map to the delivery steps so the order
 * stays predictable as modules are added.
 */
export const ADMIN_NAV: AdminNavGroup[] = [
  {
    title: "Utama",
    items: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Data",
    items: [
      { to: "/admin/santri", label: "Data Santri", icon: GraduationCap },
      { to: "/admin/ustadz", label: "Ustadz & Staf", icon: Users },
      { to: "/admin/unit-kelas", label: "Unit & Kelas", icon: Users },
      { to: "/admin/halaqah", label: "Halaqah", icon: Users },
    ],
  },
  {
    title: "Kegiatan",
    items: [
      { to: "/admin/hafalan", label: "Hafalan", icon: BookOpenCheck },
      { to: "/admin/materi", label: "Materi MDA/TPA", icon: BookOpenCheck },
      { to: "/admin/absensi", label: "Absensi", icon: ClipboardCheck },
      { to: "/admin/jadwal", label: "Jadwal Kegiatan", icon: CalendarDays },
    ],
  },
  {
    title: "Administrasi",
    items: [
      { to: "/admin/keuangan", label: "Keuangan (SPP)", icon: Wallet },
      { to: "/admin/tagihan", label: "Tagihan", icon: CreditCard },
      { to: "/admin/ppdb", label: "PPDB", icon: UserPlus },
      { to: "/admin/pengumuman", label: "Pengumuman", icon: Megaphone },
    ],
  },
  {
    title: "Konten Website",
    items: ADMIN_CONTENT_NAV,
  },
  {
    title: "Sistem",
    items: [
      { to: "/admin/tahun-ajaran", label: "Tahun Ajaran", icon: CalendarDays },
      { to: "/admin/pengguna", label: "Pengguna", icon: Users },
      { to: "/admin/pengaturan", label: "Pengaturan", icon: Settings },
      { to: "/admin/log-aktivitas", label: "Log Aktivitas", icon: ScrollText },
    ],
  },
];

export const FLAT_ADMIN_NAV: AdminNavItem[] = ADMIN_NAV.flatMap((group) => group.items);

/**
 * Reverse lookup: public tab path -> admin content route. Used by the public
 * pages to point editors at the module that owns their content.
 */
export const CONTENT_ROUTE_BY_TAB: Record<string, string> = Object.fromEntries(
  PUBLIC_NAV_LINKS.map((link) => [link.to, contentAdminRoute(link.to)]),
);

/**
 * Breadcrumb trail for the current admin path, derived from `ADMIN_NAV` so the
 * sidebar and the crumbs can never disagree.
 */
export function getAdminBreadcrumbs(pathname: string): { label: string; to?: string }[] {
  // Ignore a trailing slash so `/admin/santri/` matches the same module.
  const path = pathname.replace(/\/+$/, "") || "/admin";

  // Prefer an exact route, then the most specific (longest) prefix. Without the
  // length sort, every child route would match "/admin" first and collapse to a
  // single "Dashboard" crumb.
  const match =
    FLAT_ADMIN_NAV.find((item) => item.to === path) ??
    FLAT_ADMIN_NAV.filter((item) => path.startsWith(`${item.to}/`)).sort(
      (a, b) => b.to.length - a.to.length,
    )[0];

  const crumbs: { label: string; to?: string }[] = [];
  if (match && match.to !== "/admin") {
    crumbs.push({ label: "Dashboard", to: "/admin" });
  }
  crumbs.push({ label: match?.label ?? "Dashboard" });
  return crumbs;
}
