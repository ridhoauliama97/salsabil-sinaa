import { FormField } from "@/components/shared/form-field";
import { Textarea } from "@/components/ui/textarea";
import { fieldA11y } from "@/lib/form";

interface ListTextareaProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
  value: string[];
  onChange: (value: string[]) => void;
}

/**
 * A `text[]` column edited as one item per line.
 *
 * Raw lines are kept while typing (including blanks) so the caret never jumps;
 * `cleanList` in the schema drops empty items on save. Used for profile,
 * mission, requirements, highlights, and friends.
 */
export function ListTextarea({
  id,
  label,
  hint = "Satu baris untuk satu poin.",
  error,
  rows = 4,
  placeholder,
  disabled,
  value,
  onChange,
}: ListTextareaProps) {
  return (
    <FormField label={label} htmlFor={id} error={error} hint={hint}>
      <Textarea
        {...fieldA11y(id, hint, error)}
        value={value.join("\n")}
        onChange={(event) => onChange(event.target.value.split("\n"))}
        rows={rows}
        placeholder={placeholder}
        disabled={disabled}
      />
    </FormField>
  );
}
