import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown, Columns3, Inbox } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { SearchInput } from "@/components/shared/search-input";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  id: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  /** Return a comparable primitive to enable sorting on this column. */
  sortValue?: (row: T) => string | number;
  /** Text this column contributes to the free-text filter. */
  searchText?: (row: T) => string;
  align?: "left" | "center" | "right";
  /** Start hidden; the user can enable it from the "Kolom" menu. */
  defaultHidden?: boolean;
  /** Keep out of the columns menu entirely (e.g. a fixed actions column). */
  hideable?: boolean;
  /** Extra class on both the header and body cells. */
  className?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** Screen-reader caption describing the table. */
  caption: string;
  /** Enables the toolbar search box when provided. */
  searchLabel?: string;
  /** Overrides the default free-text matching. */
  searchFilter?: (row: T, query: string) => boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  loading?: boolean;
  skeletonRows?: number;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  /** Extra controls rendered on the right of the toolbar. */
  toolbarExtra?: React.ReactNode;
  className?: string;
}

type SortDirection = "asc" | "desc";

interface SortState {
  columnId: string;
  direction: SortDirection;
}

const ALIGN_CLASS = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

/**
 * The table used by every admin module (SPEC §2): sorting, debounced filtering,
 * pagination and column visibility.
 *
 * Filtering/sorting/pagination happen client-side on the `rows` you pass in.
 * When a module needs server-side pagination (SPEC §7), feed it one page of
 * rows and drive the footer with a `DataTable`-agnostic pager of its own.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowId,
  caption,
  searchLabel,
  searchFilter,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
  loading = false,
  skeletonRows = 6,
  onRowClick,
  emptyTitle = "Belum ada data",
  emptyDescription,
  emptyAction,
  toolbarExtra,
  className,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>(() =>
    columns.filter((column) => column.defaultHidden).map((column) => column.id),
  );

  const visibleColumns = useMemo(
    () => columns.filter((column) => !hiddenColumns.includes(column.id)),
    [columns, hiddenColumns],
  );

  // 1. Filter.
  const filteredRows = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return rows;

    if (searchFilter) return rows.filter((row) => searchFilter(row, trimmed));

    return rows.filter((row) => {
      const haystack = columns
        .map((column) => {
          if (column.searchText) return column.searchText(row);
          if (column.sortValue) return String(column.sortValue(row));
          return "";
        })
        .join(" ")
        .toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [rows, query, columns, searchFilter]);

  // 2. Sort.
  const sortedRows = useMemo(() => {
    if (!sort) return filteredRows;
    const column = columns.find((candidate) => candidate.id === sort.columnId);
    const sortValue = column?.sortValue;
    if (!sortValue) return filteredRows;

    const factor = sort.direction === "asc" ? 1 : -1;
    return [...filteredRows].sort((a, b) => {
      const left = sortValue(a);
      const right = sortValue(b);
      if (typeof left === "number" && typeof right === "number") {
        return (left - right) * factor;
      }
      return String(left).localeCompare(String(right), "id") * factor;
    });
  }, [filteredRows, sort, columns]);

  // 3. Paginate.
  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));

  // Clamp when the result set shrinks underneath us (filtering, deletion).
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const pageRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, page, pageSize]);

  const toggleSort = (columnId: string) => {
    setSort((current) => {
      if (current?.columnId !== columnId) return { columnId, direction: "asc" };
      if (current.direction === "asc") return { columnId, direction: "desc" };
      return null; // third click clears sorting
    });
    setPage(1);
  };

  const toggleColumn = (columnId: string) => {
    setHiddenColumns((current) =>
      current.includes(columnId) ? current.filter((id) => id !== columnId) : [...current, columnId],
    );
  };

  const firstRow = sortedRows.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastRow = Math.min(page * pageSize, sortedRows.length);
  const hideableColumns = columns.filter((column) => column.hideable !== false);

  return (
    <div className={cn("space-y-4", className)}>
      {searchLabel || toolbarExtra || hideableColumns.length > 1 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-xs">
            {searchLabel ? (
              <SearchInput
                value={query}
                onValueChange={(next) => {
                  setQuery(next);
                  setPage(1);
                }}
                placeholder={`Cari ${searchLabel.toLowerCase()}…`}
                label={`Cari ${searchLabel.toLowerCase()}`}
              />
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {toolbarExtra}
            {hideableColumns.length > 1 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Columns3 className="h-4 w-4" />
                    Kolom
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Tampilkan kolom</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {hideableColumns.map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={!hiddenColumns.includes(column.id)}
                      onCheckedChange={() => toggleColumn(column.id)}
                      onSelect={(event) => event.preventDefault()}
                    >
                      {typeof column.header === "string" ? column.header : column.id}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <caption className="sr-only">{caption}</caption>
          <TableHeader>
            <TableRow>
              {visibleColumns.map((column) => {
                const isSorted = sort?.columnId === column.id;
                return (
                  <TableHead
                    key={column.id}
                    className={cn(ALIGN_CLASS[column.align ?? "left"], column.className)}
                    aria-sort={
                      isSorted ? (sort.direction === "asc" ? "ascending" : "descending") : undefined
                    }
                  >
                    {column.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column.id)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded font-medium transition-colors hover:text-foreground",
                          isSorted && "text-primary",
                          column.align === "right" && "flex-row-reverse",
                        )}
                      >
                        {column.header}
                        {isSorted ? (
                          sort.direction === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )
                        ) : (
                          <ChevronsUpDown className="h-3.5 w-3.5 opacity-40" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading
              ? Array.from({ length: skeletonRows }).map((_, index) => (
                  // Skeleton rows are positional, so the index is a stable key here.
                  <TableRow key={`skeleton-${index}`}>
                    {visibleColumns.map((column) => (
                      <TableCell
                        key={column.id}
                        className={cn(ALIGN_CLASS[column.align ?? "left"])}
                      >
                        <div className="h-4 w-full max-w-28 animate-pulse rounded bg-muted" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : pageRows.map((row) => {
                  const interactive = Boolean(onRowClick);
                  return (
                    <TableRow
                      key={getRowId(row)}
                      tabIndex={interactive ? 0 : undefined}
                      onClick={interactive ? () => onRowClick?.(row) : undefined}
                      onKeyDown={
                        interactive
                          ? (event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                onRowClick?.(row);
                              }
                            }
                          : undefined
                      }
                      className={cn(interactive && "cursor-pointer hover:bg-muted/50")}
                    >
                      {visibleColumns.map((column) => (
                        <TableCell
                          key={column.id}
                          className={cn(ALIGN_CLASS[column.align ?? "left"], column.className)}
                        >
                          {column.cell(row)}
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
          </TableBody>
        </Table>
      </div>

      {!loading && sortedRows.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={query ? `Tidak ada hasil untuk "${query}"` : emptyTitle}
          description={
            query ? "Coba kata kunci lain atau hapus filter pencarian." : emptyDescription
          }
          action={query ? undefined : emptyAction}
        />
      ) : null}

      {!loading && sortedRows.length > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Menampilkan {firstRow}–{lastRow} dari {sortedRows.length} data
          </p>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="data-table-page-size" className="text-sm text-muted-foreground">
                Baris
              </label>
              <Select
                value={String(pageSize)}
                onValueChange={(next) => {
                  setPageSize(Number(next));
                  setPage(1);
                }}
              >
                <SelectTrigger id="data-table-page-size" className="h-9 w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pageSizeOptions.map((option) => (
                    <SelectItem key={option} value={String(option)}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
              >
                Sebelumnya
              </Button>
              <span className="px-2 text-sm tabular-nums text-muted-foreground">
                {page} / {pageCount}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                disabled={page >= pageCount}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
