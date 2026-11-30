import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { useNotificationFeedback } from "./notification-feedback-context";
import { accountKey } from "../data/account-keys";
import { useNotificationStore } from "../data/notification-context";
import { notificationDraft, notificationError, type NotificationSettings, type NotificationDraft, type NotificationIntent } from "../model/notification-types";
// 기능 : 알림 초안·확정 저장·재조회 취소·고정 재시도를 프로필과 독립적으로 관리한다.
export function useNotificationEditor() {
  const { state: preview } = usePreviewEnvironment(), { store, state } = useNotificationStore();
  const feedback = useNotificationFeedback();
  const client = useQueryClient(), key = useMemo(() => accountKey("notifications", preview, state.scenario), [preview, state.scenario]);
  const query = useQuery<NotificationSettings>({ queryKey: key, queryFn: skipToken, enabled: false }); const saved = query.data ?? null, savedRef = useRef<NotificationSettings | null>(null);
  const mutation = useMutation({ mutationFn: ({ scope, input, signal }: { scope: PreviewScope; input: NotificationIntent; signal: AbortSignal }) => store.save(scope, input, signal), retry: false });
  const [draft, setDraft] = useState<NotificationDraft | null>(null), [loading, setLoading] = useState(true), [pending, setPending] = useState(false), [error, setError] = useState(""), [invalid, setInvalid] = useState(""), [reloadKey, setReloadKey] = useState(0);
  const request = useRef<AbortController | null>(null), intent = useRef<NotificationIntent | null>(null), composing = useRef(false);
  // 기능 : 확정 저장값을 즉시 보관해 후속 조회 취소 시에도 저장 revision을 유지한다.
  const accept = useCallback(function accept(value: NotificationSettings) { savedRef.current = value; client.setQueryData(key, value); setDraft(notificationDraft(value)); }, [client, key]);
  // 기능 : 경로·문맥별 조회는 이전 초안과 늦은 결과를 폐기한다.
  useEffect(function load() {
    const controller = new AbortController(); request.current = controller; intent.current = null; savedRef.current = null; setDraft(null); setLoading(true); setPending(false); setError(""); setInvalid("");
    if (preview.session && preview.workspaceId) {
      const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
      void client.fetchQuery({ queryKey: key, queryFn: ({ signal }) => store.read(scope, AbortSignal.any([signal, controller.signal])), retry: false, staleTime: 0 }).then(value => { if (!controller.signal.aborted) accept(value); }).catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Unable to load notifications."); }).finally(() => { if (request.current === controller) { request.current = null; setLoading(false); } });
    }
    return function cleanup() { controller.abort(); request.current?.abort(); void client.cancelQueries({ queryKey: key, exact: true }); };
  }, [store, preview, key, client, accept, reloadKey]);
  // 기능 : 한 선호만 변경하고 나머지 입력과 타이머 값을 보존한다.
  function edit(patch: Partial<NotificationDraft>) { if (request.current) return; intent.current = null; setDraft(current => current ? { ...current, ...patch } : current); setError(""); setInvalid(""); }
  // 기능 : 취소는 저장 확정 전후를 구분하고 편집 중 조합 상태도 폐기한다.
  function cancel() { request.current?.abort(); request.current = null; intent.current = null; composing.current = false; setPending(false); setDraft(savedRef.current ? notificationDraft(savedRef.current) : null); setError(""); setInvalid(""); }
  // 기능 : 명시적인 재조회만 같은 사용자 설정을 새로 읽는다.
  function reload() { cancel(); setReloadKey(value => value + 1); }
  // 기능 : 알림만 저장·재조회하고 확인된 결과의 일회성 프로필 이동 안내를 반환한다.
  async function save() {
    if (!draft || !saved || request.current || composing.current || !preview.session || !preview.workspaceId) return null;
    const validation = notificationError(draft); setInvalid(validation); if (validation) return null;
    const submitted = intent.current ?? { requestId: crypto.randomUUID(), settingsId: saved.id, revision: saved.revision, draft: { ...draft } }; intent.current = submitted;
    const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    try {
      const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
      const confirmed = await mutation.mutateAsync({ scope, input: submitted, signal: controller.signal }); if (controller.signal.aborted) return null; accept(confirmed);
      const fresh = await client.fetchQuery({ queryKey: key, queryFn: ({ signal }) => store.read(scope, AbortSignal.any([signal, controller.signal])), staleTime: 0, retry: false }); if (controller.signal.aborted) return null;
      accept(fresh); intent.current = null; return feedback.prepare();
    } catch (failure) { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Unable to save notifications."); return null; }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  return { saved, draft, loading, pending, error, invalid, composing, edit, cancel, reload, save, retry: !!intent.current };
}
