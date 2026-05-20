/**
 * Session maps today: `PlannerSession.mapImageByRegion` (Latium + Albion) + manual
 * island markers (interim). UI picks the active sheet via `mapViewRegion`.
 *
 * Future seed-based maps SHOULD plug in behind a dedicated adapter that still
 * produces the same `Island` records (stable ids where possible) so trade and
 * assignment data survive the transition. Do not couple feature UI to blob URLs
 * beyond the map backdrop; keep island geometry in normalized percent space.
 *
 * See `docs/adr/adr-003-map-session-source.md`.
 */
export const SESSION_MAP_INTERIM = 'upload-image-markers' as const
