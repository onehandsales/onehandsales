import { useLayoutEffect, useRef, type ChangeEventHandler, type FormEventHandler, type KeyboardEvent } from "react";

// 역할 : 권한 판정과 분리한 기존 화면의 입력·제출·오류 표시 계약입니다.
type LoginFormProps = {
  accessToken: string;
  isPending: boolean;
  error: string | null;
  onAccessTokenChange: ChangeEventHandler<HTMLInputElement>;
  onTokenSubmit: FormEventHandler<HTMLFormElement>;
};

// 기능 : 비밀 입력을 가리고 조합을 확정하는 Enter와 명시 제출을 구분합니다.
export function AdminLoginForm({ accessToken, isPending, error, onAccessTokenChange, onTokenSubmit }: LoginFormProps) {
  const field = useRef<HTMLInputElement>(null);
  const composition = useRef<"ready" | "active" | "ending">("ready");

  // 1. 현재 방문의 실패 안내가 그려진 다음 재입력 위치로 돌아간다.
  // 기능 : 실패한 폼의 현재 입력에만 초점을 돌려준다.
  useLayoutEffect(function focusOnFailure() {
    if (error) field.current?.focus();
  }, [error]);

  // 기능 : 한글 조합을 시작하면 확정 전 제출을 막는다.
  function startComposition() {
    composition.current = "active";
  }

  // 기능 : 조합 종료와 같은 처리 구간의 확인 키만 막고 다음 명시 입력을 지연하지 않는다.
  function endComposition() {
    composition.current = "ending";
    // 기능 : 다음 조합이 시작되지 않았을 때만 일반 입력을 재개한다.
    queueMicrotask(function release() {
      if (composition.current === "ending") composition.current = "ready";
    });
  }

  // 기능 : 플랫폼별 조합 표시와 229를 함께 판정해 암묵 제출을 막는다.
  function guardComposition(event: KeyboardEvent<HTMLInputElement>) {
    if (event.keyCode === 229 || (event.key === "Enter" &&
        (event.nativeEvent.isComposing || composition.current !== "ready"))) event.preventDefault();
  }

  // 기능 : 키 입력 없이 폼이 제출된 경우에도 조합 중이면 전송하지 않는다.
  const submit: FormEventHandler<HTMLFormElement> = event => {
    if (composition.current !== "ready") event.preventDefault();
    else onTokenSubmit(event);
  };

  // 2. 입력 원문과 현재 시도의 안내만 표시한다.
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-5">
      <section className="min-w-0 w-full max-w-sm break-words rounded-lg border bg-white p-6">
        <p className="text-sm font-semibold text-primary">OneHand CRM admin</p>
        <h1 className="mt-3 text-2xl font-semibold">Admin login</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter a Backend App access token to verify /admin/api/me.
        </p>
        <form className="mt-6 grid gap-2" onSubmit={submit}>
          <label className="grid min-w-0 gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              App access token
            </span>
            <input
              className="h-10 min-w-0 w-full rounded-md border px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              ref={field}
              autoComplete="off"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "verification-error" : undefined}
              onChange={onAccessTokenChange}
              onCompositionStart={startComposition}
              onCompositionEnd={endComposition}
              onKeyDown={guardComposition}
              placeholder="Backend App access token"
              type="password"
              value={accessToken}
            />
          </label>
          <button
            className="h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isPending || accessToken.trim().length === 0}
            type="submit"
          >
            Verify admin
          </button>
        </form>
        {error ? (
          <p role="alert" id="verification-error" className="mt-3 rounded-md border border-destructive/30 bg-red-50 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </section>
    </main>
  );
}
