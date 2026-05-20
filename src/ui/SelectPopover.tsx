import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

import { CheckIcon, ChevronDownIcon } from "./icons";
import "./selectPopover.css";

export type SelectPopoverOption = {
  value: string;
  label: string;
  group?: string;
  content?: ReactNode;
};

type SelectPopoverProps = {
  label: string;
  value: string;
  options: SelectPopoverOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
};

export function SelectPopover({
  label,
  value,
  options,
  onChange,
  disabled = false,
  placeholder = "Select...",
  className,
}: SelectPopoverProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const selected = options.find((option) => option.value === value);
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredOptions = useMemo(() => {
    if (!normalizedSearch) {
      return options;
    }
    return options.filter((option) => option.label.toLocaleLowerCase().includes(normalizedSearch));
  }, [normalizedSearch, options]);
  const groupedOptions = useMemo(() => {
    const groups: { label: string | null; options: SelectPopoverOption[] }[] = [];
    for (const option of filteredOptions) {
      const groupLabel = option.group ?? null;
      const group = groups.find((entry) => entry.label === groupLabel);
      if (group) {
        group.options.push(option);
      } else {
        groups.push({ label: groupLabel, options: [option] });
      }
    }
    return groups;
  }, [filteredOptions]);

  useEffect(() => {
    if (!open) {
      setSearch("");
      return;
    }
    queueMicrotask(() => searchRef.current?.focus());
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`select-popover ${className ?? ""}`.trim()}>
      <span className="select-popover__label">{label}</span>
      <button
        type="button"
        className="select-popover__trigger"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listId : undefined}
        disabled={disabled || options.length === 0}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="select-popover__value">{selected?.content ?? selected?.label ?? placeholder}</span>
        <span className="select-popover__chevron" aria-hidden="true">
          <ChevronDownIcon />
        </span>
        <span className="sr-only">
          {label}: {selected?.label ?? placeholder}
        </span>
      </button>

      {open && options.length > 0 ? (
        <div className="select-popover__panel">
          <div className="select-popover__search-wrap">
            <input
              ref={searchRef}
              type="text"
              className="select-popover__search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search..."
              aria-label={`Search ${label}`}
            />
          </div>
          <ul id={listId} className="select-popover__list" role="listbox" aria-label={label}>
            {groupedOptions.length > 0 ? (
              groupedOptions.map((group) => (
                <li key={group.label ?? "__ungrouped"} className="select-popover__group" role="presentation">
                  {group.label ? <div className="select-popover__group-label">{group.label}</div> : null}
                  <ul className="select-popover__group-list" role="presentation">
                    {group.options.map((option) => {
                      const selectedOption = option.value === value;
                      return (
                        <li key={option.value} role="presentation">
                          <button
                            type="button"
                            role="option"
                            aria-selected={selectedOption}
                            className={`select-popover__option${selectedOption ? " select-popover__option--selected" : ""}`}
                            onClick={() => {
                              onChange(option.value);
                              setOpen(false);
                            }}
                          >
                            <span className="select-popover__option-main">{option.content ?? option.label}</span>
                            {selectedOption ? (
                              <span className="select-popover__option-check" aria-hidden="true">
                                <CheckIcon />
                              </span>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))
            ) : (
              <li className="select-popover__empty" role="presentation">
                No matches found.
              </li>
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
