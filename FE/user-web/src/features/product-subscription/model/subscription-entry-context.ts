import { createContext } from "react";

export type SubscriptionEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
export const SubscriptionEntryContext = createContext<SubscriptionEntrySource | null>(null);
