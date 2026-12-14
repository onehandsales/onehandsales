import { useLocale } from "@/lib/i18n/use-locale";
import { useHelpFeedback } from "../hooks/use-help-feedback";
// 기능 : 원본 세 가지 평가 선택과 명시적인 로컬 처리 상태를 표시한다.
export function HelpFeedback({ articleId }: { articleId: string }) {
  const { t } = useLocale();
  const feedback = useHelpFeedback(articleId);
  return <section ref={feedback.region} className="help-feedback" aria-label={t({ key: "resources.feedback" })}><p>{t({ key: "resources.question" })}</p><div>{(["negative", "neutral", "positive"] as const).map(value => <button key={value} type="button" aria-label={t({ key: `resources.${value}` })} data-reaction={value} aria-pressed={feedback.choice === value} onClick={() => feedback.submit(value)}><img src={`/bonsai-help/reaction-${value}.png`} alt="" /></button>)}</div>
    {feedback.status === "pending" && <p role="status">{t({ key: "resources.saving" })} <button type="button" className="help-text-button" onClick={feedback.cancel}>{t({ key: "resources.cancelFeedback" })}</button></p>}
    {feedback.status === "saved" && <p role="status">{t({ key: "resources.feedbackSaved" })}</p>}
    {feedback.status === "error" && <p role="alert">{t({ key: "resources.feedbackFailed" })} <button type="button" className="help-text-button" onClick={() => feedback.choice && feedback.submit(feedback.choice)}>{t({ key: "common.retry" })}</button></p>}
  </section>;
}
