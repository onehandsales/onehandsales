import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { clientFailureMessage } from "../model/client-display";
import { useLocation,useNavigate,useSearchParams } from "react-router-dom";
import { useClientEntry } from "../hooks/use-client-entry";
import { useClients } from "../hooks/use-clients";
import { NewClientDialog } from "./new-client-dialog";
import type { ClientCompany } from "../model/client-types";
// 기능 : 어느 내부 페이지에서도 같은 URL 기반 고객 모달을 열고 생성 성공에만 상세로 이동한다.
export function ClientCreateHost() {
  const { t } = useLocale();
  const clients = useClients(); const entry = useClientEntry(); const [params] = useSearchParams(); const navigate = useNavigate(); const location = useLocation();
  // 기능 : 생성 query만 제거하고 진입 페이지·검색·다른 선택은 보존한다.
  function close() { if (!entry.isCurrent()) return; const next = new URLSearchParams(params); next.delete("create"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, preventScrollReset: true, state: location.state }); }
  const listParams = new URLSearchParams(params); listParams.delete("create");
  const listFrom = /^\/app\/clients\/*$/i.test(location.pathname)
    ? location.pathname + (listParams.size ? "?" + listParams : "") + location.hash
    : "/app/clients";
  // 기능 : 현재 생성 방문에서만 실패한 준비 조회를 다시 시도한다.
  function handleRetry() { if (entry.isCurrent()) void clients.refetch(); }
  // 기능 : 생성된 고객 상세에 목록 조건과 기존 복귀 문맥을 전달한다.
  function handleCreated(client: ClientCompany) {
    if (!entry.isCurrent()) return;
    void navigate(`/app/clients/${encodeURIComponent(client.id)}`, { replace: true, state: { ...location.state, createdClientId: client.id, clientListFrom: listFrom, clientListState: location.state } });
  }
  const preparation = clients.state.scenario === "empty" ? <p>{t({ key: "clients.cannotCreate" })}</p> : clients.isError ? <div role="alert"><p>{t(clientFailureMessage(clients.error))}</p><Button pending={clients.isFetching} pendingLabel={{ key: "common.loading" }} onClick={handleRetry}>{t({ key: "clients.retry" })}</Button></div> : !clients.data ? <p role="status">{t({ key: "clients.preparing" })}</p> : undefined;
  return <NewClientDialog preparation={preparation} store={clients.store} scope={clients.scope} tags={clients.data?.tags ?? []} onClose={close} onCreated={handleCreated} />;
}
