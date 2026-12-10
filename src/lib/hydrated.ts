"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** False during the static HTML render and the first hydration pass, true after. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);
