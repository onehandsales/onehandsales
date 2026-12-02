import { Dialog } from "@/components/ui/dialog";
import { useArticleNotice } from "../hooks/use-article-notice";

const unconfirmedLabel = "brand questionnaire";

// 기능 : 원본 인라인 문구와 방문 범위에 한정된 미확인 목적지 안내를 표시한다.
export function ArticleParagraph({ text }: { text: string }) {
  const notice = useArticleNotice();
  const position = text.indexOf(unconfirmedLabel);
  if (position < 0) return <p>{text}</p>;
  return <><p>{text.slice(0, position)}<button ref={notice.triggerRef} type="button" className="article-source-link" onClick={notice.openNotice}>{unconfirmedLabel}</button>{text.slice(position + unconfirmedLabel.length)}</p>
    {notice.open && <Dialog title="Brand questionnaire" onClose={notice.closeNotice}><p>원본에서 링크 표시는 확인했지만 연결 목적지와 이후 화면은 확인되지 않았습니다.</p><button type="button" className="public-button" onClick={notice.closeNotice}>Back to article</button></Dialog>}</>;
}
