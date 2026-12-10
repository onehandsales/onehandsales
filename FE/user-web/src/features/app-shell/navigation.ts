import { LayoutGrid, Users, Folder, SquareCheck, MailOpen, Send, FileText, Clock3, BriefcaseBusiness, FilePenLine, CalendarDays, ChartNoAxesCombined, UserPlus, Gift } from "lucide-react";

// 의미 : 원본의 메뉴 순서·이름과 이번 범위의 로컬 목적지를 연결하며 업무 구현 완료를 뜻하지 않는다.
export const appNavigation = [
  { label: "", items: [{ name: "Dashboard", labelKey: "nav.dashboard", path: "/app", Icon: LayoutGrid }, { name: "Clients", labelKey: "nav.clients", path: "/app/clients", Icon: Users }, { name: "Projects", labelKey: "nav.projects", path: "/app/projects", Icon: Folder }, { name: "Tasks", labelKey: "nav.tasks", path: "/app/tasks", Icon: SquareCheck }] },
  { label: "Tools", items: [{ name: "Invoices", labelKey: "nav.invoices", path: "/app/invoices", Icon: MailOpen }, { name: "Proposals", labelKey: "nav.proposals", path: "/app/proposals", Icon: Send }, { name: "Contracts", labelKey: "nav.contracts", path: "/app/contracts", Icon: FileText }, { name: "Time Tracking", labelKey: "nav.time", path: "/app/time-tracking", Icon: Clock3 }, { name: "Services", labelKey: "nav.services", path: "/app/services", Icon: BriefcaseBusiness }, { name: "Forms", labelKey: "nav.forms", path: "/app/forms", Icon: FilePenLine }, { name: "Scheduling", labelKey: "nav.scheduling", path: "/app/scheduling", Icon: CalendarDays }] },
  { label: "Finances", items: [{ name: "Bookkeeping", labelKey: "nav.bookkeeping", path: "/app/bookkeeping", Icon: ChartNoAxesCombined }] },
] as const;
export const appSidebarActions = [{ name: "Invite Team", labelKey: "nav.invite", path: "/app/settings/team?invite=1", Icon: UserPlus }, { name: "Get 1 Month Free", labelKey: "nav.referral", path: "/app/referral", Icon: Gift }] as const;
