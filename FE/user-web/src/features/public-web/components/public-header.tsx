import { ChevronDown, Menu, X } from "lucide-react";
import { LanguageSelector } from "@/components/ui/language-selector";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { useLocale } from "@/lib/i18n/use-locale";
import { publicLabel } from "../model/public-label";
import { Fragment, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { Link, matchPath, useLocation } from "react-router-dom";
import navigation from "../data/navigation-content.json";
import { publicAssets } from "../data/public-assets";
import { usePublicMenu } from "../hooks/use-public-menu";
import { useHomeHeaderScroll } from "../hooks/use-home-header-scroll";
import { PublicAuthLink, PublicLink, SignupLink } from "./public-link";
import type { PublicIntentOptions } from "../data/public-context";

// 기능 : 조합 입력을 보호하며 원본 유형별 추천 템플릿 선택과 후속 목적지를 연결한다.
function TemplateMenu() {
  const { locale, t } = useLocale();
  const [selected, setSelected] = useState(0);
  const group = navigation.templates[selected] ?? navigation.templates[0];
  const allTemplates = group?.links.find(link => link.label === "See all templates")?.sourceHref ?? "/templates";
  // 기능 : 터치 합성 진입과 키보드 탐색 중인 선택 변경을 제외하고 템플릿을 선택한다.
  function handlePointer(index: number, event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== "mouse") return;
    // 이유 : hover로 탭 선택이나 추천 링크를 바꿔 현재 키보드 초점을 유실하지 않는다.
    if (event.currentTarget.closest(".public-template-menu")?.contains(document.activeElement)) return;
    setSelected(index);
  }
  // 기능 : 조합 키를 제외한 세로 탭의 방향키·Home·End로 선택과 초점을 함께 옮긴다.
  function handleKeyDown(index: number, event: KeyboardEvent<HTMLButtonElement>) {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    const next = event.key === "ArrowDown" ? (index + 1) % navigation.templates.length
      : event.key === "ArrowUp" ? (index + navigation.templates.length - 1) % navigation.templates.length
      : event.key === "Home" ? 0 : event.key === "End" ? navigation.templates.length - 1 : null;
    // 이유 : Tab은 추천 링크로 이어져야 하므로 방향 이동 키에서만 기본 동작을 막는다.
    if (next !== null) { event.preventDefault(); setSelected(next); document.getElementById(`template-tab-${next}`)?.focus(); }
  }
  return <div className="public-template-menu">
    <div className="public-template-types" role="tablist" aria-label={t({ key: "publicSite.categories" })} aria-orientation="vertical">
      {navigation.templates.map((item, index) => <button key={item.name} type="button" role="tab"
        id={`template-tab-${index}`} aria-controls="template-panel" aria-selected={selected === index}
        tabIndex={selected === index ? 0 : -1} onClick={() => setSelected(index)}
        onPointerEnter={event => handlePointer(index, event)} onKeyDown={event => handleKeyDown(index, event)}>
        {publicLabel(item.name, locale)}{selected === index && <img src={publicAssets.arrow} alt="" />}</button>)}
      <PublicLink href="/templates">{t({ key: "publicSite.allTemplates" })}</PublicLink>
    </div>
    <div id="template-panel" role="tabpanel" aria-labelledby={`template-tab-${selected}`}>
      <p>{group && publicLabel(group.hint, locale)}</p><div className="public-template-links">
        {group?.links.filter(link => link.label !== "See all templates").map(link => <PublicLink key={link.sourceHref} href={link.sourceHref}>{publicLabel(link.label, locale)}</PublicLink>)}
      </div><PublicLink className="public-text-link public-all-templates" href={allTemplates}>{t({ key: "publicSite.formsLink" })}</PublicLink>
    </div>
  </div>;
}

// 기능 : 분류별 공개 목적지를 원래 경로와 현재 언어의 제목으로 표시한다.
function MegaMenu({ name }: { name: string }) {
  const { locale } = useLocale();
  if (name === "Templates") return <TemplateMenu />;
  const menu = navigation.menus.find(item => item.name === name);
  return <div className="public-menu-grid">{menu?.groups.map(group => <div key={group.title}>
    <h2>{publicLabel(group.title, locale)}</h2>
    {group.links.map(link => <PublicLink key={link.label} className={group.title === "What’s new" ? "public-text-link" : undefined} href={link.sourceHref}>{publicLabel(link.label, locale)}</PublicLink>)}
  </div>)}</div>;
}

// 기능 : 공개 탐색과 언어 선택을 한 곳에 배치하고 기존 인증 진입으로 출발 문맥을 넘긴다.
export function PublicHeader({ signedIn = false, signupIntentOptions }: { signedIn?: boolean; signupIntentOptions?: PublicIntentOptions }) {
  const { locale, t } = useLocale();
  const { pathname } = useLocation();
  const menu = usePublicMenu();
  useHomeHeaderScroll(menu.root, pathname === "/", Boolean(menu.open) || menu.mobileOpen);
  return <header ref={menu.root} className="public-header" data-home-scroll={pathname === "/"} data-mobile-open={menu.mobileOpen} onBlur={menu.handleBlur}
    onFocus={menu.handleFocus} onPointerLeave={menu.leave}>
    <div className="public-header-row public-wide">
      <Link to="/" className="public-logo" aria-label={t({ key: "publicSite.home" })}><OneHandBrand/></Link>
      <button className="public-mobile-toggle" type="button" aria-label={t({ key: "publicSite.toggleNavigation" })} aria-expanded={menu.mobileOpen}
        aria-controls="public-navigation" onClick={menu.toggleMobile}>{menu.mobileOpen ? <X aria-hidden="true"/> : <Menu aria-hidden="true"/>}</button>
      <nav id="public-navigation" aria-label={t({ key: "publicSite.navigation" })} className={menu.mobileOpen ? "is-mobile-open" : ""}>
        {["Product", "Industries", "Templates", "Pricing", "Resources", "Reviews"].map(name => {
          const label = publicLabel(name, locale);
          const path = "/" + name.toLowerCase();
          return name === "Pricing" || name === "Reviews"
            ? <Link key={name} to={path} aria-current={matchPath(path, pathname) ? "page" : undefined}>{label}</Link>
            : <Fragment key={name}>
              <button type="button" aria-expanded={menu.open === name} aria-controls={menu.open === name ? "public-mega-menu" : undefined}
                onPointerEnter={event => menu.hover(name, event)} onClick={event => menu.toggle(name, event.currentTarget)}>
                {label}<ChevronDown aria-hidden="true" size={14}/>
              </button>
              {menu.open === name && <div id="public-mega-menu" className="public-mega-menu">
                <div className="public-wide"><MegaMenu name={name}/></div>
              </div>}
            </Fragment>;
        })}
      </nav>
      <div className="public-auth-links">
        <LanguageSelector variant="menu"/>
        {signedIn ? <Link className="public-button" to="/app">{t({ key: "publicSite.dashboard" })}</Link>
          : <><PublicAuthLink source="header-login" destination="/login" intentOptions={signupIntentOptions}>{t({ key: "entry.login" })}</PublicAuthLink>
            <SignupLink source="header" intentOptions={signupIntentOptions}>{t({ key: "publicSite.startFree" })}</SignupLink></>}
      </div>
    </div>
  </header>;
}
