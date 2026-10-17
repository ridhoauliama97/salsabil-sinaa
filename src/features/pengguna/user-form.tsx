import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { UserRow } from "@/features/pengguna/api";
import { useSaveUser } from "@/features/pengguna/hooks";
import {
  toUserFormValues,
  toUserProfileInput,
  userSchema,
  type UserFormValues,
} from "@/features/pengguna/schema";
import { fieldA11y } from "@/lib/form";
import { ROLE_LABELS, type Role } from "@/types/common";

const ROLES: Role[] = ["admin", "ustadz", "wali_santri"];

interface UserFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserRow | null;
  /** Signed-in admin: their own roles/activation controls stay locked. */
  currentUserId: string | null;
  onSaved: () => void;
}

/**
 * Edit dialog for one account (SPEC §5.15): name, phone, roles and the
 * activation switch. Email is shown read-only — it lives in auth.users and is
 * managed by `npm run user:create`.
 */
export function UserForm({ open, onOpenChange, user, currentUserId, onSaved }: UserFormProps) {
  const saveUser = useSaveUser();

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: { full_name: "", phone: "", roles: [], is_active: true },
  });

  useEffect(() => {
    if (open && user) form.reset(toUserFormValues(user));
  }, [open, user, form]);

  // Locking these on your own account prevents the obvious lock-out: removing
  // your last role or deactivating yourself mid-session.
  const isSelf = Boolean(user && currentUserId === user.id);

  const onSubmit = async (values: UserFormValues) => {
    if (!user) return;
    try {
      await saveUser.mutateAsync({
        user,
        input: toUserProfileInput(values),
        roles: values.roles,
        isActive: isSelf ? user.is_active : values.is_active,
      });
      toast.success("Data pengguna disimpan.");
      onOpenChange(false);
      onSaved();
    } catch (cause) {
      toast.error("Gagal menyimpan data pengguna.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const errors = form.formState.errors;
  const busy = saveUser.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ubah Pengguna</DialogTitle>
          <DialogDescription>{user?.email ?? "Kelola profil dan peran akun."}</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="rounded-lg border bg-muted/40 px-3 py-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Email (akun login)
            </p>
            <p className="text-sm">{user?.email ?? "—"}</p>
          </div>

          <FormField
            label="Nama Lengkap"
            htmlFor="user-full_name"
            error={errors.full_name?.message}
            required
          >
            <Input
              {...fieldA11y("user-full_name", undefined, errors.full_name?.message)}
              {...form.register("full_name")}
              disabled={busy}
            />
          </FormField>

          <FormField label="Nomor Telepon" htmlFor="user-phone" error={errors.phone?.message}>
            <Input
              {...fieldA11y("user-phone", undefined, errors.phone?.message)}
              {...form.register("phone")}
              disabled={busy}
              placeholder="08xxxxxxxxxx"
            />
          </FormField>

          <div className="space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
              <p className="text-sm font-medium">Peran</p>
              <p className="text-xs text-muted-foreground">
                {isSelf
                  ? "Peran akun sendiri tidak dapat diubah dari sini."
                  : "Peran menentukan menu dan data yang bisa diakses."}
              </p>
            </div>
            <Controller
              control={form.control}
              name="roles"
              render={({ field }) => (
                <div className="space-y-2">
                  {ROLES.map((role) => (
                    <Label
                      key={role}
                      className="flex cursor-pointer items-center gap-2 font-normal"
                    >
                      <Checkbox
                        checked={field.value.includes(role)}
                        onCheckedChange={(checked) =>
                          field.onChange(
                            checked
                              ? [...field.value, role]
                              : field.value.filter((item) => item !== role),
                          )
                        }
                        disabled={busy || isSelf}
                      />
                      {ROLE_LABELS[role]}
                    </Label>
                  ))}
                </div>
              )}
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
            <div className="space-y-1">
              <Label htmlFor="user-is_active">Akun aktif</Label>
              <p className="text-xs text-muted-foreground">
                {isSelf
                  ? "Akun sendiri tidak dapat dinonaktifkan."
                  : "Saat nonaktif, pengguna tidak bisa mengakses data apa pun."}
              </p>
            </div>
            <Controller
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <Switch
                  id="user-is_active"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={busy || isSelf}
                />
              )}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Batal
            </Button>
            <Button type="submit" disabled={busy || !user}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
