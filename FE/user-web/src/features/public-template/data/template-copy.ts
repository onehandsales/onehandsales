import type { Locale } from "@/lib/i18n/locale";

const labels: Record<string, readonly [string, string]> = {
  All: ["전체", "すべて"], Contracts: ["계약서", "契約書"], Proposals: ["제안서", "提案書"], Agreements: ["약정서", "合意書"], Invoices: ["청구서", "請求書"],
  Quotes: ["견적서", "見積書"], Briefs: ["업무 개요", "概要書"], Forms: ["폼", "フォーム"], General: ["일반", "一般"],
  "Task management": ["할 일 관리", "タスク管理"], Tasks: ["할 일", "タスク"], Unconfirmed: ["미확인", "未確認"],
  "Billing & Time-tracking": ["청구와 시간 기록", "請求と時間記録"], "Finance tracking": ["재무 기록", "財務記録"], "Packages & Billing": ["패키지와 청구", "パッケージと請求"],
  "Client CRM": ["고객 관리", "顧客管理"], "Client portal": ["고객 포털", "顧客ポータル"], Payments: ["결제", "支払い"], Bookkeeping: ["장부", "帳簿"], "Session notes": ["세션 기록", "セッション記録"],
  Accounting: ["회계", "会計"], Acting: ["연기", "俳優"], Agencies: ["에이전시", "代理店"], Agency: ["에이전시", "代理店"], Architecture: ["건축", "建築"],
  Artist: ["예술", "アート"], Auditing: ["감사", "監査"], "Beauty and Wellness": ["뷰티와 웰니스", "美容とウェルネス"], Caregiving: ["돌봄", "介護"], Chef: ["요리", "料理"],
  Cleaning: ["청소", "清掃"], Coaching: ["코칭", "コーチング"], Construction: ["건설", "建設"], Consulting: ["컨설팅", "コンサルティング"],
  "Delivery and Driving": ["배달과 운송", "配達と運送"], Design: ["디자인", "デザイン"], Engineering: ["엔지니어링", "エンジニアリング"], "Event Planning": ["행사 기획", "イベント企画"],
  "Financial Advisory": ["금융 자문", "金融アドバイス"], Fitness: ["피트니스", "フィットネス"], Freelancers: ["프리랜서", "フリーランス"], Health: ["건강", "健康"],
  "Home Services": ["가정 방문 서비스", "住宅サービス"], "IT services": ["IT 서비스", "ITサービス"], "Interior Design": ["인테리어 디자인", "インテリアデザイン"],
  Landscaping: ["조경", "造園"], Legal: ["법률", "法務"], Marketing: ["마케팅", "マーケティング"], Mechanic: ["정비", "整備"], Medical: ["의료", "医療"],
  Moving: ["이사", "引っ越し"], Music: ["음악", "音楽"], Other: ["기타", "その他"], Photography: ["사진", "写真"], "Real-Estate": ["부동산", "不動産"],
  Recruiting: ["채용", "採用"], "Small businesses": ["소규모 사업", "小規模事業"], "Software Development": ["소프트웨어 개발", "ソフトウェア開発"], Teaching: ["교육", "教育"],
  Therapy: ["치료", "セラピー"], Translation: ["번역", "翻訳"], Videography: ["영상 촬영", "映像撮影"], "Virtual Assistant": ["온라인 비서", "オンラインアシスタント"],
  "Wedding Planning": ["결혼식 기획", "ウェディングプランニング"], Writing: ["글쓰기", "ライティング"],
  Bonsai: ["CRM용 서식", "CRM用の書式"],
  "Invoice Template": ["청구서 템플릿", "請求書テンプレート"], "Billing Template": ["청구 템플릿", "請求テンプレート"],
  "Basic Invoice Template": ["기본 청구서 양식", "基本の請求書テンプレート"], "Sample Invoice Template": ["청구서 표본", "請求書のサンプル"], "Example Invoice Template": ["청구서 예시", "請求書の例"],
  "Blank Invoice Template": ["빈 청구서 양식", "空欄の請求書テンプレート"], "Custom Invoice Template": ["편집용 청구서 양식", "編集用の請求書テンプレート"],
  "Printable Invoice Template": ["인쇄용 청구서 양식", "印刷用の請求書テンプレート"],
  "Word Invoice Template": ["Word 청구서 양식", "Wordの請求書テンプレート"], "Google Docs Invoice Template": ["Google Docs 청구서 양식", "Google Docsの請求書テンプレート"],
  "PDF Invoice Template": ["PDF 청구서 양식", "PDFの請求書テンプレート"], "Excel Invoice Template": ["Excel 청구서 양식", "Excelの請求書テンプレート"],
  "Contractor Invoice Template": ["계약자 청구서 양식", "業務委託先の請求書テンプレート"], "Freelance Invoice Template": ["프리랜서 청구서 양식", "フリーランスの請求書テンプレート"],
  "Free Work Invoice Template": ["업무 청구서 양식", "業務の請求書テンプレート"], "Free Retainer Invoice Template": ["유지보수 계약 청구서 양식", "継続契約の請求書テンプレート"],
  "Free Photography Invoice Templates": ["사진 작업 청구서 양식", "撮影の請求書テンプレート"], "Free Graphic Design Invoice Templates": ["그래픽 디자인 청구서 양식", "グラフィックデザインの請求書テンプレート"],
  "Free Pro Forma Invoice Templates": ["견적 송장 양식", "見積送り状のテンプレート"], "Free Itemized Bill Invoice Templates": ["항목별 청구서 양식", "明細付き請求書テンプレート"],
  "Free Rental Invoice Templates": ["임대료 청구서 양식", "レンタル料金の請求書テンプレート"], "Zoho Invoice Template": ["Zoho 청구서 양식", "Zohoの請求書テンプレート"],
  "eCommerce Website Quotation Template": ["전자상거래 웹사이트 견적서 템플릿", "ECサイトの見積書テンプレート"],
  "Lasting Impression on Clients": ["고객에게 일관된 인상", "顧客に一貫した印象を与える"], "Increased Likelihood of Referrals": ["고객 소개 기회", "顧客紹介の機会"],
  "Importance of Professionalism": ["전문적인 문서", "プロフェッショナルな書類"], "Tracking when Clients View the Invoice": ["청구서 열람 확인", "請求書の閲覧を確認する"],
  "Setting up Online Payments": ["온라인 결제 설정", "オンライン決済の設定"], "Time Saved Creating an Invoice": ["청구서 작성 시간 절약", "請求書の作成時間を短縮する"],
};

// 기능 : 카탈로그에 표시되는 유형·업종·서식 이름을 저장된 식별자와 독립적으로 번역한다.
export function templateLabel(label: string, locale: Locale) {
  return locale === "en" || !Object.hasOwn(labels, label) ? label : labels[label]?.[locale === "ko" ? 0 : 1] ?? label;
}
