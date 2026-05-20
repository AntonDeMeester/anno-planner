import { describe, expect, it } from "vitest";

import { publicAssetUrl } from "./publicAssetUrl";

describe("publicAssetUrl", () => {
  it("prefixes public assets with the configured Vite base URL", () => {
    expect(publicAssetUrl("/game-assets/goods/resin.png", "/anno-planner/")).toBe("/anno-planner/game-assets/goods/resin.png");
    expect(publicAssetUrl("game-assets/goods/resin.png", "/anno-planner/")).toBe("/anno-planner/game-assets/goods/resin.png");
  });
});
