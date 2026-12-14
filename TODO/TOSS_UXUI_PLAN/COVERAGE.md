# 현재 코드·기존 근거와 새 Goal의 대응

현재 결과 갱신: 2026-12-13. 담당 TG00~TG42의 준비·개발 검증·인계 결과는 [실행 순서](GOAL-WORK-ORDER.md), [TG40 통합](TG40.md#tg40-final-integration), [TG41 화면 검증](TG41.md#tg41-final-coverage), [TG42 추가 보완·인계](TG42.md#final-front-agent-followup)를 따른다. 사용자 직접 웹 검수는 대기다. 아래 최초 코드/flow 배정 기준과 현재 검증 결과를 구분한다. 최종 추가 보완은 TG13 템플릿 알림의 조작성/초점과 TG20·TG21 청구서/시간표 금액 표시이며 기존 담당·번호를 유지한다.

기준: 2026-12-10, HEAD `e3cf46ea423b5dc70aca84d0d8881d9087a6d730`의 읽기 결과. **이 표는 담당 배정이며 기능 구현/검증 완료표가 아니다.** 파일이 존재하는 것과 모든 버튼/정책이 구현된 것은 다르다.

<a id="redesign-coverage"></a>
## 새 화면 재구성과 업무 대응

아래 원본 flow·G/BP/R·코드 담당표는 유지한다. 첫 작성 시점의 파일 목록은 이후 구현 상태표가 아니며 새 착수에서 실제 코드와 대조한다. 재정비 당시 문서 기준 HEAD는 `e2a21b591f9318900011bb6638eb7e28c9d6287f`다. 2026-12-13 동기화의 소스 확인 HEAD는 `651ccd87`이며 최초 배정표를 새 코드 전수 검증으로 재기록하지 않는다. TG01 대표 시안 이후에도 해당 기능의 최종 구현/검증 담당 TG는 바뀌지 않는다.

기능을 보존하면서 메뉴·탭·배치·입력 순서를 바꿀 수 있다. 각 담당 TG 결과에 다음 대응을 기록해 새 위치에서 누락된 기능이 없는지 확인한다. 이 문서는 새 업무 정책·기능 명세를 작성하는 곳이 아니다.

| 기존 근거·행동 | 새 진입·화면 구성 | 필수 정보·상태/결과 | 연결·복귀 | 담당·검증 |
| --- | --- | --- | --- | --- |
| 실제 G/BP/R·flow·기존 기능 | 확인된 대표 방향에 따른 메뉴/검색/목록/상세·입력 경로 | 기존 입력·저장/취소·오류/재시도·같은 ID/금액 | 관련 화면과 원래 대상/조회 조건 | 해당 TG에 실제 결과/미실행 기록 |

TG01의 참고 화면은 [토스 근거 목록](../../AGENT/UXUI_AGENT/PLANNING/UX_UI_DIRECTION.md#toss-reference-register), 디자인 완료 판단은 [공통 검토](COMMON-REVIEW.md#redesign-review)를 따른다. 업무 대응표를 통과했다고 토스 디자인 확인까지 완료한 것으로 처리하지 않는다.

토스 채용 웹의 메뉴·목록 표현은 TG01의 내부 대표 시안과 TG05~TG08의 전체 적용에 연결한다. 메인·회사 소개·문화·브랜드 스토리·앱인토스에서 참고한 공개 화면의 제목·내비게이션·안내는 [TG33 공개 공통 화면](TG33.md)부터 해당 공개 Goal에서 적용한다. [TG38 가입·온보딩](TG38.md)과 [TG39 로그인·복구](TG39.md)는 기존 인증 동작에 확인된 공통 디자인과 문구 기준을 적용한다.

## 1. 현재 코드 영역

공통 적용: TG01 토큰·글자, TG02 다국어·provider 수명, TG03 입력, TG04 오버레이. 아래 담당은 각 영역의 실제 화면/상태/본문을 맡는다. `features/preview`는 내부 목 실행 경계이며 개발 패널을 만들지 않는다. FE/admin-web은 범위 밖이다.

| 실제 feature | 담당 TG |
| --- | --- |
| [account-settings](../../FE/user-web/src/features/account-settings) | [TG30](TG30.md) |
| [app-shell](../../FE/user-web/src/features/app-shell) | [TG05](TG05.md) |
| [bookkeeping](../../FE/user-web/src/features/bookkeeping) | [TG25](TG25.md), [TG26](TG26.md), [TG27](TG27.md), [TG21](TG21.md) |
| [client-portal](../../FE/user-web/src/features/client-portal) | [TG08](TG08.md) |
| [clients](../../FE/user-web/src/features/clients) | [TG07](TG07.md), [TG08](TG08.md) |
| [company-settings](../../FE/user-web/src/features/company-settings) | [TG28](TG28.md) |
| [company-setup](../../FE/user-web/src/features/company-setup) | [TG38](TG38.md), [TG28](TG28.md) |
| [contracts](../../FE/user-web/src/features/contracts) | [TG19](TG19.md) |
| [dashboard](../../FE/user-web/src/features/dashboard) | [TG06](TG06.md), [TG10](TG10.md) |
| [document-branding](../../FE/user-web/src/features/document-branding) | [TG28](TG28.md) |
| [forms](../../FE/user-web/src/features/forms) | [TG22](TG22.md), [TG23](TG23.md) |
| [global-search](../../FE/user-web/src/features/global-search) | [TG05](TG05.md) |
| [invitations](../../FE/user-web/src/features/invitations) | [TG29](TG29.md) |
| [invoices](../../FE/user-web/src/features/invoices) | [TG20](TG20.md), [TG21](TG21.md), [TG15](TG15.md) |
| [mock-auth](../../FE/user-web/src/features/mock-auth) | [TG38](TG38.md), [TG39](TG39.md) |
| [perks](../../FE/user-web/src/features/perks) | [TG32](TG32.md) |
| [preview](../../FE/user-web/src/features/preview) | [TG02](TG02.md), [TG40](TG40.md) |
| [product-subscription](../../FE/user-web/src/features/product-subscription) | [TG31](TG31.md) |
| [projects](../../FE/user-web/src/features/projects) | [TG09](TG09.md), [TG10](TG10.md) |
| [proposals](../../FE/user-web/src/features/proposals) | [TG17](TG17.md), [TG18](TG18.md) |
| [public-commercial](../../FE/user-web/src/features/public-commercial) | [TG34](TG34.md) |
| [public-company](../../FE/user-web/src/features/public-company) | [TG34](TG34.md), [TG32](TG32.md) |
| [public-content](../../FE/user-web/src/features/public-content) | [TG35](TG35.md) |
| [public-help](../../FE/user-web/src/features/public-help) | [TG35](TG35.md), [TG34](TG34.md) |
| [public-introduction](../../FE/user-web/src/features/public-introduction) | [TG33](TG33.md) |
| [public-invoice](../../FE/user-web/src/features/public-invoice) | [TG37](TG37.md) |
| [public-template](../../FE/user-web/src/features/public-template) | [TG36](TG36.md) |
| [public-web](../../FE/user-web/src/features/public-web) | [TG33](TG33.md), [TG38](TG38.md) |
| [referral](../../FE/user-web/src/features/referral) | [TG32](TG32.md) |
| [scheduling](../../FE/user-web/src/features/scheduling) | [TG24](TG24.md), [TG18](TG18.md) |
| [services](../../FE/user-web/src/features/services) | [TG16](TG16.md) |
| [task-template](../../FE/user-web/src/features/task-template) | [TG13](TG13.md) |
| [tasks](../../FE/user-web/src/features/tasks) | [TG11](TG11.md), [TG12](TG12.md) |
| [team](../../FE/user-web/src/features/team) | [TG29](TG29.md) |
| [time-tracking](../../FE/user-web/src/features/time-tracking) | [TG14](TG14.md), [TG15](TG15.md) |

| 실제 page 단위(테스트 파일 제외) | 담당 TG |
| --- | --- |
| [account-settings](../../FE/user-web/src/pages/account-settings) | [TG30](TG30.md) |
| [auth-boundary](../../FE/user-web/src/pages/auth-boundary) | [TG39](TG39.md) |
| [auth-handoff](../../FE/user-web/src/pages/auth-handoff) | [TG38](TG38.md), [TG39](TG39.md) |
| [blog](../../FE/user-web/src/pages/blog) | [TG35](TG35.md) |
| [bookkeeping.tsx](../../FE/user-web/src/pages/bookkeeping.tsx) | [TG25](TG25.md), [TG26](TG26.md), [TG27](TG27.md) |
| [branding-settings](../../FE/user-web/src/pages/branding-settings) | [TG28](TG28.md) |
| [client-mode](../../FE/user-web/src/pages/client-mode) | [TG30](TG30.md) |
| [clients](../../FE/user-web/src/pages/clients) | [TG07](TG07.md), [TG08](TG08.md) |
| [collaboration](../../FE/user-web/src/pages/collaboration) | [TG29](TG29.md) |
| [company](../../FE/user-web/src/pages/company) | [TG34](TG34.md), [TG32](TG32.md) |
| [company-settings](../../FE/user-web/src/pages/company-settings) | [TG28](TG28.md) |
| [contracts.tsx](../../FE/user-web/src/pages/contracts.tsx) | [TG19](TG19.md) |
| [forms.tsx](../../FE/user-web/src/pages/forms.tsx) | [TG22](TG22.md), [TG23](TG23.md) |
| [help](../../FE/user-web/src/pages/help) | [TG35](TG35.md) |
| [integrations](../../FE/user-web/src/pages/integrations) | [TG30](TG30.md) |
| [introduction](../../FE/user-web/src/pages/introduction) | [TG33](TG33.md) |
| [invitation](../../FE/user-web/src/pages/invitation) | [TG29](TG29.md) |
| [invoice-generator](../../FE/user-web/src/pages/invoice-generator) | [TG37](TG37.md) |
| [invoices.tsx](../../FE/user-web/src/pages/invoices.tsx) | [TG20](TG20.md), [TG21](TG21.md) |
| [login](../../FE/user-web/src/pages/login) | [TG39](TG39.md) |
| [not-found](../../FE/user-web/src/pages/not-found) | [TG05](TG05.md) |
| [onboarding](../../FE/user-web/src/pages/onboarding) | [TG38](TG38.md) |
| [password-reset](../../FE/user-web/src/pages/password-reset) | [TG39](TG39.md) |
| [perks](../../FE/user-web/src/pages/perks) | [TG32](TG32.md) |
| [pricing](../../FE/user-web/src/pages/pricing) | [TG34](TG34.md) |
| [projects](../../FE/user-web/src/pages/projects) | [TG09](TG09.md), [TG10](TG10.md) |
| [proposals.tsx](../../FE/user-web/src/pages/proposals.tsx) | [TG17](TG17.md), [TG18](TG18.md) |
| [public](../../FE/user-web/src/pages/public) | [TG33](TG33.md) |
| [public-pending](../../FE/user-web/src/pages/public-pending) | [TG33](TG33.md), [TG05](TG05.md) |
| [public-profile](../../FE/user-web/src/pages/public-profile) | [TG28](TG28.md) |
| [referral](../../FE/user-web/src/pages/referral) | [TG32](TG32.md) |
| [reviews](../../FE/user-web/src/pages/reviews) | [TG34](TG34.md) |
| [scheduling.tsx](../../FE/user-web/src/pages/scheduling.tsx) | [TG24](TG24.md) |
| [services.tsx](../../FE/user-web/src/pages/services.tsx) | [TG16](TG16.md) |
| [setup-dashboard](../../FE/user-web/src/pages/setup-dashboard) | [TG06](TG06.md), [TG38](TG38.md) |
| [signup](../../FE/user-web/src/pages/signup) | [TG38](TG38.md) |
| [subscription](../../FE/user-web/src/pages/subscription) | [TG31](TG31.md) |
| [support](../../FE/user-web/src/pages/support) | [TG34](TG34.md) |
| [tasks](../../FE/user-web/src/pages/tasks) | [TG11](TG11.md), [TG12](TG12.md), [TG13](TG13.md) |
| [team-settings](../../FE/user-web/src/pages/team-settings) | [TG29](TG29.md) |
| [templates](../../FE/user-web/src/pages/templates) | [TG36](TG36.md) |
| [time-tracking.tsx](../../FE/user-web/src/pages/time-tracking.tsx) | [TG14](TG14.md), [TG15](TG15.md) |
| [two-factor](../../FE/user-web/src/pages/two-factor) | [TG39](TG39.md) |

| 현재 stylesheet | 담당 TG |
| --- | --- |
| [account-settings.css](../../FE/user-web/src/styles/account-settings.css) | [TG30](TG30.md) |
| [app-shell.css](../../FE/user-web/src/styles/app-shell.css) | [TG05](TG05.md) |
| [auth.css](../../FE/user-web/src/styles/auth.css) | [TG38](TG38.md), [TG39](TG39.md) |
| [benefits.css](../../FE/user-web/src/styles/benefits.css) | [TG32](TG32.md) |
| [bookkeeping-bank.css](../../FE/user-web/src/styles/bookkeeping-bank.css) | [TG27](TG27.md) |
| [bookkeeping.css](../../FE/user-web/src/styles/bookkeeping.css) | [TG25](TG25.md), [TG26](TG26.md), [TG27](TG27.md) |
| [branding-settings.css](../../FE/user-web/src/styles/branding-settings.css) | [TG28](TG28.md) |
| [client-mode.css](../../FE/user-web/src/styles/client-mode.css) | [TG30](TG30.md) |
| [client-portal.css](../../FE/user-web/src/styles/client-portal.css) | [TG08](TG08.md) |
| [clients.css](../../FE/user-web/src/styles/clients.css) | [TG07](TG07.md), [TG08](TG08.md) |
| [collaboration.css](../../FE/user-web/src/styles/collaboration.css) | [TG29](TG29.md) |
| [company-settings.css](../../FE/user-web/src/styles/company-settings.css) | [TG28](TG28.md) |
| [company-setup.css](../../FE/user-web/src/styles/company-setup.css) | [TG38](TG38.md) |
| [contracts.css](../../FE/user-web/src/styles/contracts.css) | [TG19](TG19.md) |
| [dashboard.css](../../FE/user-web/src/styles/dashboard.css) | [TG06](TG06.md) |
| [entry.css](../../FE/user-web/src/styles/entry.css) | [TG38](TG38.md), [TG39](TG39.md) |
| [expense-import.css](../../FE/user-web/src/styles/expense-import.css) | [TG27](TG27.md) |
| [forms.css](../../FE/user-web/src/styles/forms.css) | [TG22](TG22.md), [TG23](TG23.md) |
| [global.css](../../FE/user-web/src/styles/global.css) | [TG01](TG01.md), [TG03](TG03.md), [TG04](TG04.md) |
| [invitations.css](../../FE/user-web/src/styles/invitations.css) | [TG29](TG29.md) |
| [invoice-generator.css](../../FE/user-web/src/styles/invoice-generator.css) | [TG37](TG37.md) |
| [invoices.css](../../FE/user-web/src/styles/invoices.css) | [TG20](TG20.md), [TG21](TG21.md) |
| [not-found.css](../../FE/user-web/src/styles/not-found.css) | [TG05](TG05.md) |
| [onehand-brand.css](../../FE/user-web/src/styles/onehand-brand.css) | [TG01](TG01.md) |
| [perks.css](../../FE/user-web/src/styles/perks.css) | [TG32](TG32.md) |
| [product-subscription.css](../../FE/user-web/src/styles/product-subscription.css) | [TG31](TG31.md) |
| [projects.css](../../FE/user-web/src/styles/projects.css) | [TG09](TG09.md), [TG10](TG10.md) |
| [proposals.css](../../FE/user-web/src/styles/proposals.css) | [TG17](TG17.md), [TG18](TG18.md) |
| [public-commercial.css](../../FE/user-web/src/styles/public-commercial.css) | [TG34](TG34.md) |
| [public-company.css](../../FE/user-web/src/styles/public-company.css) | [TG34](TG34.md), [TG32](TG32.md) |
| [public-content.css](../../FE/user-web/src/styles/public-content.css) | [TG35](TG35.md) |
| [public-help.css](../../FE/user-web/src/styles/public-help.css) | [TG35](TG35.md) |
| [public-introduction.css](../../FE/user-web/src/styles/public-introduction.css) | [TG33](TG33.md) |
| [public-template.css](../../FE/user-web/src/styles/public-template.css) | [TG36](TG36.md) |
| [public-web.css](../../FE/user-web/src/styles/public-web.css) | [TG33](TG33.md) |
| [referral.css](../../FE/user-web/src/styles/referral.css) | [TG32](TG32.md) |
| [scheduling.css](../../FE/user-web/src/styles/scheduling.css) | [TG24](TG24.md) |
| [services.css](../../FE/user-web/src/styles/services.css) | [TG16](TG16.md) |
| [setup-dashboard.css](../../FE/user-web/src/styles/setup-dashboard.css) | [TG06](TG06.md), [TG38](TG38.md) |
| [task-templates.css](../../FE/user-web/src/styles/task-templates.css) | [TG13](TG13.md) |
| [tasks.css](../../FE/user-web/src/styles/tasks.css) | [TG11](TG11.md), [TG12](TG12.md) |
| [team-settings.css](../../FE/user-web/src/styles/team-settings.css) | [TG29](TG29.md) |
| [time-tracking.css](../../FE/user-web/src/styles/time-tracking.css) | [TG14](TG14.md), [TG15](TG15.md) |
| [tokens.css](../../FE/user-web/src/styles/tokens.css) | [TG01](TG01.md) |
| [workspace-settings.css](../../FE/user-web/src/styles/workspace-settings.css) | [TG27](TG27.md), [TG28](TG28.md), [TG29](TG29.md), [TG30](TG30.md), [TG31](TG31.md) |

현재 파일이 없는 `trash` 등의 빈 폴더를 신규 화면으로 약속하지 않는다. 공유 컴포넌트·lib·mocks·테스트의 영향은 소비 기능과 TG02/03/04/40이 검토한다. 공통 하단이나 CSS만 바꾸고 각 기능의 모달·인증·오류 상태를 생략하지 않는다.

### 1.1. 페이지 목록 밖의 공통 진입·상태·자산

feature/page/style 표만으로 초기 HTML·경로 제목·조회 캐시·공유 도구를 빠뜨리지 않도록 직접 담당을 둔다. 아래 파일과 기능 내부의 model/data/JSON도 실제 렌더되는 문구를 대조한다. 내부 진단·사용자 원문까지 무차별 번역하는 것은 아니다.

| 실제 경계 | 담당·검토 |
| --- | --- |
| [index.html](../../FE/user-web/index.html) | TG01 폰트 preload·theme, TG02 초기 lang, TG05 초기 제품 제목/개발 문구, TG41 초기 로딩 확인 |
| [main.tsx](../../FE/user-web/src/main.tsx), [app.tsx](../../FE/user-web/src/app/app.tsx) | TG02 언어 초기화·provider 배치·초기 표시, TG40 초기 진입 회귀 |
| [AppProviders](../../FE/user-web/src/app/providers/app-providers.tsx), [QueryScope](../../FE/user-web/src/app/providers/query-scope.tsx) | TG02 언어 전환 중 store·query·진행 요청 수명, TG40 통합 |
| [RouteFrame](../../FE/user-web/src/app/layouts/route-frame.tsx) | TG05 문서 제목·skip link·초점/스크롤, TG02 locale 변경과 경로 이동 효과 분리 |
| [route-boundaries](../../FE/user-web/src/app/router/route-boundaries.tsx) | TG05 렌더링 오류/권한 안내, TG29·39 실제 접근/인증 경계 보존 |
| [auth-layout](../../FE/user-web/src/app/layouts/auth-layout.tsx), [public-layout](../../FE/user-web/src/app/layouts/public-layout.tsx), [help-layout](../../FE/user-web/src/app/layouts/help-layout.tsx), [app-shell](../../FE/user-web/src/app/layouts/app-shell.tsx) | TG38~39 / TG33 / TG35 / TG05 각각 공통 틀·언어·좁은 폭 확인 |
| [공통 UI](../../FE/user-web/src/components/ui) | TG03 입력/버튼, TG04 dialog/status, TG01 이미지/아이콘 표시. 각 기능의 별도 구현도 함께 확인 |
| [composition](../../FE/user-web/src/lib/use-interaction-composition.ts), [scroll lock](../../FE/user-web/src/lib/lock-page-scroll.ts) | TG03 IME, TG04 중첩 오버레이/스크롤, TG41 회귀 |
| [object URL](../../FE/user-web/src/lib/use-object-url.ts), [abortable delay](../../FE/user-web/src/lib/abortable-delay.ts) | TG08·26 파일 선택 수명, TG02·40 취소·지연 중 언어 전환. 필요한 변경만 수행 |
| [mock runtime/seed](../../FE/user-web/src/mocks) | TG00·02·40 데이터 수명 보존, 앱 기본 표시와 사용자/fixture 원문을 구분 |
| [public 자산](../../FE/user-web/public) | TG01 폰트/브랜드, TG33~37 공개 이미지. 기존 원본·제공 파일·증거 보존, 사용하지 않는 preload 참조와 글리프 확인 |

## 2. 경로와 직접 진입

정본은 [router](../../FE/user-web/src/app/router/router.tsx)와 route catalog다. 동적 경로는 생성한 실제 ID를 사용하며 과거 ID가 현재 메모리에 있다고 가정하지 않는다.

| 경로군/진입 | 담당 |
| --- | --- |
| `/`, `/crm`, `/software/*`, 공개 메뉴/푸터/미지원 목적지 | TG33, 공통 404·오류 TG05 |
| `/pricing`, `/reviews`, `/support`, `/careers`, `/legal/*`, `/outbound/*` | TG34, Affiliate 관련 TG32 |
| `/blog`, `/blog/:slug`, `/help`, `/help/collections/:collectionId`, `/help/articles/:articleId` | TG35 |
| `/templates`, `/templates/:type`, `/invoice-template`, catalog의 `/a/*`·상세 | TG36 |
| `/invoice-generator` | TG37 |
| `/signup`, `/onboarding`, `/auth/continue` | TG38, 로그인 인계 TG39 |
| `/login`, `/password/reset`, `/password/new`, `/verify-email*`, `/two-factor` | TG39 |
| `/app` 대시보드/초기 설정·shell·검색 | TG05~06, 회사 초기 설정 TG38 |
| `/app/clients/:clientId?` | TG07~08 |
| `/app/projects/:projectId?` | TG09~10, 업무 후속 Goal 연결 |
| `/app/tasks`와 프로젝트 작업/템플릿 | TG11~13 |
| `/app/time-tracking`·프로젝트 미청구 시간 | TG14~15, 청구 편입 TG20 |
| `/app/services`, `/app/proposals/:proposalId?`, `/app/contracts/:contractId?` | TG16~19 |
| `/app/invoices/:invoiceId?` | TG20~21 |
| `/app/forms/:formId?`, `/f/:workspaceId/:formId` | TG22~23 |
| `/app/scheduling`, `/book/:workspaceId/:eventTypeId/:slug?` | TG24 |
| `/app/bookkeeping` 및 비용/CSV 진입 | TG25~27 |
| `/app/settings/company`, `/app/settings/branding`, `/u/:slug` | TG28 |
| `/app/settings/team`, `/invite/:workspaceId/:invitationId`, `/app/invitations/:workspaceId/:invitationId`·협업자 접근 | TG29 |
| `/app/settings/profile`, `notifications`, `client-mode`, `integrations` | TG30 |
| `/app/settings/subscription` | TG31 |
| `/app/referral`, `/referral/:code`, `/affiliates`, `/app/perks` | TG32 |
| `/app/pending/*` 별칭·미지원, `/app/*`·전역 404 | TG05 + 실제 목적지 담당 |

표의 `:id?`는 목록·상세 경로군 표기이며 router 문법 변경 지시가 아니다. 동적 catalog인 [소개](../../FE/user-web/src/features/public-introduction/data/introduction-data.ts), [회사](../../FE/user-web/src/features/public-company/data/company-destinations.ts), [가격/후기](../../FE/user-web/src/features/public-commercial/data/commercial-data.ts), [템플릿](../../FE/user-web/src/features/public-template/data/template-catalog.ts), [공개 목적지](../../FE/user-web/src/features/public-web/model/public-destinations.ts)도 담당에서 확인한다.

## 3. 원본 flow 134개

[기존 COVERAGE 6절](../BONSAI_PARITY/COVERAGE.md)의 F001~F134와 실제 ANALYSIS.md 경로를 사용했다. 각 행은 주 담당 하나를 지정하며 공통 TG와 연결 Goal도 해당 행동을 검토한다. 754단계·642고유 화면·요소/관찰/분석 집계는 기존 기록이다. 이번에 이미지를 전수 열거나 모든 행동을 재검증하지 않았다.

기존 O/A 상세 판정·미수록 후속은 F 링크로 확인한다. TG 배정만으로 원본의 모든 후속이나 BP 잔여를 완료 처리하지 않는다.

| 기존 판정 | 원본 분석 | 기존 G / R | 새 주 담당 |
| --- | --- | --- | --- |
| [F001](../BONSAI_PARITY/COVERAGE.md#F001-requirements) | [404](<../../bonsai_analysis/flows/404/ANALYSIS.md>) | [G14](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G14.md) | [TG05](TG05.md) |
| [F002](../BONSAI_PARITY/COVERAGE.md#F002-requirements) | [Accepting an invitation](<../../bonsai_analysis/flows/Accepting an invitation/ANALYSIS.md>) | [G18](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G18.md) / [R02](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R02.md) | [TG29](TG29.md) |
| [F003](../BONSAI_PARITY/COVERAGE.md#F003-requirements) | [Adding a new client](<../../bonsai_analysis/flows/Adding a new client/ANALYSIS.md>) | [G19](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G19.md) / [R03](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R03.md) | [TG07](TG07.md) |
| [F004](../BONSAI_PARITY/COVERAGE.md#F004-requirements) | [Affiliate Program](<../../bonsai_analysis/flows/Affiliate Program/ANALYSIS.md>) | [G09](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G09.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG32](TG32.md) |
| [F005](../BONSAI_PARITY/COVERAGE.md#F005-requirements) | [Blog](<../../bonsai_analysis/flows/Blog/ANALYSIS.md>) | [G05](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G05.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG35](TG35.md) |
| [F006](../BONSAI_PARITY/COVERAGE.md#F006-requirements) | [Blog/Blog detail](<../../bonsai_analysis/flows/Blog/Blog detail/ANALYSIS.md>) | [G05](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G05.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG35](TG35.md) |
| [F007](../BONSAI_PARITY/COVERAGE.md#F007-requirements) | [Blog/Searching blog](<../../bonsai_analysis/flows/Blog/Searching blog/ANALYSIS.md>) | [G05](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G05.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG35](TG35.md) |
| [F008](../BONSAI_PARITY/COVERAGE.md#F008-requirements) | [Bookkeeping](<../../bonsai_analysis/flows/Bookkeeping/ANALYSIS.md>) | [G63](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G63.md) / [R15](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R15.md) | [TG25](TG25.md) |
| [F009](../BONSAI_PARITY/COVERAGE.md#F009-requirements) | [Bookkeeping/Adding a bookkeeping category](<../../bonsai_analysis/flows/Bookkeeping/Adding a bookkeeping category/ANALYSIS.md>) | [G63](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G63.md) / [R15](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R15.md) | [TG26](TG26.md) |
| [F010](../BONSAI_PARITY/COVERAGE.md#F010-requirements) | [Bookkeeping/Adding a recurring expense](<../../bonsai_analysis/flows/Bookkeeping/Adding a recurring expense/ANALYSIS.md>) | [G64](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G64.md) / [R15](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R15.md) | [TG26](TG26.md) |
| [F011](../BONSAI_PARITY/COVERAGE.md#F011-requirements) | [Bookkeeping/Adding a recurring expense/Adding an image and note](<../../bonsai_analysis/flows/Bookkeeping/Adding a recurring expense/Adding an image and note/ANALYSIS.md>) | [G64](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G64.md) / [R15](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R15.md) | [TG26](TG26.md) |
| [F012](../BONSAI_PARITY/COVERAGE.md#F012-requirements) | [Bookkeeping/Bookkeeping overview](<../../bonsai_analysis/flows/Bookkeeping/Bookkeeping overview/ANALYSIS.md>) | [G69](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G69.md) / [R05](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R05.md), [R15](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R15.md) | [TG25](TG25.md) |
| [F013](../BONSAI_PARITY/COVERAGE.md#F013-requirements) | [Bookkeeping/Bulk editing expenses](<../../bonsai_analysis/flows/Bookkeeping/Bulk editing expenses/ANALYSIS.md>) | [G65](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G65.md) / [R15](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R15.md) | [TG26](TG26.md) |
| [F014](../BONSAI_PARITY/COVERAGE.md#F014-requirements) | [Bookkeeping/Connect bank account](<../../bonsai_analysis/flows/Bookkeeping/Connect bank account/ANALYSIS.md>) | [G70](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G70.md) / [R16](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R16.md) | [TG27](TG27.md) |
| [F015](../BONSAI_PARITY/COVERAGE.md#F015-requirements) | [Bookkeeping/Deleting an income](<../../bonsai_analysis/flows/Bookkeeping/Deleting an income/ANALYSIS.md>) | [G67](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G67.md) / [R15](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R15.md) | [TG25](TG25.md) |
| [F016](../BONSAI_PARITY/COVERAGE.md#F016-requirements) | [Bookkeeping/Downloading expenses](<../../bonsai_analysis/flows/Bookkeeping/Downloading expenses/ANALYSIS.md>) | [G68](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G68.md) / [R16](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R16.md) | [TG27](TG27.md) |
| [F017](../BONSAI_PARITY/COVERAGE.md#F017-requirements) | [Bookkeeping/Filtering expenses](<../../bonsai_analysis/flows/Bookkeeping/Filtering expenses/ANALYSIS.md>) | [G66](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G66.md) / [R15](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R15.md), [R20](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R20.md) | [TG25](TG25.md) |
| [F018](../BONSAI_PARITY/COVERAGE.md#F018-requirements) | [Careers](<../../bonsai_analysis/flows/Careers/ANALYSIS.md>) | [G09](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G09.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG34](TG34.md) |
| [F019](../BONSAI_PARITY/COVERAGE.md#F019-requirements) | [Clients](<../../bonsai_analysis/flows/Clients/ANALYSIS.md>) | [G19](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G19.md) / [R03](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R03.md) | [TG07](TG07.md) |
| [F020](../BONSAI_PARITY/COVERAGE.md#F020-requirements) | [Clients/Adding a client field](<../../bonsai_analysis/flows/Clients/Adding a client field/ANALYSIS.md>) | [G20](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G20.md) / [R03](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R03.md), [R20](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R20.md) | [TG08](TG08.md) |
| [F021](../BONSAI_PARITY/COVERAGE.md#F021-requirements) | [Clients/Adding a new project (Clients)](<../../bonsai_analysis/flows/Clients/Adding a new project (Clients)/ANALYSIS.md>) | [G21](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G21.md) / [R03](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R03.md) | [TG09](TG09.md) |
| [F022](../BONSAI_PARITY/COVERAGE.md#F022-requirements) | [Clients/Enabling portal access](<../../bonsai_analysis/flows/Clients/Enabling portal access/ANALYSIS.md>) | [G73](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G73.md) / [R17](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R17.md) | [TG08](TG08.md) |
| [F023](../BONSAI_PARITY/COVERAGE.md#F023-requirements) | [Clients/Uploading a client image](<../../bonsai_analysis/flows/Clients/Uploading a client image/ANALYSIS.md>) | [G20](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G20.md) / [R03](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R03.md), [R20](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R20.md) | [TG08](TG08.md) |
| [F024](../BONSAI_PARITY/COVERAGE.md#F024-requirements) | [Contact Us](<../../bonsai_analysis/flows/Contact Us/ANALYSIS.md>) | [G08](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G08.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG34](TG34.md) |
| [F025](../BONSAI_PARITY/COVERAGE.md#F025-requirements) | [Copying referral link](<../../bonsai_analysis/flows/Copying referral link/ANALYSIS.md>) | [G81](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G81.md) | [TG32](TG32.md) |
| [F026](../BONSAI_PARITY/COVERAGE.md#F026-requirements) | [Creating a new contract](<../../bonsai_analysis/flows/Creating a new contract/ANALYSIS.md>) | [G40](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G40.md), [G41](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G41.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG19](TG19.md) |
| [F027](../BONSAI_PARITY/COVERAGE.md#F027-requirements) | [Creating a new contract/Contract guide tour](<../../bonsai_analysis/flows/Creating a new contract/Contract guide tour/ANALYSIS.md>) | [G42](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G42.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG19](TG19.md) |
| [F028](../BONSAI_PARITY/COVERAGE.md#F028-requirements) | [Creating a new contract/Converting contract type](<../../bonsai_analysis/flows/Creating a new contract/Converting contract type/ANALYSIS.md>) | [G42](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G42.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG19](TG19.md) |
| [F029](../BONSAI_PARITY/COVERAGE.md#F029-requirements) | [Creating a new contract/Signing a contract](<../../bonsai_analysis/flows/Creating a new contract/Signing a contract/ANALYSIS.md>) | [G43](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G43.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG19](TG19.md) |
| [F030](../BONSAI_PARITY/COVERAGE.md#F030-requirements) | [Creating a proposal](<../../bonsai_analysis/flows/Creating a proposal/ANALYSIS.md>) | [G36](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G36.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG17](TG17.md) |
| [F031](../BONSAI_PARITY/COVERAGE.md#F031-requirements) | [Creating a proposal/Archiving a proposal](<../../bonsai_analysis/flows/Creating a proposal/Archiving a proposal/ANALYSIS.md>) | [G39](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G39.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG18](TG18.md) |
| [F032](../BONSAI_PARITY/COVERAGE.md#F032-requirements) | [Creating a proposal/Changing theme](<../../bonsai_analysis/flows/Creating a proposal/Changing theme/ANALYSIS.md>) | [G37](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G37.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG17](TG17.md) |
| [F033](../BONSAI_PARITY/COVERAGE.md#F033-requirements) | [Creating a proposal/Creating a new automation](<../../bonsai_analysis/flows/Creating a proposal/Creating a new automation/ANALYSIS.md>) | [G54](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G54.md) / [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md), [R12](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R12.md) | [TG18](TG18.md) |
| [F034](../BONSAI_PARITY/COVERAGE.md#F034-requirements) | [Creating a proposal/Editing header style](<../../bonsai_analysis/flows/Creating a proposal/Editing header style/ANALYSIS.md>) | [G37](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G37.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG17](TG17.md) |
| [F035](../BONSAI_PARITY/COVERAGE.md#F035-requirements) | [Creating a proposal/Marking as accepted](<../../bonsai_analysis/flows/Creating a proposal/Marking as accepted/ANALYSIS.md>) | [G39](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G39.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG18](TG18.md) |
| [F036](../BONSAI_PARITY/COVERAGE.md#F036-requirements) | [Creating a proposal/Sending a proposal](<../../bonsai_analysis/flows/Creating a proposal/Sending a proposal/ANALYSIS.md>) | [G38](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G38.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG18](TG18.md) |
| [F037](../BONSAI_PARITY/COVERAGE.md#F037-requirements) | [Creating a proposal/Setting proposal expiration date](<../../bonsai_analysis/flows/Creating a proposal/Setting proposal expiration date/ANALYSIS.md>) | [G38](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G38.md) / [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) | [TG18](TG18.md) |
| [F038](../BONSAI_PARITY/COVERAGE.md#F038-requirements) | [Dashboard](<../../bonsai_analysis/flows/Dashboard/ANALYSIS.md>) | [G72](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G72.md) / [R05](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R05.md), [R21](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R21.md) | [TG06](TG06.md) |
| [F039](../BONSAI_PARITY/COVERAGE.md#F039-requirements) | [Dashboard/Adding company details](<../../bonsai_analysis/flows/Dashboard/Adding company details/ANALYSIS.md>) | [G15](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G15.md) | [TG28](TG28.md) |
| [F040](../BONSAI_PARITY/COVERAGE.md#F040-requirements) | [Dashboard/Adding company details/Uploading company logo](<../../bonsai_analysis/flows/Dashboard/Adding company details/Uploading company logo/ANALYSIS.md>) | [G15](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G15.md) | [TG28](TG28.md) |
| [F041](../BONSAI_PARITY/COVERAGE.md#F041-requirements) | [Dashboard/Adding income manually](<../../bonsai_analysis/flows/Dashboard/Adding income manually/ANALYSIS.md>) | [G67](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G67.md) / [R15](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R15.md) | [TG25](TG25.md) |
| [F042](../BONSAI_PARITY/COVERAGE.md#F042-requirements) | [Dashboard/Connecting to Google Calendar](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/ANALYSIS.md>) | [G49](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G49.md) / [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md) | [TG24](TG24.md) |
| [F043](../BONSAI_PARITY/COVERAGE.md#F043-requirements) | [Dashboard/Connecting to Google Calendar/Adding event details](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Adding event details/ANALYSIS.md>) | [G50](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G50.md) / [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md) | [TG24](TG24.md) |
| [F044](../BONSAI_PARITY/COVERAGE.md#F044-requirements) | [Dashboard/Connecting to Google Calendar/Editing advanced settings](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Editing advanced settings/ANALYSIS.md>) | [G51](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G51.md) / [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md) | [TG24](TG24.md) |
| [F045](../BONSAI_PARITY/COVERAGE.md#F045-requirements) | [Dashboard/Connecting to Google Calendar/Editing an event type](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Editing an event type/ANALYSIS.md>) | [G52](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G52.md) / [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md) | [TG24](TG24.md) |
| [F046](../BONSAI_PARITY/COVERAGE.md#F046-requirements) | [Dashboard/Connecting to Google Calendar/Editing branding & design](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Editing branding & design/ANALYSIS.md>) | [G51](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G51.md) / [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md) | [TG24](TG24.md) |
| [F047](../BONSAI_PARITY/COVERAGE.md#F047-requirements) | [Dashboard/Connecting to Google Calendar/Setting up availability](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Setting up availability/ANALYSIS.md>) | [G50](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G50.md) / [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md) | [TG24](TG24.md) |
| [F048](../BONSAI_PARITY/COVERAGE.md#F048-requirements) | [Dashboard/Connecting to Google Calendar/View booking page](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/View booking page/ANALYSIS.md>) | [G53](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G53.md) / [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md) | [TG24](TG24.md) |
| [F049](../BONSAI_PARITY/COVERAGE.md#F049-requirements) | [Dashboard/Create a contact form (template)](<../../bonsai_analysis/flows/Dashboard/Create a contact form (template)/ANALYSIS.md>) | [G44](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G44.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG22](TG22.md) |
| [F050](../BONSAI_PARITY/COVERAGE.md#F050-requirements) | [Dashboard/Create a contact form (template)/Filtering contact templates](<../../bonsai_analysis/flows/Dashboard/Create a contact form (template)/Filtering contact templates/ANALYSIS.md>) | [G44](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G44.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG22](TG22.md) |
| [F051](../BONSAI_PARITY/COVERAGE.md#F051-requirements) | [Dashboard/Create a contact form (template)/Searching templates](<../../bonsai_analysis/flows/Dashboard/Create a contact form (template)/Searching templates/ANALYSIS.md>) | [G44](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G44.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG22](TG22.md) |
| [F052](../BONSAI_PARITY/COVERAGE.md#F052-requirements) | [Dashboard/Create a contact form (template)/Using a template](<../../bonsai_analysis/flows/Dashboard/Create a contact form (template)/Using a template/ANALYSIS.md>) | [G44](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G44.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG22](TG22.md) |
| [F053](../BONSAI_PARITY/COVERAGE.md#F053-requirements) | [Dashboard/Hiding sidebar](<../../bonsai_analysis/flows/Dashboard/Hiding sidebar/ANALYSIS.md>) | [G14](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G14.md) | [TG05](TG05.md) |
| [F054](../BONSAI_PARITY/COVERAGE.md#F054-requirements) | [Dashboard/Marking a task as complete](<../../bonsai_analysis/flows/Dashboard/Marking a task as complete/ANALYSIS.md>) | [G28](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G28.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG11](TG11.md) |
| [F055](../BONSAI_PARITY/COVERAGE.md#F055-requirements) | [Filtering all templates](<../../bonsai_analysis/flows/Filtering all templates/ANALYSIS.md>) | [G06](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G06.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG36](TG36.md) |
| [F056](../BONSAI_PARITY/COVERAGE.md#F056-requirements) | [Filtering all templates/Template detail](<../../bonsai_analysis/flows/Filtering all templates/Template detail/ANALYSIS.md>) | [G06](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G06.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG36](TG36.md) |
| [F057](../BONSAI_PARITY/COVERAGE.md#F057-requirements) | [Forms](<../../bonsai_analysis/flows/Forms/ANALYSIS.md>) | [G45](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G45.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG22](TG22.md) |
| [F058](../BONSAI_PARITY/COVERAGE.md#F058-requirements) | [Forms/Adding questions to a form](<../../bonsai_analysis/flows/Forms/Adding questions to a form/ANALYSIS.md>) | [G45](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G45.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG22](TG22.md) |
| [F059](../BONSAI_PARITY/COVERAGE.md#F059-requirements) | [Forms/Form responses](<../../bonsai_analysis/flows/Forms/Form responses/ANALYSIS.md>) | [G46](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G46.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG23](TG23.md) |
| [F060](../BONSAI_PARITY/COVERAGE.md#F060-requirements) | [Forms/Form responses/Giving a response](<../../bonsai_analysis/flows/Forms/Form responses/Giving a response/ANALYSIS.md>) | [G48](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G48.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG23](TG23.md) |
| [F061](../BONSAI_PARITY/COVERAGE.md#F061-requirements) | [Forms/Form responses/Response detail](<../../bonsai_analysis/flows/Forms/Form responses/Response detail/ANALYSIS.md>) | [G48](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G48.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG23](TG23.md) |
| [F062](../BONSAI_PARITY/COVERAGE.md#F062-requirements) | [Forms/Reordering questions](<../../bonsai_analysis/flows/Forms/Reordering questions/ANALYSIS.md>) | [G45](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G45.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG22](TG22.md) |
| [F063](../BONSAI_PARITY/COVERAGE.md#F063-requirements) | [Forms/Sharing a form](<../../bonsai_analysis/flows/Forms/Sharing a form/ANALYSIS.md>) | [G47](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G47.md) / [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) | [TG23](TG23.md) |
| [F064](../BONSAI_PARITY/COVERAGE.md#F064-requirements) | [Freelancers](<../../bonsai_analysis/flows/Freelancers/ANALYSIS.md>) | [G03](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G03.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG33](TG33.md) |
| [F065](../BONSAI_PARITY/COVERAGE.md#F065-requirements) | [Help Center](<../../bonsai_analysis/flows/Help Center/ANALYSIS.md>) | [G08](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G08.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG35](TG35.md) |
| [F066](../BONSAI_PARITY/COVERAGE.md#F066-requirements) | [Help Center/Help article detail](<../../bonsai_analysis/flows/Help Center/Help article detail/ANALYSIS.md>) | [G08](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G08.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG35](TG35.md) |
| [F067](../BONSAI_PARITY/COVERAGE.md#F067-requirements) | [Industries (Consulting)](<../../bonsai_analysis/flows/Industries (Consulting)/ANALYSIS.md>) | [G03](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G03.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG33](TG33.md) |
| [F068](../BONSAI_PARITY/COVERAGE.md#F068-requirements) | [Inviting a member](<../../bonsai_analysis/flows/Inviting a member/ANALYSIS.md>) | [G17](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G17.md) / [R02](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R02.md) | [TG29](TG29.md) |
| [F069](../BONSAI_PARITY/COVERAGE.md#F069-requirements) | [Invoice templates](<../../bonsai_analysis/flows/Invoice templates/ANALYSIS.md>) | [G06](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G06.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG36](TG36.md) |
| [F070](../BONSAI_PARITY/COVERAGE.md#F070-requirements) | [Invoices](<../../bonsai_analysis/flows/Invoices/ANALYSIS.md>) | [G55](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G55.md) / [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md) | [TG20](TG20.md) |
| [F071](../BONSAI_PARITY/COVERAGE.md#F071-requirements) | [Invoices/Adding a new invoice](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/ANALYSIS.md>) | [G57](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G57.md) / [R14](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R14.md) | [TG20](TG20.md) |
| [F072](../BONSAI_PARITY/COVERAGE.md#F072-requirements) | [Invoices/Adding a new invoice/Adding unbilled time](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Adding unbilled time/ANALYSIS.md>) | [G59](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G59.md) / [R07](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R07.md), [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md) | [TG20](TG20.md) |
| [F073](../BONSAI_PARITY/COVERAGE.md#F073-requirements) | [Invoices/Adding a new invoice/Editing an item](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Editing an item/ANALYSIS.md>) | [G58](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G58.md) / [R08](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R08.md), [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md) | [TG20](TG20.md) |
| [F074](../BONSAI_PARITY/COVERAGE.md#F074-requirements) | [Invoices/Adding a new invoice/Editing invoice header](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Editing invoice header/ANALYSIS.md>) | [G58](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G58.md) / [R08](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R08.md), [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md) | [TG20](TG20.md) |
| [F075](../BONSAI_PARITY/COVERAGE.md#F075-requirements) | [Invoices/Adding a new invoice/Enable auto-sending](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Enable auto-sending/ANALYSIS.md>) | [G61](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G61.md) / [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md), [R14](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R14.md) | [TG21](TG21.md) |
| [F076](../BONSAI_PARITY/COVERAGE.md#F076-requirements) | [Invoices/Adding a new invoice/Preview invoice](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Preview invoice/ANALYSIS.md>) | [G60](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G60.md) / [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md) | [TG20](TG20.md) |
| [F077](../BONSAI_PARITY/COVERAGE.md#F077-requirements) | [Invoices/Adding a new invoice/Record payment](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Record payment/ANALYSIS.md>) | [G62](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G62.md) / [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md), [R14](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R14.md) | [TG21](TG21.md) |
| [F078](../BONSAI_PARITY/COVERAGE.md#F078-requirements) | [Invoices/Connecting to Stripe](<../../bonsai_analysis/flows/Invoices/Connecting to Stripe/ANALYSIS.md>) | [G56](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G56.md) / [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md) | [TG21](TG21.md) |
| [F079](../BONSAI_PARITY/COVERAGE.md#F079-requirements) | [Invoices/Connecting to Stripe/Turning off card payments](<../../bonsai_analysis/flows/Invoices/Connecting to Stripe/Turning off card payments/ANALYSIS.md>) | [G56](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G56.md) / [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md) | [TG21](TG21.md) |
| [F080](../BONSAI_PARITY/COVERAGE.md#F080-requirements) | [Invoices/Editing default values (Invoices)](<../../bonsai_analysis/flows/Invoices/Editing default values (Invoices)/ANALYSIS.md>) | [G55](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G55.md) / [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md) | [TG20](TG20.md) |
| [F081](../BONSAI_PARITY/COVERAGE.md#F081-requirements) | [Invoices/Updating invoice settings](<../../bonsai_analysis/flows/Invoices/Updating invoice settings/ANALYSIS.md>) | [G55](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G55.md) / [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md) | [TG20](TG20.md) |
| [F082](../BONSAI_PARITY/COVERAGE.md#F082-requirements) | [Landing page](<../../bonsai_analysis/flows/Landing page/ANALYSIS.md>) | [G02](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G02.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG33](TG33.md) |
| [F083](../BONSAI_PARITY/COVERAGE.md#F083-requirements) | [Logging in](<../../bonsai_analysis/flows/Logging in/ANALYSIS.md>) | [G11](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G11.md) / [R02](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R02.md) | [TG39](TG39.md) |
| [F084](../BONSAI_PARITY/COVERAGE.md#F084-requirements) | [Logging in/Resetting password](<../../bonsai_analysis/flows/Logging in/Resetting password/ANALYSIS.md>) | [G12](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G12.md) / [R02](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R02.md) | [TG39](TG39.md) |
| [F085](../BONSAI_PARITY/COVERAGE.md#F085-requirements) | [Logging out](<../../bonsai_analysis/flows/Logging out/ANALYSIS.md>) | [G11](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G11.md) / [R02](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R02.md) | [TG39](TG39.md) |
| [F086](../BONSAI_PARITY/COVERAGE.md#F086-requirements) | [Onboarding](<../../bonsai_analysis/flows/Onboarding/ANALYSIS.md>) | [G10](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G10.md) / [R02](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R02.md) | [TG38](TG38.md) |
| [F087](../BONSAI_PARITY/COVERAGE.md#F087-requirements) | [Onboarding/Completing account setup](<../../bonsai_analysis/flows/Onboarding/Completing account setup/ANALYSIS.md>) | [G13](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G13.md) / [R02](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R02.md) | [TG38](TG38.md) |
| [F088](../BONSAI_PARITY/COVERAGE.md#F088-requirements) | [Perks](<../../bonsai_analysis/flows/Perks/ANALYSIS.md>) | [G82](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G82.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG32](TG32.md) |
| [F089](../BONSAI_PARITY/COVERAGE.md#F089-requirements) | [Pricing](<../../bonsai_analysis/flows/Pricing/ANALYSIS.md>) | [G04](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G04.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG34](TG34.md) |
| [F090](../BONSAI_PARITY/COVERAGE.md#F090-requirements) | [Privacy](<../../bonsai_analysis/flows/Privacy/ANALYSIS.md>) | [G09](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G09.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG34](TG34.md) |
| [F091](../BONSAI_PARITY/COVERAGE.md#F091-requirements) | [Products (CRM)](<../../bonsai_analysis/flows/Products (CRM)/ANALYSIS.md>) | [G03](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G03.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG33](TG33.md) |
| [F092](../BONSAI_PARITY/COVERAGE.md#F092-requirements) | [Project detail](<../../bonsai_analysis/flows/Project detail/ANALYSIS.md>) | [G24](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G24.md) / [R05](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R05.md) | [TG10](TG10.md) |
| [F093](../BONSAI_PARITY/COVERAGE.md#F093-requirements) | [Project detail/Adding a task](<../../bonsai_analysis/flows/Project detail/Adding a task/ANALYSIS.md>) | [G25](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G25.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG11](TG11.md) |
| [F094](../BONSAI_PARITY/COVERAGE.md#F094-requirements) | [Project detail/Adding a task/Adding a comment](<../../bonsai_analysis/flows/Project detail/Adding a task/Adding a comment/ANALYSIS.md>) | [G27](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G27.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG12](TG12.md) |
| [F095](../BONSAI_PARITY/COVERAGE.md#F095-requirements) | [Project detail/Adding a task/Adding a time entry](<../../bonsai_analysis/flows/Project detail/Adding a task/Adding a time entry/ANALYSIS.md>) | [G33](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G33.md) / [R07](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R07.md) | [TG14](TG14.md) |
| [F096](../BONSAI_PARITY/COVERAGE.md#F096-requirements) | [Project detail/Adding a task/Adding subtasks](<../../bonsai_analysis/flows/Project detail/Adding a task/Adding subtasks/ANALYSIS.md>) | [G26](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G26.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG12](TG12.md) |
| [F097](../BONSAI_PARITY/COVERAGE.md#F097-requirements) | [Project detail/Adding a task/Archiving a task](<../../bonsai_analysis/flows/Project detail/Adding a task/Archiving a task/ANALYSIS.md>) | [G29](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G29.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG11](TG11.md) |
| [F098](../BONSAI_PARITY/COVERAGE.md#F098-requirements) | [Project detail/Adding a task/Continue tracking time](<../../bonsai_analysis/flows/Project detail/Adding a task/Continue tracking time/ANALYSIS.md>) | [G32](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G32.md) / [R07](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R07.md) | [TG14](TG14.md) |
| [F099](../BONSAI_PARITY/COVERAGE.md#F099-requirements) | [Project detail/Adding a task/Deleting a task](<../../bonsai_analysis/flows/Project detail/Adding a task/Deleting a task/ANALYSIS.md>) | [G29](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G29.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG11](TG11.md) |
| [F100](../BONSAI_PARITY/COVERAGE.md#F100-requirements) | [Project detail/Adding a task/Editing a subtask](<../../bonsai_analysis/flows/Project detail/Adding a task/Editing a subtask/ANALYSIS.md>) | [G26](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G26.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG12](TG12.md) |
| [F101](../BONSAI_PARITY/COVERAGE.md#F101-requirements) | [Project detail/Adding a task/Editing status settings](<../../bonsai_analysis/flows/Project detail/Adding a task/Editing status settings/ANALYSIS.md>) | [G28](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G28.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG11](TG11.md) |
| [F102](../BONSAI_PARITY/COVERAGE.md#F102-requirements) | [Project detail/Editing project name](<../../bonsai_analysis/flows/Project detail/Editing project name/ANALYSIS.md>) | [G24](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G24.md) / [R05](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R05.md) | [TG10](TG10.md) |
| [F103](../BONSAI_PARITY/COVERAGE.md#F103-requirements) | [Project detail/Editing project settings](<../../bonsai_analysis/flows/Project detail/Editing project settings/ANALYSIS.md>) | [G24](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G24.md) / [R05](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R05.md) | [TG10](TG10.md) |
| [F104](../BONSAI_PARITY/COVERAGE.md#F104-requirements) | [Project detail/Updating project status](<../../bonsai_analysis/flows/Project detail/Updating project status/ANALYSIS.md>) | [G23](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G23.md) / [R05](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R05.md), [R20](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R20.md) | [TG09](TG09.md) |
| [F105](../BONSAI_PARITY/COVERAGE.md#F105-requirements) | [Projects](<../../bonsai_analysis/flows/Projects/ANALYSIS.md>) | [G22](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G22.md) / [R20](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R20.md) | [TG09](TG09.md) |
| [F106](../BONSAI_PARITY/COVERAGE.md#F106-requirements) | [Projects/Adding a tag](<../../bonsai_analysis/flows/Projects/Adding a tag/ANALYSIS.md>) | [G23](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G23.md) / [R05](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R05.md), [R20](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R20.md) | [TG09](TG09.md) |
| [F107](../BONSAI_PARITY/COVERAGE.md#F107-requirements) | [Projects/Creating a project (Projects)](<../../bonsai_analysis/flows/Projects/Creating a project (Projects)/ANALYSIS.md>) | [G21](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G21.md) / [R03](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R03.md) | [TG09](TG09.md) |
| [F108](../BONSAI_PARITY/COVERAGE.md#F108-requirements) | [Projects/Reordering projects](<../../bonsai_analysis/flows/Projects/Reordering projects/ANALYSIS.md>) | [G23](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G23.md) / [R05](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R05.md), [R20](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R20.md) | [TG09](TG09.md) |
| [F109](../BONSAI_PARITY/COVERAGE.md#F109-requirements) | [Projects/Switching to list view](<../../bonsai_analysis/flows/Projects/Switching to list view/ANALYSIS.md>) | [G22](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G22.md) / [R20](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R20.md) | [TG09](TG09.md) |
| [F110](../BONSAI_PARITY/COVERAGE.md#F110-requirements) | [Reviews](<../../bonsai_analysis/flows/Reviews/ANALYSIS.md>) | [G04](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G04.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG34](TG34.md) |
| [F111](../BONSAI_PARITY/COVERAGE.md#F111-requirements) | [Scheduling](<../../bonsai_analysis/flows/Scheduling/ANALYSIS.md>) | [G52](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G52.md) / [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md) | [TG24](TG24.md) |
| [F112](../BONSAI_PARITY/COVERAGE.md#F112-requirements) | [Scheduling/Copying a booking page](<../../bonsai_analysis/flows/Scheduling/Copying a booking page/ANALYSIS.md>) | [G52](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G52.md) / [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md) | [TG24](TG24.md) |
| [F113](../BONSAI_PARITY/COVERAGE.md#F113-requirements) | [Searching Bonsai](<../../bonsai_analysis/flows/Searching Bonsai/ANALYSIS.md>) | [G71](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G71.md) / [R20](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R20.md) | [TG05](TG05.md) |
| [F114](../BONSAI_PARITY/COVERAGE.md#F114-requirements) | [Services](<../../bonsai_analysis/flows/Services/ANALYSIS.md>) | [G35](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G35.md) / [R08](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R08.md) | [TG16](TG16.md) |
| [F115](../BONSAI_PARITY/COVERAGE.md#F115-requirements) | [Services/Adding a service to library](<../../bonsai_analysis/flows/Services/Adding a service to library/ANALYSIS.md>) | [G35](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G35.md) / [R08](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R08.md) | [TG16](TG16.md) |
| [F116](../BONSAI_PARITY/COVERAGE.md#F116-requirements) | [Settings](<../../bonsai_analysis/flows/Settings/ANALYSIS.md>) | [G74](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G74.md) / [R18](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R18.md) | [TG30](TG30.md) |
| [F117](../BONSAI_PARITY/COVERAGE.md#F117-requirements) | [Settings/Deleting account](<../../bonsai_analysis/flows/Settings/Deleting account/ANALYSIS.md>) | [G76](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G76.md) / [R18](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R18.md) | [TG30](TG30.md) |
| [F118](../BONSAI_PARITY/COVERAGE.md#F118-requirements) | [Settings/Disabling public profile](<../../bonsai_analysis/flows/Settings/Disabling public profile/ANALYSIS.md>) | [G15](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G15.md) | [TG28](TG28.md) |
| [F119](../BONSAI_PARITY/COVERAGE.md#F119-requirements) | [Settings/Editing branding settings](<../../bonsai_analysis/flows/Settings/Editing branding settings/ANALYSIS.md>) | [G16](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G16.md) | [TG28](TG28.md) |
| [F120](../BONSAI_PARITY/COVERAGE.md#F120-requirements) | [Settings/Editing notification settings](<../../bonsai_analysis/flows/Settings/Editing notification settings/ANALYSIS.md>) | [G75](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G75.md) / [R18](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R18.md), [R21](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R21.md) | [TG30](TG30.md) |
| [F121](../BONSAI_PARITY/COVERAGE.md#F121-requirements) | [Settings/Enable client mode](<../../bonsai_analysis/flows/Settings/Enable client mode/ANALYSIS.md>) | [G77](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G77.md) / [R18](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R18.md) | [TG30](TG30.md) |
| [F122](../BONSAI_PARITY/COVERAGE.md#F122-requirements) | [Settings/Importing a CSV](<../../bonsai_analysis/flows/Settings/Importing a CSV/ANALYSIS.md>) | [G78](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G78.md) / [R16](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R16.md) | [TG27](TG27.md) |
| [F123](../BONSAI_PARITY/COVERAGE.md#F123-requirements) | [Settings/Removing a user](<../../bonsai_analysis/flows/Settings/Removing a user/ANALYSIS.md>) | [G17](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G17.md) / [R02](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R02.md) | [TG29](TG29.md) |
| [F124](../BONSAI_PARITY/COVERAGE.md#F124-requirements) | [Settings/Uploading profile picture](<../../bonsai_analysis/flows/Settings/Uploading profile picture/ANALYSIS.md>) | [G74](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G74.md) / [R18](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R18.md) | [TG30](TG30.md) |
| [F125](../BONSAI_PARITY/COVERAGE.md#F125-requirements) | [Starting time tracking](<../../bonsai_analysis/flows/Starting time tracking/ANALYSIS.md>) | [G32](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G32.md) / [R07](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R07.md) | [TG14](TG14.md) |
| [F126](../BONSAI_PARITY/COVERAGE.md#F126-requirements) | [Subscribing to Starter plan](<../../bonsai_analysis/flows/Subscribing to Starter plan/ANALYSIS.md>) | [G79](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G79.md) / [R18](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R18.md) | [TG31](TG31.md) |
| [F127](../BONSAI_PARITY/COVERAGE.md#F127-requirements) | [Subscribing to Starter plan/Canceling subscription](<../../bonsai_analysis/flows/Subscribing to Starter plan/Canceling subscription/ANALYSIS.md>) | [G80](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G80.md) / [R18](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R18.md) | [TG31](TG31.md) |
| [F128](../BONSAI_PARITY/COVERAGE.md#F128-requirements) | [Tasks](<../../bonsai_analysis/flows/Tasks/ANALYSIS.md>) | [G25](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G25.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG11](TG11.md) |
| [F129](../BONSAI_PARITY/COVERAGE.md#F129-requirements) | [Tasks/Adding a task (template)](<../../bonsai_analysis/flows/Tasks/Adding a task (template)/ANALYSIS.md>) | [G31](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G31.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG13](TG13.md) |
| [F130](../BONSAI_PARITY/COVERAGE.md#F130-requirements) | [Tasks/Creating a task template](<../../bonsai_analysis/flows/Tasks/Creating a task template/ANALYSIS.md>) | [G30](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G30.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG13](TG13.md) |
| [F131](../BONSAI_PARITY/COVERAGE.md#F131-requirements) | [Tasks/Editing a template task](<../../bonsai_analysis/flows/Tasks/Editing a template task/ANALYSIS.md>) | [G30](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G30.md) / [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) | [TG13](TG13.md) |
| [F132](../BONSAI_PARITY/COVERAGE.md#F132-requirements) | [Terms & Conditions](<../../bonsai_analysis/flows/Terms & Conditions/ANALYSIS.md>) | [G09](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G09.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG34](TG34.md) |
| [F133](../BONSAI_PARITY/COVERAGE.md#F133-requirements) | [Time Tracking](<../../bonsai_analysis/flows/Time Tracking/ANALYSIS.md>) | [G34](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G34.md) / [R07](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R07.md) | [TG15](TG15.md) |
| [F134](../BONSAI_PARITY/COVERAGE.md#F134-requirements) | [Using invoice generator](<../../bonsai_analysis/flows/Using invoice generator/ANALYSIS.md>) | [G07](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G07.md) / [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) | [TG37](TG37.md) |

## 4. 기존 G00~G84 연결

원본 flow가 없는 공통·연결·최종 검토도 보존한다. 아래는 새 전환의 참조 관계이며 기존 G의 완료 상태를 변경하지 않는다.

| 기존 Goal | 이번에 참조하는 TG |
| --- | --- |
| [G00](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G00.md) | [TG00](TG00.md) |
| [G01](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G01.md) | [TG01](TG01.md), [TG02](TG02.md), [TG03](TG03.md), [TG04](TG04.md) |
| [G02](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G02.md) | [TG33](TG33.md) |
| [G03](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G03.md) | [TG33](TG33.md) |
| [G04](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G04.md) | [TG34](TG34.md) |
| [G05](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G05.md) | [TG35](TG35.md) |
| [G06](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G06.md) | [TG36](TG36.md) |
| [G07](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G07.md) | [TG37](TG37.md) |
| [G08](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G08.md) | [TG34](TG34.md), [TG35](TG35.md) |
| [G09](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G09.md) | [TG32](TG32.md), [TG34](TG34.md) |
| [G10](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G10.md) | [TG38](TG38.md) |
| [G11](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G11.md) | [TG39](TG39.md) |
| [G12](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G12.md) | [TG39](TG39.md) |
| [G13](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G13.md) | [TG38](TG38.md) |
| [G14](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G14.md) | [TG02](TG02.md), [TG05](TG05.md), [TG33](TG33.md), [TG39](TG39.md) |
| [G15](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G15.md) | [TG28](TG28.md) |
| [G16](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G16.md) | [TG28](TG28.md) |
| [G17](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G17.md) | [TG29](TG29.md) |
| [G18](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G18.md) | [TG29](TG29.md) |
| [G19](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G19.md) | [TG07](TG07.md) |
| [G20](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G20.md) | [TG08](TG08.md) |
| [G21](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G21.md) | [TG08](TG08.md), [TG09](TG09.md) |
| [G22](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G22.md) | [TG09](TG09.md) |
| [G23](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G23.md) | [TG09](TG09.md) |
| [G24](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G24.md) | [TG10](TG10.md) |
| [G25](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G25.md) | [TG11](TG11.md) |
| [G26](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G26.md) | [TG12](TG12.md) |
| [G27](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G27.md) | [TG12](TG12.md) |
| [G28](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G28.md) | [TG11](TG11.md) |
| [G29](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G29.md) | [TG11](TG11.md) |
| [G30](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G30.md) | [TG13](TG13.md) |
| [G31](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G31.md) | [TG10](TG10.md), [TG13](TG13.md) |
| [G32](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G32.md) | [TG12](TG12.md), [TG14](TG14.md) |
| [G33](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G33.md) | [TG12](TG12.md), [TG14](TG14.md) |
| [G34](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G34.md) | [TG15](TG15.md) |
| [G35](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G35.md) | [TG16](TG16.md) |
| [G36](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G36.md) | [TG17](TG17.md) |
| [G37](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G37.md) | [TG17](TG17.md) |
| [G38](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G38.md) | [TG18](TG18.md) |
| [G39](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G39.md) | [TG18](TG18.md) |
| [G40](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G40.md) | [TG19](TG19.md) |
| [G41](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G41.md) | [TG19](TG19.md) |
| [G42](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G42.md) | [TG19](TG19.md) |
| [G43](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G43.md) | [TG19](TG19.md) |
| [G44](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G44.md) | [TG22](TG22.md) |
| [G45](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G45.md) | [TG22](TG22.md) |
| [G46](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G46.md) | [TG22](TG22.md), [TG23](TG23.md) |
| [G47](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G47.md) | [TG23](TG23.md) |
| [G48](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G48.md) | [TG23](TG23.md) |
| [G49](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G49.md) | [TG24](TG24.md) |
| [G50](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G50.md) | [TG24](TG24.md) |
| [G51](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G51.md) | [TG24](TG24.md) |
| [G52](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G52.md) | [TG24](TG24.md) |
| [G53](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G53.md) | [TG24](TG24.md) |
| [G54](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G54.md) | [TG18](TG18.md) |
| [G55](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G55.md) | [TG20](TG20.md) |
| [G56](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G56.md) | [TG21](TG21.md) |
| [G57](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G57.md) | [TG20](TG20.md) |
| [G58](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G58.md) | [TG20](TG20.md) |
| [G59](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G59.md) | [TG10](TG10.md), [TG15](TG15.md), [TG20](TG20.md) |
| [G60](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G60.md) | [TG20](TG20.md) |
| [G61](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G61.md) | [TG21](TG21.md) |
| [G62](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G62.md) | [TG21](TG21.md) |
| [G63](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G63.md) | [TG25](TG25.md), [TG26](TG26.md) |
| [G64](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G64.md) | [TG26](TG26.md) |
| [G65](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G65.md) | [TG26](TG26.md) |
| [G66](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G66.md) | [TG25](TG25.md) |
| [G67](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G67.md) | [TG25](TG25.md) |
| [G68](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G68.md) | [TG27](TG27.md) |
| [G69](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G69.md) | [TG25](TG25.md) |
| [G70](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G70.md) | [TG27](TG27.md) |
| [G71](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G71.md) | [TG05](TG05.md) |
| [G72](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G72.md) | [TG06](TG06.md), [TG10](TG10.md) |
| [G73](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G73.md) | [TG08](TG08.md) |
| [G74](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G74.md) | [TG30](TG30.md) |
| [G75](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G75.md) | [TG30](TG30.md) |
| [G76](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G76.md) | [TG30](TG30.md) |
| [G77](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G77.md) | [TG30](TG30.md) |
| [G78](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G78.md) | [TG27](TG27.md) |
| [G79](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G79.md) | [TG31](TG31.md) |
| [G80](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G80.md) | [TG31](TG31.md) |
| [G81](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G81.md) | [TG32](TG32.md) |
| [G82](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G82.md) | [TG32](TG32.md) |
| [G83](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G83.md) | [TG40](TG40.md) |
| [G84](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G84.md) | [TG00](TG00.md), [TG04](TG04.md), [TG10](TG10.md), [TG23](TG23.md), [TG40](TG40.md), [TG41](TG41.md), [TG42](TG42.md) |

## 5. R01~R22 질문 보존

기존 연구의 소비와 미결 정책은 [기존 COVERAGE](../BONSAI_PARITY/COVERAGE.md), [UNKNOWN](../BONSAI_PARITY/UNKNOWN.md)의 최신 판정을 따른다. 아래 TG는 현재 구현의 전환 담당이며 R 전체 구현을 약속하지 않는다.

| 기존 R | 현재 전환과 연결 | 미수록 확장 |
| --- | --- | --- |
| [R01](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R01.md) 로그인 전 공개 웹·CTA·콘텐츠 | [TG32](TG32.md), [TG33](TG33.md), [TG34](TG34.md), [TG35](TG35.md), [TG36](TG36.md), [TG37](TG37.md) | 원래 정책/추가 범위 대기 유지 |
| [R02](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R02.md) 인증·온보딩·워크스페이스·역할 | [TG05](TG05.md), [TG29](TG29.md), [TG38](TG38.md), [TG39](TG39.md) | 원래 정책/추가 범위 대기 유지 |
| [R03](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R03.md) 고객 회사·연락처·필드 | [TG07](TG07.md), [TG08](TG08.md) | 원래 정책/추가 범위 대기 유지 |
| [R04](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R04.md) Deals·견적·매출 예측 | 현재 독립 업무 화면 전환 없음 | 원래 정책/추가 범위 대기 유지 |
| [R05](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R05.md) 프로젝트 lifecycle·예산·원가·수익성 | [TG09](TG09.md), [TG10](TG10.md), [TG25](TG25.md) | 원래 정책/추가 범위 대기 유지 |
| [R06](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R06.md) 작업 반복·상태·파일·의존성 | [TG11](TG11.md), [TG12](TG12.md), [TG13](TG13.md) | 원래 정책/추가 범위 대기 유지 |
| [R07](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R07.md) 시간 수정·승인·정밀도·중복 청구 | [TG14](TG14.md), [TG15](TG15.md), [TG20](TG20.md) | 원래 정책/추가 범위 대기 유지 |
| [R08](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R08.md) 서비스 직접 CRUD·분류·가격 | [TG16](TG16.md) | 원래 정책/추가 범위 대기 유지 |
| [R09](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R09.md) 문서 편집기 버전·수신자 수락·서명 | [TG17](TG17.md), [TG18](TG18.md), [TG19](TG19.md) | 원래 정책/추가 범위 대기 유지 |
| [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md) 폼 전체 요소·저장·버전·고객 연결 | [TG22](TG22.md), [TG23](TG23.md) | 원래 정책/추가 범위 대기 유지 |
| [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md) 예약 확정·충돌·변경·취소 | [TG24](TG24.md) | 원래 정책/추가 범위 대기 유지 |
| [R12](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R12.md) 자동화 범위·실행 이력·중복·재시도 | [TG18](TG18.md) | 원래 정책/추가 범위 대기 유지 |
| [R13](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R13.md) 청구서 발송·예약·수금 정상 경로 | [TG20](TG20.md), [TG21](TG21.md) | 원래 정책/추가 범위 대기 유지 |
| [R14](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R14.md) 반복 청구·자동 결제·리테이너 | [TG20](TG20.md) | 원래 정책/추가 범위 대기 유지 |
| [R15](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R15.md) 장부·수입·비용의 계산과 lifecycle | [TG25](TG25.md), [TG26](TG26.md) | 원래 정책/추가 범위 대기 유지 |
| [R16](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R16.md) 은행·CSV 가져오기·파일 내보내기 | [TG27](TG27.md) | 원래 정책/추가 범위 대기 유지 |
| [R17](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R17.md) 고객 포털의 실제 사용과 접근 | [TG08](TG08.md) | 원래 정책/추가 범위 대기 유지 |
| [R18](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R18.md) 계정 설정·제품 구독·지역 정책 | [TG28](TG28.md), [TG30](TG30.md), [TG31](TG31.md), [TG32](TG32.md) | 원래 정책/추가 범위 대기 유지 |
| [R19](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R19.md) 인력 배정·업무량·휴가 | 현재 독립 업무 화면 전환 없음 | 원래 정책/추가 범위 대기 유지 |
| [R20](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R20.md) 사용자 필드·저장 뷰·목록 상태 | [TG05](TG05.md), [TG08](TG08.md), [TG09](TG09.md), [TG11](TG11.md), [TG25](TG25.md) | 원래 정책/추가 범위 대기 유지 |
| [R21](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R21.md) 알림함·직접 메일·활동·보고서 | [TG06](TG06.md), [TG10](TG10.md), [TG30](TG30.md) | 원래 정책/추가 범위 대기 유지 |
| [R22](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R22.md) 추가 외부 연동·API·MCP·AI | [TG30](TG30.md) | 원래 정책/추가 범위 대기 유지 |

## 6. BP-001~052 재사용 경계

BP-001~017은 과거 검증을 재개하는 번호가 아니다. 새 스타일/언어 변경의 영향만 확인한다. BP-018 이후는 현재 UI의 전환과 미구현 확장을 구분한다. 다음 배정은 최신 BP 판정을 덮지 않는다.

| 기존 항목 | 관련 TG | 이번 처리 |
| --- | --- | --- |
| [BP-001](../BONSAI_PARITY/BACKLOG.md#BP-001) 공통 셸·모달·권한 5경로 | [TG02](TG02.md), [TG03](TG03.md), [TG04](TG04.md), [TG41](TG41.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-002](../BONSAI_PARITY/BACKLOG.md#BP-002) 좁은 화면·확대·스크롤 | [TG01](TG01.md), [TG02](TG02.md), [TG03](TG03.md), [TG04](TG04.md), [TG33](TG33.md), [TG41](TG41.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-003](../BONSAI_PARITY/BACKLOG.md#BP-003) OS IME·파일·Clipboard·읽기 도구 | [TG02](TG02.md), [TG03](TG03.md), [TG04](TG04.md), [TG23](TG23.md), [TG24](TG24.md), [TG26](TG26.md), [TG27](TG27.md), [TG32](TG32.md), [TG36](TG36.md), [TG37](TG37.md), [TG41](TG41.md) | 입력/파일/복사 변경 영향 검토. VoiceOver 음성·대체 읽기 도구 제외 |
| [BP-004](../BONSAI_PARITY/BACKLOG.md#BP-004) 업무 연결 A~G 사용자 여정 | [TG02](TG02.md), [TG05](TG05.md), [TG06](TG06.md), [TG07](TG07.md), [TG08](TG08.md), [TG09](TG09.md), [TG10](TG10.md), [TG11](TG11.md), [TG12](TG12.md), [TG13](TG13.md), [TG14](TG14.md), [TG15](TG15.md), [TG16](TG16.md), [TG17](TG17.md), [TG18](TG18.md), [TG19](TG19.md), [TG20](TG20.md), [TG21](TG21.md), [TG22](TG22.md), [TG23](TG23.md), [TG24](TG24.md), [TG25](TG25.md), [TG26](TG26.md), [TG27](TG27.md), [TG28](TG28.md), [TG29](TG29.md), [TG30](TG30.md), [TG31](TG31.md), [TG32](TG32.md), [TG33](TG33.md), [TG34](TG34.md), [TG35](TG35.md), [TG36](TG36.md), [TG37](TG37.md), [TG38](TG38.md), [TG39](TG39.md), [TG40](TG40.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-005](../BONSAI_PARITY/BACKLOG.md#BP-005) 브라우저 엔진·외부 요청·접근성 | [TG04](TG04.md), [TG41](TG41.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-006](../BONSAI_PARITY/BACKLOG.md#BP-006) 간헐 실패 원인 | [TG40](TG40.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-007](../BONSAI_PARITY/BACKLOG.md#BP-007) 공개 웹의 자산·본문·배치 | [TG01](TG01.md), [TG33](TG33.md), [TG34](TG34.md), [TG35](TG35.md), [TG36](TG36.md), [TG37](TG37.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-008](../BONSAI_PARITY/BACKLOG.md#BP-008) 인증·셸·회사/브랜딩 화면 | [TG01](TG01.md), [TG28](TG28.md), [TG38](TG38.md), [TG39](TG39.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-009](../BONSAI_PARITY/BACKLOG.md#BP-009) 고객·프로젝트·검색의 목록/상세 | [TG05](TG05.md), [TG07](TG07.md), [TG08](TG08.md), [TG09](TG09.md), [TG10](TG10.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-010](../BONSAI_PARITY/BACKLOG.md#BP-010) 작업·템플릿 패널 | [TG11](TG11.md), [TG12](TG12.md), [TG13](TG13.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-011](../BONSAI_PARITY/BACKLOG.md#BP-011) 시간·대시보드·장부 그래프/표 | [TG06](TG06.md), [TG14](TG14.md), [TG15](TG15.md), [TG25](TG25.md), [TG26](TG26.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-012](../BONSAI_PARITY/BACKLOG.md#BP-012) 서비스·제안/규칙·계약·청구 문서 | [TG16](TG16.md), [TG17](TG17.md), [TG18](TG18.md), [TG19](TG19.md), [TG20](TG20.md), [TG21](TG21.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-013](../BONSAI_PARITY/BACKLOG.md#BP-013) 폼·예약의 편집/공개 화면 | [TG22](TG22.md), [TG23](TG23.md), [TG24](TG24.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-014](../BONSAI_PARITY/BACKLOG.md#BP-014) 설정·포털·CSV·구독·추천·혜택 | [TG27](TG27.md), [TG28](TG28.md), [TG29](TG29.md), [TG30](TG30.md), [TG31](TG31.md), [TG32](TG32.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-015](../BONSAI_PARITY/BACKLOG.md#BP-015) 원본 버전·촬영 조건·폰트/자산 | [TG00](TG00.md), [TG01](TG01.md), [TG41](TG41.md) | Bonsai 정밀 시각 대기 이력 보존; 새 토스 방향의 폰트/자산과 구분 |
| [BP-016](../BONSAI_PARITY/BACKLOG.md#BP-016) R4 세부 요소·행동의 수용 판정 | [TG00](TG00.md), [TG40](TG40.md), [TG41](TG41.md), [TG42](TG42.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-017](../BONSAI_PARITY/BACKLOG.md#BP-017) 보관 근거와 현재 실행 환경의 구분 | [TG00](TG00.md), [TG41](TG41.md), [TG42](TG42.md) | 변경 영향만 검토, 기존 완료/미실행 기록 보존 |
| [BP-018](../BONSAI_PARITY/BACKLOG.md#BP-018) 공개 목적지·콘텐츠/전체 카탈로그 | [TG33](TG33.md), [TG34](TG34.md), [TG35](TG35.md), [TG36](TG36.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-019](../BONSAI_PARITY/BACKLOG.md#BP-019) 전체 역할·초대 재발송·가입 멤버/Owner 관리 | [TG29](TG29.md), [TG38](TG38.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-020](../BONSAI_PARITY/BACKLOG.md#BP-020) 다중 연락처·고객 메모·lifecycle | [TG07](TG07.md), [TG08](TG08.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-021](../BONSAI_PARITY/BACKLOG.md#BP-021) Deals 전용 흐름 | TG00에서 기존 대기로 보존 | 독립 신규 기능 개발 제외; 자료/제품 결정 대기 유지 |
| [BP-022](../BONSAI_PARITY/BACKLOG.md#BP-022) 견적 작성·수정·수락 | TG00에서 기존 대기로 보존 | 독립 신규 기능 개발 제외; 자료/제품 결정 대기 유지 |
| [BP-023](../BONSAI_PARITY/BACKLOG.md#BP-023) 거래 매출 예측 | TG00에서 기존 대기로 보존 | 독립 신규 기능 개발 제외; 자료/제품 결정 대기 유지 |
| [BP-024](../BONSAI_PARITY/BACKLOG.md#BP-024) 프로젝트 lifecycle·팀/파일/리마인더 | [TG09](TG09.md), [TG10](TG10.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-025](../BONSAI_PARITY/BACKLOG.md#BP-025) 프로젝트 예산·원가·수익성 | [TG10](TG10.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-026](../BONSAI_PARITY/BACKLOG.md#BP-026) 작업 추가 제어·반복/파일/의존성 | [TG11](TG11.md), [TG12](TG12.md), [TG13](TG13.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-027](../BONSAI_PARITY/BACKLOG.md#BP-027) 시간 편집·삭제·승인·고객 시간표 | [TG12](TG12.md), [TG14](TG14.md), [TG15](TG15.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-028](../BONSAI_PARITY/BACKLOG.md#BP-028) 서비스 분류 관리 | [TG16](TG16.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-029](../BONSAI_PARITY/BACKLOG.md#BP-029) 제안서 편집 범위·미관찰 테마/URL 공유 | [TG17](TG17.md), [TG18](TG18.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-030](../BONSAI_PARITY/BACKLOG.md#BP-030) 계약의 조항·자유 본문 편집 | [TG19](TG19.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-031](../BONSAI_PARITY/BACKLOG.md#BP-031) 수신자 문서 수락·서명·공유 lifecycle | [TG18](TG18.md), [TG19](TG19.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-032](../BONSAI_PARITY/BACKLOG.md#BP-032) 폼 전체 카탈로그·고급 타입/버전 | [TG10](TG10.md), [TG22](TG22.md), [TG23](TG23.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-033](../BONSAI_PARITY/BACKLOG.md#BP-033) 예약 확정·변경·취소·충돌 | [TG24](TG24.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-034](../BONSAI_PARITY/BACKLOG.md#BP-034) 자동화 전역 관리·실행·재시도 | [TG18](TG18.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-035](../BONSAI_PARITY/BACKLOG.md#BP-035) 청구서 보조 메뉴 | [TG15](TG15.md), [TG20](TG20.md), [TG21](TG21.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-036](../BONSAI_PARITY/BACKLOG.md#BP-036) 고객 결제·환불·입금/청구 취소 | [TG21](TG21.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-037](../BONSAI_PARITY/BACKLOG.md#BP-037) 반복 청구 회차·자동 결제·리테이너 | [TG20](TG20.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-038](../BONSAI_PARITY/BACKLOG.md#BP-038) 비용/분류 추가 lifecycle·반복 발생·재청구 | [TG25](TG25.md), [TG26](TG26.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-039](../BONSAI_PARITY/BACKLOG.md#BP-039) 다른 도메인 가져오기 | [TG27](TG27.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-040](../BONSAI_PARITY/BACKLOG.md#BP-040) 은행 연결 성공·동기화·조정 | [TG27](TG27.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-041](../BONSAI_PARITY/BACKLOG.md#BP-041) 고객 포털 실제 사용 | [TG08](TG08.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-042](../BONSAI_PARITY/BACKLOG.md#BP-042) 보안/복구·실제 모드 전환 | [TG30](TG30.md), [TG39](TG39.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-043](../BONSAI_PARITY/BACKLOG.md#BP-043) 구독 변경·유지 제안·철회/만료·좌석 | [TG31](TG31.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-044](../BONSAI_PARITY/BACKLOG.md#BP-044) 인력 배정·업무량·휴가 | TG00에서 기존 대기로 보존 | 독립 신규 기능 개발 제외; 자료/제품 결정 대기 유지 |
| [BP-045](../BONSAI_PARITY/BACKLOG.md#BP-045) 저장/공유 뷰·다른 객체 필드·검색 확장 | [TG05](TG05.md), [TG08](TG08.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-046](../BONSAI_PARITY/BACKLOG.md#BP-046) 알림함·직접 메일·전용 보고서 | [TG06](TG06.md), [TG30](TG30.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-047](../BONSAI_PARITY/BACKLOG.md#BP-047) 외부 연동 UI·키·MCP·AI | [TG30](TG30.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-048](../BONSAI_PARITY/BACKLOG.md#BP-048) 추천 발송·귀속·전환·보상 | [TG32](TG32.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-049](../BONSAI_PARITY/BACKLOG.md#BP-049) Perks 자격·목적지·신청/혜택 적용 | [TG32](TG32.md) | 기존 구현 UI만 전환; 미수록 후속·별도 확장 유지 |
| [BP-050](../BONSAI_PARITY/BACKLOG.md#BP-050) 파일 수신·외부 발송의 현 목 경계 | [TG23](TG23.md), [TG27](TG27.md), [TG34](TG34.md), [TG36](TG36.md), [TG37](TG37.md), [TG42](TG42.md) | 현재 파일/공유 UI만 전환; 실제 수신·외부 발송·G06 Office 대기 보존 |
| [BP-051](../BONSAI_PARITY/BACKLOG.md#BP-051) 실제 API·영속성·외부 인증/결제 | [TG00](TG00.md), [TG21](TG21.md), [TG42](TG42.md) | 실제 API·영속성·외부 인증/결제 제외 |
| [BP-052](../BONSAI_PARITY/BACKLOG.md#BP-052) 고객별 요구·추가 범위·금액·세금의 업무 적합성 | [TG00](TG00.md), [TG42](TG42.md) | 업무 적합성 정책 질문 보존; 요구사항/DB/API 설계는 후속 |

## 7. 누락 발견 기록

해당 TG 결과 절에 원본/코드/재현 근거·데이터 연결·영향 상태·기존 G/BP/R·필요 자료를 적고 이 표를 갱신한다. 출처 없는 화면이나 정책을 임의 생성해 “누락 없음”으로 만들지 않는다. TG40은 업무 연결, TG41은 전체 화면/번역/상태의 최종 대조를 맡는다.

| 확인한 누락 | 실제 영향·근거 | 처리 |
| --- | --- | --- |
| [TG40 템플릿 적용 알림](TG40.md#tg40-final-integration) | 같은 프로젝트에 적용한 작업 2개는 유지됐고 한국어·일본어 UI에서 상태·링크 이름·닫기가 영어로 고정됐다. [G31](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G31.md), [BP-004](../BONSAI_PARITY/BACKLOG.md#BP-004) | 기존 피드백에서 메시지를 조회한다. 세 언어 전환 후 같은 결과와 ID를 확인했다. |
| [TG41 비용 추가의 차단·준비·재시도](TG41.md#tg41-final-coverage) | 전역 비용 진입의 권한 제한과 최초 조회는 텍스트를 직접 렌더했다. [TG26](TG26.md), [BP-001](../BONSAI_PARITY/BACKLOG.md#BP-001) | 메시지 리소스에 연결했고 차단·재시도·취소·기존 저장 ID를 확인했다. |
| [TG41 청구서 읽기 전용](TG41.md#tg41-final-coverage) | 시간 내역의 영어 레이블과 날짜·단위가 현재 언어에 맞게 갱신되지 않았다. [TG20](TG20.md), [TG21](TG21.md) | 표시를 현지화했으며 문서·시간 ID와 합계를 세 언어에서 재검증했다. |
