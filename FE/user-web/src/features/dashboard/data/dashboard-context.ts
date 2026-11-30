import { createContext } from "react";
import type { DashboardStore } from "./create-dashboard-store";
export const DashboardContext = createContext<DashboardStore | null>(null);
