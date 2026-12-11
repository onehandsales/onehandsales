import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { ViewedObject } from "@/features/global-search";
import { readProjectDocumentOrigin } from "@/features/projects/data-access";
import { useEffect,useRef } from "react";
import { Link,useLocation,useNavigate,useParams,useSearchParams } from "react-router-dom";
import { useContracts } from "../hooks/use-contracts";
import { ContractEditor } from "./contract-editor";
import { ContractList } from "./contract-list";
import { ContractWizard } from "./contract-wizard";

// 기능 : 계약 소개·선택 진입을 기존 업무 URL과 연결하고 잘못된 프로젝트를 복구한다.
export function ContractWorkspace() {
  const { t } = useLocale();
  const query = useContracts(); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const { contractId } = useParams();
  const data = query.data ?? query.preparedData;
  const projectId = params.get("project") ?? ""; const invalid = !!projectId && !!data && !data.projects.some(row => row.id === projectId);
  const focus = useRef<{ destination: string; owner: Element | null } | null>(null);
  const row=data?.contracts.find(value=>value.id===contractId);
  // 기능 : 계약 전용 query만 변경하고 외부 query·hash·이력 문맥을 보존한다.
  function update(values: Record<string, string | null>, replace = false) { if (!query.entry.isCurrent()) return; const next = new URLSearchParams(params); Object.entries(values).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); }); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, replace }); }
  // 기능 : 생성 취소 후 현재 목적지의 조회가 끝날 때까지 소유한 초점만 복구한다.
  function closeCreate() {
    if (!query.entry.isCurrent()) return;
    const origin = readProjectDocumentOrigin(location.state, query.scope, projectId);
    if (origin) {
      void navigate({ pathname: origin.pathname, search: origin.search, hash: origin.hash }, { state: origin.state });
      return;
    }
    const owner = document.activeElement;
    update({ create: null });
    if (owner === document.body || owner?.closest(".contract-wizard, .contract-create")) focus.current = { owner, destination: query.entry.source.getKey() };
  }
  // 기능 : 새 이력이나 외부 초점은 존중하고 준비·오류·생성 진입점 순서로 복귀한다.
  useEffect(function restoreCreateFocus() { const target = focus.current; if (!target) return; if (target.destination !== query.entry.source.getKey()) { focus.current = null; return; } const active = document.activeElement; if (active !== document.body && active !== target.owner && active?.id !== "main-content" && active?.isConnected) { focus.current = null; return; } if (!query.entry.isCurrent()) return; if (!query.isCurrent() || (!query.prepared && !query.isError)) { query.status.current?.focus(); target.owner = query.status.current; return; } focus.current = null; (query.status.current?.querySelector<HTMLElement>('.contract-primary:not(:disabled), [role="alert"] button:not(:disabled)') ?? query.status.current)?.focus(); });
  const loading = query.isPending || (!query.prepared && !query.isError && !!contractId) || (!!contractId && !row && query.isFetching);
  const blocked = query.state.scenario === "denied";
  return <section ref={query.status} tabIndex={-1} className="contract-workspace">
    {contractId && row && !query.isFetching && !query.isError && <ViewedObject kind="Contract" id={row.id} />}
    {query.isError && !blocked && <div className="contract-empty" role="alert">{t({ key: "contract.readFailed" })}
      <Button variant="secondary" onClick={() => void query.retry()}>{t({ key: "contract.retry" })}</Button>
    </div>}
    {blocked ? <p className="contract-empty" role="alert">{t({ key: "contract.denied" })}</p> : loading ? <p role="status">{t({ key: "common.loading" })}</p>
      : query.isError && !data ? null : contractId ? row
        ? <ContractEditor key={`${row.id}:${query.entry.key}`} row={row}
          projectName={data?.projects.find(project => project.id === row.basics.projectId)?.name ?? t({ key: "contract.projectUnavailable" })} />
        : <div className="contract-empty" role="alert">{t({ key: "contract.missing" })} <Link
          onClick={event => { if (!query.entry.isCurrent()) event.preventDefault(); }}
          to={{ pathname: "/app/contracts", search: location.search, hash: location.hash }} state={location.state}>{t({ key: "contract.return" })}</Link></div>
      : invalid ? <div className="contract-empty" role="alert">{t({ key: "contract.projectMissing" })}
        <Button variant="secondary" onClick={() => update({ project: null, create: null })}>{t({ key: "contract.clearProject" })}</Button>
      </div> : data && <>
        <ContractList data={data} projectId={projectId} search={params.get("q") ?? ""}
          onSearch={value => update({ q: value }, true)} onProject={value => update({ project: value })}
          onCreate={() => update({ create: "contract" })}
          editable={query.editable && !query.isFetching && !query.isError} current={() => query.isCurrent() && !query.isError} />
        {params.get("create") === "contract" && (query.editable ? !query.prepared ? <p role="status">{t({ key: "common.loading" })}</p>
          : <ContractWizard key={query.entry.key} data={data} projectId={projectId} onClose={closeCreate} />
          : <p role="alert">{t({ key: "contract.ownerOnly" })}</p>)}
      </>}
  </section>;
}
