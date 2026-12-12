import { useLocale } from "@/lib/i18n/use-locale";
import summaries from "../data/company-summaries.json";

type CompanyItem = { title: string; body: string; icon?: string };

// 기능 : 참고 자료의 설명에 현지어 요약과 확인 가능한 영어 원문을 제공한다.
export function CompanyCard({ item }: { item: CompanyItem }) {
  const { locale, t } = useLocale();
  const localized = locale === "en" ? undefined : summaries[item.title as keyof typeof summaries]?.[locale === "ko" ? 0 : 1];
  const source = item.body.replaceAll("\u200d", "").trim();
  return <article>
    {item.icon && <img src={item.icon} alt="" width="30" height="30" loading="lazy"/>}
    <h3>{localized?.[0] ?? item.title}</h3>
    {localized ? <><p>{localized[1]}</p>
      <details><summary>{t({ key: "commercialSite.referenceOriginal" })}</summary><p lang="en">{source}</p></details>
    </> : <p lang="en">{source}</p>}
  </article>;
}

// 기능 : 제휴·채용의 참고 자료를 같은 카드 구성으로 배치한다.
export function CompanyCards({ cards }: { cards: CompanyItem[] }) {
  return <div className="company-cards">{cards.map(item => <CompanyCard key={item.title} item={item}/>)}</div>;
}
