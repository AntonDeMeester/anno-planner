import { useEffect, useRef, useState, type CSSProperties } from "react";

import { MapBoard } from "../features/map/MapBoard";

import "../ui/panel.css";
import { PlannerRail } from "./PlannerRail";
import "./plannerShell.css";

/** Inline so layout cannot be squeezed by intrinsic min-width from the map subtree. */
const shellLayout: CSSProperties = {
  display: "flex",
  alignItems: "stretch",
  width: "100%",
  maxWidth: "none",
  height: "100svh",
  maxHeight: "100svh",
  overflow: "hidden",
};

const railLayout: CSSProperties = {
  flex: "1 1 0",
  minWidth: 0,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
};

const stageLayout: CSSProperties = {
  flex: "1 1 0",
  minWidth: 0,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
};

const COMPACT_LAYOUT_QUERY = "(max-width: 900px)";
const SHELL_SPLIT_STORAGE_KEY = "anno-planner-shell-rail-percent-v1";
const DEFAULT_RAIL_PERCENT = 50;
const MIN_RAIL_PERCENT = 28;
const MAX_RAIL_PERCENT = 72;

function clampRailPercent(value: number): number {
  return Math.min(MAX_RAIL_PERCENT, Math.max(MIN_RAIL_PERCENT, value));
}

function loadRailPercent(): number {
  if (typeof window === "undefined") {
    return DEFAULT_RAIL_PERCENT;
  }
  try {
    const raw = window.localStorage.getItem(SHELL_SPLIT_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_RAIL_PERCENT;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? clampRailPercent(parsed) : DEFAULT_RAIL_PERCENT;
  } catch {
    return DEFAULT_RAIL_PERCENT;
  }
}

export function PlannerShell() {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const [railPercent, setRailPercent] = useState(loadRailPercent);
  const [resizing, setResizing] = useState(false);
  const [compactLayout, setCompactLayout] = useState<boolean>(() => {
    if (typeof window === "undefined") {
      return false;
    }
    return window.matchMedia(COMPACT_LAYOUT_QUERY).matches;
  });

  useEffect(() => {
    const media = window.matchMedia(COMPACT_LAYOUT_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      setCompactLayout(event.matches);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (compactLayout) {
      return;
    }
    try {
      window.localStorage.setItem(SHELL_SPLIT_STORAGE_KEY, String(railPercent));
    } catch (err) {
      console.error("anno-planner: failed to persist shell split preference", err);
    }
  }, [compactLayout, railPercent]);

  useEffect(() => {
    if (!resizing) {
      return;
    }

    const onPointerMove = (event: PointerEvent) => {
      const bounds = shellRef.current?.getBoundingClientRect();
      if (!bounds || bounds.width <= 0) {
        return;
      }
      const nextPercent = ((event.clientX - bounds.left) / bounds.width) * 100;
      setRailPercent(clampRailPercent(nextPercent));
    };
    const onPointerUp = () => {
      setResizing(false);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [resizing]);

  const currentRailLayout: CSSProperties = compactLayout
    ? railLayout
    : {
        ...railLayout,
        flex: `0 0 ${railPercent}%`,
      };

  return (
    <div className={`planner-shell ${resizing ? "is-resizing" : ""}`} style={shellLayout} ref={shellRef}>
      <aside className="planner-shell__rail" style={currentRailLayout} aria-label="Planner controls">
        <header className="planner-shell__brand">
          <span className="planner-shell__title">Anno 117 Planner</span>
          <span className="planner-shell__subtitle">Session layout & trade planning</span>
        </header>

        <PlannerRail includeMapTab={compactLayout} mapPanel={compactLayout ? <MapBoard /> : null} />
      </aside>

      {!compactLayout ? (
        <>
          <div
            className="planner-shell__resize-handle"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize map and info panels"
            aria-valuemin={MIN_RAIL_PERCENT}
            aria-valuemax={MAX_RAIL_PERCENT}
            aria-valuenow={Math.round(railPercent)}
            tabIndex={0}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              setResizing(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                setRailPercent((value) => clampRailPercent(value - 2));
              }
              if (event.key === "ArrowRight") {
                event.preventDefault();
                setRailPercent((value) => clampRailPercent(value + 2));
              }
              if (event.key === "Home") {
                event.preventDefault();
                setRailPercent(MIN_RAIL_PERCENT);
              }
              if (event.key === "End") {
                event.preventDefault();
                setRailPercent(MAX_RAIL_PERCENT);
              }
              if (event.key === "Enter") {
                event.preventDefault();
                setRailPercent(DEFAULT_RAIL_PERCENT);
              }
            }}
          />
          <main className="planner-shell__stage" style={stageLayout} aria-label="Session map">
            <MapBoard />
          </main>
        </>
      ) : null}
    </div>
  );
}
