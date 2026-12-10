import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
describe("G49 scheduling entry", () => {
  const app = setupPreviewApp("/app/pending/booking?from=dashboard#calendar");
  // 기능 : 연결 성공은 유형·예약을 만들지 않으며 사라진 시작 버튼 대신 다음 생성 버튼으로 초점을 넘긴다.
  it("recovers the legacy URL and connects without creating a type or booking", async () => {
    expect(router.state.location.pathname).toBe("/app/scheduling"); expect(router.state.location.search).toContain("from=dashboard"); expect(router.state.location.hash).toBe("#calendar");
    await app.click(".scheduling-intro button"); await app.waitFor(() => expect(document.querySelector(".calendar-providers button")).not.toBeNull()); await app.click(".calendar-providers button"); await app.click(".calendar-consent input[type=checkbox]"); await app.click(".calendar-consent .scheduling-primary"); await app.waitFor(() => expect(app.element(".scheduling-upcoming").textContent).toBe("No Upcoming Events")); expect(app.element(".scheduling-empty-types").textContent).toBe("No Event Types Available"); expect(app.element(".scheduling-notice").textContent).toContain("connected successfully");
    expect(document.activeElement === app.element(".scheduling-columns .scheduling-primary")).toBe(true);
  });
  it("discards consent on cancel and recovers invalid views", async () => {
    await app.click(".scheduling-intro button"); await app.waitFor(() => expect(document.querySelector(".calendar-providers button")).not.toBeNull()); await app.click(".calendar-providers button"); await app.click(".calendar-consent input[type=checkbox]"); await app.click("dialog .dialog__close"); await app.settle(); await app.click(".scheduling-intro button"); await app.waitFor(() => expect(document.querySelector(".calendar-providers button")).not.toBeNull()); expect(app.element(".calendar-providers")).toBeTruthy();
    await app.navigate("/app/scheduling?scheduleView=invalid&from=dashboard#calendar"); await app.settle(); await app.click(".scheduling-workspace [role=alert] button"); expect(router.state.location.search).toBe("?from=dashboard"); expect(router.state.location.hash).toBe("#calendar");
  });
  it("keeps a failed callback in consent and succeeds only on retry", async () => {
    await app.choose('[aria-label="Scheduling scenario"]', "callback-error"); await app.settle(); await app.click(".scheduling-intro button"); await app.waitFor(() => expect(document.querySelector(".calendar-providers button")).not.toBeNull()); await app.click(".calendar-providers button"); await app.click(".calendar-consent input[type=checkbox]"); await app.click(".calendar-consent .scheduling-primary"); await app.waitFor(() => expect(app.element(".calendar-consent [role=alert]").textContent).toContain("No connection was saved")); expect(app.element<HTMLInputElement>(".calendar-consent input[type=checkbox]").disabled).toBe(true);
    await app.click(".calendar-consent .scheduling-primary"); await app.waitFor(() => expect(app.element(".scheduling-empty-types").textContent).toBe("No Event Types Available"));
  });
});
