import { createContext, useContext, useSyncExternalStore } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import type { ProfileStore } from "../model/profile-types";
export const ProfileContext = createContext<ProfileStore | null>(null);
// 기능 : 프로필 표시와 편집기가 동일한 개인 저장소를 소비한다.
export function useProfileStore() { const store = useContext(ProfileContext); if (!store) throw new Error("Profile provider is missing"); const state = useSyncExternalStore(store.subscribe, store.getSnapshot); return { store, state }; }
// 기능 : 인증 이름과 구분되는 현재 사용자의 저장된 표시명을 계정 메뉴에 제공한다.
export function usePersonalName() { const { store } = useProfileStore(); const { state } = usePreviewEnvironment(); const profile = state.session && state.workspaceId ? store.display({ actorId: state.session.id, workspaceId: state.workspaceId, revision: state.revision }) : null; return profile ? [profile.firstName, profile.lastName].filter(Boolean).join(" ") : state.session?.name ?? ""; }
