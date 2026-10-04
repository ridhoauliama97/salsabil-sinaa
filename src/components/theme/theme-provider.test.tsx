import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { ThemeProvider } from "@/components/theme/theme-provider";
import { THEME_STORAGE_KEY, useTheme } from "@/components/theme/theme-context";

function Probe() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="resolved">{resolvedTheme}</span>
      <button type="button" onClick={() => setTheme("dark")}>
        gelap
      </button>
      <button type="button" onClick={() => setTheme("light")}>
        terang
      </button>
    </div>
  );
}

function renderProbe() {
  return render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
}

describe("ThemeProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";
  });

  it("defaults to following the system preference", () => {
    renderProbe();
    expect(screen.getByTestId("theme")).toHaveTextContent("system");
  });

  it("applies the dark class and persists the choice", async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(screen.getByRole("button", { name: "gelap" }));

    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(screen.getByTestId("resolved")).toHaveTextContent("dark");
  });

  it("removes the dark class when switching back to light", async () => {
    const user = userEvent.setup();
    renderProbe();

    await user.click(screen.getByRole("button", { name: "gelap" }));
    await user.click(screen.getByRole("button", { name: "terang" }));

    expect(document.documentElement).not.toHaveClass("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("restores a persisted theme on mount", async () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    renderProbe();

    await waitFor(() => expect(document.documentElement).toHaveClass("dark"));
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
  });

  it("resolves `system` to light when the OS prefers light", () => {
    renderProbe();
    // setup.ts stubs matchMedia with matches: false => light.
    expect(screen.getByTestId("resolved")).toHaveTextContent("light");
  });
});
