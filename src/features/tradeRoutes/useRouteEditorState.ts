import { useMemo, useState, type Dispatch, type SetStateAction } from "react";

import { CHAIN_BY_ID_WITH_OVERRIDES } from "../../data/supplyChains/plannerChains";
import type { Island, PlannerSession, RouteLeg, TradeRoute } from "../../domain/model";
import { validateTradeRoute } from "../../domain/tradeRouteValidation";
import { summarizeRoute } from "./routeSummary";

export type RouteFormState = {
  id?: string;
  name: string;
  legs: RouteLeg[];
};

function cloneLegs(legs: RouteLeg[]): RouteLeg[] {
  return legs.map((leg) => ({
    ...leg,
    cargoLines: leg.cargoLines.map((cl) => ({
      pickup: { ...cl.pickup },
    })),
  }));
}

export function emptyLeg(fromIslandId = "", toIslandId = ""): RouteLeg {
  return { fromIslandId, toIslandId, cargoLines: [] };
}

function initialForm(sessionIslands: Island[], existing?: TradeRoute): RouteFormState {
  if (existing) {
    return {
      id: existing.id,
      name: existing.name,
      legs: cloneLegs(existing.legs),
    };
  }
  const ids = sessionIslands.map((i) => i.id);
  if (ids.length >= 2) {
    return { name: "New route", legs: [emptyLeg(ids[0], ids[1])] };
  }
  return { name: "New route", legs: [emptyLeg()] };
}

export function distinctPickupGoods(legs: RouteLeg[]): number {
  const s = new Set<string>();
  for (const leg of legs) {
    for (const line of leg.cargoLines) {
      s.add(line.pickup.good);
    }
  }
  return s.size;
}

function suggestedNameForRoute(form: RouteFormState, islands: Island[]): string | null {
  const summary = summarizeRoute({ id: form.id ?? "__draft__", name: form.name || "Route", legs: form.legs }, islands);
  if (summary.itemLabels.length === 0 || summary.fromLabel === "Unknown island" || summary.toLabel === "Unknown island") {
    return null;
  }
  return `${summary.itemLabels[0]} - ${summary.fromLabel} - ${summary.toLabel}`;
}

export function useRouteEditorState({
  session,
  createRoute,
  updateRoute,
  clearRouteError,
}: {
  session: PlannerSession;
  createRoute: (draft: Omit<TradeRoute, "id">) => void;
  updateRoute: (route: TradeRoute) => void;
  clearRouteError: () => void;
}): {
  formOpen: boolean;
  form: RouteFormState;
  setForm: Dispatch<SetStateAction<RouteFormState>>;
  preview: ReturnType<typeof validateTradeRoute>;
  displayedRouteName: string;
  openNew: () => void;
  openEdit: (route: TradeRoute) => void;
  closeForm: () => void;
  save: () => void;
  setFormNameTouched: Dispatch<SetStateAction<boolean>>;
} {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<RouteFormState>(() => initialForm(session.islands));
  const [formNameTouched, setFormNameTouched] = useState(false);

  const preview = useMemo(() => {
    const draft: TradeRoute = {
      id: form.id ?? "__draft__",
      name: form.name.trim() || "Route",
      legs: form.legs,
    };
    return validateTradeRoute(draft, session, { chainById: CHAIN_BY_ID_WITH_OVERRIDES });
  }, [form, session]);

  const suggestedRouteName = useMemo(() => suggestedNameForRoute(form, session.islands), [form, session.islands]);
  const displayedRouteName = !form.id && !formNameTouched && suggestedRouteName ? suggestedRouteName : form.name;

  const openNew = () => {
    clearRouteError();
    setForm(initialForm(session.islands));
    setFormNameTouched(false);
    setFormOpen(true);
  };

  const openEdit = (route: TradeRoute) => {
    clearRouteError();
    setForm(initialForm(session.islands, route));
    setFormNameTouched(true);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    clearRouteError();
  };

  const save = () => {
    clearRouteError();
    if (!preview.ok) {
      return;
    }
    const name = displayedRouteName.trim() || "Route";
    if (form.id) {
      updateRoute({ id: form.id, name, legs: form.legs });
    } else {
      createRoute({ name, legs: form.legs });
    }
    closeForm();
  };

  return {
    formOpen,
    form,
    setForm,
    preview,
    displayedRouteName,
    openNew,
    openEdit,
    closeForm,
    save,
    setFormNameTouched,
  };
}
