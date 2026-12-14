import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { clientTagLabel } from "../model/client-display";
import { Tag } from "lucide-react";
import { ClientFieldDefinitions } from "./client-field-definitions";
import { ClientAutomationsTab } from "./client-overview-tabs";
import type { ClientData } from "../model/client-types";

// 기능 : 관찰된 고객 탭과 태그 정의 조회를 조합하고 필드 편집의 소유권을 별도 유지한다.
export function ClientTabs({ tab, data, onUnavailable }: { tab: string; data: ClientData; onUnavailable: (name: string) => void }) {
  const { t, locale } = useLocale();
  if (tab === "automations") return <ClientAutomationsTab onUnavailable={onUnavailable} />;
  return <div className="clients-body client-settings"><section>
    <div className="client-panel-title"><h2>{t({ key: "clientField.tags" })}</h2><Button className="client-primary" onClick={() => onUnavailable("New Client Tag")}>{t({ key: "clientField.newTag" })}</Button></div>
    <div className="client-definition-table client-tag-table"><header><span>{t({ key: "clientField.tagName" })}</span><span>{t({ key: "clientField.tagCount", values: { count: data.tags.length } })}</span></header>
      {data.tags.map(tag => {
        const count = data.clients.filter(client => client.tagIds.includes(tag.id)).length;
        return <div key={tag.id} className="client-tag-row"><span className="client-tag"><Tag size={12} aria-hidden="true" />{clientTagLabel(tag, locale)}</span><span className="client-definition-count">{t({ key: "clientField.clientCount", values: { count } })}</span>
          <span className="client-tag-row-actions"><button aria-label={`Edit tag ${clientTagLabel(tag, locale)}`} onClick={() => onUnavailable("Edit client tag")}>{t({ key: "clientDetail.edit" })}</button><button className="client-delete" aria-label={`Delete tag ${clientTagLabel(tag, locale)}`} onClick={() => onUnavailable("Delete client tag")}>{t({ key: "clientField.deleteButton" })}</button></span>
        </div>;
      })}
    </div>
  </section><ClientFieldDefinitions fields={data.fields} /></div>;
}
