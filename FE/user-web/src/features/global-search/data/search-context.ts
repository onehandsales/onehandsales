import { createContext } from "react";
import type { SearchStore } from "./create-search-store";
export const SearchContext = createContext<SearchStore | null>(null);
