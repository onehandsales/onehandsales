import { createContext, useContext, useSyncExternalStore } from "react";
import type { FormStore } from "../model/form-types";
export const FormContext = createContext<FormStore | null>(null);
// 기능 : 앱이 조립한 폼 원본과 변경 버전을 구독한다.
export function useFormStore() { const store = useContext(FormContext); if (!store) throw new Error("FormProvider is required"); return { store, state: useSyncExternalStore(store.subscribe, store.getSnapshot) }; }
