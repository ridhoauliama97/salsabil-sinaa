import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";

interface Row {
  id: string;
  nama: string;
  unit: string;
  juz: number;
}

const ROWS: Row[] = [
  { id: "1", nama: "Ahmad Fauzan", unit: "TPA", juz: 8 },
  { id: "2", nama: "Siti Nur Halimah", unit: "MDA", juz: 12 },
  { id: "3", nama: "Abdullah Faqih", unit: "RA", juz: 2 },
];

const COLUMNS: DataTableColumn<Row>[] = [
  {
    id: "nama",
    header: "Nama",
    sortValue: (row) => row.nama,
    searchText: (row) => row.nama,
    cell: (row) => row.nama,
  },
  {
    id: "unit",
    header: "Unit",
    sortValue: (row) => row.unit,
    searchText: (row) => row.unit,
    cell: (row) => row.unit,
  },
  {
    id: "juz",
    header: "Juz",
    sortValue: (row) => row.juz,
    align: "right",
    cell: (row) => row.juz,
  },
];

function renderTable(overrides: Partial<React.ComponentProps<typeof DataTable<Row>>> = {}) {
  return render(
    <DataTable
      columns={COLUMNS}
      rows={ROWS}
      getRowId={(row) => row.id}
      caption="Data Santri"
      searchLabel="Santri"
      pageSize={10}
      {...overrides}
    />,
  );
}

/** Row names currently rendered in the body, in order. */
function renderedNames() {
  const body = screen.getByRole("table").querySelectorAll("tbody tr");
  return Array.from(body)
    .map((row) => row.querySelector("td")?.textContent ?? "")
    .filter(Boolean);
}

