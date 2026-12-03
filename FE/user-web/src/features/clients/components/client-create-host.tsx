import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useClientEntry } from "../hooks/use-client-entry";
import { useClients } from "../hooks/use-clients";
import { NewClientDialog } from "./new-client-dialog";
// 기능 : 어느 내부 페이지에서도 같은 URL 기반 고객 모달을 열고 생성 성공에만 상세로 이동한다.
export function ClientCreateHost() {
  const clients = useClients(); const entry = useClientEntry(); const [params] = useSearchParams(); const navigate = useNavigate(); const location = useLocation();
  // 기능 : 생성 query만 제거하고 진입 페이지·검색·다른 선택은 보존한다.
  function close() { if (!entry.isCurrent()) return; const next = new URLSearchParams(params); next.delete("create"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, preventScrollReset: true, state: location.state }); }
  const preparation = clients.state.scenario === "empty" ? <p>This is a read-only empty preview. Close this dialog and choose normal in Client preview controls to add a client.</p> : clients.isError ? <div role="alert"><p>{clients.error.message}</p><button type="button" onClick={() => { if (entry.isCurrent()) void clients.refetch(); }}>Retry clients</button></div> : !clients.data ? <p role="status">Preparing client form…</p> : undefined;
  return <NewClientDialog preparation={preparation} store={clients.store} scope={clients.scope} tags={clients.data?.tags ?? []} onClose={close} onCreated={client => { if (entry.isCurrent()) void navigate(`/app/clients/${encodeURIComponent(client.id)}`, { replace: true, state: { createdClientId: client.id } }); }} />;
}
