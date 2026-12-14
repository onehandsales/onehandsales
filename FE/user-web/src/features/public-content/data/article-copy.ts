import type { Locale } from "@/lib/i18n/locale";
import type { BlogArticle } from "./article-catalog";

// 근거 : 보관 카탈로그의 제목과 소개를 번역하고 출처 식별자는 원래 레코드에 둔다.
const titles: Record<string, readonly [string, string]> = {
  "agency-crm": ["에이전시를 위한 CRM 10가지 (2024)", "代理店向けCRM 10選（2024年）"],
  "agency-organizational-chart": ["에이전시 조직도 7가지", "代理店の組織図7選"],
  "white-label-software": ["에이전시용 화이트라벨 소프트웨어 10가지 (2024)", "代理店向けホワイトラベルソフトウェア10選（2024年）"],
  "executive-coaching": ["임원 코칭 사업을 시작하는 방법", "エグゼクティブコーチング事業の始め方"],
  photography: ["사진 일을 시작하는 방법", "写真の仕事を始める方法"],
  "good-consultant": ["좋은 컨설턴트가 되려면", "優れたコンサルタントになるには"],
  "how-to-start-a-digital-marketing-agency": ["디지털 마케팅 에이전시를 시작하는 7단계", "デジタルマーケティング代理店を立ち上げる7つのステップ"],
  "ai-and-digitalization": ["사업 성장을 이끄는 AI와 디지털화", "事業の成長を支えるAIとデジタル化"],
  "venture-capital-investments": ["벤처투자가 크게 늘어난 업종", "ベンチャー投資が大きく増えた業界"],
  "agency-project-management": ["에이전시 프로젝트 관리 안내 (2024)", "代理店のプロジェクト管理ガイド（2024年）"],
  "how-to-write-strong-invoice-email": ["효과적인 청구서 이메일 작성법과 예시", "請求書メールの書き方と例文"],
  "4-ways-technology-has-changed-employee-training": ["기술이 직원 교육을 바꾼 네 가지 방식", "テクノロジーが社員研修を変えた4つの方法"],
  "write-off-unpaid-invoices": ["미수금으로 남은 청구서를 정리하는 방법", "未払い請求書を貸倒処理する方法"],
  "proforma-invoice": ["견적 송장이란? 필요한 상황과 사용법", "見積送り状とは？必要な場面と使い方"],
  "what-does-net-30-mean-how-does-it-work": ["30일 이내 지급 조건의 의미와 적용 방법", "30日以内の支払い条件（Net 30）とは"],
  "best-online-invoice-generator": ["온라인 청구서 생성기 살펴보기", "オンライン請求書作成ツール"],
  "s-signature": ["S 서명이란?", "S署名とは？"],
  "invoicing-software-for-small-business": ["소규모 사업자를 위한 청구서 도구", "小規模事業者向け請求書ソフトウェア"],
  "how-to-get-approved-for-a-small-business-loan": ["소규모 사업자 대출 신청을 준비하는 방법", "小規模事業者向け融資の申請準備"],
  "choosing-the-right-crm-for-small-businesses": ["소규모 사업자가 CRM을 고를 때 볼 기능 6가지", "小規模事業者がCRM選びで確認したい機能6つ"],
  "top-forms-for-accountants": ["회계 업무에 쓰이는 소규모 사업 양식", "会計業務で使う小規模事業者向けの書式"],
};
const summaries: Record<string, readonly [string, string]> = {
  "agency-crm": ["에이전시에 맞는 CRM을 고르는 단계를 살펴봐요.", "代理店に合ったCRMを選ぶ手順を紹介します。"],
  "agency-organizational-chart": ["역할과 책임, 의사결정 체계를 정리하는 조직도 사례예요.", "役割、責任、意思決定を整理する組織図の例です。"],
  "white-label-software": ["에이전시가 자체 브랜드로 제공할 소프트웨어를 고를 때 참고할 글이에요.", "代理店が独自ブランドで提供するソフトウェアを選ぶ際の参考記事です。"],
  "executive-coaching": ["임원 코칭 사업을 시작하고 성장시키는 과정과 시간·비용을 줄이는 도구를 소개해요.", "事業の始め方から成長まで、時間と費用を抑えるツールも紹介します。"],
  photography: ["취미였던 사진을 일로 시작하려는 사람을 위한 안내예요.", "趣味の写真を仕事にしたい人に向けた案内です。"],
  "good-consultant": ["컨설턴트에게 필요한 기술과 자질을 소개해요.", "コンサルタントに必要なスキルと資質を紹介します。"],
  "how-to-start-a-digital-marketing-agency": ["계획과 팀을 갖춰 디지털 마케팅 에이전시를 시작하는 일곱 단계를 살펴봐요.", "計画とチームを整え、デジタルマーケティング代理店を立ち上げる7つの手順です。"],
  "ai-and-digitalization": ["기업이 업무를 디지털화하는 과정을 살펴본 자료예요.", "企業のデジタル化の取り組みを調べた資料です。"],
  "venture-capital-investments": ["스타트업 업종별 벤처투자 변화율을 살펴본 자료예요.", "スタートアップの業界別にベンチャー投資の変化率を調べた資料です。"],
};
const categories: Record<string, readonly [string, string]> = {
  General: ["전체", "すべて"], Finances: ["재무", "財務"], Legal: ["법률", "法務"], Taxes: ["세금", "税務"],
  "Finding work": ["일감 찾기", "仕事探し"], "Start a business": ["창업", "起業"], "Marketing yourself": ["마케팅", "マーケティング"],
  Tools: ["도구", "ツール"], "Business structure": ["사업 구조", "事業構造"], Others: ["기타", "その他"],
};

