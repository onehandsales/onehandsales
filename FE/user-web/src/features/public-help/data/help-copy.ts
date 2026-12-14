import type { Locale } from "@/lib/i18n/locale";
import type { HelpArticleRecord } from "./help-catalog";
import type { portalSections } from "./portal-sections";

const titles: Record<string, readonly [string, string]> = {
  "4409019": ["고객 포털은 어떻게 사용하나요?", "顧客ポータルの使い方は？"],
  "452273": ["온라인 결제 수단과 수수료 안내", "オンラインの支払い方法と手数料"],
  "4296530": ["청구서 결제 후 지급 일정", "請求書の支払いから入金までの日程"],
  "1202116": ["미결제·연체·대기·결제 완료의 의미", "未払い・延滞・保留・支払い済みの意味"],
  "5550020": ["Bonsai Cash는 어떻게 사용하나요?", "Bonsai Cashの使い方は？"],
  "1944884": ["PayPal 결제가 대기 중인 이유", "PayPalの支払いが保留になる理由"],
  "1867512": ["어떤 결제 수단을 연결할 수 있나요?", "連携できる支払い方法は？"],
  "2683127": ["Limited 플랜에서 사용할 수 있는 기능", "Limitedプランで利用できる機能"],
  "1065297": ["자동 청구와 구독 청구서란?", "自動請求とサブスクリプション請求書とは？"],
  "1195676": ["청구서에 카드나 다른 결제 수단을 추가하는 방법", "請求書にカードなどの支払い方法を追加するには"],
  "452120": ["고객 정보를 어떻게 수정하나요?", "顧客情報を編集するには？"],
  "606827": ["고객에게 파일을 보낼 수 있나요?", "顧客にファイルを送れますか？"],
  "1894997": ["고객도 Bonsai 계정을 만들어야 하나요?", "顧客もBonsaiアカウントを作る必要がありますか？"],
  "7962442": ["고객이 프로젝트에 파일을 올릴 수 있나요?", "顧客はプロジェクトにファイルをアップロードできますか？"],
  "8032353": ["프로젝트에 Google Drive·Dropbox·Notion 링크를 추가할 수 있나요?", "プロジェクトにGoogle Drive・Dropbox・Notionのリンクを追加できますか？"],
};
const collections: Record<string, readonly [string, string, string, string]> = {
  "96965": ["기본 사용법", "Bonsai 사용 중 자주 묻는 질문이에요.", "基本の使い方", "Bonsai の使い方に関するよくある質問です。"],
  "96952": ["청구서와 결제", "청구서를 작성하고 결제받는 방법을 찾아보세요.", "請求書と支払い", "請求書の作成と入金について確認できます。"],
  "96978": ["제안서", "제안서를 작성하고 발송하는 방법을 안내해요.", "提案書", "提案書の作成と送付について確認できます。"],
  "96947": ["계약서", "사업에 필요한 계약서를 만드는 방법을 안내해요.", "契約書", "事業に必要な契約書の作成について確認できます。"],
  "96971": ["비용과 장부", "비용을 기록하고 장부를 관리하는 방법이에요.", "経費と帳簿", "経費の記録と帳簿の管理について確認できます。"],
  "3631785": ["폼", "고객과 잠재 고객에게 폼을 사용하는 방법이에요.", "フォーム", "顧客や見込み客にフォームを使う方法です。"],
  "2565441": ["시간 기록과 할 일", "업무 시간을 기록하고 할 일을 관리하는 방법이에요.", "時間記録とタスク", "時間記録とタスクの管理について確認できます。"],
  "2565436": ["고객과 프로젝트", "고객과 프로젝트를 관리하는 방법이에요.", "顧客とプロジェクト", "顧客とプロジェクトの管理について確認できます。"],
  "96986": ["외주 협업", "외주 담당자와 함께 일하는 방법이에요.", "外部委託", "外部委託先との共同作業について確認できます。"],
  "2114230": ["세금 안내", "프리랜서 세금 관리에 관한 참고 자료예요.", "税務", "フリーランスの税務管理に関する資料です。"],
  "96956": ["외부 도구 연동", "외부 앱 연동에 관한 참고 자료예요.", "外部ツール連携", "外部アプリ連携に関する資料です。"],
  "3032808": ["사업용 금융", "사업 자금 관리에 관한 참고 자료예요.", "事業用金融", "事業資金の管理に関する資料です。"],
  "4599446": ["예약", "일정을 정하고 새 예약을 받는 방법이에요.", "予約", "日程設定や新しい予約の受け付けについて確認できます。"],
  "3397210": ["본인 확인", "Bonsai 본인 확인에 관한 참고 자료예요.", "本人確認", "Bonsai の本人確認に関する資料です。"],
};
const sections: Record<(typeof portalSections)[number]["id"], readonly [string, string]> = {
  "portal-overview": ["2분으로 보는 고객 포털", "2分でわかる顧客ポータル"], "portal-benefits": ["고객 포털의 장점", "顧客ポータルのメリット"],
  "portal-enable": ["고객 포털 켜기", "顧客ポータルを有効にする"], "portal-access": ["고객이 포털에 접속하는 방법", "顧客がポータルにアクセスする方法"],
  "portal-branding": ["고객 포털의 브랜드 설정", "顧客ポータルのブランド設定"], "portal-preview": ["고객 포털 미리보기", "顧客ポータルのプレビュー"],
  "portal-client-access": ["고객의 포털 접근", "顧客のポータルアクセス"], "portal-questions": ["고객 포털에 대해 자주 묻는 질문", "顧客ポータルのよくある質問"],
};

// 기능 : 도움말 ID를 유지하며 현재 언어에 맞는 제목을 표시한다.
export function helpArticleTitle(article: HelpArticleRecord, locale: Locale) {
  return locale === "en" ? article.title : titles[article.id]?.[locale === "ko" ? 0 : 1] ?? article.title;
}

// 기능 : 도움말 주제의 표시 이름과 설명만 번역한다.
export function helpCollectionCopy(item: { id: string; name: string; description: string }, locale: Locale) {
  const copy = collections[item.id];
  if (!copy || locale === "en") return item;
  return locale === "ko" ? { name: copy[0], description: copy[1] } : { name: copy[2], description: copy[3] };
}

// 기능 : 포털 문서 앵커에 연결된 제목을 선택한다.
export function helpSectionTitle(section: (typeof portalSections)[number], locale: Locale) {
  return locale === "en" ? section.title : sections[section.id][locale === "ko" ? 0 : 1];
}
