// Snaps exact coordinates to a coarse grid cell. This is what we store
// as the "public" location signal for hotspot/heatmap purposes, rather
// than the raw lat/lng, to reduce re-identification risk near residences.
// Cell size ~ 0.005 deg (~500m) — tune per city/dataset.
const CELL_SIZE_DEG = 0.005;

export function toGridCellId(lat, lng) {
  const gy = Math.round(lat / CELL_SIZE_DEG);
  const gx = Math.round(lng / CELL_SIZE_DEG);
  return `${gy}_${gx}`;
}

export function gridCellCenter(gridCellId) {
  const [gy, gx] = gridCellId.split("_").map(Number);
  return { lat: gy * CELL_SIZE_DEG, lng: gx * CELL_SIZE_DEG };
}
