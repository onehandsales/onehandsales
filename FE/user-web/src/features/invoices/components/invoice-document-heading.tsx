import { formatDateOnly } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import type { Ref } from "react";
import type { InvoiceDocument } from "../model/invoice-types";
import { invoiceDate } from "../model/invoice-values";
// 기능 : 저장된 당사자·날짜·번호를 편집/미리보기에서 같은 값으로 표시한다.
export function InvoiceDocumentHeading({ document: row, headingRef }: { document: InvoiceDocument; headingRef?: Ref<HTMLHeadingElement> }) {
  const { t, locale } = useLocale(); return <><header className="invoice-document-title"><h1 data-invoice-heading ref={headingRef} tabIndex={-1}>{row.clientName} {t({ key: "invoice.proposalTitle" })}</h1><p># {row.number}</p></header><div className="invoice-parties"><div className="invoice-party-dates"><small>{t({ key: "invoice.issueHeader" })}</small><p>{locale === "en" ? invoiceDate(row.issued) : formatDateOnly(locale, row.issued)}</p><small>{t({ key: "invoice.dueHeader" })}</small><p>{locale === "en" ? invoiceDate(row.due) : formatDateOnly(locale, row.due)}</p></div><div className="invoice-party-from"><small>{t({ key: "invoice.from" })}</small><p>{row.senderName}</p><p>{row.companyName}</p>{row.senderAddress && <p className="invoice-preserve-lines">{row.senderAddress}</p>}{row.senderEmail && <p>{row.senderEmail}</p>}</div><div className="invoice-party-to"><small>{t({ key: "invoice.to" })}</small><p>{row.recipientName}</p><p>{row.clientName}</p><p>{row.recipientEmail}</p></div></div></>; }
