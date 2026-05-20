import { useState } from "react";

import type { FertilityEntry } from "../../data/fertilities/catalog";

type FertilityIconSize = "sm" | "md";

function fallbackGlyph(label: string): string {
  const ch = label.trim().charAt(0);
  return ch ? ch.toUpperCase() : "?";
}

export function FertilityIcon({ entry, size = "md" }: { entry: FertilityEntry; size?: FertilityIconSize }) {
  const [broken, setBroken] = useState(false);
  const sizeClass = size === "sm" ? "fertility-icon--sm" : "";
  const className = `fertility-icon ${sizeClass}`.trim();

  if (broken) {
    return (
      <span className={`${className} fertility-icon--fallback`} title={entry.label} aria-hidden="true">
        {fallbackGlyph(entry.label)}
      </span>
    );
  }

  return (
    <img
      src={entry.iconUrl}
      alt=""
      title={entry.label}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
    />
  );
}
