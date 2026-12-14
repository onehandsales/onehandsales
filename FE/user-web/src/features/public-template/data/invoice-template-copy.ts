import type { Locale } from "@/lib/i18n/locale";

// 근거 : 청구서 소개 보관 문단의 요약이며 전문과 관찰 링크는 원래 자료에 유지한다.
const summaries: Record<string, readonly [string, string]> = {
  "What is an Invoice Template and Who Should Use it?": ["상품이나 서비스에 청구할 금액을 정리하는 재사용 가능한 문서예요. 발신·수신 정보와 내역, 합계 등을 입력해요.", "商品やサービスの請求額を明記する再利用可能な書式です。発行者・宛先・明細・合計などを記入します。"],
  "Blank Invoice Template": ["빈 양식에 상대방 정보와 거래 항목을 채워 사용해요.", "空欄の書式に取引先と取引明細を入力します。"],
  "Custom Invoice Template": ["반복해서 사용할 항목이나 브랜드 정보를 넣어 양식을 맞출 수 있어요.", "繰り返し使う明細やブランド情報に合わせて書式を調整できます。"],
  "Printable Invoice Template": ["내용을 입력한 뒤 인쇄하기 위한 양식이에요.", "内容を記入して印刷するための書式です。"],
  "Word Invoice Template": ["Word에서 텍스트와 배치를 편집할 때 사용할 수 있어요.", "Wordで文章やレイアウトを編集できます。"],
  "Google Docs Invoice Template": ["Google Docs에서 문서를 편집하는 형식에 관한 안내예요.", "Google Docsで編集する形式の案内です。"],
  "PDF Invoice Template": ["배치를 유지한 채 청구서를 공유하거나 인쇄할 때 쓰는 형식이에요.", "レイアウトを保ったまま共有・印刷する際の形式です。"],
  "Excel Invoice Template": ["표 안에서 거래 내역과 금액을 정리할 때 사용할 수 있어요.", "表で取引内容や金額を整理する際の形式です。"],
  "Contractor Invoice Template": ["계약 업무의 항목과 비용을 기록하는 데 쓰는 청구 양식이에요.", "受託業務の内容と費用を記録する書式です。"],
  "Freelance Invoice Template": ["프리랜서가 한 작업과 지급 조건을 청구서에 정리할 수 있어요.", "フリーランスの作業と支払い条件を請求書にまとめられます。"],
  "Free Work Invoice Template": ["제공한 작업과 비용을 항목으로 정리해요.", "提供した作業と費用を明細にまとめます。"],
  "Free Retainer Invoice Template": ["유지보수나 계속 계약의 청구 내용을 정리해요.", "保守や継続契約の請求内容を明記します。"],
  "Free Photography Invoice Templates": ["촬영 작업과 관련 비용을 기록하는 양식이에요.", "撮影業務と関連する費用を記入する書式です。"],
  "Free Graphic Design Invoice Templates": ["그래픽 디자인 작업과 비용을 항목별로 표시해요.", "グラフィックデザインの作業と費用を明細にします。"],
  "Free Pro Forma Invoice Templates": ["거래 전에 예상 항목과 금액을 안내하는 문서 양식이에요.", "取引前に想定される明細と金額を示す書式です。"],
  "Lasting Impression on Clients": ["일관된 청구서 양식은 고객이 발신자와 업무를 알아보는 데 도움이 돼요.", "統一した書式は、顧客が発行者や業務を識別するのに役立ちます。"],
  "Increased Likelihood of Referrals": ["고객이 이해하기 쉬운 문서는 일관된 업무 경험을 만드는 데 도움이 돼요.", "わかりやすい書類は、一貫した取引体験づくりに役立ちます。"],
  "Importance of Professionalism": ["업무와 지급 조건을 읽기 쉽게 정리하면 고객이 청구 내용을 확인하기 편해요.", "作業と支払い条件を読みやすく整理すると、顧客が内容を確認しやすくなります。"],
  "Word Template: Pros and Cons": ["Word 양식은 문서 편집과 출력이 간편해요. 자동 계산이나 결제 같은 기능을 쓰려면 다른 도구가 필요할 수 있어요.", "Word書式は文書の編集や印刷が簡単です。自動計算や決済には別のツールが必要な場合があります。"],
};

// 기능 : 기존 원문 전체와 연결을 보존하며 현지어 요약을 선택한다.
export function invoiceTemplateSummary(title: string, locale: Locale) { return locale === "en" ? undefined : summaries[title]?.[locale === "ko" ? 0 : 1]; }
