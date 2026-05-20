import { type ReactNode, useMemo, useState } from "react";

import { IslandsTab } from "../features/islands/IslandsTab";
import { PlayersTab } from "../features/players/PlayersTab";
import { TradeRoutesTab } from "../features/tradeRoutes/TradeRoutesTab";

type RailTabId = "islands" | "players" | "routes" | "insights" | "map";

type PlannerRailProps = {
  includeMapTab?: boolean;
  mapPanel?: ReactNode;
};

export function PlannerRail({ includeMapTab = false, mapPanel = null }: PlannerRailProps) {
  const tabs = useMemo(() => {
    const base: { id: RailTabId; label: string }[] = [
      { id: "islands", label: "Islands" },
      { id: "players", label: "Players" },
      { id: "routes", label: "Trade routes" },
      { id: "insights", label: "Insights" },
    ];
    if (includeMapTab) {
      base.splice(1, 0, { id: "map", label: "Map" });
    }
    return base;
  }, [includeMapTab]);
  const [activeTab, setActiveTab] = useState<RailTabId>("islands");
  const visibleActiveTab = tabs.some((tab) => tab.id === activeTab) ? activeTab : "islands";

  return (
    <div className="planner-rail-tabs">
      <div className="planner-rail-tabs__bar" role="tablist" aria-label="Planner sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`rail-tab-${tab.id}`}
            aria-selected={visibleActiveTab === tab.id}
            aria-controls={`rail-panel-${tab.id}`}
            className={`planner-rail-tabs__tab ${visibleActiveTab === tab.id ? "is-active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="planner-rail-tabs__panels">
        <div
          id="rail-panel-islands"
          role="tabpanel"
          aria-labelledby="rail-tab-islands"
          hidden={visibleActiveTab !== "islands"}
          className="planner-rail-tabs__panel planner-rail-tabs__panel--stack"
        >
          <IslandsTab />
        </div>

        {includeMapTab ? (
          <div
            id="rail-panel-map"
            role="tabpanel"
            aria-labelledby="rail-tab-map"
            hidden={visibleActiveTab !== "map"}
            className="planner-rail-tabs__panel planner-rail-tabs__panel--map"
          >
            {mapPanel}
          </div>
        ) : null}

        <div
          id="rail-panel-players"
          role="tabpanel"
          aria-labelledby="rail-tab-players"
          hidden={visibleActiveTab !== "players"}
          className="planner-rail-tabs__panel planner-rail-tabs__panel--stack"
        >
          <PlayersTab />
        </div>

        <div
          id="rail-panel-routes"
          role="tabpanel"
          aria-labelledby="rail-tab-routes"
          hidden={visibleActiveTab !== "routes"}
          className="planner-rail-tabs__panel planner-rail-tabs__panel--stack"
        >
          <TradeRoutesTab />
        </div>

        <div
          id="rail-panel-insights"
          role="tabpanel"
          aria-labelledby="rail-tab-insights"
          hidden={visibleActiveTab !== "insights"}
          className="planner-rail-tabs__panel"
        >
          <section className="panel-card panel-card--muted">
            <h3>Insights</h3>
            <p className="muted">Coverage, local intent, and route matrices ship in the insights iteration.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
