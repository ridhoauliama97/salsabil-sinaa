import { describe, expect, it } from "vitest";

import { ADMIN_NAV, FLAT_ADMIN_NAV, getAdminBreadcrumbs } from "@/lib/nav";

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

  it("falls back to Dashboard for unknown paths", () => {
    expect(getAdminBreadcrumbs("/admin/tidak-ada")).toEqual([{ label: "Dashboard" }]);
  });
});
