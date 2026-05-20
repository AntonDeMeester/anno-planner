import type { MapImageByRegion, PlannerSession } from "../domain/model";
import { migrateSession } from "../lib/sessionIO";
import { initialPlannerState, SESSION_STORAGE_KEY, type PlannerState } from "./plannerReducer";

function emptyMapImages(): MapImageByRegion {
  return { Latium: null, Albion: null };
}

function sessionWithoutMapImages(session: PlannerSession): PlannerSession {
  return {
    ...session,
    mapImageByRegion: emptyMapImages(),
  };
}

export function loadPlannerStateFromStorage(storage: Storage): PlannerState {
  const rawSession = storage.getItem(SESSION_STORAGE_KEY);
  if (!rawSession) {
    return initialPlannerState;
  }

  const session = migrateSession(JSON.parse(rawSession));

  return {
    ...initialPlannerState,
    session,
    ui: {
      ...initialPlannerState.ui,
      selectedIslandId: null,
      editingIslandId: null,
    },
  };
}

export function persistPlannerSession(storage: Storage, session: PlannerSession): void {
  storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionWithoutMapImages(session)));
}
