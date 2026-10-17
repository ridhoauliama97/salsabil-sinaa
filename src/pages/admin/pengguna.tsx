import { useState } from "react";
import { Pencil } from "lucide-react";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { ToneBadge } from "@/components/shared/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { UserRow } from "@/features/pengguna/api";
import { useUsers } from "@/features/pengguna/hooks";
import { UserForm } from "@/features/pengguna/user-form";
import { useAuth } from "@/hooks/use-auth";
import { formatTanggal } from "@/lib/format";
import { ROLE_LABELS, type Role } from "@/types/common";

const ROLE_TONES: Record<Role, "primary" | "info" | "neutral"> = {
  admin: "primary",
  ustadz: "info",
  wali_santri: "neutral",
};

function initials(name: string | null, email: string | null): string {
  const source = (name ?? email ?? "?").trim();
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function Pengguna() {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role | "all">("all");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"full_name" | "created_at">("full_name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [editing, setEditing] = useState<UserRow | null>(null);

  const { data, isLoading, isError, error, refetch } = useUsers({
    search: search || undefined,
    role,
    status,
    page,
    pageSize,
    sortColumn,
    sortDirection,
  });

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["full_name", "created_at"].includes(columnId)) {
      setSortColumn(columnId as typeof sortColumn);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const columns: DataTableColumn<UserRow>[] = [
    {
      id: "nama",
      header: "Pengguna",
      sortValue: (row) => row.full_name ?? "",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="text-xs">
              {initials(row.full_name, row.email)}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-0.5">
            <p className="font-medium">{row.full_name || "Tanpa nama"}</p>
            <p className="text-xs text-muted-foreground">{row.email ?? "—"}</p>
          </div>
        </div>
      ),
    },
    {
      id: "telepon",
      header: "Telepon",
      cell: (row) => <span className="text-sm">{row.phone ?? "—"}</span>,
      className: "w-44",
    },
    {
      id: "peran",
      header: "Peran",
      cell: (row) =>
        row.roles.length === 0 ? (
          <span className="text-sm text-muted-foreground">Tanpa peran</span>
        ) : (
          <span className="flex flex-wrap gap-1">
            {row.roles.map((role) => (
              <ToneBadge key={role} tone={ROLE_TONES[role]}>
                {ROLE_LABELS[role]}
              </ToneBadge>
            ))}
          </span>
        ),
    },
    {
      id: "status",
      header: "Status",
      sortValue: (row) => (row.is_active ? 1 : 0),
      align: "center",
      className: "w-28",
      cell: (row) => (
        <ToneBadge tone={row.is_active ? "success" : "destructive"}>
          {row.is_active ? "Aktif" : "Nonaktif"}
        </ToneBadge>
      ),
    },
    {
      id: "terdaftar",
      header: "Terdaftar",
      sortValue: (row) => row.created_at,
      className: "w-40",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">{formatTanggal(row.created_at)}</span>
      ),
    },
    {
      id: "aksi",
      header: "Aksi",
      align: "right",
      hideable: false,
      className: "w-20",
      cell: (row) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setEditing(row)}
          aria-label={`Ubah ${row.full_name ?? row.email ?? "pengguna"}`}
        >
          <Pencil className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Seo
        title="Pengguna"
        description="Kelola akun, peran, dan status aktif pengguna sistem."
        path="/admin/pengguna"
      />

      <PageHeader
        title="Pengguna"
        description="Kelola peran dan status akun. Akun login baru dibuat lewat CLI: npm run user:create."
      />

      <div className="grid gap-3 sm:grid-cols-2 sm:max-w-2xl">
        <div>
          <Label htmlFor="filter-user-role" className="text-xs text-muted-foreground">
            Peran
          </Label>
          <Select
            value={role}
            onValueChange={(value) => {
              setRole(value as Role | "all");
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-user-role" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua peran</SelectItem>
              <SelectItem value="admin">{ROLE_LABELS.admin}</SelectItem>
              <SelectItem value="ustadz">{ROLE_LABELS.ustadz}</SelectItem>
              <SelectItem value="wali_santri">{ROLE_LABELS.wali_santri}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-user-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as typeof status);
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-user-status" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua status</SelectItem>
              <SelectItem value="active">Aktif</SelectItem>
              <SelectItem value="inactive">Nonaktif</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat daftar pengguna"
          description={error instanceof Error ? error.message : "Coba muat ulang."}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Muat Ulang
            </Button>
          }
        />
      ) : (
        <DataTable
          manual
          columns={columns}
          rows={data?.rows ?? []}
          totalRows={data?.total ?? 0}
          getRowId={(row) => row.id}
          caption="Daftar pengguna"
          searchLabel="pengguna"
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          loading={isLoading}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
          sortColumnId={sortColumn}
          sortDirection={sortDirection}
          onSortChange={handleSortChange}
          emptyTitle="Tidak ada pengguna yang cocok"
          emptyDescription="Coba ubah filter, atau buat akun baru lewat npm run user:create."
        />
      )}

      <UserForm
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        user={editing}
        currentUserId={currentUser?.id ?? null}
        onSaved={() => setEditing(null)}
      />
    </div>
  );
}
