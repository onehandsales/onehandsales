import { useLocale } from "@/lib/i18n/use-locale";
import { helpSectionTitle } from "../data/help-copy";
import { portalSections } from "../data/portal-sections";
import type { HelpOutboundKind } from "./help-outbound";

const paragraphs = {
  ko: {
    before: "먼저 ", after: "에서 화이트라벨을 켜고 ‘내 브랜드 표시’를 선택해요. 변경 사항을 저장하면 고객에게 보내는 이메일과 고객용 페이지에 내 브랜드가 표시돼요.",
    logo: "올바른 로고가 적용되도록 회사 로고를 저장했는지 확인해요.", background: "고객 포털의 배경 이미지를 바꾸려면 고객 포털 설정에서 새 이미지를 올려요.",
    preview: "고객 포털 링크로 화면을 미리 볼 수 있어요.", previewDetail: "링크를 열어 로그인 화면과 적용된 브랜드·배경을 확인해요.",
    question1: "고객은 사용자 이름과 비밀번호 대신 보안 링크로 로그인하나요?",
    answer1: "참고 자료에서는 편의와 고객 프로젝트 정보 보호를 위해 이메일 보안 링크로 접속한다고 안내해요.",
    question2: "고객사에 연락처가 여러 개 있으면 모두 포털을 사용할 수 있나요?",
    answer2: "참고 자료에서는 고객사에 등록된 모든 연락처가 포털에 접근할 수 있다고 설명해요. 예를 들어 Smith & Co 고객사에 John과 Jane이 등록됐다면 두 사람 모두 접속할 수 있어요.",
  },
  ja: {
    before: "まず、", after: "でホワイトラベルを有効にし、「独自ブランドを表示」を選びます。変更を保存すると、顧客に送信するメールや顧客向けページにブランドが表示されます。",
    logo: "正しいロゴが表示されるよう、会社のロゴが保存されているか確認します。", background: "背景画像を変更するには、顧客ポータルの設定で新しい画像をアップロードします。",
    preview: "顧客ポータルのリンクからプレビューできます。", previewDetail: "リンクを開いてログイン画面や、適用されているブランドと背景を確認します。",
    question1: "顧客はユーザー名とパスワードの代わりにセキュアリンクでログインしますか？",
    answer1: "参照資料では、利便性や顧客プロジェクトの情報保護のため、メールのセキュアリンクでアクセスすると案内しています。",
    question2: "顧客企業に連絡先が複数ある場合、全員がポータルを利用できますか？",
    answer2: "参照資料では、顧客企業に登録されたすべての連絡先が利用できると説明しています。たとえば Smith & Co に John と Jane が登録されている場合、両者がアクセスできます。",
  },
  en: {
    before: "First, make sure that you have enabled Whitelabeling in your ", after: " so that it is set to Show Your Brand. Save your changes so clients see your branding in your emails and on client-facing pages.",
    logo: "Make sure your Company Logo has been saved so the correct logo is used.", background: "To update the background image, upload a new image from your Client Portal settings page.",
    preview: "You can preview your client portal using its link:", previewDetail: "Visit your client portal link to see the login screen and your branding and background settings.",
    question1: "Is the log in process for clients always a secure link, as opposed to a username and password?",
    answer1: "The reference describes using a secure email link to access the client portal, for convenience and security when working with sensitive client project data.",
    question2: "If a client has several contacts, can all the contacts use the portal?",
    answer2: "The reference states that every contact on a client can access the client portal. If John and Jane are listed for Smith & Co, both can log in.",
  },
} as const;

// 기능 : 제공된 도움말 본문과 원래 구간 ID를 유지하고 미수록 자료를 구분한다.
export function PortalArticleBody({ open }: { open: (kind: HelpOutboundKind, trigger: HTMLButtonElement) => void }) {
  const { locale, t } = useLocale();
  const copy = paragraphs[locale];
  const [overview, benefits, enable, access, branding, preview, clientAccess, questions] = portalSections;
  return <div className="help-article-body">
    <section id={overview.id}><h2 tabIndex={-1}>{helpSectionTitle(overview, locale)}</h2>
      <button type="button" className="help-video-poster" aria-label={t({ key: "resources.videoButton" })} onClick={event => open("video", event.currentTarget)}>
        <img src="/bonsai-help/portal-video-poster.png" alt={t({ key: "resources.videoPoster" })}/>
      </button><p className="help-reference-note">{t({ key: "commercialSite.videoUnavailable" })}</p>
    </section>
    {[benefits, enable, access].map(section => <section id={section.id} key={section.id}><h2 tabIndex={-1}>{helpSectionTitle(section, locale)}</h2><p className="help-reference-note">{t({ key: "resources.sectionMissing" })}</p></section>)}
    <section id={branding.id}><h2 tabIndex={-1}>{helpSectionTitle(branding, locale)}</h2>
      <p>{copy.before}<button type="button" className="help-inline-link" onClick={event => open("branding", event.currentTarget)}>{t({ key: "resources.branding" })}</button>{copy.after}</p>
      <p>{copy.logo}</p><p>{copy.background}</p><img className="help-branding-image" src="/bonsai-help/portal-branding.png" alt={t({ key: "resources.brandingArt" })}/>
    </section>
    <section id={preview.id}><h2 tabIndex={-1}>{helpSectionTitle(preview, locale)}</h2><p>{copy.preview}</p><ul><li>{copy.previewDetail}</li></ul></section>
    <section id={clientAccess.id}><h2 tabIndex={-1}>{helpSectionTitle(clientAccess, locale)}</h2><p className="help-reference-note">{t({ key: "resources.sectionMissing" })}</p></section>
    <section id={questions.id}><h2 tabIndex={-1}>{helpSectionTitle(questions, locale)}</h2>
      <div className="help-last-questions"><p><strong>{copy.question1}</strong><br/>{copy.answer1}</p><p><strong>{copy.question2}</strong><br/>{copy.answer2}</p></div>
    </section>
  </div>;
}
