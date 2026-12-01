import type { PreviewScope } from "@/features/preview";
export type PerkCta = { id: string; label: string; referenceUrl: string | null; evidence: string };
export type PerkCard = { id: string; providerId: string; brand: string; heading: string; body: string; perk: string; cta: PerkCta; inlineCta?: PerkCta };
export type PerksCatalog = { id: string; actorId: string; workspaceId: string; cards: PerkCard[] };
export type PerksSource = { read: (scope: PreviewScope, signal: AbortSignal) => Promise<PerksCatalog> };
// 기능 : 참고 주소는 확인한 공식 HTTPS 호스트만 표시하고 잘못된 주소·추적/개인정보 인수는 허용하지 않는다.
export function perkReferenceUrl(value: string | null): string | null {
  if (!value) return null;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash && ["www.mindvalley.com", "www.firstbase.io", "www.consultingsuccess.com", "bonsai.stridehealth.com"].includes(url.hostname) ? url.href : null; }
  catch { return null; }
}
