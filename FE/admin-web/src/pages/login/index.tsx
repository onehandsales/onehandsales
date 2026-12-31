import { AdminLoginForm } from "./admin-login-form";
import { type ChangeEvent, type FormEvent, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAdminAuthSession } from "@/features/auth";

// 기능 : access token을 받아 /admin/api/me 권한 확인을 요청합니다.
export function LoginPage() {
  // 1. 구 앱의 인증 상태와 기존 라우터의 복귀 정보를 사용한다.
  const {
    clearError,
    error,
    isPending,
    loginWithAccessToken,
    platformRole,
  } = useAdminAuthSession();
  const location = useLocation();
  const navigate = useNavigate();
  const redirectTo = getRedirectPath(location.state);
  const [accessToken, setAccessToken] = useState("");

  // 2. 구 앱에서만 기존 역할 확인 뒤 복귀한다. 격리 앱은 자체 방문을 판정한다.
  // 기능 : 구 앱에서 확인한 관리자만 기존 경로로 복귀시킨다.
  useEffect(function returnAfterVerification() {
    if (platformRole === "ADMIN") {
      navigate(redirectTo, { replace: true });
    }
  }, [navigate, redirectTo, platformRole]);

  // 기능 : token 입력값을 갱신하고 이전 오류를 지웁니다.
  const onAccessTokenChange = (event: ChangeEvent<HTMLInputElement>) => {
    clearError();
    setAccessToken(event.currentTarget.value);
  };

  // 기능 : 입력된 access token으로 관리자 권한 확인을 시작합니다.
  const onTokenSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const token = accessToken.trim();

    if (!token) {
      return;
    }

    void loginWithAccessToken(token);
  };

  // 3. 가린 입력·오류·초점 표시만 격리 화면과 공유한다.
  return (
    <AdminLoginForm
      accessToken={accessToken}
      isPending={isPending}
      error={error}
      onAccessTokenChange={onAccessTokenChange}
      onTokenSubmit={onTokenSubmit}
    />
  );
}

// 기능 : 로그인 완료 후 돌아갈 Admin route를 복원합니다.
function getRedirectPath(state: unknown) {
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    return "/";
  }

  const from = (state as Record<string, unknown>).from;

  return typeof from === "string" && from.startsWith("/") ? from : "/";
}
