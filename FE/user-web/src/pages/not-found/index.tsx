import { FileQuestion } from "lucide-react";
import { Link } from "react-router-dom";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/not-found.css";

// 기능 : 잘못된 공개 주소를 그대로 알리고 홈·문제 신고 경로를 제공한다.
export function NotFoundPage() { return <RecoveryPage internal={false} />; }
// 기능 : 내부 잘못된 주소는 기존 세션의 앱 홈으로 복귀하게 한다.
export function AppNotFoundPage() { return <RecoveryPage internal />; }
// 기능 : 세 언어의 페이지 없음 안내와 명확한 복귀 동작을 같은 오류 패턴으로 표시한다.
function RecoveryPage({ internal }: { internal: boolean }) {
  const { t } = useLocale();
  return <main id="main-content" tabIndex={-1} className={internal ? "app-not-found" : "public-not-found"}><div>
    <FileQuestion size={40} strokeWidth={1.75} aria-hidden="true" /><p className="not-found-code">404</p>
    <h1>{t({ key: "recovery.title" })}</h1><p>{t({ key: "recovery.message" })}</p>
    <nav aria-label={t({ key: "recovery.nav" })}><Link className="button button--primary" to={internal ? "/app" : "/"}>{t({ key: "recovery.home" })}</Link>
      {!internal && <Link className="button button--secondary" to="/support">{t({ key: "recovery.report" })}</Link>}
    </nav>
  </div></main>;
}