// 기능 : 언어를 바꿔도 같은 글과 분류 ID에 표시용 번역만 적용한다.
export function articleCopy(article: BlogArticle, locale: Locale) {
  if (locale === "en") return article;
  const index = locale === "ko" ? 0 : 1;
  return { ...article, title: titles[article.id]?.[index] ?? article.title, summary: summaries[article.id]?.[index] ?? article.summary,
    category: articleCategory(article.category, locale) };
}

// 기능 : 원래 분류 키로 현재 표시 언어의 분류 이름을 선택한다.
export function articleCategory(category: string, locale: Locale) {
  return locale === "en" ? category : categories[category]?.[locale === "ko" ? 0 : 1] ?? category;
}

const body = {
  ko: {
    intro: [
      "디지털 마케팅은 빠르게 변해요. 사업을 이어가고 새 고객과 계약하려면 변화에 맞춰 움직여야 해요.",
      "디지털 마케팅 에이전시를 처음 시작한다면 많은 함정을 만날 수 있어요. 예상치 못한 문제를 겪는 새 사업도 많아요.",
      "시작부터 구체적인 전략이 필요해요. 에이전시를 시작하는 데 도움이 되는 일곱 단계를 소개해요.",
    ],
    titles: ["기본기 쌓기", "전문 분야 찾기", "전문가로 팀 꾸리기", "검색에 맞게 최적화하기", "소셜 미디어 활용하기", "잠재 고객 발굴에 집중하기", "사업 모델 정하기", "에이전시를 한 단계 성장시키기"],
    basics: "디지털 마케팅 전문가로 일하려면 먼저 실력을 갖춰야 해요. 최소한 다음 내용을 이해하는 것이 좋아요.",
    landing: "랜딩 페이지 만드는 방법",
    niche: ["한 분야를 선택하면 기회가 줄어드는 것처럼 보일 수 있어요. 경쟁이 치열할수록 자신을 차별화하는 데 도움이 돼요.", "전문 분야가 명확하면 제공하는 서비스에 관심이 있는 고객에게 집중할 수 있어요. 필요한 점을 파악하고 어떻게 해결할 수 있는지 알려 주세요. 때로는 브랜드 설문지와 브랜드 정체성 전략도 도움이 돼요."],
    ending: "탄탄한 기반은 전문 분야에서 신뢰받는 사업으로 성장하는 데 도움이 돼요.",
  },
  ja: {
    intro: [
      "デジタルマーケティングは変化の速い分野です。事業を続け、新しい顧客と契約するには変化に柔軟に対応する必要があります。",
      "デジタルマーケティング代理店を立ち上げる際には多くの落とし穴があります。始めたばかりの事業が途中でつまずくこともあります。",
      "最初から具体的な戦略を持つことが大切です。代理店を立ち上げるための7つのステップを紹介します。",
    ],
    titles: ["基礎を身につける", "専門分野を見つける", "専門家でチームを作る", "検索に合わせて最適化する", "ソーシャルメディアを活用する", "見込み顧客の獲得に集中する", "ビジネスモデルを決める", "代理店を次の段階に進める"],
    basics: "デジタルマーケティングの専門家として活動するには、まず実力をつけましょう。少なくとも次のようなことを理解しておく必要があります。",
    landing: "ランディングページの作り方",
    niche: ["一つの分野に絞ると機会が減るように見えるかもしれません。競争が激しいほど、専門性が差別化につながります。", "専門分野が明確なら、サービスに関心のある顧客に集中できます。顧客が必要とするものを把握し、どう解決できるかを伝えましょう。ブランドアンケートやブランドアイデンティティ戦略が役立つこともあります。"],
    ending: "安定した基盤があれば、専門分野で信頼される事業へと成長できます。",
  },
} as const;

// 기능 : 제공된 기사 본문의 번역을 현재 읽기 언어로 선택한다.
export function readArticleBody(locale: Locale) { return locale === "en" ? undefined : body[locale]; }
