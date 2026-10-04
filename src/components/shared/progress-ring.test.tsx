import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProgressRing } from "@/components/shared/progress-ring";

describe("ProgressRing", () => {
  it("exposes progress to assistive technology", () => {
    render(<ProgressRing value={18} max={30} caption="18 dari 30 juz" />);

    const progressbar = screen.getByRole("progressbar");
    expect(progressbar).toHaveAttribute("aria-valuenow", "18");
    expect(progressbar).toHaveAttribute("aria-valuemax", "30");
    expect(screen.getByText("60%")).toBeInTheDocument();
    expect(screen.getByText("18 dari 30 juz")).toBeInTheDocument();
  });

  it("clamps values above the maximum", () => {
    render(<ProgressRing value={99} max={30} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "30");
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  it("clamps negative values", () => {
    render(<ProgressRing value={-5} max={30} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  it("does not divide by zero when max is 0", () => {
    render(<ProgressRing value={0} max={0} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "1");
    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  it("uses a custom accessible label", () => {
    render(<ProgressRing value={5} max={30} label="Progres hafalan Santri" />);
    expect(screen.getByRole("progressbar", { name: "Progres hafalan Santri" })).toBeInTheDocument();
  });
});
