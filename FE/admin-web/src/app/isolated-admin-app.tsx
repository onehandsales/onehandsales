import type { ReactNode } from "react";
import { BrowserRouter, Navigate, useLocation } from "react-router-dom";
import { AdminVerificationProvider } from "@/features/auth/admin-verification-provider";
import type { AdminTransport } from "@/features/auth/api/verify-admin";
import { useVerification } from "@/features/auth/verification-context";
import { AdminHomePanel } from "@/pages/home";
import { VerificationPage } from "@/pages/login/verification-page";

// 기능 : 공개된 복귀 목적지 하나만 사용하고 이전 방문의 보호 화면을 먼저 그리지 않습니다.
function VerificationRoutes() {
  const { user, logout, moving, formVersion } = useVerification();
  const { pathname, search, hash } = useLocation();
  // 1. 라우터의 디코딩·후행 슬래시 허용 전에 두 고정 경로만 판정한다.
  if (pathname === "/login" && !search && !hash) return <VerificationPage key={formVersion} />;
  if (pathname !== "/" || search || hash) return <Navigate replace to="/" />;
  // 2. 이동 중에는 검증한 방문이 확정될 때까지 보호 표시를 보류한다.
  if (moving) return null;
  if (!user) return <Navigate replace to="/login" />;
  return <AdminHomePanel role={user.platformRole} email={user.email} logout={logout} />;
}

// 기능 : 제품 진입점과 별도로 명시한 격리 전송만 조립합니다.
export function IsolatedAdminApp({ config, children }: { config: AdminTransport; children?: ReactNode }) {
  return (
    <BrowserRouter>
      <AdminVerificationProvider config={config}>
        <VerificationRoutes />
        {children}
      </AdminVerificationProvider>
    </BrowserRouter>
  );
}
