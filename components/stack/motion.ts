export const OPENING = {
  desktop: 2.0,
  mobile: 1.2,
} as const;

export const SPIN_RAD_PER_S = (2 * Math.PI) / 90;

export const LAYER_DROP_HEIGHT = 3.2;

export type StackLayerIndex = 0 | 1 | 2;

const LAYER_STAGGER_FRACTION = 0.11;
const LAYER_DURATION_FRACTION = 0.35;
const TYPE_START_FRACTION = 0.45;
const PHOTO_START_FRACTION = 0.58;

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function easeOutCubic(value: number): number {
  const clamped = clamp01(value);
  return 1 - Math.pow(1 - clamped, 3);
}

function segmentProgress(t: number, start: number, duration: number): number {
  return easeOutCubic((t - start) / duration);
}

export function layerDrop(
  t: number,
  layer: StackLayerIndex,
  total: number,
): number {
  if (total <= 0) {
    return t >= 0 ? 1 : 0;
  }
  const order = 2 - layer;
  const start = order * total * LAYER_STAGGER_FRACTION;
  const duration = total * LAYER_DURATION_FRACTION;
  return segmentProgress(t, start, duration);
}

export function typeProgress(t: number, total: number): number {
  if (total <= 0) {
    return t >= 0 ? 1 : 0;
  }
  const start = total * TYPE_START_FRACTION;
  return segmentProgress(t, start, total - start);
}

export function photoProgress(t: number, total: number): number {
  if (total <= 0) {
    return t >= 0 ? 1 : 0;
  }
  const start = total * PHOTO_START_FRACTION;
  return segmentProgress(t, start, total - start);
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
