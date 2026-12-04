export const STACK_PLACEMENT = {
  desktop: {
    left: "46%",
    top: "53%",
    width: "min(34vw, 56svh)",
    aspectRatio: "4 / 3",
  },
  mobile: {
    left: "31%",
    top: "52%",
    width: "58vw",
    aspectRatio: "1 / 1",
  },
} as const;

export const HERO_Z = {
  type: "z-0",
  stack: "z-10",
  photo: "z-20",
  foreground: "z-30",
} as const;
