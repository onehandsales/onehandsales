import { createContext } from "react";

export type BookkeepingEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
export const BookkeepingEntryContext = createContext<BookkeepingEntrySource | null>(null);
