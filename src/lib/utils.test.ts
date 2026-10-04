import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
  it("joins class names", () => {
    expect(cn("px-2", "text-sm")).toBe("px-2 text-sm");
  });

  it("drops falsy values", () => {
    // Typed booleans rather than literals, so the intent survives
    // no-constant-binary-expression.
    const hidden: boolean = false;
    const missing: string | undefined = undefined;
    expect(cn("px-2", hidden && "hidden", missing, null, "")).toBe("px-2");
  });

  it("resolves conflicting tailwind utilities, keeping the last one", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-sm text-muted-foreground", "text-lg")).toBe("text-muted-foreground text-lg");
  });

  it("supports conditional objects and arrays", () => {
    expect(cn(["a", "b"], { c: true, d: false })).toBe("a b c");
  });
});
