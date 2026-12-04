import { createContext } from "react";

export type TimeEntrySource = { getKey: () => string; subscribe: (listener: () => void) => () => void };
export const TimeEntryContext = createContext<TimeEntrySource | null>(null);
export type TimePanelLifetime = { isCurrent: () => boolean; signal: AbortSignal };
export const TimePanelContext = createContext<TimePanelLifetime | null>(null);
