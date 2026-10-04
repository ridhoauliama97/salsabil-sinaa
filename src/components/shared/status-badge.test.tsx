import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusBadge, UnitBadge } from "@/components/shared/status-badge";

describe("StatusBadge", () => {
  it("renders the Indonesian label for a student status", () => {
    render(<StatusBadge category="student" value="aktif" />);
    expect(screen.getByText("Aktif")).toBeInTheDocument();
  });

  it("maps quality statuses to the expected wording", () => {
    render(<StatusBadge category="quality" value="perlu_diulang" />);
    expect(screen.getByText("Perlu Diulang")).toBeInTheDocument();
  });

  it("maps attendance statuses", () => {
    render(<StatusBadge category="attendance" value="alpha" />);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
  });

  it("renders PPDB admission statuses", () => {
    render(<StatusBadge category="admission" value="diterima" />);
    expect(screen.getByText("Diterima")).toBeInTheDocument();
  });

  it("renders payment statuses", () => {
    render(<StatusBadge category="payment" value="belum" />);
    expect(screen.getByText("Belum Lunas")).toBeInTheDocument();
  });

  it("renders nothing for an unknown value instead of crashing a table cell", () => {
    const { container } = render(<StatusBadge category="student" value={"tidak-ada" as never} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("UnitBadge", () => {
  it("shows the short unit code", () => {
    render(<UnitBadge unit="MDA" />);
    expect(screen.getByText("MDA")).toBeInTheDocument();
  });
});
