import { useState } from "react";

import { goodsIconPath } from "../../lib/goodsIcons";

type GoodsIconSize = "sm" | "md";

export function GoodsIcon({ goodName, size = "md" }: { goodName: string; size?: GoodsIconSize }) {
  const [broken, setBroken] = useState(false);
  const iconUrl = goodsIconPath(goodName);
  const sizeClass = size === "sm" ? "goods-icon--sm" : "";

  if (broken) {
    const ch = goodName.trim().charAt(0);
    return (
      <span className={`goods-icon goods-icon--fallback ${sizeClass}`} aria-hidden="true" title={goodName}>
        {ch ? ch.toUpperCase() : "?"}
      </span>
    );
  }
  return (
    <img
      src={iconUrl}
      alt=""
      title={goodName}
      className={`goods-icon ${sizeClass}`}
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
    />
  );
}
