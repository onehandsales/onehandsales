import { useAdminAuthSession } from "@/features/auth";

// 기능 : Admin 권한 확인 이후의 최소 화면을 렌더링합니다.
export function HomePage() {
  const { logout, user } = useAdminAuthSession();

  return user ? <AdminHomePanel email={user.email} role={user.platformRole} logout={logout} /> : null;
}

// 기능 : 확인된 관리자 본인의 표시 이메일과 역할만 보여 줍니다.
export function AdminHomePanel({ email, role, logout }: {
  email: string | null;
  role: "ADMIN";
  logout: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-5">
      <section className="grid min-w-0 w-full max-w-md break-words gap-5 rounded-lg border bg-white p-6">
        <div>
          <p className="text-sm font-semibold text-primary">OneHand CRM admin</p>
          <h1 className="mt-3 text-2xl font-semibold">Admin verified</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This app only verifies admin access with /admin/api/me.
          </p>
        </div>
        <dl className="grid min-w-0 gap-2 rounded-md bg-muted p-3 text-sm">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <dt className="text-muted-foreground">Platform Role</dt>
            <dd className="font-medium">{role}</dd>
          </div>
          <div className="flex min-w-0 items-center justify-between gap-3">
            <dt className="text-muted-foreground">Email</dt>
            <dd className="truncate font-medium">{email ?? "-"}</dd>
          </div>
        </dl>
        <button
          className="h-10 rounded-md border bg-white px-4 text-sm font-medium hover:bg-muted"
          onClick={logout}
          type="button"
        >
          Clear token
        </button>
      </section>
    </main>
  );
}
