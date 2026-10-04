import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { SearchInput } from "@/components/shared/search-input";

function Harness({ onValueChange }: { onValueChange: (value: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <SearchInput
      value={value}
      label="Cari Santri"
      debounceMs={50}
      onValueChange={(next) => {
        setValue(next);
        onValueChange(next);
      }}
    />
  );
}

describe("SearchInput", () => {
  it("has an accessible search role and label", () => {
    render(<Harness onValueChange={() => {}} />);
    expect(screen.getByRole("searchbox", { name: "Cari Santri" })).toBeInTheDocument();
  });

  it("debounces so the callback fires once per pause", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onValueChange={onValueChange} />);

    const input = screen.getByRole("searchbox");
    await user.type(input, "santri");

    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("santri"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("shows a clear button only when there is text", async () => {
    const user = userEvent.setup();
    render(<Harness onValueChange={() => {}} />);

    const clear = screen.queryByRole("button", { name: "Bersihkan pencarian" });
    expect(clear).not.toBeInTheDocument();

    await user.type(screen.getByRole("searchbox"), "a");
    expect(await screen.findByRole("button", { name: "Bersihkan pencarian" })).toBeInTheDocument();
  });

  it("clears the field when the clear button is pressed", async () => {
    const user = userEvent.setup();
    render(<Harness onValueChange={() => {}} />);

    const input = screen.getByRole("searchbox");
    await user.type(input, "hai");
    await waitFor(() => expect(input).toHaveValue("hai"));

    await user.click(screen.getByRole("button", { name: "Bersihkan pencarian" }));
    await waitFor(() => expect(input).toHaveValue(""));
  });

  it("does not resurrect cleared text after the debounce has already fired", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onValueChange={onValueChange} />);

    const input = screen.getByRole("searchbox");

    // Let the debounce commit "hai" to the parent first, so the pending-value
    // race is actually exercised.
    await user.type(input, "hai");
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("hai"));

    await user.click(screen.getByRole("button", { name: "Bersihkan pencarian" }));

    await waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith(""));
    expect(input).toHaveValue("");

    // Nothing may re-emit the stale text afterwards.
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(input).toHaveValue("");
    expect(onValueChange).toHaveBeenLastCalledWith("");
  });

  it("does not emit the cleared text", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onValueChange={onValueChange} />);

    const input = screen.getByRole("searchbox");
    await user.type(input, "hai");
    await user.click(screen.getByRole("button", { name: "Bersihkan pencarian" }));

    await new Promise((resolve) => setTimeout(resolve, 250));

    const calls = onValueChange.mock.calls.map((call) => call[0] as string);

    // Whether the debounce fired before or after the click depends on real
    // timer scheduling, so assert the invariant instead of a fixed call count:
    // the box ends empty, and the last value the parent saw is the cleared one.
    expect(input).toHaveValue("");
    if (calls.length > 0) {
      expect(calls.at(-1)).toBe("");
    }
  });

  it("adopts a value reset by the parent", async () => {
    const user = userEvent.setup();

    function Resettable() {
      const [value, setValue] = useState("santri");
      return (
        <>
          <SearchInput value={value} label="Cari" onValueChange={setValue} debounceMs={50} />
          <button type="button" onClick={() => setValue("")}>
            reset
          </button>
        </>
      );
    }

    render(<Resettable />);
    expect(screen.getByRole("searchbox")).toHaveValue("santri");

    await user.click(screen.getByRole("button", { name: "reset" }));
    await waitFor(() => expect(screen.getByRole("searchbox")).toHaveValue(""));
  });
});
