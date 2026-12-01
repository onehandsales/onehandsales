import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { createPerksSource } from "../data/perks-source";
// 기능 : 본인/작업공간/조회 차수를 캐시에 포함하고 오프라인에서도 로컬 읽기·명시 재시도를 제공한다.
export function usePerks() {
  const { state, runtime } = usePreviewEnvironment();
  const [source] = useState(() => createPerksSource(runtime));
  const scope: PreviewScope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision };
  return useQuery({ queryKey: ["perks", "mock", scope.actorId, scope.workspaceId, scope.revision], queryFn: ({ signal }) => source.read(scope, signal), networkMode: "always", retry: false });
}
