# 027 Auth Session And Provider QA Policy

> 현재 적용 경계 — 2026-12-13: 아래는 실제 인증/BE에 관한 기존 정책 기록이다. 현재 User Web은 [목 인증·데이터 수명](../../../FE/user-web/README.md)을 사용하므로 아래 provider 설정을 FE 실행의 선행 조건으로 요구하거나 실연동 완료로 간주하지 않는다. 새 인증 계약은 사용자 검수 후 별도 명세·설계에서 다룬다.

Date: 2026-07-09
Updated: 2026-09-03

## Decision

OneHand CRM의 현재 인증은 Supabase OAuth를 외부 identity provider로 사용하고, 실제 앱 사용자/기기/session은 Backend가 별도로 관리한다.

## Current Product State

- Google OAuth 신규 가입/로그인 QA는 통과했다.
- 로그인/회원가입 provider 버튼은 가능한 경우 browser popup으로 Supabase OAuth authorize URL을 열고, popup이 차단되면 기존 full-page redirect로 fallback한다.
- 공개/인증 canonical URL은 locale prefix를 사용한다. 예: `/ko/login`, `/en-us/pricing`, `/en-ca/contact`.
- 기존 `/login`, `/signup` 등 legacy 공개/인증 URL은 선호 locale URL로 redirect한다.
- 로그아웃 후 이동 경로는 선호 locale의 login URL로 통일한다. 예: `/ko/login`, `/en-us/login`.
- 개발용 mock login flow는 User Web에서 제거했다.
- 현재 노출/허용 provider는 Google, LINE, Apple이다. Backend `/api/auth/providers`와 Supabase JWT exchange는 `google`, `line`, `apple`만 허용한다.
- Kakao OAuth는 제품 로그인 기능에서 제거했다. Prisma enum의 `KAKAO`는 과거 데이터 호환용 legacy 값으로만 남긴다.
- LINE/Apple 실제 provider smoke는 Supabase/provider 운영 설정과 secret이 필요하므로 G10 QA에서 결과 또는 미실행 사유를 남긴다.

## 08 Global Data I18N Result

- G08에서 provider 노출 순서를 Google, LINE, Apple로 확정했다. Kakao는 계속 legacy enum/과거 데이터 호환값으로만 남긴다.
- `/api/auth/providers`, Supabase JWT exchange, FE provider type/copy는 Google/LINE/Apple 기준으로 갱신됐다.

## Session Policy

- 가입과 로그인은 같은 OAuth exchange 흐름이다.
- 신규/기존 사용자 판정은 먼저 `provider + providerUserId`를 조회하고, 없으면 같은 verified email의 기존 `User`에 새 `UserOAuthAccount`를 연결한다.
- provider email이 없거나 verified email로 확인할 수 없으면 가입/로그인을 차단한다.
- App access token은 `userId`와 `sessionId`를 담는다.
- User Web refresh token 원문은 httpOnly cookie로만 내려가고 DB에는 hash만 저장한다.
- 같은 active device에서 다시 로그인하면 session row를 새로 만들지 않고 refresh token을 회전한다.
- 같은 slot의 다른 device가 로그인하면 기존 active device/session을 교체한다.
- 현재 User Web은 `mobile`, `personal_laptop` slot만 사용한다. `work_laptop`은 Backend에 남겨두되 현재 제품 UI에서는 사용하지 않는다.

## Locale, Timezone, Country

- `preferredLocale`과 `timeZone`은 신규 사용자 생성 시 초기화한다.
- 기존 사용자의 `timeZone`은 로그인 시 브라우저 timezone으로 덮어쓰지 않는다.
- 최근 로그인 환경은 `lastLoginLocale`, `lastLoginTimeZone`에 기록한다.
- `signupCountryCode`, `lastLoginCountryCode`는 배포 프록시 geo header가 있을 때만 저장한다.
- 로컬 또는 geo header가 없는 배포 환경에서 국가가 `기록 없음`으로 보이는 것은 현재 정상 동작이다.
- 08 G02 목표에서는 사용자 기본 국가/통화 설정을 위해 `User.countryCode`, `User.defaultCurrencyCode`를 추가한다. 현재 signup/last-login country metadata와 구분한다.

## QA Next Step

인증 QA 이후의 다음 제품 QA는 로그인 후 foundation 플로우다.

User Web QA:

1. `/app` 빈 홈 진입
2. `/app/more` 진입
3. 계정 설정 모달의 프로필/환경설정/기기 조회
4. 오류 신고와 지원 요청
5. 공개 문의 접수
