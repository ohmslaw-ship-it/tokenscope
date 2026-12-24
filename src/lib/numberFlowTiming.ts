export const BAR_ROW_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const barRowTransition = {
  duration: 0.45,
  ease: BAR_ROW_EASE,
} as const;

export const barSegTransition = {
  duration: 0.4,
  ease: "easeOut" as const,
} as const;

export const flowTimingDefault = {
  transformTiming: { duration: 650, easing: "ease-out" as const },
  spinTiming: { duration: 650, easing: "ease-out" as const },
};

export const flowTimingModel = {
  transformTiming: {
    duration: 600,
    easing: "cubic-bezier(0.65, 0, 0.35, 1)" as const,
  },
  spinTiming: {
    duration: 600,
    easing: "cubic-bezier(0.65, 0, 0.35, 1)" as const,
  },
};

export const flowTimingQuick = {
  transformTiming: { duration: 200, easing: "ease-out" as const },
  spinTiming: { duration: 200, easing: "ease-out" as const },
};