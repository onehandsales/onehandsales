# AUTH API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Auth / User / Workspace 공개 port. 데이터 객체: [D01·D02](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 AuthController/MeController 및 세션 application 기반. 새 이메일/challenge 계약은 없음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-AUTH-01](#api-auth-01) | 사용 가능한 인증 제공자 | `GET /api/auth/providers` | 변경 |
| [API-AUTH-02](#api-auth-02) | 이메일 가입과 초기 공간 | `POST /api/auth/signup` | 신규 |
| [API-AUTH-03](#api-auth-03) | 이메일 로그인 | `POST /api/auth/login` | 신규 |
| [API-AUTH-04](#api-auth-04) | 검증된 소셜 자격의 App 세션 교환 | `POST /api/auth/exchange` | 변경 |
| [API-AUTH-05](#api-auth-05) | App 세션 갱신 | `POST /api/auth/refresh` | 재사용 |
| [API-AUTH-06](#api-auth-06) | 현재 사용자 세션 로그아웃 | `POST /api/auth/logout` | 재사용 |
| [API-AUTH-07](#api-auth-07) | 현재 사용자 확인 | `GET /api/me` | 재사용 |
| [API-AUTH-08](#api-auth-08) | 관리자 자격 확인 | `GET /admin/api/me` | 재사용 |
| [API-AUTH-09](#api-auth-09) | 메일 확인 challenge 처리 | `POST /api/auth/email-challenges/:challengeId/actions` | 신규 |
| [API-AUTH-10](#api-auth-10) | 비밀번호 복구 요청 | `POST /api/auth/password-resets` | 신규 |
| [API-AUTH-11](#api-auth-11) | 비밀번호 복구 확정·취소 | `POST /api/auth/password-resets/:challengeId/actions` | 신규 |
| [API-AUTH-12](#api-auth-12) | 추가 인증 challenge 확인·재요청·취소 | `POST /api/auth/second-factor-challenges/:challengeId/actions` | 신규 |
| [API-AUTH-13](#api-auth-13) | 제한된 인증 challenge 상태 확인 | `GET /api/auth/challenges/:challengeId` | 신규 |

<a id="api-auth-01"></a>
## API-AUTH-01 — 사용 가능한 인증 제공자

- **연결 요구·관계:** [REQ-AUTH-002](../../FUNCTIONAL_SPEC.md#fn-req-auth-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-002)
- **호출 화면·소비자:** 공개/인증 경계 — 가입/로그인의 Google·Apple 버튼 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/auth/providers` · P. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthProvidersRequest`:** query 없음; body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthProvidersResponse`:** 200 providers:{provider:string, enabled:boolean}[]. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 설정된 제공자만 표시. FE Google/Apple과 실제 환경의 제공자 지원을 비교한다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 변경 후보. 기존 LINE/KAKAO 설정을 새 FE 버튼으로 복원하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.auth.providers.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-02"></a>
## API-AUTH-02 — 이메일 가입과 초기 공간

- **연결 요구·관계:** [REQ-AUTH-001](../../FUNCTIONAL_SPEC.md#fn-req-auth-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-001)
- **호출 화면·소비자:** 공개/인증 경계 — 비로그인 `/signup`, 공개 선택 의도 포함 가능 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/signup` · P. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthSignupRequest`:** body name:string(1~100),email:string(형식/≤256),password:string(10~128·3종),captchaProof?:string(공급자 확정 후); intent는 header. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthSignupResponse`:** 201 kind:session/verify-email, accountId,workspaceId,onboardingRequired:boolean; session 분기는 accessToken/만료+refresh cookie, verify-email 분기는 limitedChallenge{id,purpose,status,expiresAt:UTC|null,proof 전달 문맥}. 미확인 단계에 일반 업무 token을 발급하지 않는다.
- **처리·데이터 연결:** Auth application이 자격 port와 Workspace 초기 소유 관계 생성 port를 조정. 일반 가입 계정+초기 Owner 공간의 일관된 완료를 보장; 회사 상세는 별도 SET onboarding.
- **저장·rollback·이력:** E/H: 외부 자격을 쓸 경우 검증/생성은 DB 밖. 로컬 계정+초기 소속/공간+결과 T. 실패한 외부 생성은 복구 의도 유지; 공급자 미정이라 보상 정책은5단계. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 가입 의도+검증된 비로그인 문맥으로 계정/초기 공간 중복 생성만 제한한다. 계정 ID가 없는 요청에 사용자/공간 키를 요구하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 400 입력,409 가입 중복,503 결과 불명. 비밀번호/세션 응답을 일반 중복 cache에 남기지 않음. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. FE 로컬 captcha를 실제 보안 토큰으로 신뢰하지 않음. 이메일 확인을 모든 가입에 강제하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.auth.signup.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-03"></a>
## API-AUTH-03 — 이메일 로그인

- **연결 요구·관계:** [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003)
- **호출 화면·소비자:** 공개/인증 경계 — `/login`, 보호 경로의 로그인 이동, 계정 메뉴 로그아웃 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/login` · P. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthLoginRequest`:** body email:string(≤256),password:string(nonempty≤128),captchaProof?:string; returnTo는 FE 내부 허용 경로. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthLoginResponse`:** 200 kind:session/two-factor, accountId,onboardingRequired. returnTo는 HTTP 입력/응답이 아니라 FE의 허용 내부 경로 검증·복귀 상태다. session은 accessToken/만료+refresh cookie, two-factor는 limitedChallenge{id,purpose,status,expiresAt:UTC|null,proof 전달 문맥}이며 일반 업무 접근은 미성립.
- **처리·데이터 연결:** Auth가 실제 자격 확인→활성 사용자/추가 인증 분기→세션 발급. 로그인에 가입 강도 검사를 재적용하지 않음.
- **저장·rollback·이력:** E/H: 자격 검증 DB 밖, 세션/기기 로컬 확정 T. challenge/자격 정책 Q-004. 일반 업무 key replay와 분리. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 자격 검증 시도와 세션 발급을 구분한다. 동일 비밀 응답을 일반 업무 cache에서 replay하지 않고 재인증/제한된 challenge 문맥으로 복구한다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 400 이메일/입력,401 CREDENTIALS_INVALID(미등록/비밀번호 공통),409 EMAIL_UNVERIFIED 후보,429/503. 추가 인증 요구는 200의 two-factor 분기이며 오류409와 혼용하지 않는다. 비밀 입력은 장기 저장하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 기존 AuthController/MeController 및 세션 application 기반. 새 이메일/challenge 계약은 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.auth.login.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-04"></a>
## API-AUTH-04 — 검증된 소셜 자격의 App 세션 교환

- **연결 요구·관계:** [REQ-AUTH-002](../../FUNCTIONAL_SPEC.md#fn-req-auth-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-002) · [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003)
- **호출 화면·소비자:** 공개/인증 경계 — 가입/로그인의 Google·Apple 버튼 / `/login`, 보호 경로의 로그인 이동, 계정 메뉴 로그아웃 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/exchange` · P→검증된 외부 자격. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthExchangeRequest`:** header Authorization: 검증할 외부 bearer; body deviceSlot:mobile/personal_laptop/work_laptop,deviceId:string8~200,deviceLabel?:string|null(≤120),replaceExistingDevice?:boolean|null,locale?:string|null(≤16),timeZone?:string|null(≤100). 현재 IsOptional의 null 수용과 controller의 null/default 변환을 보존하며 신규 검증 강화는 호환 검토 대상이다.
- **응답 DTO 후보 `AuthExchangeResponse`:** 기존 POST 기본201: accessToken,accessTokenExpiresAt,refreshToken:null,user,device?; refresh cookie 별도. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 현재 external verifier→User/OAuth/Device/Session transaction. 가입/로그인 의도·초대 수락과 초기 공간 연결은 추가 호환 검토.
- **저장·rollback·이력:** E: verifier DB 밖, 현재 repository transaction 내 계정/기기/세션. 동일 소셜 사용자 중복 연결 금지; callback/state와 제공자 취소는5단계. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 검증된 외부 주체+기기/로그인 의도로 사용자 연결 중복을 제한한다. 제공자 token 원문을 의도 key/fingerprint로 저장하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 401 외부 인증,409 device slot,503 provider. 실제 공급자 검증 없는 FE 선택값으로 세션 생성 금지. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 변경 후보. Google/Apple 결과와 기존 externalAuthUserId/이메일 연결 정책 Q-004. 기존201을200으로 무단 변경하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.auth.exchange.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-05"></a>
## API-AUTH-05 — App 세션 갱신

- **연결 요구·관계:** [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003)
- **호출 화면·소비자:** 공개/인증 경계 — `/login`, 보호 경로의 로그인 이동, 계정 메뉴 로그아웃 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/refresh` · refresh 자격. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthRefreshRequest`:** cookie refreshToken; header Origin; body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthRefreshResponse`:** 기존 POST 기본201 AuthTokenResponse+회전 cookie. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 현재 BE는 허용 Origin→refresh hash 조회→세션 활성/만료와 사용자 활성 확인→회전 저장→access token 발급→사용자 재조회 순서다. 기기 활성 검증·전체 흐름의 원자성을 이미 보장한다고 단정하지 않는다. FE single-flight와 회전 후 응답 소실 복구는 후속 검증 대상이다.
- **저장·rollback·이력:** 현재 rotateRefreshToken의 저장 범위와 조회/발급 경계는 기존 구현 근거를 유지한다. 보완 후보는 회전 조건부 갱신과 결과 수명의 일관성 확보이며 추가 DB transaction/경합 정책은5단계 검토. token 발급/후속 조회 실패를 이미 끝난 회전의 자동 rollback으로 설명하지 않는다. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** FE single-flight와 서버 회전 경계를 검토하며 일반 업무 Idempotency-Key cache를 적용하지 않는다. 현재 rotateRefreshToken은 sessionId update이고 이전 hash/status를 조건으로 한 CAS나 기기 활성 검사가 없다. 회전 경합·재사용·응답 소실 복구는5단계/구현 검증 잔여이며 이미 해결됐다고 표시하지 않는다. 비밀번호·code·token은 일반 fingerprint/cache에 보존하지 않는다.
- **오류·FE 복구:** 401→로그인,403 origin,503→중복 refresh 폭주 차단. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 재사용 후보. 현재 구현과 refresh race/쿠키 보안 검증 필요. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.auth.refresh.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-06"></a>
## API-AUTH-06 — 현재 사용자 세션 로그아웃

- **연결 요구·관계:** [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003)
- **호출 화면·소비자:** User Web — `/login`, 보호 경로의 로그인 이동, 계정 메뉴 로그아웃 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/logout` · A. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthLogoutRequest`:** header App bearer; body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthLogoutResponse`:** 기존 POST 기본201: {success:true} + refresh cookie clear; 현재 LogoutUseCase 결과를 유지. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** Auth 세션 회수 후 FE query/자격 정리. 저장 업무를 삭제하지 않음.
- **저장·rollback·이력:** U: 현재 세션 회수 원자 처리; 외부 호출/outbox 불필요. 반복 회수 결과의 노출 방식5단계. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 이미 종료한 동일 세션은 종료 상태를 유지한다. 폐기된 token을 일반 의도 cache에 저장하거나 새로운 세션을 발급하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 401도 FE 로컬 자격 정리는 수행; 네트워크 실패 시 서버 회수 완료로 표시하지 않음. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 재사용 후보. Admin 현재 logout은 로컬 정리이며 이 User endpoint 호출을 신설하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.auth.logout.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-07"></a>
## API-AUTH-07 — 현재 사용자 확인

- **연결 요구·관계:** [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003) · [REQ-NAV-001](../../FUNCTIONAL_SPEC.md#fn-req-nav-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-001)
- **호출 화면·소비자:** User Web — `/login`, 보호 경로의 로그인 이동, 계정 메뉴 로그아웃 / 인증된 AppShell, 사이드 메뉴·좁은 화면 메뉴·전역 생성·계정 메뉴 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/me` · A. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthMeRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthMeResponse`:** 200 기존 MeResponse(id,name/email nullable,platformRole,status,timeZone,preferredLocale 등). 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** AuthGuard/CurrentUserResolver가 토큰+세션을 검증. 작업공간 접근은 별도 NAV context에서 판단.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 재사용 후보. FE ko/ja/en과 기존 ko-KR/en, 표시 profile과 자격email을 구분. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [app-shell.tsx](<../../../../FE/user-web/src/app/layouts/app-shell.tsx>) · [account-menu.tsx](<../../../../FE/user-web/src/features/mock-auth/components/account-menu.tsx>). event key `onehand.auth.me.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-08"></a>
## API-AUTH-08 — 관리자 자격 확인

- **연결 요구·관계:** [REQ-ADM-001](../../FUNCTIONAL_SPEC.md#fn-req-adm-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-adm-001) · [REQ-ADM-002](../../FUNCTIONAL_SPEC.md#fn-req-adm-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-adm-002)
- **호출 화면·소비자:** Admin Web — 별도 Admin Web 로그인·보호 홈; 플랫폼 관리자 / Admin 인증 오류·로그아웃·없는 경로 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /admin/api/me` · ADM. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthAdminRequest`:** header App bearer; query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthAdminResponse`:** 200 기존 AdminMeResponse(id,name/email nullable,platformRole:ADMIN,timeZone 등). 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** AuthGuard+AdminGuard→GetMe→관리자 DTO. Admin API client만 소비.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 재사용 후보. Q-028 늦은 verify 응답의 FE 세대 보호는 미구현/미재현. logout/재시도는 이 GET과 로컬 정리; 새 운영 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [auth-provider.tsx](<../../../../FE/admin-web/src/features/auth/auth-provider.tsx>). event key `onehand.auth.admin.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-09"></a>
## API-AUTH-09 — 메일 확인 challenge 처리

- **연결 요구·관계:** [REQ-AUTH-004](../../FUNCTIONAL_SPEC.md#fn-req-auth-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-004)
- **호출 화면·소비자:** 공개/인증 경계 — `/verify-email`, 요청 주소는 별도 안내; 현재 시나리오 경계 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/email-challenges/:challengeId/actions` · S. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthEmailchallengeRequest`:** body action:confirm/cancel,proof?:string(confirm 필수); challengeId path. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthEmailchallengeResponse`:** 200 action별 결과. confirm: verified:true,accountId,workspaceId,onboardingRequired:true,session(accessToken/만료와 refresh cookie),nextAction:onboarding. cancel: challengeStatus:cancelled,nextAction:signup,일반 session 없음.
- **처리·데이터 연결:** 대상/용도/만료/상태 확인→confirm은 미확인 계정 활성화와 정상 세션 성립을 함께 보장해 온보딩으로 연결한다. cancel은 해당 미확인 가입/challenge만 정리하고 기존 계정·다른 공간을 보존한다.
- **저장·rollback·이력:** H/T: confirm의 verified+challenge 소비+정상 세션, cancel의 해당 challenge/미확인 가입 정리가 각각 확정 단위다. 외부 자격 소유 시 공급자 처리와 로컬 확정을 분리하고 결과 불명 복구를 남긴다. 비밀 session 응답은 일반 업무 cache에 넣지 않는다. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** challenge/복구 의도+용도+서버 검증 문맥으로 재요청과 새 요청을 구분한다. 소비된 확인은 동일 결과 상태만 복구하고 인증 성공 응답을 일반 cache에 보존하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 400 proof,409 expired/used/cancelled,404 대상. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 메일 발송 자체는 signup/명시 재요청의 공급자 조건에 종속. 정상 가입의 보편 필수 단계/새 메일 UI 추가 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.auth.emailChallenge.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-10"></a>
## API-AUTH-10 — 비밀번호 복구 요청

- **연결 요구·관계:** [REQ-AUTH-005](../../FUNCTIONAL_SPEC.md#fn-req-auth-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-005)
- **호출 화면·소비자:** 공개/인증 경계 — `/password/reset` → `/password/new` 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/password-resets` · P. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthResetstartRequest`:** body email:string(≤256),captchaProof?:string. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthResetstartResponse`:** 202 일반 접수 안내; 계정 존재/복구 code/비밀번호 반환 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 새 유효 의도에서 이전 challenge 폐기. 대상 없는/미확인 이메일도 일반 안내. Auth가 전달 의도와 복구 범위 소유.
- **저장·rollback·이력:** E: 이전 challenge 회수+새 유효 challenge/전달 의도 T, 외부 메일 DB 밖. 실패/취소가 이미 폐기한 링크를 복원하지 않음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** challenge/복구 의도+용도+서버 검증 문맥으로 재요청과 새 요청을 구분한다. 소비된 확인은 동일 결과 상태만 복구하고 인증 성공 응답을 일반 cache에 보존하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 400 이메일,429,503. 동일 요청 키는 새 challenge 발급/메일 중복 없이 같은 접수. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 실제 메일 공급자·링크 수명/보안은 Q-004/027. FE 개발용 challenge를 응답에 노출하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [새 비밀번호 입력](<../../../../FE/user-web/src/features/mock-auth/hooks/use-new-password.ts>). event key `onehand.auth.resetStart.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-11"></a>
## API-AUTH-11 — 비밀번호 복구 확정·취소

- **연결 요구·관계:** [REQ-AUTH-005](../../FUNCTIONAL_SPEC.md#fn-req-auth-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-005)
- **호출 화면·소비자:** 공개/인증 경계 — `/password/reset` → `/password/new` 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/password-resets/:challengeId/actions` · S. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthResetfinishRequest`:** body action:complete/cancel,proof:string,newPassword?:string(complete시10~128·3종). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthResetfinishResponse`:** 200 completed/cancelled, nextAction:login; 자동 세션 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 유효 제한 proof→해당 자격 변경→현재 FE의 세션 종료·challenge used를 연결한다. 전체 기기 세션 회수 범위는 현재 목만으로 확정하지 않으며 Q-004에서 후속 판단한다. action=cancel은 복구 의도 이탈 시 해당 challenge만 회수한다. 저장 중 취소 버튼의 Abort는 challenge 취소 명령과 구분하고 이미 변경된 비밀번호를 되돌린다고 약속하지 않는다.
- **저장·rollback·이력:** E/H: 외부 자격 변경과 로컬 challenge/세션 회수 결과 기록 분리. 외부 성공 후 로컬 실패를 재변경으로 복구하지 않음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** challenge/복구 의도+용도+서버 검증 문맥으로 재요청과 새 요청을 구분한다. 소비된 확인은 동일 결과 상태만 복구하고 인증 성공 응답을 일반 cache에 보존하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 400 강도,409 만료/사용됨,503 resultUnknown. 취소는 기존 비밀번호 보존. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 자격 소유 공급자와 다중 세션 회수 방식은5단계. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [새 비밀번호 입력](<../../../../FE/user-web/src/features/mock-auth/hooks/use-new-password.ts>). event key `onehand.auth.resetFinish.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-12"></a>
## API-AUTH-12 — 추가 인증 challenge 확인·재요청·취소

- **연결 요구·관계:** [REQ-AUTH-006](../../FUNCTIONAL_SPEC.md#fn-req-auth-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-006)
- **호출 화면·소비자:** 공개/인증 경계 — `/two-factor`, 추가 인증 목 시나리오 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/second-factor-challenges/:challengeId/actions` · S. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthTwofactorRequest`:** body action:verify/resend/cancel,code?:string(verify 필수); limited session proof. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthTwofactorResponse`:** 200 action별 결과. verify: 정상 session,accountId,workspaceId,onboardingRequired. 복귀 경로는 FE가 보존·검증한다. resend: 교체된 limitedChallenge{id,status,expiresAt:UTC|null,attemptState}; 기존 ID는 무효. cancel: cancelled,session 없음. 실제 code 원문은 반환하지 않는다.
- **처리·데이터 연결:** Auth가 제한 세션의 challenge를 검증. resend는 이전 challenge 폐기/새 의도, cancel은 완전 세션 미발급.
- **저장·rollback·이력:** H/E: 로컬 challenge/attempt/session 원자 처리; 실제 검증 공급자 DB 밖. 적용 대상/방식 Q-004 확정 전 구현 보류. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** challenge/복구 의도+용도+서버 검증 문맥으로 재요청과 새 요청을 구분한다. 소비된 확인은 동일 결과 상태만 복구하고 인증 성공 응답을 일반 cache에 보존하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 400 code,409 expired/replaced,429,503; 이전 응답 무시. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. FE 목3회 실패·새 코드 시도0은 관찰값, 실제 공급자 정책으로 확정하지 않음. 등록 UI 신설 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.auth.twoFactor.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-13"></a>
## API-AUTH-13 — 제한된 인증 challenge 상태 확인

- **연결 요구·관계:** [REQ-AUTH-004](../../FUNCTIONAL_SPEC.md#fn-req-auth-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-004) · [REQ-AUTH-005](../../FUNCTIONAL_SPEC.md#fn-req-auth-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-005) · [REQ-AUTH-006](../../FUNCTIONAL_SPEC.md#fn-req-auth-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-006)
- **호출 화면·소비자:** User Web 이메일 확인/복구 링크/추가 인증 화면 진입·결과 확인. 현재 store의 challenge 유효성 조회를 서버로 연결하는 기술 후보이며 새 인증 절차가 아니다.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/auth/challenges/:challengeId` · S. 유효한 링크/제한 세션 proof를 검증한다. ID나 이메일만으로 상태를 열람하지 못한다.
- **요청 DTO 후보 `AuthChallengeStatusRequest`:** path challengeId:id, query purpose:email-verification/password-reset/second-factor. proof는 제한 인증 header 또는 HttpOnly challenge cookie 후보이며 전달 방식은5단계. GET body 없음. proof를 URL/query/log에 넣지 않는다.
- **응답 DTO 후보 `AuthChallengeStatusResponse`:** 200 purpose,status:valid/expired/used/cancelled/replaced,expiresAt:UTC|null,nextAction. 비밀번호·code·token·계정 존재 여부·actorId·이메일은 반환하지 않는다. 갱신 challenge는 해당 신규 proof 문맥에서만 읽는다.
- **처리·데이터 연결:** 제한 자격/대상/용도 확인→상태만 조회. 화면 valid/사용불가 분기와 이미 완료한 결과 복구에 사용한다. 조회는 challenge를 소비하거나 세션을 발급하지 않는다.
- **저장·rollback·이력:** R: 읽기 전용. transaction/rollback/업무 이력/outbox 없음. 만료 판정은 서버 시각 기준이다. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** GET 재시도만 허용. 일반 업무 idempotency cache 없음, 응답은 민감 인증 문맥의 no-store 후보. 공급자 검증 정책과 결과 불명 복구는 Q-004/5단계에서 확정한다.
- **오류·FE 복구:** 400 purpose,401/404 제한 자격/대상 거절,429/503. 상태 조회 실패를 유효 또는 사용됨으로 추정하지 않는다. 동일 링크 재조회와 새 복구 요청을 분리한다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 현재 FE의 resetChallenge/emailChallenge/twoFactor 조회와 유효 분기를 보존한다. 목 actorId/표본code를 공개 DTO로 복사하지 않는다. 링크 수명·proof 전달/보존은 미확정.
- **근거·관측:** [인증 store](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [복구 링크 훅](<../../../../FE/user-web/src/features/mock-auth/hooks/use-new-password.ts>). event key `onehand.auth.challengeStatus.succeeded/failed`; C09의 requestId/민감정보 제거와 C10의 한국어 주석 기준 적용. [C10](COMMON.md#comments) 적용. requestId·안전한 결과 분류·민감정보 제거는 [C09](COMMON.md#observability)를 적용한다.
