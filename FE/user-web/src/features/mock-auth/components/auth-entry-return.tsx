import { publicOriginState, usePublicExperience, type PublicIntent } from "@/features/public-web";
import { useLocale } from "@/lib/i18n/use-locale";
import { useNavigate } from "react-router-dom";

type AuthEntryReturnProps = {
  intentId?: string;
  intent?: PublicIntent;
  cancel: () => boolean;
};

// 기능 : 가입과 로그인 취소가 같은 공개 주소·이력 상태·청구서 버튼 초점으로 돌아간다.
export function AuthEntryReturn({ intentId, intent, cancel }: AuthEntryReturnProps) {
  const { t } = useLocale();
  const { clear } = usePublicExperience();
  const navigate = useNavigate();

  // 기능 : 현재 요청을 취소하고 소비하지 않은 인계만 해제한다.
  function returnToOrigin() {
    if (!cancel()) return;
    clear(intentId);
    const destination = intent?.returnTo ?? "/";
    const returnsToInvoice = Boolean(intent?.invoice && /^\/invoice-generator(?:[?#]|$)/.test(destination));
    void navigate(destination, {
      replace: true,
      state: publicOriginState(intent?.returnOrigin, intent?.returnOriginKind, intent?.returnState),
      flushSync: returnsToInvoice,
    });
    // 이유 : 청구서로 돌아가면 이전 작업을 시작한 다운로드 버튼에서 다시 이어갈 수 있다.
    if (returnsToInvoice) document.getElementById("invoice-download")?.focus();
  }

  return <div className="auth-below">
    <button className="auth-secondary" type="button" onClick={returnToOrigin}>
      {t({ key: intent?.invoice ? "entry.backInvoice" : "common.cancel" })}
    </button>
  </div>;
}
