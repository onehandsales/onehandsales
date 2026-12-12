import type { IntroductionId } from "./introduction-data";

type Languages = { ko: string; ja: string; en: string };

const featureDescriptions = {
  "Client management": { ko: "고객 연락처와 관련 문서를 한곳에서 확인해요.", ja: "顧客の連絡先と関連書類をまとめて確認できます。", en: "See customer contact details and related documents together." },
  "Project organization": { ko: "프로젝트 상태와 고객별 할 일을 확인해요.", ja: "プロジェクトの状況と顧客ごとのタスクを確認できます。", en: "See project status and the tasks for each customer." },
  "Project collaboration": { ko: "같은 프로젝트에서 팀의 할 일과 진행 상황을 살펴봐요.", ja: "同じプロジェクトでチームのタスクと進捗を確認できます。", en: "See team tasks and progress in the same project." },
  "Task management": { ko: "다음 할 일, 담당자와 기한을 정리해요.", ja: "次のタスク、担当者、締め切りを整理できます。", en: "Organize upcoming tasks, assignees, and due dates." },
  "Time tracking": { ko: "작업에 들인 시간을 기록하고 미청구 시간을 확인해요.", ja: "作業時間を記録し、未請求時間を確認できます。", en: "Record work time and see unbilled entries." },
  "Client portal": { ko: "고객과 공유할 문서와 안내를 정리해요.", ja: "顧客と共有する書類や案内を整理できます。", en: "Organize documents and information to share with clients." },
  "Contracts": { ko: "업무 범위와 지급 조건을 계약서로 정리해요.", ja: "業務範囲と支払条件を契約書にまとめられます。", en: "Put work scope and payment terms in a contract." },
  "Finance tracking": { ko: "장부에서 기간별 수입과 비용을 비교해요.", ja: "帳簿で期間ごとの収入と経費を比較できます。", en: "Compare income and expenses by period in the ledger." },
  "Invoices": { ko: "서비스와 기록 시간을 항목으로 청구서를 작성해요.", ja: "サービスと記録時間を明細にして請求書を作成できます。", en: "Create invoices with services and recorded time." },
  "Client billing": { ko: "고객별 청구서, 입금과 남은 금액을 확인해요.", ja: "顧客ごとの請求書、入金、残額を確認できます。", en: "See invoices, recorded payments, and outstanding amounts by client." },
  "Client CRM": { ko: "고객별 연락처, 프로젝트와 양식을 연결해요.", ja: "顧客ごとの連絡先、プロジェクト、フォームを紐づけられます。", en: "Connect contact details, projects, and forms to each customer." },
} satisfies Record<string, Languages>;

export const featureCopy: Readonly<Record<string, Languages>> = featureDescriptions;

const topics = {
  "growClients": {
    title: { ko: "고객 목록 만들기", ja: "顧客リストを作る", en: "Build your client list" },
    body: { ko: "고객을 등록하고 연락처·프로젝트·관련 문서를 연결해요.", ja: "顧客を登録して連絡先・プロジェクト・書類を紐づけられます。", en: "Add a customer and connect their contacts, projects, and documents." },
  },
  "projects": {
    title: { ko: "고객과 프로젝트를 한곳에", ja: "顧客とプロジェクトを一か所に", en: "Keep customers and projects together" },
    body: { ko: "고객별 진행 상황과 기한, 연결된 할 일을 한 화면에서 살펴봐요.", ja: "顧客ごとの進捗・期限・関連タスクを一画面で確認できます。", en: "See progress, dates, and related tasks for each client in one place." },
  },
  "collaboration": {
    title: { ko: "팀과 함께 일하기", ja: "チームで仕事を進める", en: "Work with others" },
    body: { ko: "담당자를 정하고 팀원과 할 일, 문서, 진행 상황을 공유해요.", ja: "担当を決め、タスク・書類・進捗をチームで共有できます。", en: "Assign owners and share tasks, documents, and progress with the team." },
  },
  "bill": {
    title: { ko: "작업 내용에 맞춰 청구하기", ja: "作業内容に合わせて請求する", en: "Bill for the work you did" },
    body: featureDescriptions.Invoices,
  },
  "contract": {
    title: { ko: "업무 조건을 계약서에 정리하기", ja: "業務条件を契約書にまとめる", en: "Agree on the work in writing" },
    body: featureDescriptions.Contracts,
  },
  "time": {
    title: { ko: "업무 시간 기록하기", ja: "作業時間を記録する", en: "Track your time" },
    body: featureDescriptions["Time tracking"],
  },
  "appointments": {
    title: { ko: "예약 가능 시간 정하기", ja: "予約可能な時間を設定する", en: "Set your availability" },
    body: { ko: "예약 유형별 가용 시간을 설정하고 공개 페이지에서 시간을 선택할 수 있어요.", ja: "予約タイプごとの空き時間を設定し、公開ページで時間を選択できます。", en: "Set availability for a booking type and let visitors choose a slot on its public page." },
  },
  "report": {
    title: { ko: "수입과 비용 살펴보기", ja: "収入と経費を確認する", en: "Review income and expenses" },
    body: featureDescriptions["Finance tracking"],
  },
} satisfies Record<string, { title: Languages; body: Languages }>;

export const introBanners = {
  crm: [topics.growClients, topics.projects, topics.collaboration],
  consulting: [topics.bill, topics.collaboration, topics.contract],
  "small-businesses": [topics.contract, topics.projects, topics.bill, topics.time, topics.appointments],
} satisfies Record<IntroductionId, readonly { title: Languages; body: Languages }[]>;

export const introTiles = {
  crm: [
    { title: { ko: "시간 기록", ja: "時間記録", en: "Time tracking" }, body: featureDescriptions["Time tracking"] },
    { title: { ko: "할 일 관리", ja: "タスク管理", en: "Task management" }, body: featureDescriptions["Task management"] },
  ],
  consulting: [topics.report, topics.time],
  "small-businesses": [topics.report, { title: { ko: "비용 기록", ja: "経費の記録", en: "Expense tracking" }, body: featureDescriptions["Finance tracking"] }],
} satisfies Record<IntroductionId, readonly { title: Languages; body: Languages }[]>;
