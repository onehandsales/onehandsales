import { useLocale } from "@/lib/i18n/use-locale";
import { CircleCheck, X } from "lucide-react";
import { useEffect } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useMockAuth } from "../data/auth-context";
import type { useAuthEntry, AuthEntrySource } from "../hooks/use-auth-entry";

// 기능 : 실제 세션 폐기와 구분한 현재 탭의 로그아웃/만료 안내를 닫을 수 있게 표시한다.
export function AuthNotice({ entry, entrySource }: { entry: ReturnType<typeof useAuthEntry>; entrySource: AuthEntrySource }) {
  const { t } = useLocale();
  const { store, state } = useMockAuth(); const { runtime } = usePreviewEnvironment(); const notice = state.notice;
  // 기능 : 실제 방문 이탈에서만 읽은 안내를 소진하고 StrictMode 재연결이나 새 계정의 안내는 보존한다.
  useEffect(function bindNotice() {
    if (!notice) return;
    const lifetime = entry.lifetime;
    // 기능 : 이전 방문의 성공·만료 안내가 다른 로그인 이력에 반복되지 않게 한다.
    function consume() { if (entrySource.getKey() !== lifetime.key && runtime.getSnapshot().revision === lifetime.revision && store.getSnapshot().notice === notice) store.clearNotice(); }
    const release = entrySource.subscribe(consume); consume();
    return function disposeNotice() { release(); };
  }, [entry.lifetime, entrySource, notice, runtime, store]);
  // 기능 : 오래된 닫기 이벤트가 새 범위의 안내를 지우지 못하게 한다.
  function dismiss() { if (entry.isCurrent() && store.getSnapshot().notice === notice) store.clearNotice(); }
  if (!notice) return null;
  return <div className="auth-notice" role="status"><CircleCheck size={18} aria-hidden="true" /><span>{t({ key: notice === "password-reset" ? "entry.resetDone" : notice === "signed-out" ? "entry.signedOut" : "entry.expired" })}</span><button type="button" aria-label={t({ key: "entry.dismissNotice" })} onClick={dismiss}><X size={20} /></button></div>;
}
