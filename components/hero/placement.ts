// The Stack sits behind the portrait's shoulders: centred on the portrait,
// wider than it, and lifted so the model's centre lands around chest height.
// Widths are % of the portrait box; top is % of its height; lift is % of the Stack box height.
export const STACK_PLACEMENT = {
  desktop: {
    top: "31%",
    width: "185%",
  },
  mobile: {
    top: "30%",
    width: "210%",
  },
  aspectRatio: "4 / 3",
  lift: "-16%",
} as const;

export const HERO_Z = {
  stack: "z-0",
  photo: "z-10",
  type: "z-20",
  foreground: "z-30",
} as const;
