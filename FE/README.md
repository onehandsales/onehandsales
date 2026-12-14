# FE

2026-12-14 기준 User Web의 TG00~TG42 개발 검증·인계를 마쳤다. **사용자 직접 검수 순서 1·2를 확인했고 순서 3부터 이어간다.**

| 앱 | 현재 역할 | 안내 |
| --- | --- | --- |
| User Web | OneHand CRM 공개·인증·업무·공유 화면, 한국어 기본/일본어/영어, 목 인증·업무 저장소 | [실행·검수·데이터 수명](user-web/README.md), [현재 구조](user-web/ARCHITECTURE.md) |
| Admin Web | 별도 운영 앱. 이번 토스 UX/UI 전환·검증 대상 밖 | [기존 안내](admin-web/README.md) |

토스 방향 User Web은 `onehandsales`의 `main`에 반영했다. `FE/user-web`의 기본 개발 포트는 5173이다. 통합 커밋은 `690ad44`이며, 5250은 이전에 시작한 사용자 검수 세션에 사용한다. [현재 전체 단계](../AGENT/PM_AGENT/PLANNING/IMPLEMENTATION_STATUS.md#current-stage-progress), [TG42 최종 검수 인계](../TODO/TOSS_UXUI_PLAN/TG42.md#final-front-agent-followup)를 기준으로 읽는다.

User Web은 현재 Backend/Supabase 환경 변수 없이 목 인증·메모리 업무로 실행한다. Admin과 BE의 환경 요건은 별도다. 각 앱의 package와 의존성을 독립 관리하며 [FRONT_AGENT](../AGENT/SOFTWARE_AGENT/FRONT_AGENT/README.md)를 적용한다.

기존 서버·브라우저·검수 데이터·원본 공유 캐시를 보존한다. 서버 시작·설치·타입 검사·빌드 전에 포트와 의존성/캐시 링크를 확인하고 필요한 검증 환경을 격리한다. User Web의 Vite `.vite`뿐 아니라 TypeScript `.tmp` 공유 링크도 확인한다. 2026-12-14 통합 직후 5173에서 홈·가입·로그인이 열리는 것을 Chrome에서 확인했다.

## 이전 FE 실행·전환 안내 — 이력

아래는 당시 구조·실행 안내·검증 기록이다. 현재 실행에는 상단 안내를 사용한다. 과거 API·환경 변수·경로·개발 UI·미착수 설명은 현행 지시가 아니다.

현재 User Web: G30 커밋 12b20736 이후 G31 템플릿 적용·독립 복사·실패/취소·이력 누락을 보완하고 두 차례 검토와 G30 연결 회귀를 수행했다. 단위100/100, 개발 영향57/58 후 수정 대상9/9, 빌드 전체160/161 후 최신 빌드 대상9/9 통과. 최초 hash 복귀 실패와 수정 후 통과를 구분한다. 원본7상태 비교·자료/시각/환경 대기는 유지하며 G32 이후는 미착수다. [G31 결과](../TODO/BONSAI_FE_MOCK_PLAN/RESULTS/G31_RESULT.md). 이전 수치는 당시 기록이다.

Frontend 앱은 제품 사용 면에 따라 분리한다.

## 앱

- `user-web`: 사용자가 직접 쓰는 Web MVP
- `admin-web`: 운영자를 위한 Admin Web 앱

각 앱은 자기 package dependency를 가진다. monorepo root에는 공유 frontend package를 두지 않는다.

## 로컬 실행

각 앱은 별도 터미널에서 실행한다.

전제 조건: Node.js 24 LTS가 활성화되어 있어야 한다. 각 앱은 `package.json`의 `engines` 기준을 Node 24로 맞춘다.

User Web 실행:

```bash
cd FE/user-web
# .env를 로컬/배포 환경에 맞게 작성
pnpm install
pnpm run dev
```

Admin Web 실행:

```bash
cd FE/admin-web
# .env를 로컬/배포 환경에 맞게 작성
pnpm install
pnpm run dev
```

로컬 포트:

- User Web: `http://localhost:5173` (`/{locale}` 공개 진입, `/app` 보호 앱)
- Admin Web: `http://localhost:5174`

User Web과 Admin Web은 Vercel에서 별도 프로젝트로 배포한다.

환경 변수 정본은 각 앱의 `.env`와 `../AGENT/SOFTWARE_AGENT/COMMON/ENVIRONMENT.md`다. `.env.example` 또는 `.env.local`은 현재 정본이 아니다. User Web/Admin Web의 `VITE_*` 변수명은 공통 환경 문서를 기준으로 확인한다.

## 검증

User Web:

```bash
cd FE/user-web
pnpm run typecheck
pnpm run lint
pnpm run build
pnpm run test:e2e
```

Admin Web:

```bash
cd FE/admin-web
pnpm run typecheck
pnpm run lint
pnpm run build
pnpm run test:e2e
```

Playwright smoke E2E는 Backend와 외부 Provider를 route mock으로 대체한다.

- User Web E2E: login, `/app` home, `/app/more`, account/help, session boundary smoke
- Admin Web E2E: 관리자 token 통과, non-admin 차단, `GET /admin/api/me` 호출을 확인한다.

E2E 전용 Vite port:

- User Web: `http://127.0.0.1:5175`
- Admin Web: `http://127.0.0.1:5176`

## Auth 상태

User Web은 URL locale 기반 public/auth route, Supabase OAuth provider login, `/auth/callback`, Backend `POST /api/auth/exchange`, refresh cookie 기반 access token 재발급 흐름을 사용한다. 로그인/회원가입 provider 버튼은 가능한 경우 browser popup으로 OAuth를 시작하고, popup이 차단되면 기존 full-page redirect로 fallback한다. 개발용 mock login 경로는 제거되어 있으며 로그인 화면은 Google, LINE, Apple provider 버튼을 노출한다.

Admin Web은 입력받은 Backend App access token으로 `GET /admin/api/me`를 호출해 관리자 권한을 확인한다. 로컬 가짜 관리자/일반 사용자 토큰이나 역할 대체값은 운영 코드에서 사용하지 않는다.

User Web app access token은 localStorage와 API client memory에 저장하고, refresh token은 Backend가 httpOnly cookie로 설정한다. 로그아웃은 Backend app session 폐기, Supabase `signOut`, localStorage token 삭제 후 선호 locale의 login URL로 이동한다. 예: `/ko/login`, `/en-us/login`. 실제 provider credential 검증은 별도 smoke에서 다룬다.

Provider 현황:

- Google OAuth 가입/로그인: QA 통과.
- LINE/Apple OAuth: runtime provider로 노출한다. 실제 provider smoke는 Supabase/provider 운영 설정과 secret 준비 상태에 따라 별도 확인하거나 환경 `N/A`로 기록한다.
- Kakao OAuth: 로그인 기능에서 제거됨. 과거 DB enum 값은 legacy 호환용으로만 남긴다.

현재 User Web device slot 정책:

- 화면 폭 `767px 이하`: `mobile`
- 그 외: `personal_laptop`
- `replaceExistingDevice=true`로 exchange하므로 같은 slot의 다른 브라우저/기기 로그인은 기존 slot 기기와 활성 session을 교체한다.

## 현재 구현 상태

User Web:

- 실제 API 연동: Auth/User/Workspace, Object/List/Attribute/Record/View, 사이드바·즐겨찾기, 계정·지원·공개 문의. 전체 제품 흐름 완료와는 구분한다.
- 공개/인증 페이지: `/{locale}`, `/{locale}/login`, `/{locale}/signup`, `/{locale}/product`, `/{locale}/features`, `/{locale}/features/customers`, `/{locale}/features/pipeline`, `/{locale}/features/schedules-follow-up`, `/{locale}/features/activity-records`, `/{locale}/features/ai-sales-assistant`, `/{locale}/features/reports`, `/{locale}/pricing`, `/{locale}/solutions`, `/{locale}/solutions/personal`, `/{locale}/solutions/real-estate`, `/{locale}/solutions/insurance-auto`, `/{locale}/solutions/b2b-field`, `/{locale}/download`, `/{locale}/help`, `/{locale}/faq`, `/{locale}/contact`, `/{locale}/about`, `/{locale}/security`, `/{locale}/terms`, `/{locale}/privacy`. 현재 언어 선택 UI에 노출하는 locale은 KR/US/CA 우선 전략 기준 `ko`, `en-us`, `en-ca`다. `ja`, `en-gb`, `en-sg`, `en-au`는 추후 확장 후보로만 보류한다. 기존 locale 없는 공개 URL은 선호 locale URL로 redirect하고, `/auth/callback`은 locale prefix 없이 유지한다.
- 보호 앱 route는 `/app/*` 아래에 있으며 현재 route에는 `/app`, `/app/more`, Workspace 홈과 Object/List/View ID 경로가 있다. `/app/contacts/*`, `/app/products/*`, `/app/deals/*`, `/app/export`는 `/app`으로 redirect한다. legacy top-level `/contacts/*`, `/products/*`, `/deals/*`, `/more`도 현재 보호 앱 route로 redirect한다.
- 고정형 `Company`/`Search`/`Company xlsx export` 화면과 API는 OneHand CRM 방향 전환에 맞춰 제거했다. 현재 범용 CRM 코어는 존재하며 [Bonsai 전환 계획](../AGENT/SOFTWARE_AGENT/COMMON/BONSAI_TRANSITION_MATRIX.md)에 따라 재편한다.

Admin Web:

- 실제 Backend 연동 완료: `GET /admin/api/me`.
- 현재 route는 `/login`과 보호 route `/`이다. 그 외 route는 `/`로 redirect한다.

## 정본 규칙

User Web 정본:

- `../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/FRONTEND_USER_WEB.md`
- `../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/FRONTEND_USER_WEB.md`

Admin Web 정본:

- `../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/ADMIN_WEB.md`
- `../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/ADMIN_WEB.md`

공통 주석/로깅:

- `../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/COMMENT_AND_LOGGING.md`
