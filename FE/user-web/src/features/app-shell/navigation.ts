import { LayoutGrid, Users, Folder, SquareCheck, MailOpen, Send, FileText, Clock3, BriefcaseBusiness, FilePenLine, CalendarDays, ChartNoAxesCombined, UserPlus, Gift } from "lucide-react";

// 의미 : 기존 목적지는 유지하고 고객 업무·문서/청구·운영 관리로 탐색을 묶는다.
export const appNavigation = [
  { labelKey: "workspace.work", items: [{ name: "Dashboard", labelKey: "workspace.home", path: "/app", Icon: LayoutGrid }, { name: "Clients", labelKey: "nav.clients", path: "/app/clients", Icon: Users }, { name: "Projects", labelKey: "nav.projects", path: "/app/projects", Icon: Folder }, { name: "Tasks", labelKey: "nav.tasks", path: "/app/tasks", Icon: SquareCheck }] },
  { labelKey: "workspace.documents", items: [{ name: "Invoices", labelKey: "nav.invoices", path: "/app/invoices", Icon: MailOpen }, { name: "Proposals", labelKey: "nav.proposals", path: "/app/proposals", Icon: Send }, { name: "Contracts", labelKey: "nav.contracts", path: "/app/contracts", Icon: FileText }, { name: "Forms", labelKey: "nav.forms", path: "/app/forms", Icon: FilePenLine }] },
  { labelKey: "workspace.manage", items: [{ name: "Time Tracking", labelKey: "nav.time", path: "/app/time-tracking", Icon: Clock3 }, { name: "Services", labelKey: "nav.services", path: "/app/services", Icon: BriefcaseBusiness }, { name: "Scheduling", labelKey: "nav.scheduling", path: "/app/scheduling", Icon: CalendarDays }, { name: "Bookkeeping", labelKey: "nav.bookkeeping", path: "/app/bookkeeping", Icon: ChartNoAxesCombined }] },
] as const;
export const workspaceActions = [{ name: "Invite Team", labelKey: "nav.invite", path: "/app/settings/team?invite=1", Icon: UserPlus }, { name: "Get 1 Month Free", labelKey: "nav.referral", path: "/app/referral", Icon: Gift }] as const;
