import { describe, expect, it } from "vitest";

import { PUBLIC_NAV_LINKS } from "@/lib/site";
import { CONTENT_FIELDS, contentFieldsFor } from "@/lib/content-fields";
import {
  ADMIN_CONTENT_MODULES,
  ADMIN_CONTENT_NAV,
  ADMIN_NAV,
  CONTENT_ADMIN_ROOT,
  CONTENT_ROUTE_BY_TAB,
  CONTENT_TAB_ICONS,
  FLAT_ADMIN_NAV,
  contentAdminRoute,
  getAdminBreadcrumbs,
} from "@/lib/nav";

describe("admin navigation", () => {
  it("has no duplicate routes", () => {
    const routes = FLAT_ADMIN_NAV.map((item) => item.to);
    expect(new Set(routes).size).toBe(routes.length);
  });

  it("keeps every route under /admin", () => {
    for (const item of FLAT_ADMIN_NAV) {
      expect(item.to.startsWith("/admin")).toBe(true);
    }
  });

  it("gives every group at least one item", () => {
    for (const group of ADMIN_NAV) {
      expect(group.items.length).toBeGreaterThan(0);
    }
  });

  it("has exactly one group for website content", () => {
    const groups = ADMIN_NAV.filter((group) =>
      group.items.some((i) => i.to.startsWith(CONTENT_ADMIN_ROOT)),
    );
    expect(groups).toHaveLength(1);
    expect(groups[0].title).toBe("Konten Website");
  });
});

describe("content modules mirror the public navbar", () => {
  it("creates one admin module per public navbar tab", () => {
    expect(ADMIN_CONTENT_MODULES).toHaveLength(PUBLIC_NAV_LINKS.length);
    expect(ADMIN_CONTENT_MODULES.map((m) => m.tab)).toEqual(PUBLIC_NAV_LINKS.map((l) => l.to));
    expect(ADMIN_CONTENT_MODULES.map((m) => m.label)).toEqual(PUBLIC_NAV_LINKS.map((l) => l.label));
  });

  it("gives every tab an icon", () => {
    for (const link of PUBLIC_NAV_LINKS) {
      expect(CONTENT_TAB_ICONS[link.to], `missing icon for ${link.to}`).toBeDefined();
    }
  });

  it("routes every module under the content root", () => {
    for (const module of ADMIN_CONTENT_MODULES) {
      expect(module.to.startsWith(`${CONTENT_ADMIN_ROOT}/`)).toBe(true);
    }
  });

  it("gives the landing tab an explicit slug, since it has no path segment", () => {
    expect(contentAdminRoute("/")).toBe(`${CONTENT_ADMIN_ROOT}/beranda`);
  });

  it("nests other tabs under the content root", () => {
    expect(contentAdminRoute("/berita")).toBe(`${CONTENT_ADMIN_ROOT}/berita`);
  });

  it("exposes a reverse lookup for every tab", () => {
    for (const link of PUBLIC_NAV_LINKS) {
      expect(CONTENT_ROUTE_BY_TAB[link.to]).toBe(contentAdminRoute(link.to));
    }
  });

  it("puts every content module in the sidebar list", () => {
    expect(ADMIN_CONTENT_NAV.map((item) => item.to)).toEqual(
      ADMIN_CONTENT_MODULES.map((module) => module.to),
    );
    expect(ADMIN_CONTENT_NAV.map((item) => item.icon)).toEqual(
      ADMIN_CONTENT_MODULES.map((module) => module.icon),
    );
  });
});

describe("content field manifest", () => {
  it("declares fields for every public tab", () => {
    for (const link of PUBLIC_NAV_LINKS) {
      expect(contentFieldsFor(link.to).length, `no fields for ${link.to}`).toBeGreaterThan(0);
    }
  });

  it("returns an empty list for an unknown tab", () => {
    expect(contentFieldsFor("/tidak-ada")).toEqual([]);
  });

  it("declares no fields for tabs outside the navbar", () => {
    for (const tab of Object.keys(CONTENT_FIELDS)) {
      expect(
        PUBLIC_NAV_LINKS.some((link) => link.to === tab),
        `stray tab ${tab}`,
      ).toBe(true);
    }
  });
});

describe("getAdminBreadcrumbs", () => {
  it("returns a single crumb on the dashboard", () => {
    expect(getAdminBreadcrumbs("/admin")).toEqual([{ label: "Dashboard" }]);
  });

  it("prefixes a Dashboard link on child routes", () => {
    expect(getAdminBreadcrumbs("/admin/santri")).toEqual([
      { label: "Dashboard", to: "/admin" },
      { label: "Data Santri" },
    ]);
  });

  it("matches nested routes back to their parent module", () => {
    expect(getAdminBreadcrumbs("/admin/santri/123/edit")).toEqual([
      { label: "Dashboard", to: "/admin" },
      { label: "Data Santri" },
    ]);
  });

  it("labels a content module by its public tab name", () => {
    expect(getAdminBreadcrumbs("/admin/konten/berita")).toEqual([
      { label: "Dashboard", to: "/admin" },
      { label: "Berita" },
    ]);
  });

  it("falls back to Dashboard for unknown paths", () => {
    expect(getAdminBreadcrumbs("/admin/tidak-ada")).toEqual([{ label: "Dashboard" }]);
  });
});
