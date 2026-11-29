import { createContext, useContext, useSyncExternalStore } from "react";
import type { BookkeepingStore } from "./create-bookkeeping-store";
export const BookkeepingContext = createContext<BookkeepingStore | null>(null);
// 기능 : 앱에 주입된 장부 어댑터와 변경 버전을 구독한다.
export function useBookkeepingStore() { const store = useContext(BookkeepingContext); if (!store) throw new Error("Bookkeeping provider required"); return { store, state: useSyncExternalStore(store.subscribe, store.getSnapshot) }; }