describe("DataTable in manual (server-side) mode", () => {
  const MANUAL_COLUMNS: DataTableColumn<Row>[] = [
    { id: "nama", header: "Nama", sortValue: (row) => row.nama, cell: (row) => row.nama },
    {
      id: "juz",
      header: "Juz",
      sortValue: (row) => row.juz,
      align: "right",
      cell: (row) => row.juz,
    },
  ];

  const PAGE: Row[] = [{ id: "a", nama: "Solo", unit: "TPA", juz: 3 }];

  function renderManual(overrides: Record<string, unknown> = {}) {
    const onPageChange = vi.fn();
    const onSortChange = vi.fn();
    const onSearchChange = vi.fn();

    render(
      <DataTable
        manual
        columns={MANUAL_COLUMNS}
        rows={PAGE}
        totalRows={45}
        getRowId={(row) => row.id}
        caption="Data Santri"
        searchLabel="Santri"
        page={2}
        pageSize={10}
        onPageChange={onPageChange}
        onSortChange={onSortChange}
        onSearchChange={onSearchChange}
        {...overrides}
      />,
    );

    return { onPageChange, onSortChange, onSearchChange };
  }

  it("renders rows exactly as given, without slicing to the page", () => {
    renderManual();
    // A local table would slice page 2 to []; manual mode must show the row.
    expect(renderedNames()).toEqual(["Solo"]);
  });

  it("paginates against totalRows, not the page length", () => {
    renderManual();
    expect(screen.getByText("Menampilkan 11–20 dari 45 data")).toBeInTheDocument();
    expect(screen.getByText("2 / 5")).toBeInTheDocument();
  });

  it("reports page intent instead of paginating locally", async () => {
    const user = userEvent.setup();
    const { onPageChange } = renderManual();

    await user.click(screen.getByRole("button", { name: "Berikutnya" }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("reports sort intent with the next direction", async () => {
    const user = userEvent.setup();
    const { onSortChange } = renderManual();

    await user.click(screen.getByRole("button", { name: /Nama/ }));
    expect(onSortChange).toHaveBeenCalledWith("nama", "asc");

    await user.click(screen.getByRole("button", { name: /Juz/ }));
    expect(onSortChange).toHaveBeenCalledWith("juz", "asc");
  });

  it("marks the server-side sort column via aria-sort", () => {
    renderManual({ sortColumnId: "nama", sortDirection: "desc" });
    expect(screen.getByRole("columnheader", { name: /Nama/ })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });

  it("reports the debounced search text to the parent", async () => {
    const user = userEvent.setup();
    const { onSearchChange } = renderManual();

    await user.type(screen.getByRole("searchbox"), "siti");
    await waitFor(() => expect(onSearchChange).toHaveBeenCalledWith("siti"));
  });

  it("shows the empty state when the parent returns no rows", () => {
    renderManual({ rows: [], totalRows: 0 });
    expect(screen.getByText("Belum ada data")).toBeInTheDocument();
  });
});

describe("DataTable", () => {
  it("renders a caption and all rows", () => {
    renderTable();
    expect(screen.getByText("Data Santri")).toBeInTheDocument();
    expect(renderedNames()).toEqual(["Ahmad Fauzan", "Siti Nur Halimah", "Abdullah Faqih"]);
  });

  it("shows an empty state when there are no rows", () => {
    renderTable({ rows: [], emptyTitle: "Belum ada Santri" });
    expect(screen.getByText("Belum ada Santri")).toBeInTheDocument();
  });

  it("sorts ascending on first click and marks the header aria-sort", async () => {
    const user = userEvent.setup();
    renderTable();

    await user.click(screen.getByRole("button", { name: /Nama/ }));
    expect(renderedNames()).toEqual(["Abdullah Faqih", "Ahmad Fauzan", "Siti Nur Halimah"]);
    expect(screen.getByRole("columnheader", { name: /Nama/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
  });

  it("reverses order on the second click and clears on the third", async () => {
    const user = userEvent.setup();
    renderTable();

    const header = screen.getByRole("button", { name: /Nama/ });
    await user.click(header);
    await user.click(header);
    expect(renderedNames()).toEqual(["Siti Nur Halimah", "Ahmad Fauzan", "Abdullah Faqih"]);
    expect(screen.getByRole("columnheader", { name: /Nama/ })).toHaveAttribute(
      "aria-sort",
      "descending",
    );

    await user.click(header);
    expect(screen.getByRole("columnheader", { name: /Nama/ })).not.toHaveAttribute("aria-sort");
  });

  it("filters rows through the debounced search box", async () => {
    const user = userEvent.setup();
    renderTable();

    await user.type(screen.getByRole("searchbox"), "siti");
    // The filter is debounced, so wait for the row to disappear rather than
    // asserting immediately.
    await waitFor(() => expect(screen.queryByText("Ahmad Fauzan")).not.toBeInTheDocument());
    expect(screen.getByText("Siti Nur Halimah")).toBeInTheDocument();
  });

  it("reports when a search has no matches", async () => {
    const user = userEvent.setup();
    renderTable();

    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(await screen.findByText(/Tidak ada hasil untuk "zzz"/)).toBeInTheDocument();
  });

  it("paginates and reports the visible range", () => {
    renderTable({ rows: [...ROWS, ...ROWS.map((r) => ({ ...r, id: `${r.id}x` }))], pageSize: 2 });
    expect(screen.getByText("Menampilkan 1–2 dari 6 data")).toBeInTheDocument();
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });

  it("disables the previous button on the first page", () => {
    renderTable();
    expect(screen.getByRole("button", { name: "Sebelumnya" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Berikutnya" })).toBeDisabled();
  });

  it("moves to the next page", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 5 }, (_, i) => ({
      id: String(i),
      nama: `Santri ${String.fromCharCode(65 + i)}`,
      unit: "TPA",
      juz: i,
    }));
    renderTable({ rows: many, pageSize: 2 });

    await user.click(screen.getByRole("button", { name: "Berikutnya" }));
    expect(screen.getByText("Menampilkan 3–4 dari 5 data")).toBeInTheDocument();
  });

  it("hides columns marked defaultHidden and offers them in the columns menu", async () => {
    const user = userEvent.setup();
    const columns: DataTableColumn<Row>[] = [
      COLUMNS[0],
      { ...COLUMNS[1], defaultHidden: true },
      COLUMNS[2],
    ];
    const { container } = renderTable({ columns });

    const table = container.querySelector("table");
    if (!table) throw new Error("table not rendered");
    expect(within(table).queryByText("Unit")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Kolom/ }));
    const menu = await screen.findByRole("menu");
    await user.click(within(menu).getByRole("menuitemcheckbox", { name: "Unit" }));

    // The column is back in the table body (the menu item shares its label).
    expect(within(table as HTMLElement).getAllByText("Unit").length).toBeGreaterThan(0);
  });

  it("renders skeleton rows while loading and hides the empty state", () => {
    const { container } = renderTable({ loading: true, rows: [] });
    expect(container.querySelectorAll("tbody tr")).toHaveLength(6);
    expect(screen.queryByText("Belum ada data")).not.toBeInTheDocument();
  });

  it("calls onRowClick for pointer and keyboard activation", async () => {
    const user = userEvent.setup();
    const clicked: string[] = [];
    renderTable({
      onRowClick: (row: Row) => clicked.push(row.id),
      getRowId: (row: Row) => row.id,
    });

    const firstRow = screen.getByText("Ahmad Fauzan").closest("tr");
    if (!firstRow) throw new Error("row not found");

    await user.click(firstRow);
    expect(clicked).toEqual(["1"]);

    firstRow.focus();
    await user.keyboard("{Enter}");
    expect(clicked).toEqual(["1", "1"]);
  });
});
