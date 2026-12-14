# Frontend Architecture

기준: 2026-12-13 현재 소스 대조. 과거 제품 검증을 새로 실행한 기록은 아니다.

## 현재 앱 경계

`user-web`과 `admin-web`은 독립 package·라우터·의존성·빌드·테스트를 소유한다. 공통 frontend package나 앱 간 feature 직접 import를 추가하지 않는다.

- **User Web**: React 19·TypeScript·Vite 7·React Router 7. `app`이 목 runtime과 저장소, provider를 조립하고 `pages`가 feature 공개 API와 공통 UI를 사용한다. UI → hook/model/data-source → 주입된 메모리 저장소의 책임을 구분한다. [상세 구조와 수명](user-web/ARCHITECTURE.md)을 따른다.
- **Admin Web**: 별도 운영자 앱과 Backend API 경계. User Web의 목 전환 결과로 Admin/BE 검증을 대신하지 않는다.
- **언어**: User Web은 `ko`, `ja`, `en`, 기본 `ko`다. LocaleProvider가 AppProviders 밖에 있고 언어 선택으로 runtime을 다시 생성하지 않는다. `/:locale` prefix를 일괄 사용하는 구조가 아니다.
- **업무 연결**: 회사/고객/프로젝트/문서/시간/입금/장부 등은 AppProviders에서 연결한 같은 저장소와 ID를 사용한다. API·서버 영속성과 신규 DB 계약은 없다.
- **시각 체계**: OneHand 로고·공통 토큰·공통 UI를 사용하고 [UX 026](../AGENT/UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md)을 적용한다. Bonsai 자산의 보존 위치와 현재 화면 사용 여부는 구분한다.

기존 `api-client`, Supabase·OAuth, Object/List API 중심 User Web 설명은 아래 역사 구조다. 실제 API 계약과 BE/DB 전환은 사용자 검수 후 별도 명세·설계 단계에서 다룬다. [엔지니어링 검토](../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md)의 계층·상태·오류·접근성 규칙은 유지한다.

## 이전 FE 아키텍처 — 이력

아래는 당시 구조·실행 안내·검증 기록이다. 현재 실행에는 상단 안내를 사용한다. 과거 API·환경 변수·경로·개발 UI·미착수 설명은 현행 지시가 아니다.

`FE`에는 독립적인 frontend 앱 두 개가 있다.

- `user-web`: 사용자가 직접 쓰는 responsive OneHand CRM 앱
- `admin-web`: 운영자를 위한 desktop-first Admin console

루트 frontend package와 공유 frontend package는 만들지 않는다. 각 앱은 자기 dependency, API client, UI primitive, test, build config를 소유한다.

## Web 앱 공통 구조

User Web과 Admin Web은 feature-first 구조를 따른다.

```text
src/
  assets/
  app/
    providers/
    router/
    app.tsx
  components/
    ui/
    layout/
  features/
  hooks/
  lib/
  pages/
  store/
  styles/
  types/
  utils/
  main.tsx
```

User Web API client:

```text
FE/user-web/src/lib/api-client.ts
```

Admin Web API client:

```text
FE/admin-web/src/lib/admin-api-client.ts
```

Feature folder example:

```text
src/features/<feature>/
  components/
  api/
  hooks/
  schemas/
  types/
  index.ts
```

Page는 route entry이며 feature public export를 조합한다. API 호출, schema, business UI는 `features/<domain>`에 둔다.

## 현재 구현 스냅샷

스냅샷 기준일: 2026-11-15 소스 대조. 목표는 [Bonsai UX](../AGENT/UXUI_AGENT/DECISIONS/025_uxui_bonsai_reference.md), 현재는 [IMPLEMENTATION_STATUS](../AGENT/PM_AGENT/PLANNING/IMPLEMENTATION_STATUS.md)를 따른다.

User Web 기준:

