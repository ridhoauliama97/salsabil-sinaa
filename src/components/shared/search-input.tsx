import { useEffect, useId, useRef, useState } from "react";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  /** Label for screen readers. Defaults to the placeholder. */
  label?: string;
  className?: string;
  /** Debounce in ms. SPEC §7 asks for 300ms. Pass 0 to disable. */
  debounceMs?: number;
}

/**
 * Debounced search box. The visible input stays responsive while the callback
 * only fires after the user stops typing, so we don't query on every keystroke.
 *
 * Two details keep it correct:
 * - The callback is held in a ref, so an inline arrow from the parent can't
 *   reset the timer on every re-render.
 * - `lastEmitted` records what we handed to the parent, so the `value` → `draft`
 *   sync never echoes our own stale emit back into the input. Without this, a
 *   late-firing timer after "clear" resurrects the text the user just removed.
 */
export function SearchInput({
  value,
  onValueChange,
  placeholder = "Cari…",
  label,
  className,
  debounceMs = 300,
}: SearchInputProps) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const lastEmitted = useRef<string | null>(null);
  const onValueChangeRef = useRef(onValueChange);

  useEffect(() => {
    onValueChangeRef.current = onValueChange;
  }, [onValueChange]);

  // Adopt external changes (e.g. a "reset filter" button), but ignore the echo
  // of our own emit.
  useEffect(() => {
    if (value !== lastEmitted.current) setDraft(value);
  }, [value]);

  useEffect(() => {
    if (draft === value) return;

    if (debounceMs <= 0) {
      lastEmitted.current = draft;
      onValueChangeRef.current(draft);
      return;
    }

    const timer = window.setTimeout(() => {
      lastEmitted.current = draft;
      onValueChangeRef.current(draft);
    }, debounceMs);

    return () => window.clearTimeout(timer);
  }, [draft, value, debounceMs]);

  /**
   * Explicit clear only resets the draft; the emit flows through the same
   * debounce effect as typing.
   *
   * Emitting here synchronously is a trap: a debounce that is still in flight
   * will commit its own value afterwards, and because `lastEmitted` was already
   * rewritten the `value` → `draft` sync mistakes that stale value for an
   * external change and restores the text the user just cleared.
   */
  const clear = () => setDraft("");

  return (
    <div className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        id={id}
        type="search"
        role="searchbox"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="pl-9 pr-9"
      />
      {draft ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={clear}
          aria-label="Bersihkan pencarian"
          className="absolute right-0 top-1/2 h-9 w-9 -translate-y-1/2"
        >
          <X className="h-4 w-4" />
        </Button>
      ) : null}
    </div>
  );
}
