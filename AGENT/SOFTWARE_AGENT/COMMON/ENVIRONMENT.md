# Environment Variables

이 저장소의 환경 변수 정본 문서는 이 파일이며, 실제 secret 값은 각 실행 단위의 `.env`에 둔다. `.env.example`, `.env.local`은 정본이 아니다.

실제 secret 값은 문서, 이슈, 로그에 기록하지 않는다. BE/Admin 아래 목록은 기존 기준을 보존한다. 2026-12-13 문서 정비에서는 User Web의 현재 소비 여부를 대조했고 BE/Admin 런타임은 재검증하지 않았다.

## Backend

필수:

```text
DATABASE_URL
DIRECT_URL
APP_JWT_SECRET
APP_REFRESH_TOKEN_SECRET
SUPABASE_JWKS_URL
SUPABASE_JWT_ISSUER
```

권장 또는 환경별 선택:

```text
NODE_ENV
PORT
TEST_DATABASE_URL
APP_JWT_ISSUER
APP_JWT_AUDIENCE
APP_ACCESS_TOKEN_TTL_MINUTES
APP_SESSION_TTL_DAYS
APP_REFRESH_COOKIE_NAME
APP_REFRESH_COOKIE_DOMAIN
APP_ALLOWED_ORIGINS
API_PUBLIC_ORIGIN
USER_WEB_ORIGIN
ADMIN_WEB_ORIGIN
INITIAL_ADMIN_EMAILS
SUPABASE_JWT_AUDIENCE
SUPABASE_URL
SUPABASE_SECRET_KEY
SUPABASE_STORAGE_ERROR_REPORT_BUCKET
```

메모:

- Prisma는 `DATABASE_URL`, `DIRECT_URL`을 사용한다.
- Auth 교환은 Supabase JWT 설정과 앱 JWT/refresh token secret을 사용한다.
- 에러 신고 screenshot 저장은 Supabase storage 설정을 사용한다.
- 로그인 국가 코드는 환경 변수가 아니라 배포 프록시 header에서 온다.

## User Web

현재 목 User Web의 `src`에는 아래 VITE_API_URL·Supabase 변수 소비가 없다. 정상 가입·로그인·업무 저장은 메모리 runtime으로 동작하며 인증 키나 실제 API 주소를 요구하지 않는다. [현재 실행 안내](../../../FE/user-web/README.md)를 따른다.

아래 이름은 실제 인증을 사용하던 이전 구조의 이력이다. 새 연동 승인이 있기 전 설정을 추가하거나 실제 서비스를 연결하지 않는다.

```text
VITE_API_URL
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
VITE_SUPABASE_REDIRECT_URL
```

## Admin Web

```text
VITE_API_URL
```

현재 Admin Web은 입력받은 Backend App access token으로 `GET /admin/api/me`를 호출해 관리자 권한을 확인한다.
