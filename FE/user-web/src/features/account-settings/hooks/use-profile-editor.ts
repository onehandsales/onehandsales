import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import type { PreviewScope } from "@/features/preview";
import { accountKey } from "../data/account-keys";
import { useProfileStore } from "../data/profile-context";
import { profileErrors } from "../model/profile-validation";
import type { Profile, ProfileDraft, ProfileIntent } from "../model/profile-types";

// 기능 : 개인 편집 초안·고정 재시도·확정 저장과 재조회 취소를 분리한다.
export function useProfileEditor() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useProfileStore();
  const client = useQueryClient(); const key = useMemo(() => accountKey("profile", preview, state.scenario), [preview, state.scenario]);
  const query = useQuery<Profile>({ queryKey: key, queryFn: skipToken, enabled: false }); const saved = query.data ?? null; const savedRef = useRef<Profile | null>(null);
  const mutation = useMutation({ mutationFn: ({ scope, input, signal }: { scope: PreviewScope; input: ProfileIntent; signal: AbortSignal }) => store.save(scope, input, signal), retry: false });
  const [draft, setDraft] = useState<ProfileDraft | null>(null); const [loading, setLoading] = useState(true); const [pending, setPending] = useState(false);
  const [error, setError] = useState(""); const [errors, setErrors] = useState<ReturnType<typeof profileErrors>>({}); const [notice, setNotice] = useState(false);
  const [reloadKey, setReloadKey] = useState(0); const [fileKey, setFileKey] = useState(0);
  const request = useRef<AbortController | null>(null); const intent = useRef<ProfileIntent | null>(null); const composing = useRef(false);
  // 기능 : 저장 결과를 렌더보다 먼저 보존해 직후 취소도 확정 revision을 사용한다.
  const accept = useCallback(function accept(value: Profile) { savedRef.current = value; client.setQueryData(key, value); setDraft(value); }, [client, key]);
  // 기능 : 같은 사용자라도 권한·시나리오 문맥이 바뀌면 이전 요청과 화면을 비운다.
  useEffect(function load() {
    const controller = new AbortController(); request.current = controller; intent.current = null; savedRef.current = null;
    setDraft(null); setLoading(true); setPending(false); setError(""); setErrors({}); setNotice(false);
    if (preview.session && preview.workspaceId) {
      const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
      void client.fetchQuery({ queryKey: key, queryFn: ({ signal }) => store.read(scope, AbortSignal.any([signal, controller.signal])), staleTime: 0, retry: false }).then(value => { if (!controller.signal.aborted) accept(value); }).catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Unable to load profile."); }).finally(() => { if (request.current === controller) { request.current = null; setLoading(false); } });
    }
    return function cleanup() { controller.abort(); request.current?.abort(); void client.cancelQueries({ queryKey: key, exact: true }); };
  }, [store, state.scenario, preview.revision, preview.session, preview.workspaceId, reloadKey, accept, client, key]);
  // 기능 : 입력을 바꾸면 과거 성공과 실패 재시도 의도를 폐기한다.
  function edit(patch: Partial<ProfileDraft>) { if (request.current) return; intent.current = null; setDraft(current => current ? { ...current, ...patch } : current); setError(""); setErrors({}); setNotice(false); }
  // 기능 : 파일 선택 시작 시 저장 성공 안내를 지우고 이전 저장 의도와 분리한다.
  function editingPhoto() { intent.current = null; setNotice(false); setError(""); }
  // 기능 : 취소 시 미확정 초안만 버리고 이미 저장된 사진·revision은 보존한다.
  function cancel() { request.current?.abort(); request.current = null; intent.current = null; setPending(false); setDraft(savedRef.current); setError(""); setErrors({}); setNotice(false); setFileKey(key => key + 1); }
  // 기능 : 명시적인 조회 재시도는 동일 사용자로 다시 읽는다.
  function reload() { cancel(); setReloadKey(key => key + 1); }
  // 기능 : 프로필 전체를 한 요청으로 저장하고 같은 ID 재조회 후에만 성공을 안내한다.
  async function save() {
    if (!draft || !saved || request.current || composing.current || !preview.session || !preview.workspaceId) return false;
    const invalid = profileErrors(draft); setErrors(invalid); setNotice(false); if (Object.keys(invalid).length) return false;
    const submitted = intent.current ?? { requestId: crypto.randomUUID(), profileId: saved.id, revision: saved.revision, draft: { ...draft } }; intent.current = submitted;
    const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    try {
      const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
      const confirmed = await mutation.mutateAsync({ scope, input: submitted, signal: controller.signal }); if (controller.signal.aborted) return false; accept(confirmed);
      const fresh = await client.fetchQuery({ queryKey: key, queryFn: ({ signal }) => store.read(scope, AbortSignal.any([signal, controller.signal])), staleTime: 0, retry: false }); if (controller.signal.aborted) return false;
      accept(fresh); intent.current = null; setNotice(true); return true;
    } catch (failure) { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Unable to save profile."); return false; }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  return { saved, draft, loading, pending, error, errors, notice, setNotice, composing, edit, editingPhoto, cancel, reload, save, fileKey, retry: !!intent.current };
}
