import { useState } from "react";

import { goodsIconPath } from "../../lib/goodsIcons";

type GoodsIconSize = "sm" | "md" | "lg";

export function GoodsIcon({ goodName, size = "md", title = goodName }: { goodName: string; size?: GoodsIconSize; title?: string }) {
  const [broken, setBroken] = useState(false);
  const iconUrl = goodsIconPath(goodName);
  const sizeClass = size === "sm" ? "goods-icon--sm" : size === "lg" ? "goods-icon--lg" : "";

  if (broken) {
    const ch = title.trim().charAt(0);
    return (
      <span className={`goods-icon goods-icon--fallback ${sizeClass}`} aria-hidden="true" title={title}>
        {ch ? ch.toUpperCase() : "?"}
      </span>
    );
  }
  return (
    <img
      src={iconUrl}
      alt=""
      title={title}
      className={`goods-icon ${sizeClass}`}
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
    />
  );
}
