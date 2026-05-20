import { describe, expect, it } from "vitest";

import { fertilityIdFromGuid } from "../../data/fertilities/catalog";
import type { SupplyChain } from "../../domain/model";
import { missingFertilityStepIds } from "./fertilityRequirements";

describe("missingFertilityStepIds", () => {
  it("marks steps whose output fertility is missing on island", () => {
    const chain: SupplyChain = {
      id: "lat-olive-oil",
      name: "Olive Oil",
      region: "Latium",
      tier: "Plebeians",
      steps: [
        { id: "olive-grower", name: "Olive Grower", outputGood: "Olives" },
        { id: "olive-press", name: "Olive Press", outputGood: "Olive Oil" },
      ],
    };

    const missing = missingFertilityStepIds(chain, "Latium", []);
    expect(missing.has("olive-grower")).toBe(true);
    expect(missing.has("olive-press")).toBe(false);
  });

  it("does not flag non-fertility outputs", () => {
    const chain: SupplyChain = {
      id: "lat-sardines",
      name: "Sardines",
      region: "Latium",
      tier: "Liberti",
      steps: [{ id: "fishing-hut", name: "Fishing Hut", outputGood: "Sardines" }],
    };

    const missing = missingFertilityStepIds(chain, "Latium", []);
    expect(missing.size).toBe(0);
  });

  it("requires uncut marble for the quarry but not processed marble", () => {
    const chain: SupplyChain = {
      id: "lat-marble",
      name: "Marble",
      region: "Latium",
      tier: "Equites",
      steps: [
        { id: "marble-quarry", name: "Marble Quarry", outputGood: "Uncut Marble" },
        { id: "marble-mason", name: "Marble Mason", outputGood: "Marble" },
      ],
    };

    const missing = missingFertilityStepIds(chain, "Latium", []);
    expect(missing.has("marble-quarry")).toBe(true);
    expect(missing.has("marble-mason")).toBe(false);

    const withUncutMarble = missingFertilityStepIds(chain, "Latium", [fertilityIdFromGuid(2179)]);
    expect(withUncutMarble.size).toBe(0);
  });
});
