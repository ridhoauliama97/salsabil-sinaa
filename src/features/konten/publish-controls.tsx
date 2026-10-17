import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { fieldA11y } from "@/lib/form";

interface PublishControlsProps {
  /** Prefixed onto the input ids so several forms can coexist on a page. */
  idPrefix: string;
  isPublished: boolean;
  /** `datetime-local` value in the viewer's timezone. */
  publishedAt: string;
  onPublishedChange: (value: boolean) => void;
  onPublishedAtChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

/**
 * Publish switch + optional publication time, shared by the berita and
 * kegiatan dialogs. A draft keeps NULL; publishing without a date stamps "now"
 * (`publishStamp` in lib/form).
 */
export function PublishControls({
  idPrefix,
  isPublished,
  publishedAt,
  onPublishedChange,
  onPublishedAtChange,
  error,
  disabled,
}: PublishControlsProps) {
  const switchId = `${idPrefix}-is_published`;
  const dateId = `${idPrefix}-published_at`;

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <Label htmlFor={switchId}>Terbitkan</Label>
          <p className="text-xs text-muted-foreground">Draf tidak tampil di situs publik.</p>
        </div>
        <Switch
          id={switchId}
          checked={isPublished}
          onCheckedChange={onPublishedChange}
          disabled={disabled}
        />
      </div>

      {isPublished ? (
        <FormField
          label="Waktu Terbit"
          htmlFor={dateId}
          error={error}
          hint="Kosongkan untuk memakai waktu sekarang."
        >
          <Input
            {...fieldA11y(dateId, "Kosongkan untuk memakai waktu sekarang.", error)}
            type="datetime-local"
            value={publishedAt}
            onChange={(event) => onPublishedAtChange(event.target.value)}
            disabled={disabled}
          />
        </FormField>
      ) : null}
    </div>
  );
}
