import {
  BookOpenCheck,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  ScrollText,
  Settings,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Matches the Data Santri route family. */
  matchPrefixes?: string[];
}

export interface AdminNavGroup {
  title: string;
  items: AdminNavItem[];
}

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
      { to: "/admin/konten", label: "Konten Website", icon: Globe },
    ],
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
