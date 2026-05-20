import { act, render, screen, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_PLAYERS } from "../domain/model";
import { usePlannerActions, usePlannerSession } from "./plannerHooks";
import { PlannerProvider } from "./PlannerProvider";
import { SESSION_STORAGE_KEY } from "./plannerReducer";

function SetLatiumMapImage({ image }: { image: File | string | null }) {
  const actions = usePlannerActions();

  useEffect(() => {
    actions.setMapImage(image);
  }, [actions, image]);

  return null;
}

function CurrentLatiumMapImage() {
  const session = usePlannerSession();

  return <output aria-label="Latium map image">{session.mapImageByRegion.Latium ?? ""}</output>;
}

describe("PlannerProvider persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:persisted-latium"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("stores uploaded map image files in the image store instead of the main session item", async () => {
    const image = new File(["latium"], "latium.png", { type: "image/png" });
    const mapImageStore = {
      loadAll: vi.fn().mockResolvedValue({ Latium: null, Albion: null }),
      save: vi.fn().mockResolvedValue(undefined),
      remove: vi.fn().mockResolvedValue(undefined),
    };

    render(
      <PlannerProvider mapImageStore={mapImageStore}>
        <SetLatiumMapImage image={image} />
      </PlannerProvider>,
    );

    await waitFor(() => {
      expect(mapImageStore.save).toHaveBeenCalledWith("Latium", image);
    });

    expect(localStorage.getItem(SESSION_STORAGE_KEY)).not.toContain("latium");
  });

  it("hydrates map image blobs from the image store", async () => {
    const image = new Blob(["latium"], { type: "image/png" });
    const mapImageStore = {
      loadAll: vi.fn().mockResolvedValue({ Latium: image, Albion: null }),
      save: vi.fn().mockResolvedValue(undefined),
      remove: vi.fn().mockResolvedValue(undefined),
    };
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        version: 3,
        mapImageByRegion: { Latium: null, Albion: null },
        players: DEFAULT_PLAYERS,
        islands: [],
        assignments: [],
        routes: [],
      }),
    );

    await act(async () => {
      render(
        <PlannerProvider mapImageStore={mapImageStore}>
          <CurrentLatiumMapImage />
        </PlannerProvider>,
      );
    });

    await waitFor(() => {
      expect(screen.getByLabelText("Latium map image")).toHaveTextContent("blob:persisted-latium");
    });
  });
});
