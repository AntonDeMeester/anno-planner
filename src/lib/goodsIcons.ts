import { publicAssetUrl } from "./publicAssetUrl";

const GOODS_ICON_OVERRIDES: Record<string, string> = {
  "Wattle & Daub": "wattle_&_daub",
};

function slugifyGoodName(name: string): string {
  return name
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function goodsIconPath(goodName: string): string {
  const slug = GOODS_ICON_OVERRIDES[goodName] ?? slugifyGoodName(goodName);
  return publicAssetUrl(`/game-assets/goods/${slug}.png`);
}
