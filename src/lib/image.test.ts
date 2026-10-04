import { describe, expect, it } from "vitest";

import { formatBytes } from "@/lib/image";

describe("formatBytes", () => {
  it("shows raw bytes below 1 KB", () => {
    expect(formatBytes(512)).toBe("512 B");
  });

  it("switches to KB above 1 KB", () => {
    expect(formatBytes(2048)).toBe("2 KB");
  });

  it("switches to MB above 1 MB", () => {
    expect(formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
  });
});
