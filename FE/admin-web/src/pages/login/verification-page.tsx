import { useState, type ChangeEvent, type FormEvent } from "react";
import { useVerification } from "@/features/auth/verification-context";
import { AdminLoginForm } from "./admin-login-form";

// 기능 : 현재 폼이 입력을 소유하고 제출과 편집을 별개 사건으로 전달합니다.
export function VerificationPage() {
  const { pending, error, edit, submit } = useVerification();
  const [input, setInput] = useState("");

  // 기능 : 이전 자격의 검증을 취소한 뒤 새 입력만 남긴다.
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    edit();
    setInput(event.currentTarget.value);
  }

  // 기능 : 브라우저의 폼 이동을 막고 공백 제거 전 입력을 검증기에 넘긴다.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(input);
  }

  return (
    <AdminLoginForm
      accessToken={input}
      isPending={pending}
      error={error}
      onAccessTokenChange={handleChange}
      onTokenSubmit={handleSubmit}
    />
  );
}
