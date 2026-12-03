import { useEffect, useLayoutEffect, useRef } from "react";
import { usePreviewEnvironment } from "@/features/preview";

// 기능 : 범위 초기화로 도움말 내부 제어가 제거될 때 새 본문으로만 초점을 복구한다.
export function useHelpScopeFocus() {
  const { state, runtime } = usePreviewEnvironment(); const region = useRef<HTMLDivElement>(null); const restore = useRef(false);
  // 기능 : 공급자 교체 전에 도움말 내부에 있던 초점만 초기화 대상으로 기억한다.
  useEffect(function observeScope() {
    let revision = runtime.getSnapshot().revision;
    return runtime.subscribe(function rememberScopeFocus() {
      const next = runtime.getSnapshot().revision;
      if (revision !== next) { revision = next; restore.current = !!region.current?.contains(document.activeElement); }
    });
  }, [runtime]);
  // 기능 : 외부 제어의 초점은 그대로 두고 제거된 내부 초점만 안정된 본문으로 복구한다.
  useLayoutEffect(function recoverScopeFocus() {
    if (restore.current && document.activeElement === document.body) region.current?.querySelector<HTMLElement>("main")?.focus({ preventScroll: true });
    restore.current = false;
  }, [state.revision]);
  return region;
}
