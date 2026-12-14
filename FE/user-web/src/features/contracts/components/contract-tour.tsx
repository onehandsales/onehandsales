import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { X } from "lucide-react";
import { useEffect,useRef } from "react";
import { useContracts } from "../hooks/use-contracts";
import type { Contract } from "../model/contract-types";
const messages = ["contract.guideDraft", "contract.guideHighlight", "contract.guideSign"] as const;
// 기능 : 비모달 계약 투어의 이동과 사용자별 종료 상태를 문서 저장과 분리한다.
export function ContractTour({row,isActive}:{row:Contract;isActive():boolean}) {const { t } = useLocale(); const query=useContracts();const state=query.store.tour(query.scope,row.id);const panel=useRef<HTMLDivElement>(null);
  const consumed=useRef<string|null>(null); const owner=useRef<Element|null>(null); const focused=useRef<string|null>(null); const token=`${query.state.version}:${state.step}:${state.closed}`;
  // 기능 : 비모달 안내는 처음의 유실 초점 또는 현재 조작에서 소유한 초점만 이동한다.
  useEffect(function focusStep(){if(state.closed||focused.current===token||!isActive()||!query.isCurrent()||query.isError||query.isFetching)return;focused.current=token;const active=document.activeElement;if(active===document.body||active===owner.current||active?.id==="main-content")panel.current?.focus();});
  // 기능 : 이전 투어 단계·조회·방문의 제어를 차단하고 종료와 계약 저장을 분리한다.
  function move(action:"next"|"back"|"close"|"finish"){
    if(!isActive()||!query.isCurrent()||query.isError||query.isFetching||state.closed||consumed.current===token)return;
    const latest=query.store.tour(query.scope,row.id);if(latest.step!==state.step||latest.closed)return;
    consumed.current=token;const active=document.activeElement;owner.current=panel.current?.contains(active)?active:null;
    query.store.moveTour(query.scope,row.id,action);
    if((action==="close"||action==="finish")&&(active===document.body||owner.current))document.querySelector<HTMLElement>('.contract-paper-area .contract-document h1')?.focus();
  }
  if(state.closed||row.type!=="Standardized")return null;
  return <div ref={panel} role="region" aria-label={t({ key: "contract.guide" })} tabIndex={-1}
    className={`contract-tour contract-tour-${state.step}`} onKeyDown={event => {
      if (event.key === "Escape") { event.preventDefault(); move("close"); }
    }}>
    <p>{t({ key: messages[state.step] })}</p>
    <footer>
      {state.step > 0 && <Button variant="secondary" disabled={query.isFetching || query.isError} onClick={() => move("back")}>
        {t({ key: "contract.guideBack" })}
      </Button>}
      <Button variant="secondary" disabled={query.isFetching || query.isError} onClick={() => move(state.step === 2 ? "finish" : "next")}>
        {t({ key: state.step === 2 ? "contract.guideFinish" : "contract.guideNext" })}
      </Button>
      <Button className="contract-tour-close" variant="quiet" disabled={query.isFetching || query.isError}
        aria-label={t({ key: "contract.closeGuide" })} onClick={() => move("close")}><X size={18} aria-hidden="true" /></Button>
    </footer>
  </div>;
}
