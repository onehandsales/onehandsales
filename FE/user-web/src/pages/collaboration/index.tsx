import { useLocale } from "@/lib/i18n/use-locale";
import { usePreviewEnvironment } from "@/features/preview";
import "@/styles/collaboration.css";
import { Link } from "react-router-dom";
// 기능 : 초대 협업자의 계정 표시를 유지하고 회사·팀·구독 설정은 제한한다.
export function CollaborationPage() { const { t } = useLocale(); const { state } = usePreviewEnvironment(); return <section className="collaboration-body"><h1>{t({ key: "team.account" })}</h1><p>{state.session?.name}</p><p>{t({ key: "team.accountHint" })}</p><Link to="/app/projects">Return to projects</Link></section>; }
