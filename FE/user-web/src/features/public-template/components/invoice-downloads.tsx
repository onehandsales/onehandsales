import { useLocale } from "@/lib/i18n/use-locale";
import { templateLabel } from "../data/template-copy";
import { Dialog } from "@/components/ui/dialog";
import { SignupLink } from "@/features/public-web";
import { useTemplateNotice } from "../hooks/use-template-notice";
import downloads from "../data/download-content.json";
import { useTemplateIntent } from "../hooks/use-template-origin";

// 기능 : 실제 로컬 파일 수신과 외부 문서 복사·앱 가입 인계를 서로 다른 행동으로 제공한다.
export function InvoiceDownloads() {
  const { locale, t } = useLocale();
  const { notice: external, openNotice, closeNotice: closeExternal } = useTemplateNotice<{ title: string; format: string; source: string }>();
  const options = useTemplateIntent({ id: "invoice-template", path: "/invoice-template", title: "Invoice Template", type: "Invoices" });
  return <><div className="invoice-download-grid" id="download-invoice"><article className="invoice-download-card"><img src="/bonsai-template/652d258be4e95fb82f0b3533.webp" alt="" /><div><h3>{t({ key: "publicTemplates.appTemplate" })}</h3><SignupLink source="invoice-app-template" intentOptions={options}>{t({ key: "publicTemplates.invoiceUse" })}</SignupLink></div></article>
    {downloads.map(item => <article className="invoice-download-card" key={item.id} aria-label={templateLabel(item.title, locale)}><img src={item.image} alt="" loading="lazy" /><div><h3>{templateLabel(item.title, locale)}</h3><nav aria-label={t({ key: "publicTemplates.formatNames", values: { title: templateLabel(item.title, locale) } })}>{item.formats.map(format => format.file ? <a key={format.label} href={format.file} download={`${item.id}.${format.file.split(".").at(-1)}`}>{format.label}</a> : <button key={format.label} type="button" onClick={event => openNotice({ title: item.title, format: format.label, source: format.source }, event.currentTarget)}>{format.label}</button>)}</nav></div></article>)}</div>
    {external && <Dialog title={`${templateLabel(external.title, locale)} · ${external.format}`} onClose={closeExternal} description={t({ key: "publicTemplates.docsUnavailable" })}><p>{t({ key: "publicTemplates.docsOther" })}</p><p className="template-source-url">{t({ key: "publicTemplates.source" })} · {external.source}</p><button type="button" className="public-button" onClick={closeExternal}>{t({ key: "publicTemplates.backFormats" })}</button></Dialog>}
  </>;
}
