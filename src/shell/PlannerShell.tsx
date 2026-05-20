import { useEffect, useState, type CSSProperties } from "react";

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

export function PlannerShell() {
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

  return (
    <div className="planner-shell" style={shellLayout}>
      <aside className="planner-shell__rail" style={railLayout} aria-label="Planner controls">
        <header className="planner-shell__brand">
          <span className="planner-shell__title">Anno 117 Planner</span>
          <span className="planner-shell__subtitle">Session layout & trade planning</span>
        </header>

        <PlannerRail includeMapTab={compactLayout} mapPanel={compactLayout ? <MapBoard /> : null} />
      </aside>

      {!compactLayout ? (
        <main className="planner-shell__stage" style={stageLayout} aria-label="Session map">
          <MapBoard />
        </main>
      ) : null}
    </div>
  );
}
