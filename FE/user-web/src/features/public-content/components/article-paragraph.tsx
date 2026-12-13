import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { useArticleNotice } from "../hooks/use-article-notice";

// 기능 : 원본 인라인 문구와 방문 범위에 한정된 미확인 목적지 안내를 표시한다.
export function ArticleParagraph({ text }: { text: string }) {
  const { t, locale } = useLocale();
  const unconfirmedLabel = locale === "en" ? "brand questionnaire" : t({ key: "resources.questionnaire" });
  const notice = useArticleNotice();
  const position = text.indexOf(unconfirmedLabel);
  if (position < 0) return <p>{text}</p>;
  return <><p>{text.slice(0, position)}<button ref={notice.triggerRef} type="button" className="article-source-link" onClick={notice.openNotice}>{unconfirmedLabel}</button>{text.slice(position + unconfirmedLabel.length)}</p>
    {notice.open && <Dialog title={t({ key: "resources.questionnaire" })} onClose={notice.closeNotice}><p>{t({ key: "resources.linkMissing" })}</p><button type="button" className="public-button" onClick={notice.closeNotice}>{t({ key: "resources.backArticle" })}</button></Dialog>}</>;
}
