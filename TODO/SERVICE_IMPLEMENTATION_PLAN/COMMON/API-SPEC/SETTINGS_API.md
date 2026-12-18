# SETTINGS API 계약

2026-12-18 KST · **계약 상태: draft** · 01~11은 4단계 윤곽 검토 이력만 적용한다. [12](#api-settings-12)는 [5-3 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-3-review-20261218).

책임 후보: Company / UserProfile / Preferences / Portal / Auth application. 데이터 객체: [D01·D02·D14](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: profile 두 endpoint만 기존 User 기반 변경 후보. 회사/브랜딩/포털/알림은 신규 계약. 명령의 소유 모듈은 경로와 flow로 구분. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-SETTINGS-01](#api-settings-01) | 회사·브랜딩 설정 읽기 | `GET /api/workspaces/:workspaceId/company` | 신규 |
| [API-SETTINGS-02](#api-settings-02) | 회사 초기 설정 완료 | `POST /api/workspaces/:workspaceId/company/onboarding` | 신규 |
| [API-SETTINGS-03](#api-settings-03) | 회사 세부·로고·공개 주소 저장 | `PUT /api/workspaces/:workspaceId/company/settings` | 신규 |
| [API-SETTINGS-04](#api-settings-04) | 문서 브랜드 기본값·선택 로고 저장 | `PUT /api/workspaces/:workspaceId/company/branding` | 신규 |
| [API-SETTINGS-05](#api-settings-05) | 공개 회사 프로필 조회 | `GET /api/public/companies/:slug` | 신규 |
| [API-SETTINGS-06](#api-settings-06) | 포털 표시 설정·미리보기 자료 | `GET /api/workspaces/:workspaceId/portal-settings` | 신규 |
| [API-SETTINGS-07](#api-settings-07) | 포털 한 필드 저장 | `PATCH /api/workspaces/:workspaceId/portal-settings` | 신규 |
| [API-SETTINGS-08](#api-settings-08) | 개인 표시 프로필 조회 | `GET /api/users/me/profile` | 변경 |
| [API-SETTINGS-09](#api-settings-09) | 개인 표시 프로필 저장 | `PATCH /api/users/me/profile` | 변경 |
| [API-SETTINGS-10](#api-settings-10) | 개인 알림 선호 조회 | `GET /api/users/me/notification-preferences` | 신규 |
| [API-SETTINGS-11](#api-settings-11) | 개인 알림 선호 저장 | `PUT /api/users/me/notification-preferences` | 신규 |
| [API-SETTINGS-12](#api-settings-12) | 계정 삭제 요청 확인 기록 | `POST /api/users/me/account-deletion-requests` | 신규 |

<a id="api-settings-01"></a>
## API-SETTINGS-01 — 회사·브랜딩 설정 읽기

- **연결 요구·관계:** [REQ-SET-001](../../FUNCTIONAL_SPEC.md#fn-req-set-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-001) · [REQ-SET-002](../../FUNCTIONAL_SPEC.md#fn-req-set-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-002) · [REQ-SET-003](../../FUNCTIONAL_SPEC.md#fn-req-set-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-003) · [REQ-AUTH-007](../../FUNCTIONAL_SPEC.md#fn-req-auth-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-007)
- **호출 화면·소비자:** User Web — `/app/settings/company`, Owner 변경 / `/app/settings/branding`, Owner / 회사 설정의 공개 프로필 및 비로그인 `/u/:slug` / 가입 후 `/onboarding`, 해당 Owner와 공간 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Company application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/company` · W+현행회사접근. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsCompanyRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SettingsCompanyResponse`:** 200 company:null|{id,name,industry,country,businessType,currency,revenue,invites,purposes,setupComplete,detailsComplete,address,logo,publicProfile,slug,contactId:계정참조,settingsRevision,branding,brandingRevision}. 완료 후 다시 진입해도 온보딩 완료/초기 설정과 회사 편집값을 복원할 수 있어야 한다. 내부 설정은 공개 프로필 DTO와 분리한다.
- **처리·데이터 연결:** 자기회사와CRM고객분리. 없음은온보딩미완료; 내부전체설정을공개profile에전달안함.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. profile 두 endpoint만 기존 User 기반 변경 후보. 회사/브랜딩/포털/알림은 신규 계약. 명령의 소유 모듈은 경로와 flow로 구분. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-company-store.ts](<../../../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [settings-types.ts](<../../../../FE/user-web/src/features/company-settings/model/settings-types.ts>) · [index.tsx](<../../../../FE/user-web/src/pages/company-settings/index.tsx>) · [use-company-logo.ts](<../../../../FE/user-web/src/features/company-settings/hooks/use-company-logo.ts>) · [branding-types.ts](<../../../../FE/user-web/src/features/document-branding/model/branding-types.ts>) · [index.tsx](<../../../../FE/user-web/src/pages/auth-boundary/index.tsx>). event key `onehand.settings.company.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-02"></a>
## API-SETTINGS-02 — 회사 초기 설정 완료

- **연결 요구·관계:** [REQ-AUTH-007](../../FUNCTIONAL_SPEC.md#fn-req-auth-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-007)
- **호출 화면·소비자:** User Web — 가입 후 `/onboarding`, 해당 Owner와 공간 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Company application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/company/onboarding` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsOnboardingRequest`:** body industry:string(현행12종),companyName:string(trim필수·원문≤120),country:string,businessType:string,currency:string,revenue:string,teamEmails:string[] — 공란허용,각≤256·이메일형식·trim/lowercase 중복거절,purposes:string[] — 1개이상. 화면 선택지와 setupError의 실제 검사 범위를 구분하며 회사설정의 별도 국가4종 검증을 온보딩에 묵시 재사용하지 않는다.
- **응답 DTO 후보 `SettingsOnboardingResponse`:** 201 Company{API-SETTINGS-01필드,industry,businessType,revenue,invites,purposes,setupComplete:true,detailsComplete:false},onboardingCompleted:true; 동일 완료 의도는 같은 결과, 다른 의도의 이미 완료한 회사 재설정은409.
- **처리·데이터 연결:** 0~4단계브라우저초안→필드/이메일중복검증→같은공간회사확정. teamEmails는제안값이며실제초대발송안함.
- **저장·rollback·이력:** T: 회사초기설정/완료표시+의도. 이전계정/Owner공간생성과독립. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SETTINGS-02+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 필수/이메일,409 이미변경/의도,503 저장; 해당단계유지. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존job-selection온보딩80자공간명/Kit선택을재사용하지않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-company-store.ts](<../../../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [index.tsx](<../../../../FE/user-web/src/pages/auth-boundary/index.tsx>). event key `onehand.settings.onboarding.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-03"></a>
## API-SETTINGS-03 — 회사 세부·로고·공개 주소 저장

- **연결 요구·관계:** [REQ-SET-001](../../FUNCTIONAL_SPEC.md#fn-req-set-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-001) · [REQ-SET-003](../../FUNCTIONAL_SPEC.md#fn-req-set-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-003)
- **호출 화면·소비자:** User Web — `/app/settings/company`, Owner 변경 / 회사 설정의 공개 프로필 및 비로그인 `/u/:slug` 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Company application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/company/settings` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsCompanysaveRequest`:** body expectedSettingsRevision:int,name:string≤120,country:Malaysia/Singapore/South Korea/United States,currency:MYR/USD/SGD/KRW,address:null|{line1,line2,city,postal,region:string(각≤240)},logoAssetId:id|null,publicProfile:boolean,slug:string1~60. 국가 문자열의 공백을 보존하거나 명시적 FE adapter 매핑을 정의한다. contactId는 서버 읽기 전용이다.
- **응답 DTO 후보 `SettingsCompanysaveResponse`:** 200 Company+settingsRevision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 회사명trim공란은Owner이름으로결정. 로고이미지2MB·전역slug유일(비활성도포함)검증→회사설정저장, 최신branding유지.
- **저장·rollback·이력:** T: 설정/로고/공개주소+settingsRevision+의도. 과거문서/금액/brandingRevision불변. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SETTINGS-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 slug중복/settingsRevision,400 국가/통화/파일. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 회사의contactId읽기전용계정참조,소유권이전필드아님. 예약slug중복허용과분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-company-store.ts](<../../../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [settings-types.ts](<../../../../FE/user-web/src/features/company-settings/model/settings-types.ts>) · [index.tsx](<../../../../FE/user-web/src/pages/company-settings/index.tsx>) · [use-company-logo.ts](<../../../../FE/user-web/src/features/company-settings/hooks/use-company-logo.ts>). event key `onehand.settings.companySave.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-04"></a>
## API-SETTINGS-04 — 문서 브랜드 기본값·선택 로고 저장

- **연결 요구·관계:** [REQ-SET-002](../../FUNCTIONAL_SPEC.md#fn-req-set-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-002)
- **호출 화면·소비자:** User Web — `/app/settings/branding`, Owner 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Company application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/company/branding` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsBrandingRequest`:** body expectedBrandingRevision:int,defaults:{header:none/abstract/plant,logoSize:small-square},logoChanged:boolean,logoAssetId?:id|null,expectedSettingsRevision?:int(logoChanged=true필수). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SettingsBrandingResponse`:** 200 Company brandingRevision; 로고변경시settingsRevision도증가. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** logoChanged=false는최신회사로고/세부유지. true는두revision검사후공통로고+브랜드함께확정.
- **저장·rollback·이력:** T: 브랜드+(로고변경시에만회사로고/settingsRevision)+의도. 실패시동시변경모두rollback. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SETTINGS-04+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 brand/settingsrevision,400 지원밖옵션/파일. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 문서생성snapshot은companyId/defaultsRevision/defaults/logo; settingsRevision을snapshot에새필수필드로만들지않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [branding-types.ts](<../../../../FE/user-web/src/features/document-branding/model/branding-types.ts>) · [create-company-store.ts](<../../../../FE/user-web/src/features/company-setup/data/create-company-store.ts>). event key `onehand.settings.branding.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-05"></a>
## API-SETTINGS-05 — 공개 회사 프로필 조회

- **연결 요구·관계:** [REQ-SET-003](../../FUNCTIONAL_SPEC.md#fn-req-set-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-003)
- **호출 화면·소비자:** 공개/인증 경계 — 회사 설정의 공개 프로필 및 비로그인 `/u/:slug` 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Company application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/public/companies/:slug` · P. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsPubliccompanyRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SettingsPubliccompanyResponse`:** 200 enabled:true,name,country,publicLogoRef|null; 비활성은최소unavailable/404후보. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 전역slug조회→활성검증→공개3필드만. 주소/통화/담당/내부설정반환없음.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. profile 두 endpoint만 기존 User 기반 변경 후보. 회사/브랜딩/포털/알림은 신규 계약. 명령의 소유 모듈은 경로와 flow로 구분. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-company-store.ts](<../../../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [settings-types.ts](<../../../../FE/user-web/src/features/company-settings/model/settings-types.ts>). event key `onehand.settings.publicCompany.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-06"></a>
## API-SETTINGS-06 — 포털 표시 설정·미리보기 자료

- **연결 요구·관계:** [REQ-CLI-006](../../FUNCTIONAL_SPEC.md#fn-req-cli-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-006)
- **호출 화면·소비자:** User Web — 현재 공간의 고객 포털 설정; 읽기 접근 검사와 별개로 변경은 Owner만 허용, 고객별 설정이 아닌 공간 공통 설정 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Portal application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/portal-settings` · W+현행포털접근. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsPortalRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SettingsPortalResponse`:** 200 settingsId,revision,enabled,bonsaiBranding,headerAssetRef|null,currentCompanyBrand. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 공간공통저장설정+현재회사브랜드조합. 실제고객포털session/인증API없음.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. profile 두 endpoint만 기존 User 기반 변경 후보. 회사/브랜딩/포털/알림은 신규 계약. 명령의 소유 모듈은 경로와 flow로 구분. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-portal-store.ts](<../../../../FE/user-web/src/features/client-portal/data/create-portal-store.ts>) · [client-portal-tab.tsx](<../../../../FE/user-web/src/features/client-portal/components/client-portal-tab.tsx>) · [portal-header-dialog.tsx](<../../../../FE/user-web/src/features/client-portal/components/portal-header-dialog.tsx>) · [use-portal-settings.ts](<../../../../FE/user-web/src/features/client-portal/hooks/use-portal-settings.ts>). event key `onehand.settings.portal.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-07"></a>
## API-SETTINGS-07 — 포털 한 필드 저장

- **연결 요구·관계:** [REQ-CLI-006](../../FUNCTIONAL_SPEC.md#fn-req-cli-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-006)
- **호출 화면·소비자:** User Web — 현재 공간의 고객 포털 설정; 읽기 접근 검사와 별개로 변경은 Owner만 허용, 고객별 설정이 아닌 공간 공통 설정 행동 중 `PATCH`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Portal application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/portal-settings` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsPortalsaveRequest`:** body settingsId:id,expectedRevision:int,field:enabled/bonsaiBranding/header,value:boolean 또는assetId|null(헤더). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SettingsPortalsaveResponse`:** 200 PortalSettings+revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 요청한필드하나만허용;스위치즉시저장/헤더명시저장→설정확정.
- **저장·rollback·이력:** U/T: 설정필드+revision+(헤더참조)+의도. 회사로고와별개. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SETTINGS-07+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 settingsId/revision,400 여러필드/이미지2MB; 저장후조회오류는GET만복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. profile 두 endpoint만 기존 User 기반 변경 후보. 회사/브랜딩/포털/알림은 신규 계약. 명령의 소유 모듈은 경로와 flow로 구분. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-portal-store.ts](<../../../../FE/user-web/src/features/client-portal/data/create-portal-store.ts>) · [client-portal-tab.tsx](<../../../../FE/user-web/src/features/client-portal/components/client-portal-tab.tsx>) · [portal-header-dialog.tsx](<../../../../FE/user-web/src/features/client-portal/components/portal-header-dialog.tsx>) · [use-portal-settings.ts](<../../../../FE/user-web/src/features/client-portal/hooks/use-portal-settings.ts>). event key `onehand.settings.portalSave.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-08"></a>
## API-SETTINGS-08 — 개인 표시 프로필 조회

- **연결 요구·관계:** [REQ-SET-004](../../FUNCTIONAL_SPEC.md#fn-req-set-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-004)
- **호출 화면·소비자:** User Web — `/app/settings/profile`, 본인 계정 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** UserProfile application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/users/me/profile` · A. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsProfileRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SettingsProfileResponse`:** 200 Profile:firstName,lastName,title,email(display),photo|null,revision;기존필드호환분리. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** User query의계정단위프로필기반. 회사별중복프로필/인증email변경으로해석안함.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 변경 후보. 현재BE name≤80·누락성/직함/사진/표시email/버전과FE120/120/160을대조해확장필요. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [profile-types.ts](<../../../../FE/user-web/src/features/account-settings/model/profile-types.ts>) · [create-profile-store.ts](<../../../../FE/user-web/src/features/account-settings/data/create-profile-store.ts>). event key `onehand.settings.profile.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-09"></a>
## API-SETTINGS-09 — 개인 표시 프로필 저장

- **연결 요구·관계:** [REQ-SET-004](../../FUNCTIONAL_SPEC.md#fn-req-set-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-004)
- **호출 화면·소비자:** User Web — `/app/settings/profile`, 본인 계정 행동 중 `PATCH`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** UserProfile application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PATCH /api/users/me/profile` · A. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsProfilesaveRequest`:** body expectedRevision:int,firstName:string1~120,lastName:string≤120,title:string≤160,email:string≤254,photoAssetId:id|null; 기존global설정입력과별도매핑. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SettingsProfilesaveResponse`:** 200 Profile+revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 본인/이미지2MB/필드 검증→표시 프로필만 확정. 이름/성/이메일/직함 trim 후 값 또는 사진이 실제 달라질 때 revision 증가, 동일 값 저장은 revision 유지. 로그인 자격 이메일/회사/과거 문서 작성자 snapshot 불변.
- **저장·rollback·이력:** T: 프로필+사진참조+revision/의도. user기반기존repoport확장후보. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SETTINGS-09+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 표시email/필드,409 revision,401세션. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 변경 후보. 기존PATCH null/빈name/locale/country/currency계약을조용히깨지않도록5단계호환/버전전략검토. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [profile-types.ts](<../../../../FE/user-web/src/features/account-settings/model/profile-types.ts>) · [create-profile-store.ts](<../../../../FE/user-web/src/features/account-settings/data/create-profile-store.ts>). event key `onehand.settings.profileSave.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-10"></a>
## API-SETTINGS-10 — 개인 알림 선호 조회

- **연결 요구·관계:** [REQ-SET-005](../../FUNCTIONAL_SPEC.md#fn-req-set-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-005)
- **호출 화면·소비자:** User Web — `/app/settings/notifications`, 본인 계정 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Preferences application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/users/me/notification-preferences` · A. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsNotificationsRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SettingsNotificationsResponse`:** 200 app/articles/features/subscription/tasks:boolean,timerMinutes:int,revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 사용자별저장선호. desktop permission은현재브라우저모의상태이며서버권한으로반환하지않음.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. profile 두 endpoint만 기존 User 기반 변경 후보. 회사/브랜딩/포털/알림은 신규 계약. 명령의 소유 모듈은 경로와 flow로 구분. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-notification-store.ts](<../../../../FE/user-web/src/features/account-settings/data/create-notification-store.ts>) · [모의 권한 창](<../../../../FE/user-web/src/features/account-settings/components/desktop-notifications.tsx>). event key `onehand.settings.notifications.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-11"></a>
## API-SETTINGS-11 — 개인 알림 선호 저장

- **연결 요구·관계:** [REQ-SET-005](../../FUNCTIONAL_SPEC.md#fn-req-set-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-005)
- **호출 화면·소비자:** User Web — `/app/settings/notifications`, 본인 계정 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Preferences application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/users/me/notification-preferences` · A. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsNotificationsaveRequest`:** body expectedRevision:int,app/articles/features/subscription/tasks:boolean,timerMinutes:int1~10080. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SettingsNotificationsaveResponse`:** 200 preferences+revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 다섯 선호와 정수 분 간격 검증→사용자 선호만 저장. 실제 값이 같으면 revision 증가 없이 같은 결과, OS 알림 모의 상태는 별도 브라우저 상태다.
- **저장·rollback·이력:** U: 사용자선호+revision. 실제메일/푸시/OS권한실행outbox없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SETTINGS-11+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. profile 두 endpoint만 기존 User 기반 변경 후보. 회사/브랜딩/포털/알림은 신규 계약. 명령의 소유 모듈은 경로와 flow로 구분. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-notification-store.ts](<../../../../FE/user-web/src/features/account-settings/data/create-notification-store.ts>) · [모의 권한 창](<../../../../FE/user-web/src/features/account-settings/components/desktop-notifications.tsx>). event key `onehand.settings.notificationSave.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-settings-12"></a>
## API-SETTINGS-12 — 계정 삭제 요청 확인 기록

- **연결 요구·관계:** [REQ-SET-007](../../FUNCTIONAL_SPEC.md#fn-req-set-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-007)
- **호출·책임** 5-3 소유 · **신규** `POST /api/users/me/account-deletion-requests` · `auth.deletionConfirmation.resolve`. User Web `/app/settings/profile`의 [프로필](../../../../FE/user-web/src/features/account-settings/components/profile-form.tsx) → [삭제 대화상자](../../../../FE/user-web/src/features/account-settings/components/account-deletion.tsx) → [요청 hook](../../../../FE/user-web/src/features/account-settings/hooks/use-account-deletion.ts). Auth application이 본인 재인증·요청 기록·현재 세대 종료를 조정한다. 플랫폼 ADMIN 또는 Workspace Owner 지위만으로 타인을 대상으로 할 수 없다.
- **접근·위치** path 변수·query 없음. 허용한 User Origin, Content-Type application/json, `Authorization: Bearer <App 자격>`, Idempotency-Key UUID v4 필수, X-Request-Id 선택. [5-2 세대 검증](AUTH_API.md#browser-context)과 [5-3 전송·오류](AUTH_API.md#challenge-wire)를 적용한다. 쿠키 인증·X-Auth-Context·제한 proof는 쓰지 않는다. credentials include는 확정된 현재 세대의 쿠키 만료 응답을 받기 위해 사용한다. 사전 요청은 POST와 위 헤더만 경로별 허용하고 OPTIONS에서는 자격·상태를 바꾸지 않는다. 성공·오류 no-store, 안전한 요청 ID만 expose한다.
- **요청 DTO** SettingsDeletionConfirmRequest. 최초/재제출 예 `{"action":"confirm","currentPassword":"<현재 비밀번호>","confirmed":true,"expectedContext":{"accountId":"U","workspaceId":"W","memberId":"M","sessionContext":"<세대 선택값>"}}`. action은 confirm 고정, confirmed는 boolean true만, currentPassword는 string 원문 1~128(공백도 임의 trim하지 않음, 가입 강도 검사 없음). expectedContext의 accountId·workspaceId·memberId는 [현재 접근 문맥](../../DETAILED_DESIGN_PLAN.md#unit-5-4)의 서버 검증 가능 UUID이며 예시는 축약이다. 전부 필수, null·빈 값·형식 오류·다른 필드 금지. 현재 암호는 비어 있는 문자열만 길이로 거절하며 09~13의 일반 공백 규칙과 구분한다. sessionContext는 최초 의도 생성 당시의 refreshContext(패딩 없는 base64url 43자) 사본이다. bearer에서 재계산해 일치하는지 확인한다. 키·선택값을 새 로그인 값으로 바꿔 옛 제출을 재생하지 않는다. 세대·로그인 주체는 검증된 bearer에서 결정한다. workspaceId·memberId는 화면의 기대값이고 권한 부여 근거가 아니다. 선택값을 발급받지 못한 구형 세대 0에는 적용하지 않고 전환 후 새 로그인으로 진입한다.
- **결과 확인 DTO** 같은 경로에서 요청 결과만 잃은 본인이 유효한 정상 세션에서(원세대 종료 시 새 로그인 뒤) 원래 키가 있을 때 `{"action":"recover","currentPassword":"<현재 비밀번호>"}`만 보낸다. 두 필드 필수, 같은 현재 암호 검증과 계정·세대 검사를 거친다. 원공간 소속이나 expectedContext는 요구하지 않는다. 영수증의 userId와 현재 본인 일치가 필수다. 원 요청의 변경 재시도가 아닌 본인 전용 읽기 분기다. 새 세션·새 공간을 원 요청 범위로 간주하지 않는다. 키 자체에 조회 권한이 없다. 이 분기는 새 탈퇴 관리 화면을 만들지 않는다.
- **성공** 202 SettingsDeletionConfirmResponse `{"requestId":"R","status":"requested","nextAction":"logout","sessionRevoked":true}`. R은 서버 영수증 UUID(추적 헤더와 별개). 세 문자열과 boolean true는 필수다. 같은 결정으로 기록한 원세대의 refresh 쿠키만 06과 같은 이름·속성으로 만료한다. recover는 200 `{"requestId":"R","status":"requested","nextAction":"none","sessionRevoked":true}`. 이때 true는 **과거 세대** 회수 결과이며 새 쿠키·세션은 변경하지 않는다. 어떤 응답도 탈퇴 확정이나 데이터 파기 완료를 뜻하지 않는다.

### 확인·저장·경합

1. 현행 [목 저장소](../../../../FE/user-web/src/features/mock-auth/data/account-deletion.ts)는 현재 암호 확인 후 begin → confirm(true) → local-confirmation 기록과 account-confirmation 세션 이탈을 처리한다. 대화상자 제출 자체가 최종 의도다. 별도 사전 검증 API·체크박스·두 번째 승인 화면을 추가하지 않는다. 프로필 준비 전·저장/사진 처리 중에는 열지 않으며 조합 중 제출과 연속 클릭을 막는다.
2. live 두 분기는 App 활성 세대와 본인을, confirm은 추가로 기대 소속과 sessionContext를 먼저 확인한다. 외부 검증 **전** 발급 순번을 받는다. 일치하는 AuthEmailIdentity의 신뢰 주체에 현재 암호를 공급자 port로 검사한다. 이 E는 비밀번호·세션을 변경하지 않아야 한다. 다른 공급자 이메일 일치나 목 결과로 통과시키지 않는다. 암호 없는 소셜 전용 계정은 대체 본인 확인 정책 전 이 경로를 열지 않는다. 공급자 검증 결과는 단일 호출 안에서만 본인·이메일 자격·action·원키·세션과 세대·제출 문맥에 결합한다. 저장 직전 귀속·검증 시각·자격 변경 여부를 입증하지 못하면 폐기하고 새 재인증을 요구한다. 조회용 검증을 confirm으로 이월할 수 없다.
3. confirm은 [확정 T와 영수증](../DB-SCHEMA/AUTH.md#deletion-confirmation)에서 현재 세대·passwordFenceOrder·검증 신선도·계정/소속을 재검사한다. 같은 계정 잠금 아래 이전 영수증을 확인하고 생성·회수·보안 이력을 함께 확정한다. 세션 종료 쓰기 실패는 기록도 rollback한다. commit 뒤 브라우저 정리 실패는 새 접수 사유가 아니다. 05/06·다른 탭 로그인·정지 경합은 [공동 확정 순서](../DB-SCHEMA/AUTH.md#challenge-commit)를 따른다. recover는 소속 선택 없이 유효한 현재 세대·같은 본인·원키와 현재 암호를 검증한다. 읽기 T에서 반환 직전 bearer 유효성·재인증 신선도·암호 차단선 및 미결 변경을 재확인하고 해당 본인의 영수증만 읽는다. 기존 키의 결과 조회로 세션을 회수하거나 원공간 접근을 열지 않는다. confirm에서 서버는 제출된 소속의 유효성을 확인하며, 탭에서 공간을 바꿨다는 사실 자체로 이미 도착한 요청을 취소하지 않는다. 제한 인증이나 세대 0은 두 분기 모두 거절한다. 확정 응답이 유실됐을 때도 원세대가 끝났다면 새로 로그인해 recover만 호출한다.
4. 동일 의도는 오류 후 같은 키로 유지한다. 입력 편집·새 의도면 새 키를 만들되 원 요청 불명 중에는 변경을 반복하지 않는다. 회수된 bearer의 재전송은 401이며 새 로그인 뒤 confirm으로 과거 결과를 재생하지 않는다. 이전 요청이 처리 중일 수 있으면 recover의 미발견을 미접수 확정으로 해석하지 않는다. 결과 불명인 원키를 같은 문서의 본인 문맥에만 남긴다. 같은 본인 재진입과 명시적 재확인 때만 사용하고 계정 전환·분실 후 자동 재제출하지 않는다. 성공·다른 계정 확인 시 폐기한다. 키를 잃으면 기존 기록 중복 검사가 우선이고 임의 조회·새 요청 반복을 하지 않는다. 별개 의도의 재요청 처리는 Q-005 전 보류다. 목 Map은 계정별 마지막 영수증을 교체하며 재진입을 영구 차단하지 않는다. 동일 의도 중복 방지와 별개로, 다른 새 의도를 한 계정에 몇 번 허용할지는 이 Map에서 정할 수 없다. 같은 원키·세대에서 동시 제출하면 첫 회수만 성공하고 나머지는 세대 재검사에서 401이다. 다른 세대에서 과거 키를 confirm하면 기록을 재생하거나 재회수하지 않는다. 복구 실패 시 암호를 저장하지 않는다.
5. 현재 활성 계정의 어느 공간에서 요청해도 본인 단위다. 일반 멤버·여러 소속·유일 Owner 모두 요청만으로 역할·다른 세대·User.status·탈퇴 시각을 변경하지 않는다. 실제 User 삭제는 현 WorkspaceMember의 CASCADE와 인증 FK 제한에 영향을 준다. 과거 제거된 업무/분석 모델을 현존 FK로 가정하지 않는다. Owner 승계·다른 공간·Actor 과거 기록·고객·프로젝트·문서·청구·입금의 접근/보존, 익명화·복원·실제 종료는 [Q-003/004/005](../../OPEN_QUESTIONS.md#auth-5-3)에서 확정할 조건이다. 이 경로에서 삭제 후속 작업을 예약하지 않는다.

### 오류·상태 적용·검증

| status / error | 사용자 안내·재시도 |
| --- | --- |
| 400 ValidationError · 415 UNSUPPORTED_MEDIA_TYPE · 403 AUTH_ORIGIN_DENIED | 자료형·매체와 요청 분기를 바로잡고 누락·의도 불일치는 입력란으로, 허용되지 않은 출처는 중단 |
| 401 REAUTH_FAILED | “현재 비밀번호를 확인해 주세요”. 같은 대화상자에서 오류를 다시 읽고 입력 초점 복원. 일반 App 로그아웃과 구별한다 |
| 401 Unauthorized · 403 InactiveUser | 구형 세대 0·제한 자격만 제시하면 401이다. 세대 회수·만료·정지 시 기존 자격 정리, 로그인 복귀. 재인증 실패에 자동 refresh·변경 재전송 금지 |
| 403 REAUTH_UNAVAILABLE · 409 CONTEXT_CHANGED | 지원되지 않는 본인 확인은 중단한다. 계정·공간·세대가 바뀌면 초안을 폐기하고 새 문맥을 확인한다 |
| 409 REQUEST_ALREADY_RECORDED · 404 REQUEST_UNAVAILABLE | 다른 세대의 기존 키 confirm이나 별도 기존 의도는 새 기록/회수 보류. recover에서 같은 본인의 원키에만 결과 제공, 그 외 동일 미확인 안내 |
| 429 CHALLENGE_LIMITED · 503 AUTH_UNAVAILABLE · 500 INTERNAL_ERROR | 제한·검증 장애는 잠시 뒤 재확인한다. commit 불명은 본인 결과 확인을 우선한다. 외부 원문 숨김 |

- 확인 전 취소는 무변경이다. pending 취소/언마운트는 암호·오류·요청 상태를 비우며 서버 확정 취소를 보장하지 않는다. 문맥·요청 세대 불일치 시 늦은 성공·실패·finally가 새 로그인을 지우지 못하게 한다. 불명 시 원세대 자동 복원부터 막는다. 일반 설정 저장의 자동 재시도 대상에서 제외한다. 정상 완료는 원세대 FE 자격만 비우고 보호 화면의 returnTo 없이 `/login`으로 간다. [타이머](../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts)의 동일 계정·공간 한정 목 복귀는 서버 영속성 약속이 아니다. recover 성공에는 로그아웃·타이머 저장·복귀를 다시 실행하지 않는다. 현재 계정/공간을 확인할 수 없는 문맥에서는 예전 타이머를 복원하지 않는다.
- [공통 관측·계층·주석](AUTH_API.md#challenge-errors) 적용. 입력 검증·형식 오류(400/415)는 info, 성공은 commit 후 info, 인증·권한 거절 warn, 대사/내부 장애 error. 원문·세션·요청 키·개인정보는 기록하지 않는다. 현행 BE에는 이 경로가 없다. 5-4 문맥 투영·본인 확인 공급자·세대 회수의 실제 이행, 중복·유실·권한 변경·유일 Owner·소셜 계정·재진입은 후속 실행 검증이다. 의도 키·문맥 원문을 로깅하지 않으며 API 응답의 requestId는 HTTP X-Request-Id를 대체하지 않는다. 확인 기록과 현재 세대 종료는 동기 경계다. 향후 분리 시 이 원자성을 보장할 방법 없이는 전환하지 않는다.
