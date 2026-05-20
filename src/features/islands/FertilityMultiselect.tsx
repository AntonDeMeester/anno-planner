import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import { FERTILITIES_BY_REGION, sortFertilityIdsForDisplay, type FertilityEntry } from "../../data/fertilities/catalog";
import type { Region } from "../../domain/model";

type FertilityMultiselectProps = {
  label: string;
  region: Region;
  selectedIds: string[];
  onToggle: (id: string) => void;
};

function smallGlyph(label: string): string {
  const ch = label.trim().charAt(0);
  return ch ? ch.toUpperCase() : "?";
}

function FertilityIconSm({ entry }: { entry: FertilityEntry }) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <span className="fertility-ms__icon fertility-ms__icon--fallback" aria-hidden="true">
        {smallGlyph(entry.label)}
      </span>
    );
  }
  return (
    <span className="fertility-ms__icon fertility-ms__icon--img">
      <img src={entry.iconUrl} alt="" width={14} height={14} loading="lazy" decoding="async" onError={() => setBroken(true)} />
    </span>
  );
}

export function FertilityMultiselect({ label, region, selectedIds, onToggle }: FertilityMultiselectProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const titleId = useId();
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties | undefined>(undefined);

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

  const menuVisible = open && orderedEntries.length > 0;

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || !open) {
      setPopoverStyle(undefined);
      return;
    }
    const r = trigger.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const maxWidth = Math.min(22 * 16, window.innerWidth - margin * 2);
    const left = Math.max(margin, Math.min(r.left, window.innerWidth - maxWidth - margin));
    const spaceAbove = r.top - margin;
    const maxHeight = Math.min(22 * 16, Math.max(160, spaceAbove - gap));
    setPopoverStyle({
      position: "fixed",
      zIndex: 5001,
      left,
      width: maxWidth,
      bottom: window.innerHeight - r.top + gap,
      maxHeight,
    });
  }, [open]);

  useLayoutEffect(() => {
    queueMicrotask(() => {
      updatePopoverPosition();
    });
  }, [open, orderedEntries.length, updatePopoverPosition]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onResize = () => updatePopoverPosition();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [open, updatePopoverPosition]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!wrapRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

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
                  ×
                </button>
              </div>
              <ul
                id={listId}
                className="fertility-ms-popover__list"
                role="listbox"
                aria-label="Fertilities for this island"
                aria-multiselectable="true"
              >
                {orderedEntries.map((entry) => {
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
                        <FertilityIconSm entry={entry} />
                        <span className="fertility-ms__option-label">{entry.label}</span>
                        {isSelected ? (
                          <span className="fertility-ms__option-check" aria-hidden="true">
                            ✓
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="fertility-ms" ref={wrapRef}>
      <div className="island-editor__section-header">
        <h4 className="island-editor__section-label">{label}</h4>
        <button
          ref={triggerRef}
          type="button"
          className="fertility-ms__trigger"
          aria-expanded={menuVisible}
          aria-controls={menuVisible ? listId : undefined}
          aria-haspopup="listbox"
          disabled={orderedEntries.length === 0}
          onClick={() => setOpen((v) => !v)}
        >
          {orderedEntries.length === 0 ? "No fertilities for region" : "+ Add fertility"}
        </button>
      </div>
      <ul className="fertility-ms__chips" aria-label="Selected fertilities">
        {selectedEntries.map((entry) => (
          <li key={entry.id}>
            <button type="button" className="fertility-ms__chip" onClick={() => onToggle(entry.id)} aria-label={`Remove ${entry.label}`}>
              <FertilityIconSm entry={entry} />
              <span className="fertility-ms__chip-label">{entry.label}</span>
              <span className="fertility-ms__chip-x" aria-hidden="true">
                ×
              </span>
            </button>
          </li>
        ))}
      </ul>
      {popover}
    </div>
  );
}
