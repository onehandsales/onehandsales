# CLIENT API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Clients application; 정의/값 소유 port. 데이터 객체: [D03](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: generic Object/Attribute/Record는 기반 후보. 현행 고객+기본담당자/텍스트필드 업무 계약과 직접 호환하지 않음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-CLIENT-01](#api-client-01) | 고객 목록·선택지 | `GET /api/workspaces/:workspaceId/clients` | 신규 |
| [API-CLIENT-02](#api-client-02) | 고객 상세·필드 | `GET /api/workspaces/:workspaceId/clients/:clientId` | 신규 |
| [API-CLIENT-03](#api-client-03) | 고객과 기본 담당자 생성 | `POST /api/workspaces/:workspaceId/clients` | 신규 |
| [API-CLIENT-04](#api-client-04) | 공간 고객 필드 생성 | `POST /api/workspaces/:workspaceId/client-fields` | 신규 |
| [API-CLIENT-05](#api-client-05) | 공간 고객 필드 이름 변경 | `PATCH /api/workspaces/:workspaceId/client-fields/:fieldId` | 신규 |
| [API-CLIENT-06](#api-client-06) | 공간 고객 필드와 연결 값 제거 | `DELETE /api/workspaces/:workspaceId/client-fields/:fieldId` | 신규 |
| [API-CLIENT-07](#api-client-07) | 고객별 텍스트 값 저장 | `PUT /api/workspaces/:workspaceId/clients/:clientId/field-values/:fieldId` | 신규 |
| [API-CLIENT-08](#api-client-08) | 고객 이미지 연결·제거 | `PUT /api/workspaces/:workspaceId/clients/:clientId/avatar` | 신규 |

<a id="api-client-01"></a>
## API-CLIENT-01 — 고객 목록·선택지

- **연결 요구·관계:** [REQ-CLI-002](../../FUNCTIONAL_SPEC.md#fn-req-cli-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-002) · [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003) · [REQ-PRJ-001](../../FUNCTIONAL_SPEC.md#fn-req-prj-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-001) · [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001) · [REQ-FRM-005](../../FUNCTIONAL_SPEC.md#fn-req-frm-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-005)
- **호출 화면·소비자:** User Web — 고객 목록, 해당 공간 고객 접근 가능 사용자 / 고객 상세·기본 정보/프로젝트/청구서/폼/정보 탭 / 전역/고객/프로젝트 보드 열의 생성; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 / `/app/proposals`, 프로젝트 문맥의 생성, Owner / 폼 공유의 링크/임베드/메일 탭, Owner 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Clients application; 정의/값 소유 port. 고객 목록·선택지; D03 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/clients` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ClientListRequest`:** query q?:string,sort?:displayName/contactName + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ClientListResponse`:** 200 items:ClientSummary[]{id,displayName,primaryContact{id,name,email},tagIds,revision,avatar?:AssetRef|null},tagDefinitions:{id,name,builtIn?:client/lead}[] + C04. 고객 목록에서는 [avatar](ASSET_API.md#consumers)가 필수이고 이미지가 없으면 null, 선택지 전용 투영에서는 생략한다. 고객0건에도 생성 폼의 공간 태그 선택지는 제공한다. q는 표시명/담당자 이름/이메일에 적용한다.
- **처리·데이터 연결:** Clients query로 공간 고객/기본 담당자 반환. 고급태그필터·CSV·다중선택 미지원 유지.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. generic Object/Attribute/Record는 기반 후보. 현행 고객+기본담당자/텍스트필드 업무 계약과 직접 호환하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-client-store.ts](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>) · [client-list.tsx](<../../../../FE/user-web/src/features/clients/components/client-list.tsx>) · [client-detail.tsx](<../../../../FE/user-web/src/features/clients/components/client-detail.tsx>) · [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [new-project-dialog](<../../../../FE/user-web/src/features/projects/components/new-project-dialog.tsx>) · [new-client-dialog](<../../../../FE/user-web/src/features/clients/components/new-client-dialog.tsx>) · [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../../../FE/user-web/src/features/forms/model/form-sharing.ts>). event key `onehand.client.list.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-02"></a>
## API-CLIENT-02 — 고객 상세·필드

- **연결 요구·관계:** [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003) · [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004) · [REQ-CLI-005](../../FUNCTIONAL_SPEC.md#fn-req-cli-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-005)
- **호출 화면·소비자:** User Web — 고객 상세·기본 정보/프로젝트/청구서/폼/정보 탭 / 고객 정보 탭의 공통 필드 관리·고객별 값 / 고객 상세 이미지 편집 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Clients application; 정의/값 소유 port. 고객 상세·필드; D03 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/clients/:clientId` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ClientDetailRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ClientDetailResponse`:** 200 ClientDetail{id,companyName,displayName,defaultContactId,contacts:{id,name,email}[],tagIds,tags:{id,name,builtIn?}[],status:active,revision,avatar:AssetRef|null,imageRevision,fieldDefinitions:{id,name,revision,builtIn?}[],customValues:{fieldId,value,revision}[]}. 미생성 값의 revision0과 공란 문자열을 구분한다. avatar는 FE image 필드에 adapter로 매핑한다.
- **처리·데이터 연결:** Clients는 자기 원본을 반환; 프로젝트/청구/공유폼 탭은 각 소유 API의 clientId 필터 사용. 현재 없음인 추가 연락처/노트 CRUD 추가 없음.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. generic Object/Attribute/Record는 기반 후보. 현행 고객+기본담당자/텍스트필드 업무 계약과 직접 호환하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [client-detail.tsx](<../../../../FE/user-web/src/features/clients/components/client-detail.tsx>) · [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.detail.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-03"></a>
## API-CLIENT-03 — 고객과 기본 담당자 생성

- **연결 요구·관계:** [REQ-CLI-001](../../FUNCTIONAL_SPEC.md#fn-req-cli-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-001) · [REQ-PRJ-001](../../FUNCTIONAL_SPEC.md#fn-req-prj-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-001) · [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001)
- **호출 화면·소비자:** User Web — `/app/clients` 신규 고객; 현재 actor/공간과 초대 소속 접근 제한을 확인. 고객 store는 별도의 Owner 전용 검사를 하지 않으므로 전역 Owner 쓰기 규칙으로 확대하지 않음 / 전역/고객/프로젝트 보드 열의 생성; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 / `/app/proposals`, 프로젝트 문맥의 생성, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Clients application; 정의/값 소유 port. 고객과 기본 담당자 생성; D03 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/clients` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ClientCreateRequest`:** body companyName?:string(공란가능≤200),contactName:string(1~200),email:string(형식≤254),tagIds:id[]. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ClientCreateResponse`:** 201 ClientDetail(API-CLIENT-02의 필드: id,defaultContactId,contacts,tagIds,revision 등). 목록의 primaryContact projection은 defaultContactId로 같은 담당자를 선택한다.
- **처리·데이터 연결:** 검증→공간 태그 확인→고객+기본 담당자+연결 생성. 이후 프로젝트/제안 저장과 독립.
- **저장·rollback·이력:** T: 고객+담당자+기본 연결+의도. 후속 프로젝트 취소로 삭제하지 않음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-CLIENT-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. generic Object/Attribute/Record는 기반 후보. 현행 고객+기본담당자/텍스트필드 업무 계약과 직접 호환하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-client-store.ts](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>) · [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [new-project-dialog](<../../../../FE/user-web/src/features/projects/components/new-project-dialog.tsx>) · [new-client-dialog](<../../../../FE/user-web/src/features/clients/components/new-client-dialog.tsx>) · [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>). event key `onehand.client.create.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-04"></a>
## API-CLIENT-04 — 공간 고객 필드 생성

- **연결 요구·관계:** [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004)
- **호출 화면·소비자:** User Web — 고객 정보 탭의 공통 필드 관리·고객별 값 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Clients application; 정의/값 소유 port. 공간 고객 필드 생성; D03 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/client-fields` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ClientFieldcreateRequest`:** body name:string(trim1~100). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ClientFieldcreateResponse`:** 201 FieldDefinition{id,name,revision}. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 중복명 대소문자 무시 확인→공간 공통 정의 생성.
- **저장·rollback·이력:** T: 정의+중복 결과. generic Attribute 재사용 여부는5단계. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-CLIENT-04+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 FIELD_NAME_DUPLICATE,400 이름; 삭제된 기존 fieldID 재사용 금지. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. generic Object/Attribute/Record는 기반 후보. 현행 고객+기본담당자/텍스트필드 업무 계약과 직접 호환하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.fieldCreate.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-05"></a>
## API-CLIENT-05 — 공간 고객 필드 이름 변경

- **연결 요구·관계:** [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004)
- **호출 화면·소비자:** User Web — 고객 정보 탭의 공통 필드 관리·고객별 값 행동 중 `PATCH`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Clients application; 정의/값 소유 port. 공간 고객 필드 이름 변경; D03 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/client-fields/:fieldId` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ClientFieldrenameRequest`:** body name:string(1~100),expectedRevision:int. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ClientFieldrenameResponse`:** 200 FieldDefinition. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 정의 한 건 변경→모든 고객 표시 재조회.
- **저장·rollback·이력:** U: 정의+revision. 고객별 값은 불변. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-CLIENT-05+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 중복/revision; 공란/길이400. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. generic Object/Attribute/Record는 기반 후보. 현행 고객+기본담당자/텍스트필드 업무 계약과 직접 호환하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.fieldRename.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-06"></a>
## API-CLIENT-06 — 공간 고객 필드와 연결 값 제거

- **연결 요구·관계:** [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004)
- **호출 화면·소비자:** User Web — 고객 정보 탭의 공통 필드 관리·고객별 값 행동 중 `DELETE`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Clients application; 정의/값 소유 port. 공간 고객 필드와 연결 값 제거; D03 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `DELETE /api/workspaces/:workspaceId/client-fields/:fieldId` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ClientFielddeleteRequest`:** query expectedRevision:int; body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ClientFielddeleteResponse`:** 204 body 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 정의 삭제 의도 확인→공간 내 모든 해당 값 제거.
- **저장·rollback·이력:** T: 정의+연결 값+삭제 의도/tombstone. 다른 필드/고객 본체 보존. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-CLIENT-06+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. generic Object/Attribute/Record는 기반 후보. 현행 고객+기본담당자/텍스트필드 업무 계약과 직접 호환하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.fieldDelete.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-07"></a>
## API-CLIENT-07 — 고객별 텍스트 값 저장

- **연결 요구·관계:** [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004)
- **호출 화면·소비자:** User Web — 고객 정보 탭의 공통 필드 관리·고객별 값 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Clients application; 정의/값 소유 port. 고객별 텍스트 값 저장; D03 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/clients/:clientId/field-values/:fieldId` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ClientFieldvalueRequest`:** body value:string(공란 허용≤1000),expectedFieldRevision:int,expectedValueRevision:int(미생성 값의 초기0). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ClientFieldvalueResponse`:** 200 fieldId,value,valueRevision,clientRevision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 공통 정의의 존재/버전과 고객별 값 버전을 각각 확인→해당 값 저장→고객 revision 증가. 정의가 바뀐 옛 입력을 무음 저장하지 않음.
- **저장·rollback·이력:** T: 값+값 revision+고객 revision+의도 결과. 공통 정의/다른 고객 값은 불변. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-CLIENT-07+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. generic Object/Attribute/Record는 기반 후보. 현행 고객+기본담당자/텍스트필드 업무 계약과 직접 호환하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.fieldValue.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-08"></a>
## API-CLIENT-08 — 고객 이미지 연결·제거

- **연결 요구·관계:** [REQ-CLI-005](../../FUNCTIONAL_SPEC.md#fn-req-cli-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-005)
- **호출 화면·소비자:** User Web — 고객 상세 이미지 편집 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Clients application; 정의/값 소유 port. 고객 이미지 연결·제거; D03 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/clients/:clientId/avatar` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ClientAvatarRequest`:** body assetId:id|null(null=제거),expectedImageRevision:int. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ClientAvatarResponse`:** 200 clientId,avatar:AssetRef|null,imageRevision,clientRevision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** ASSET에서 검증된 PNG/JPEG/WebP 0초과~2MB만 대상에 연결.
- **저장·rollback·이력:** T: 이미지 참조+imageRevision+고객 revision+의도 결과. 일반 고객 revision을 이미지 충돌 기준으로 혼용하지 않음. 바이트 업로드와 독립. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-CLIENT-08+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. generic Object/Attribute/Record는 기반 후보. 현행 고객+기본담당자/텍스트필드 업무 계약과 직접 호환하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.avatar.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
