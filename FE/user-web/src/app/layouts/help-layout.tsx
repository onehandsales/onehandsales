import { Outlet } from "react-router-dom";
import { HelpProvider, HelpHeader, HelpFooter, useHelpScopeFocus } from "@/features/public-help";
import { usePreviewEnvironment } from "@/features/preview";
import "@/styles/public-help.css";
// 기능 : 도움말 전용 레이아웃·방문 상태와 조립 지점의 현재 이력 조회를 연결한다.
export function HelpLayout({ getEntryKey }: { getEntryKey: () => string }) {
  const { state } = usePreviewEnvironment();
  const region = useHelpScopeFocus();
  return <div className="help-web" ref={region}><HelpProvider key={state.revision} getEntryKey={getEntryKey}><HelpHeader /><main id="main-content" tabIndex={-1}><Outlet /></main><HelpFooter /></HelpProvider></div>;
}
