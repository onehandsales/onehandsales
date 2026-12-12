import { PublicAudiences, PublicLink, publicLabel } from "@/features/public-web";
import { useLocale } from "@/lib/i18n/use-locale";

const pricingAudiences = [
  { label: "Agencies", path: "/software/agencies" },
  { label: "Consultancies", path: "/software/consulting" },
  { label: "Professional services", path: "/software/professional-services" },
];

// 기능 : 가격에서 이어지는 고객군 링크를 원래 소개 경로와 연결한다.
export function CommercialAudiences({ pricing = false }: { pricing?: boolean }) {
  const { locale, t } = useLocale();
  if (!pricing) return <PublicAudiences/>;
  return <nav className="public-audiences public-container" aria-label={t({ key: "publicSite.businessTypes" })}>
    {pricingAudiences.map(({ label, path }) => <PublicLink href={path} key={path}>{publicLabel(label, locale)}</PublicLink>)}
  </nav>;
}
