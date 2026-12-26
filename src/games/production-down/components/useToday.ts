"use client";

import { useSyncExternalStore } from "react";
import { dayNumber } from "../scenarios/daily";

const never = () => () => {};

/** Today's day number, or null while server-rendering, where the date would be the build's. */
export function useToday(): number | null {
  return useSyncExternalStore(never, () => dayNumber(Date.now()), () => null);
}
