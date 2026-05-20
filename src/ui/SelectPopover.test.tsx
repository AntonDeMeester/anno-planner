import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SelectPopover } from "./SelectPopover";

describe("SelectPopover", () => {
  it("opens an anchored listbox without a modal backdrop", () => {
    const onChange = vi.fn();

    render(
      <SelectPopover
        label="Sort routes"
        value="from"
        options={[
          { value: "from", label: "From" },
          { value: "to", label: "To" },
        ]}
        onChange={onChange}
      />,
    );

    const trigger = screen.getByRole("button", { name: /Sort routes: From/ });
    fireEvent.click(trigger);

    const listbox = screen.getByRole("listbox", { name: "Sort routes" });
    expect(screen.getByRole("textbox", { name: "Search Sort routes" })).toBeInTheDocument();
    expect(within(listbox).getByRole("option", { name: "To" })).toHaveAttribute("aria-selected", "false");
    expect(document.querySelector(".select-popover__backdrop")).not.toBeInTheDocument();

    fireEvent.click(within(listbox).getByRole("option", { name: "To" }));
    expect(onChange).toHaveBeenCalledWith("to");
    expect(screen.queryByRole("listbox", { name: "Sort routes" })).not.toBeInTheDocument();
  });

  it("filters options by typed search text", () => {
    render(
      <SelectPopover
        label="Owner"
        value="all"
        options={[
          { value: "all", label: "All" },
          { value: "player", label: "Player" },
          { value: "unowned", label: "Unowned" },
        ]}
        onChange={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Owner: All/ }));
    const searchInput = screen.getByRole("textbox", { name: "Search Owner" });
    fireEvent.change(searchInput, { target: { value: "pl" } });

    const listbox = screen.getByRole("listbox", { name: "Owner" });
    expect(within(listbox).getByRole("option", { name: "Player" })).toBeInTheDocument();
    expect(within(listbox).queryByRole("option", { name: "Unowned" })).not.toBeInTheDocument();
  });
});
