import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { FERTILITIES_BY_REGION, sortFertilityIdsForDisplay, type FertilityEntry } from "../../data/fertilities/catalog";
import type { Region } from "../../domain/model";
import { CheckIcon, CloseIcon, PlusIcon } from "../../ui/icons";
import { useAnchoredPopover } from "../../ui/useAnchoredPopover";
import { FertilityIcon } from "./FertilityIcon";

type FertilityMultiselectProps = {
  label: string;
  region: Region;
  selectedIds: string[];
  onToggle: (id: string) => void;
};

export function FertilityMultiselect({ label, region, selectedIds, onToggle }: FertilityMultiselectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const titleId = useId();

  const entries = FERTILITIES_BY_REGION[region];
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const orderedEntries = useMemo(() => {
    return sortFertilityIdsForDisplay(
      region,
      entries.map((e) => e.id),
    )
      .map((id) => entries.find((e) => e.id === id))
      .filter((e): e is FertilityEntry => Boolean(e));
  }, [region, entries]);

  const selectedEntries = useMemo(() => {
    return sortFertilityIdsForDisplay(region, selectedIds)
      .map((id) => entries.find((e) => e.id === id))
      .filter((e): e is FertilityEntry => Boolean(e));
  }, [region, selectedIds, entries]);
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredEntries = useMemo(() => {
    if (!normalizedSearch) {
      return orderedEntries;
    }
    return orderedEntries.filter((entry) => entry.label.toLocaleLowerCase().includes(normalizedSearch));
  }, [normalizedSearch, orderedEntries]);

  const menuVisible = open && orderedEntries.length > 0;
  const closePopover = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) {
      setSearch("");
      return;
    }
    queueMicrotask(() => searchRef.current?.focus());
  }, [open]);

  const popoverStyle = useAnchoredPopover({
    visible: menuVisible,
    triggerRef,
    popoverRef,
    onClose: closePopover,
    maxWidthRem: 22,
    maxHeightRem: 22,
    minHeightPx: 160,
  });

  const popover =
    menuVisible && typeof document !== "undefined"
      ? createPortal(
          <div ref={popoverRef} className="fertility-ms-popover" style={popoverStyle}>
            <div className="fertility-ms-popover__panel" role="group" aria-labelledby={titleId}>
              <div className="fertility-ms-popover__head">
                <h4 id={titleId} className="fertility-ms-popover__title">
                  Fertilities
                </h4>
                <button type="button" className="fertility-ms-popover__close" onClick={() => setOpen(false)} aria-label="Close">
                  <CloseIcon />
                </button>
              </div>
              <div className="fertility-ms-popover__search-wrap">
                <input
                  ref={searchRef}
                  type="text"
                  className="fertility-ms-popover__search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search fertilities..."
                  aria-label="Search fertilities"
                />
              </div>
              <ul
                id={listId}
                className="fertility-ms-popover__list"
                role="listbox"
                aria-label="Fertilities for this island"
                aria-multiselectable="true"
              >
                {filteredEntries.map((entry) => {
                  const isSelected = selectedSet.has(entry.id);
                  return (
                    <li key={entry.id} role="none">
                      <button
                        type="button"
                        className={`fertility-ms__option${isSelected ? " fertility-ms__option--selected" : ""}`}
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => onToggle(entry.id)}
                      >
                        <FertilityIcon entry={entry} size="sm" />
                        <span className="fertility-ms__option-label">{entry.label}</span>
                        {isSelected ? (
                          <span className="fertility-ms__option-check" aria-hidden="true">
                            <CheckIcon />
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
                {filteredEntries.length === 0 ? (
                  <li className="fertility-ms-popover__empty" role="presentation">
                    No fertilities match.
                  </li>
                ) : null}
              </ul>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="fertility-ms">
      <div className="panel-section-header island-editor__section-header">
        <h4 className="panel-section-header__title island-editor__section-label">{label}</h4>
        <button
          ref={triggerRef}
          type="button"
          className="ui-btn ui-btn--icon ui-btn--picker fertility-ms__trigger"
          aria-expanded={menuVisible}
          aria-controls={menuVisible ? listId : undefined}
          aria-haspopup="listbox"
          aria-label={orderedEntries.length === 0 ? "No fertilities for region" : "Add fertility"}
          title={orderedEntries.length === 0 ? "No fertilities for region" : "Add fertility"}
          disabled={orderedEntries.length === 0}
          onClick={() => setOpen((v) => !v)}
        >
          <PlusIcon />
        </button>
      </div>
      <ul className="fertility-ms__chips" aria-label="Selected fertilities">
        {selectedEntries.map((entry) => (
          <li key={entry.id}>
            <button type="button" className="fertility-ms__chip" onClick={() => onToggle(entry.id)} aria-label={`Remove ${entry.label}`}>
              <FertilityIcon entry={entry} size="sm" />
              <span className="fertility-ms__chip-label">{entry.label}</span>
              <span className="fertility-ms__chip-x" aria-hidden="true">
                <CloseIcon />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {popover}
    </div>
  );
}