- 공개/인증 정본 route는 `/{locale}`, `/{locale}/login`, `/{locale}/signup`, `/{locale}/product`, `/{locale}/features`, `/{locale}/features/customers`, `/{locale}/features/pipeline`, `/{locale}/features/schedules-follow-up`, `/{locale}/features/activity-records`, `/{locale}/features/ai-sales-assistant`, `/{locale}/features/reports`, `/{locale}/pricing`, `/{locale}/solutions`, `/{locale}/solutions/personal`, `/{locale}/solutions/real-estate`, `/{locale}/solutions/insurance-auto`, `/{locale}/solutions/b2b-field`, `/{locale}/download`, `/{locale}/help`, `/{locale}/faq`, `/{locale}/contact`, `/{locale}/about`, `/{locale}/security`, `/{locale}/terms`, `/{locale}/privacy`다.
- 공개 URL locale slug 중 현재 언어 선택 UI에 노출하는 값은 `ko`, `en-us`, `en-ca`다. `ja`, `en-gb`, `en-sg`, `en-au`는 추후 확장 후보로만 보류한다.
- 호환 redirect는 locale 없는 공개 URL을 선호 locale URL로 이동시키며, `/auth/callback`은 locale prefix 없이 유지한다.
- 보호 앱에는 `/app`, `/app/more`, `/app/workspaces/:workspaceId`와 하위 `objects/:objectDefinitionId`, `lists/:listDefinitionId`, `view-definitions/:viewDefinitionId`가 있다. `/app/settings` 사용자-facing route는 없으며 설정은 `/app?account=settings` 또는 현재 보호 앱 route 위의 `?account=settings` query로 계정 모달을 열어 제공한다. `/app/contacts/*`, `/app/products/*`, `/app/deals/*`, `/app/export`는 `/app`으로 redirect한다. legacy top-level `/contacts/*`, `/products/*`, `/deals/*`, `/more`도 현재 보호 앱 route로 redirect한다.
- 구현된 API 연동은 Auth/User/Workspace, Object/List/Attribute/Record/View, 사이드바·즐겨찾기, 계정·지원·공개 문의다.
- auth runtime은 Supabase OAuth provider login -> `/auth/callback` -> Backend `POST /api/auth/exchange` -> app access token/localStorage + httpOnly refresh cookie 흐름이다. User Web login/signup provider button은 가능하면 OAuth를 browser popup으로 열고, popup이 차단되면 기존 full-page redirect로 fallback한다. 개발용 mock login은 제거되었고, 로그아웃 후 선호 locale의 login URL로 이동한다. 현재 runtime provider는 Google, LINE, Apple이며, Kakao는 runtime provider로 노출하지 않는다.
- 고정형 `Company`/`Search`/`Company xlsx export` 화면과 API는 과거 방향 전환에서 제거했다. 현재 범용 CRM 화면은 존재하며 Bonsai의 고객·거래·견적·문서·수행·청구·입금과 관련 화면·상태·권한에 맞춰 전환할 계획이다. 과거 제거 이력을 목표 업무 기능의 제외 근거로 사용하지 않는다.
- 실행 코드 변경은 관련 typecheck/lint/test/build/E2E로 검증한다. 문서만 변경하면 링크·소스 정합성·diff를 검증하고 실행하지 않은 runtime 검증을 명시한다.

Admin Web:

- active routes: `/login`, `/`.
- redirects: 그 외 route는 `/`로 이동한다.
- implemented Backend integration: `GET /admin/api/me`.

## Rules

- User Web must call only the general user API contract under `/api/*`.
- Admin Web must use `src/lib/admin-api-client.ts` and currently call only `GET /admin/api/me`.
- User Web uses TanStack Query for server state where needed.
- React Hook Form and component local state own form/modal/panel state.
- Zustand is only for cross-page UI state when local state is insufficient.
- Web icon buttons should use `lucide-react`.
- API response types live in each feature's `types` folder or a shared app-level type only when truly cross-domain.
