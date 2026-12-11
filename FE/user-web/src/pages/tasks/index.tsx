import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useLocale } from "@/lib/i18n/use-locale";
import { TemplateWorkspace } from "@/features/task-template";
import { TaskBoard } from "@/features/tasks";
import "@/styles/task-templates.css";
import "@/styles/tasks.css";

const tabs = { Tasks: "page.tasks", Templates: "page.templates" } as const;
// 기능 : 전체 할 일과 템플릿을 동일한 상단 탐색에서 구분하고 선택한 이력을 보존한다.
export function TasksPage() {
  const { t } = useLocale();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const active = params.get("tab") === "Templates" ? "Templates" : "Tasks";

  // 기능 : 현재 탭 재선택은 무시하고 탭에 속한 편집 query만 정리한다.
  function open(name: keyof typeof tabs) {
    if (active === name) return;
    const next = new URLSearchParams(params);
    next.set("tab", name);
    next.delete("templateDialog");
    next.delete("templateTask");
    void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, preventScrollReset: true });
  }

  return <section className="tasks-page">
    <header className="tasks-heading">
      <h1>{t({ key: "page.tasks" })}</h1>
      <nav aria-label={t({ key: "taskWork.sections" })}>
        {(Object.keys(tabs) as (keyof typeof tabs)[]).map(name => <button type="button" key={name} aria-current={active === name ? "page" : undefined} onClick={() => open(name)}>{t({ key: tabs[name] })}</button>)}
      </nav>
    </header>
    {active === "Templates" ? <TemplateWorkspace /> : <TaskBoard />}
  </section>;
}
