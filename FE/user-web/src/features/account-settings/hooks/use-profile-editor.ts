import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import { usePreviewEnvironment } from "@/features/preview";
import { accountKey } from "../data/account-keys";
import { useProfileStore } from "../data/profile-context";
import { profileErrors } from "../model/profile-validation";
import type { Profile, ProfileDraft, ProfileIntent } from "../model/profile-types";
import { useAccountEntry } from "./use-account-entry";
import { useAccountComposition } from "./use-account-composition";

// 기능 : 현재 본인 방문의 최신 입력·사진과 최초 저장 의도·확정 후 조회를 각각 보존한다.
export function useProfileEditor() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useProfileStore(); const entry = useAccountEntry(store);
  const composition = useAccountComposition(entry.key, entry.isCurrent);
  const client = useQueryClient(); const key = useMemo(() => [...accountKey("profile", preview, state.scenario), entry.key], [preview, state.scenario, entry.key]);
  const mutation = useMutation({ mutationFn: ({ scope, input, signal }: { scope: PreviewScope; input: ProfileIntent; signal: AbortSignal }) => store.save(scope, input, signal), retry: false });
  const query = useQuery<Profile>({ queryKey: key, queryFn: skipToken, enabled: false });
  const savedRef = useRef<Profile | null>(null); const draftRef = useRef<ProfileDraft | null>(null); const ready = useRef(false); const photoBusy = useRef(false);
  const [draft, setDraft] = useState<ProfileDraft | null>(null); const [loading, setLoading] = useState(true); const [pending, setPending] = useState(false);
  const [error, setError] = useState(""); const [errors, setErrors] = useState<ReturnType<typeof profileErrors>>({}); const [notice, setNotice] = useState(false);
  const [reloadKey, setReloadKey] = useState(0); const [fileKey, setFileKey] = useState(0);
  const request = useRef<AbortController | null>(null); const intent = useRef<ProfileIntent | null>(null); const confirmed = useRef<Profile | null>(null);
  const commands = useRef(0); const displayedCommand = commands.current;
  const readFailure = useRef(0); const readSequence = useRef(0); const noticeId = useRef(0);
  const displayedFailure = readFailure.current; const displayedIntent = intent.current; const displayedRequest = request.current; const displayedNotice = noticeId.current;
  // 기능 : 확정값과 초안을 렌더 전에 함께 갱신하되 File 바이트는 공유한다.
  const accept = useCallback(function accept(value: Profile) { savedRef.current = value; draftRef.current = { ...value }; client.setQueryData(key, value); setDraft(draftRef.current); }, [client, key]);
  // 기능 : 방문 단위 조회를 취소 가능하게 시작하고 실제 실패에만 재시도 번호를 부여한다.
  useEffect(function load() {
    const controller = new AbortController(); request.current = controller; intent.current = null; confirmed.current = null; ready.current = false; readFailure.current = 0;
    savedRef.current = null; draftRef.current = null; photoBusy.current = false; setDraft(null); setLoading(true); setPending(false); setError(""); setErrors({}); setNotice(false);
    if (preview.session && preview.workspaceId) {
      const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
      void client.fetchQuery({ queryKey: key, queryFn: ({ signal }) => store.read(scope, AbortSignal.any([signal, controller.signal, entry.lifetime.controller.signal])), staleTime: 0, retry: false }).then(value => { if (!controller.signal.aborted && entry.isCurrent()) { accept(value); ready.current = true; } }).catch(failure => { if (!controller.signal.aborted && entry.isCurrent()) { readFailure.current = ++readSequence.current; setError(failure instanceof Error ? failure.message : "Unable to load profile."); } }).finally(() => { if (request.current === controller && entry.isCurrent()) { request.current = null; setLoading(false); } });
    }
    // 기능 : 이 조회의 취소와 캐시 정리를 새 방문의 요청에서 분리한다.
    return function cleanup() { controller.abort(); void client.cancelQueries({ queryKey: key, exact: true }); client.removeQueries({ queryKey: key, exact: true }); };
  }, [store, preview.revision, preview.session, preview.workspaceId, reloadKey, accept, client, key, entry]);
  // 기능 : 현재 읽은 프로필과 동기 요청 잠금으로 이전 입력·파일 제어를 차단한다.
  function canEdit() { return entry.isCurrent() && ready.current && !request.current && !confirmed.current; }
  // 기능 : 연속 입력은 렌더를 기다리지 않고 최신 전체 초안에 병합한다.
  function edit(patch: Partial<ProfileDraft>) { if (!canEdit() || !draftRef.current) return; intent.current = null; draftRef.current = { ...draftRef.current, ...patch }; setDraft(draftRef.current); setError(""); setErrors({}); setNotice(false); noticeId.current++; }
  // 기능 : 사진 읽기 시작·오류가 같은 처리 구간의 Save보다 먼저 잠긴다.
  const setPhotoBusy = useCallback(function setPhotoBusy(busy: boolean) { if (entry.isCurrent()) photoBusy.current = busy; }, [entry]);
  // 기능 : 새 파일 의도는 이전 저장 재시도와 성공 안내를 폐기한다.
  function editingPhoto() { if (!canEdit()) return; intent.current = null; noticeId.current++; setNotice(false); setError(""); }
  // 기능 : 취소는 현재 요청만 폐기하고 저장 직후에도 최신 확정 revision을 복원한다.
  function cancel() {
    if (!entry.isCurrent() || commands.current !== displayedCommand || request.current !== displayedRequest) return false;
    commands.current++; request.current?.abort(); request.current = null; intent.current = null; confirmed.current = null; readFailure.current = 0; photoBusy.current = false;
    const value = preview.session && preview.workspaceId ? store.display({ actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }) : null;
    if (value) { accept(value); ready.current = true; }
    setPending(false); setError(""); setErrors({}); setNotice(false); noticeId.current++; setFileKey(value => value + 1); composition.clear(); return true;
  }
  // 기능 : 복구된 조회나 다른 실패의 이전 Retry는 새 조회를 시작하지 않는다.
  function reload() { if (!entry.isCurrent() || request.current || !displayedFailure || readFailure.current !== displayedFailure || confirmed.current) return false; readFailure.current = 0; setReloadKey(value => value + 1); return true; }
  // 기능 : 현재 안내만 닫아 오래된 닫기가 새 성공이나 초점을 변경하지 못하게 한다.
  function dismissNotice() { if (!entry.isCurrent() || noticeId.current !== displayedNotice) return false; setNotice(false); noticeId.current++; return true; }
  // 기능 : 최초 입력은 한 번 저장하고 확정 뒤 실패는 동일 프로필 조회만 재시도한다.
  async function save() {
    if (!entry.isCurrent() || commands.current !== displayedCommand || !ready.current || !draftRef.current || !savedRef.current || request.current || photoBusy.current || composition.blocked() || !preview.session || !preview.workspaceId || (displayedIntent && displayedIntent !== intent.current)) return false;
    const invalid = profileErrors(draftRef.current); setErrors(invalid); setNotice(false); noticeId.current++; if (Object.keys(invalid).length) return false;
    // 1. 최초 전체 입력과 요청 식별자를 고정하고 동기 잠금을 획득한다.
    const submitted = intent.current ?? { requestId: crypto.randomUUID(), profileId: savedRef.current.id, revision: savedRef.current.revision, draft: { ...draftRef.current } }; intent.current = submitted;
    commands.current++; const controller = new AbortController(); request.current = controller; readFailure.current = 0; setPending(true); setError("");
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    try {
      const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
      // 2. 미확정 의도만 저장하며 확정 후 재시도는 조회만 수행한다.
      if (!confirmed.current) { const value = await mutation.mutateAsync({ scope, input: submitted, signal }); if (signal.aborted || !entry.isCurrent()) return false; confirmed.current = value; accept(value); }
      const fresh = await client.fetchQuery({ queryKey: key, queryFn: ({ signal: querySignal }) => store.read(scope, AbortSignal.any([querySignal, signal])), staleTime: 0, retry: false }); if (signal.aborted || !entry.isCurrent()) return false;
      // 3. 같은 ID 조회까지 성공한 현재 방문에만 성공을 안내한다.
      accept(fresh); intent.current = null; confirmed.current = null; noticeId.current++; setNotice(true); return true;
    } catch (failure) { if (!signal.aborted && entry.isCurrent()) { if (confirmed.current) readFailure.current = ++readSequence.current; setError(failure instanceof Error ? failure.message : "Unable to save profile."); } return false; }
    finally { if (request.current === controller && entry.isCurrent()) { request.current = null; setPending(false); } }
  }
  return { saved: query.data ?? null, draft, loading, pending, error, errors, notice, dismissNotice, composition, edit, editingPhoto, cancel, reload, save, fileKey, retry: !!intent.current, committed: !!confirmed.current, canEdit, setPhotoBusy, entry };
}
