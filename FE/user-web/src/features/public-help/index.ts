export { HelpProvider } from "./components/help-provider";
export { HelpHeader } from "./components/help-header";
export { HelpFooter } from "./components/help-footer";
export { HelpIndex } from "./components/help-index";
export { HelpArticle } from "./components/help-article";
export { HelpOutbound } from "./components/help-outbound";
export type { HelpOutboundKind } from "./components/help-outbound";
export { helpFaqLinks, helpArticlePath, findHelpArticle } from "./data/help-catalog";

export { useHelpNotice } from "./hooks/use-help-notice";
export { canonicalHelpPath, safeHelpOrigin } from "./data/help-navigation";
export { useHelpScopeFocus } from "./hooks/use-help-scope-focus";
export { useHelpOriginState } from "./hooks/use-help-origin-state";
