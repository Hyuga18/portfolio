export const SPIN_RAD_PER_S = (2 * Math.PI) / 90;

/** 0 = interface (top), 1 = API (middle), 2 = data (base). */
export type StackLayerIndex = 0 | 1 | 2;

export const OPEN_GAP = 0.14;
export const ACTIVE_GAP = 0.22;

/**
 * Extra height for a layer. At rest (`open` false) the model matches the still image;
 * once open, the layers separate, and the ones around the active layer move further away.
 */
export function layerOffset(
  layer: StackLayerIndex,
  open: boolean,
  active: StackLayerIndex | null,
): number {
  if (!open) {
    return 0;
  }
  const offset = (1 - layer) * OPEN_GAP;
  if (active === null || layer === active) {
    return offset;
  }
  return offset + (layer < active ? ACTIVE_GAP : -ACTIVE_GAP);
}

export function damp(
  current: number,
  target: number,
  lambda: number,
  dt: number,
): number {
  if (dt <= 0) {
    return current;
  }
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}
