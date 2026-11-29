import { useContext, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { SearchContext } from "../data/search-context";
import type { SearchKind } from "../model/search-types";
// 기능 : 성공한 상세 조회만 최근 조회 참조에 연결하며 초기화·실패 화면은 기록하지 않는다.
export function ViewedObject({ kind, id }: { kind: SearchKind; id: string }) {
  const store = useContext(SearchContext); const { state } = usePreviewEnvironment(); const location = useLocation();
  useEffect(function recordSuccessfulDetail() { if (store && state.session && state.workspaceId) store.viewed({ actorId: state.session.id, workspaceId: state.workspaceId, revision: state.revision }, kind, id, location.key); }, [store, state.session, state.workspaceId, state.revision, kind, id, location.key]);
  return null;
}
