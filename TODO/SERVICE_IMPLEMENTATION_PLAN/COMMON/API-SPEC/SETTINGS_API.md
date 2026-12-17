# SETTINGS API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Company / UserProfile / Preferences / Portal / Auth application. 데이터 객체: [D01·D02·D14](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: profile 두 endpoint만 기존 User 기반 변경 후보. 회사/브랜딩/포털/알림은 신규 계약. 명령의 소유 모듈은 경로와 flow로 구분. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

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
- **호출 화면·소비자:** User Web — 계정 삭제 진입→비밀번호 확인→최종 확인, 본인 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/users/me/account-deletion-requests` · A+본인재인증. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SettingsDeletionconfirmRequest`:** body currentPassword:string,confirmed:true,expectedContext:본인/현재공간의서버검증가능식별. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SettingsDeletionconfirmResponse`:** 202 requestId,status:requested,nextAction:logout. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 본인재인증→요청확인기록→세션종료. 현재목은확인기록이며실제계정/회사영구삭제성공으로응답하지않음.
- **저장·rollback·이력:** H/E: 재인증DB밖/자격port, 확인의도+세션회수T. 물리삭제/보존/타소속영향Q-004/005결정전미확정. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 본인 재인증·확인 의도와 세션 회수를 분리해 처리한다. currentPassword/proof/세션 응답은 일반 업무 fingerprint/결과 cache에 보관하지 않는다. 확인 기록 ID·회수 완료 여부만 안전한 본인 재검증 이후 복구하며 이미 회수된 세션의 재요청에 비밀 응답을 재생하지 않는다. 실제 데이터 삭제/후속 작업은 미결 전 실행하지 않는다.
- **오류·FE 복구:** 401 재인증,400 확인누락,409 문맥/의도변경. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 후속계약확정전실제탈퇴완료의미로승격불가. 별도브라우저특수timer복귀를서버영속성으로약속안함. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [account-deletion-types.ts](<../../../../FE/user-web/src/features/mock-auth/model/account-deletion-types.ts>). event key `onehand.settings.deletionConfirm.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
