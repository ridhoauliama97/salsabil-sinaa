import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface ObjectRowField {
  name: string;
  label: string;
  placeholder?: string;
  /** "full" spans both grid columns (long descriptions). */
  span?: "half" | "full";
}

interface ObjectRowsProps<T extends Record<string, string>> {
  id: string;
  label: string;
  hint?: string;
  fields: ObjectRowField[];
  rows: T[];
  /** A fresh empty row for the "add" button. */
  blank: T;
  onChange: (rows: T[]) => void;
  addLabel?: string;
  disabled?: boolean;
}

/**
 * A jsonb list column edited as repeatable rows (history, facilities, values,
 * flow, faq).
 *
 * Rows whose key field is left empty are dropped by the schema's `to*Input`,
 * which is why the hint says so instead of blocking the save with a row error.
 */
export function ObjectRows<T extends Record<string, string>>({
  id,
  label,
  hint = "Baris yang judulnya kosong diabaikan saat menyimpan.",
  fields,
  rows,
  blank,
  onChange,
  addLabel = "Tambah baris",
  disabled,
}: ObjectRowsProps<T>) {
  const update = (index: number, name: string, value: string) => {
    onChange(
      rows.map((row, rowIndex) => (rowIndex === index ? ({ ...row, [name]: value } as T) : row)),
    );
  };

  const remove = (index: number) => {
    onChange(rows.filter((_, rowIndex) => rowIndex !== index));
  };

  return (
    <fieldset id={id} className="space-y-3">
      <legend className="text-sm font-medium">{label}</legend>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}

      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
          Belum ada baris.
        </p>
      ) : null}

      {rows.map((row, index) => (
        <div key={index} className="space-y-3 rounded-lg border p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Baris {index + 1}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={() => remove(index)}
              disabled={disabled}
              aria-label={`Hapus baris ${index + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((field) => {
              const inputId = `${id}-${index}-${field.name}`;
              return (
                <div
                  key={field.name}
                  className={field.span === "full" ? "sm:col-span-2" : undefined}
                >
                  <Label htmlFor={inputId} className="text-xs text-muted-foreground">
                    {field.label}
                  </Label>
                  <Input
                    id={inputId}
                    value={row[field.name] ?? ""}
                    onChange={(event) => update(index, field.name, event.target.value)}
                    placeholder={field.placeholder}
                    disabled={disabled}
                    className="mt-1"
                  />
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...rows, { ...blank }])}
        disabled={disabled}
      >
        <Plus className="h-4 w-4" />
        {addLabel}
      </Button>
    </fieldset>
  );
}
