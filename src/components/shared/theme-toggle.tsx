import { lazy, Suspense, useEffect, useState } from "react";
import type { ComponentProps } from "react";
import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { onIdle } from "@/lib/idle";

/**
 * Radix's menu primitives are the largest single thing the public header used
 * to carry into the first paint, and a theme switch is rare — so the dropdown
 * loads on demand, and the chunk idles in right after the first paint (SPEC §7).
 */
const ThemeMenu = lazy(() =>
  import("@/components/shared/theme-menu").then((module) => ({ default: module.ThemeMenu })),
);

/**
 * The trigger button. Rendered identically before and after the dropdown chunk
 * arrives, so arming the toggle never moves anything on screen.
 */
export function ThemeToggleButton({ className, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Ubah tema tampilan"
      className={className}
      {...props}
    >
      <Sun className="h-4 w-4 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Ubah tema tampilan</span>
    </Button>
  );
}

/** Persisted light/dark/system switch (SPEC §2). */
export function ThemeToggle({ className }: { className?: string }) {
  const [armed, setArmed] = useState(false);

  // Warm the chunk while the page is idle: the first click then opens without
  // waiting on the network, while the chunk stays off the critical path.
  useEffect(() => {
    onIdle(() => {
      void import("@/components/shared/theme-menu");
    });
  }, []);

  if (!armed) {
    return <ThemeToggleButton className={className} onClick={() => setArmed(true)} />;
  }

  return (
    <Suspense fallback={<ThemeToggleButton className={className} disabled />}>
      <ThemeMenu className={className} />
    </Suspense>
  );
}
