import { TemplateWorkspace } from "@/features/task-template";
import { TaskBoard } from "@/features/tasks";
import "@/styles/task-templates.css";
import "@/styles/tasks.css";
import { useLocation,useNavigate,useSearchParams } from "react-router-dom";
// 기능 : 전체 작업과 템플릿 작성의 URL 탐색을 별도 원본과 화면에 조합한다.
export function TasksPage() { const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const templates = params.get("tab") === "Templates"; return <section className="tasks-page"><header className="tasks-heading"><h1>Tasks</h1><nav aria-label="Task sections">{["Tasks", "Templates"].map(name => <button key={name} aria-current={(templates ? "Templates" : "Tasks") === name ? "page" : undefined} onClick={() => { if ((templates ? "Templates" : "Tasks") === name) return; const next = new URLSearchParams(params); next.set("tab", name); next.delete("templateDialog"); next.delete("templateTask"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, preventScrollReset: true }); }}>{name}</button>)}</nav></header>{templates ? <TemplateWorkspace /> : <TaskBoard />}</section>; }
