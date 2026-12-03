export const STACK_PLACEMENT = {
  desktop: {
    left: "57%",
    top: "-6%",
    width: "62vw",
    aspectRatio: "4 / 3",
  },
  mobile: {
    left: "50%",
    top: "0%",
    width: "120vw",
    aspectRatio: "1 / 1",
  },
} as const;

export const HERO_Z = {
  type: "z-0",
  stack: "z-10",
  photo: "z-20",
  foreground: "z-30",
} as const;
