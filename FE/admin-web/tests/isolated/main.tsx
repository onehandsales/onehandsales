import { StrictMode, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { IsolatedAdminApp } from "@/app/isolated-admin-app";
import { useVerification } from "@/features/auth/verification-context";
import { verifyAdmin } from "@/features/auth/api/verify-admin";
import "@/styles/global.css";

// 기능 : 시험에서만 공개 문맥의 로그아웃을 호출하고 표시·대기 상태를 관찰합니다.
export function SessionProbe() {
  const session = useVerification();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.pending = String(session.pending);
    root.dataset.verified = String(Boolean(session.user));
    window.addEventListener("test-logout",session.logout);
    return () => window.removeEventListener("test-logout",session.logout);
  }, [session]);
  return null;
}

const api = document.documentElement.dataset.api!;
const config = { origin: api, allowedOrigin: api, timeoutMs: 7000, maxBytes: 65536 };
Object.assign(window, { verifyAdmin });
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <IsolatedAdminApp config={config}><SessionProbe /></IsolatedAdminApp>
  </StrictMode>
);
