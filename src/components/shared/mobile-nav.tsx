import { Link, NavLink } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PUBLIC_NAV_LINKS } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { RefObject } from "react";

/**
 * Mobile navigation drawer. Radix's dialog primitives are heavy and only small
 * screens ever open this, so the sheet lives in its own chunk: prefetched while
 * idle and mounted on the first tap (SPEC §7). It stays mounted afterwards so
 * the close animation keeps playing.
 */
export function MobileNav({
  open,
  onClose,
  triggerRef,
}: {
  open: boolean;
  onClose: () => void;
  /** The eager hamburger button, which Radix cannot find on its own. */
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="w-72"
        // Keyboard users must land back on the button they opened the drawer
        // with — there is no Radix trigger to restore focus to.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
        }}
      >
        <SheetHeader>
          <SheetTitle className="text-left">Menu</SheetTitle>
        </SheetHeader>
        <nav aria-label="Menu seluler" className="mt-6 overflow-y-auto">
          <ul className="flex flex-col gap-1">
            {PUBLIC_NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.to === "/"}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      "block rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive && "bg-secondary text-primary",
                    )
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <Button asChild className="mt-4 w-full">
            <Link to="/login" onClick={onClose}>
              Login
            </Link>
          </Button>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
