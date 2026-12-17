# SERVICE API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Services application / 검증된 정적 카탈로그. 데이터 객체: [D07](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 전용 서비스 controller 없음. 제거된 과거 Product 테이블/공개 Bonsai API와 동일 계약 아님. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-SERVICE-01](#api-service-01) | 서비스·분류 조회 | `GET /api/workspaces/:workspaceId/services` | 신규 |
| [API-SERVICE-02](#api-service-02) | 서비스 상세 | `GET /api/workspaces/:workspaceId/services/:serviceId` | 신규 |
| [API-SERVICE-03](#api-service-03) | 서비스 생성 | `POST /api/workspaces/:workspaceId/services` | 신규 |
| [API-SERVICE-04](#api-service-04) | 서비스 수정 | `PUT /api/workspaces/:workspaceId/services/:serviceId` | 신규 |
| [API-SERVICE-05](#api-service-05) | 서비스 삭제 | `DELETE /api/workspaces/:workspaceId/services/:serviceId` | 신규 |
| [API-SERVICE-06](#api-service-06) | 카탈로그 서비스 독립 복사 | `POST /api/workspaces/:workspaceId/service-template-copies` | 신규 |

<a id="api-service-01"></a>
## API-SERVICE-01 — 서비스·분류 조회

- **연결 요구·관계:** [REQ-SVC-001](../../FUNCTIONAL_SPEC.md#fn-req-svc-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-001) · [REQ-PRO-002](../../FUNCTIONAL_SPEC.md#fn-req-pro-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-002) · [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003)
- **호출 화면·소비자:** User Web — `/app/services`, 초대 소속은 영역 접근 차단 / 제안 상세 항목/서비스 복사, Owner·미보관 Drafted / 청구 상세 편집, Owner·미입금 Drafted 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Services application / 검증된 정적 카탈로그. 서비스·분류 조회; D07 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/services` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ServiceListRequest`:** query q?:string,categoryId?:id,currency?:enum + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ServiceListResponse`:** 200 ServiceSummary[]:id,name,description,priceMinor,currency,unit,categoryId|null,revision;categories[]. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 서비스목록/문서선택이 같은 저장원본을 사용. 기존문서의 복사된 값은 불변.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 전용 서비스 controller 없음. 제거된 과거 Product 테이블/공개 Bonsai API와 동일 계약 아님. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [service-types.ts](<../../../../FE/user-web/src/features/services/model/service-types.ts>) · [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [create-invoice-store.ts](<../../../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>) · [금액/항목 검증](<../../../../FE/user-web/src/features/invoices/model/invoice-content.ts>). event key `onehand.service.list.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-service-02"></a>
## API-SERVICE-02 — 서비스 상세

- **연결 요구·관계:** [REQ-SVC-001](../../FUNCTIONAL_SPEC.md#fn-req-svc-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-001) · [REQ-SVC-002](../../FUNCTIONAL_SPEC.md#fn-req-svc-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-002)
- **호출 화면·소비자:** User Web — `/app/services`, 초대 소속은 영역 접근 차단 / 내 서비스 생성/편집/삭제, 쓰기는 Owner 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Services application / 검증된 정적 카탈로그. 서비스 상세; D07 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/services/:serviceId` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ServiceDetailRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ServiceDetailResponse`:** 200 ServiceDetail{id,name,description,priceMinor,currency,unit,categoryId:id|null,templateId:id|null,revision}; categoryId는 같은 공간 분류, templateId는 복사 출처이며 원본 생존을 필수화하지 않는다.
- **처리·데이터 연결:** 같은공간서비스조회, 없는ID 오류. 템플릿카탈로그는 정적읽기 별도.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 전용 서비스 controller 없음. 제거된 과거 Product 테이블/공개 Bonsai API와 동일 계약 아님. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [service-types.ts](<../../../../FE/user-web/src/features/services/model/service-types.ts>) · [service-values.ts](<../../../../FE/user-web/src/features/services/model/service-values.ts>) · [create-service-store.ts](<../../../../FE/user-web/src/features/services/data/create-service-store.ts>). event key `onehand.service.detail.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-service-03"></a>
## API-SERVICE-03 — 서비스 생성

- **연결 요구·관계:** [REQ-SVC-002](../../FUNCTIONAL_SPEC.md#fn-req-svc-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-002)
- **호출 화면·소비자:** User Web — 내 서비스 생성/편집/삭제, 쓰기는 Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Services application / 검증된 정적 카탈로그. 서비스 생성; D07 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/services` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ServiceCreateRequest`:** body name:string(1~200),description:string(≤10000),price:decimal(0~999999999.99),currency:USD/EUR/GBP,unit:fixed/hour/day/item,categoryId:id|null. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ServiceCreateResponse`:** 201 ServiceDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 필드/공간분류검증→단가저장.
- **저장·rollback·이력:** T: 서비스+의도. 공란가격은0으로 묵시변환 금지. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SERVICE-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 전용 서비스 controller 없음. 제거된 과거 Product 테이블/공개 Bonsai API와 동일 계약 아님. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [service-types.ts](<../../../../FE/user-web/src/features/services/model/service-types.ts>) · [service-values.ts](<../../../../FE/user-web/src/features/services/model/service-values.ts>) · [create-service-store.ts](<../../../../FE/user-web/src/features/services/data/create-service-store.ts>). event key `onehand.service.create.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-service-04"></a>
## API-SERVICE-04 — 서비스 수정

- **연결 요구·관계:** [REQ-SVC-002](../../FUNCTIONAL_SPEC.md#fn-req-svc-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-002)
- **호출 화면·소비자:** User Web — 내 서비스 생성/편집/삭제, 쓰기는 Owner 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Services application / 검증된 정적 카탈로그. 서비스 수정; D07 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/services/:serviceId` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ServiceEditRequest`:** body 생성필드 전부+expectedRevision:int. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ServiceEditResponse`:** 200 ServiceDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 같은규칙검증→단가변경. 제안/청구의 snapshot은 소급변경 안함.
- **저장·rollback·이력:** U: 서비스+revision; 이전문서값 rollback/변경 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SERVICE-04+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 전용 서비스 controller 없음. 제거된 과거 Product 테이블/공개 Bonsai API와 동일 계약 아님. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [service-types.ts](<../../../../FE/user-web/src/features/services/model/service-types.ts>) · [service-values.ts](<../../../../FE/user-web/src/features/services/model/service-values.ts>) · [create-service-store.ts](<../../../../FE/user-web/src/features/services/data/create-service-store.ts>). event key `onehand.service.edit.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-service-05"></a>
## API-SERVICE-05 — 서비스 삭제

- **연결 요구·관계:** [REQ-SVC-002](../../FUNCTIONAL_SPEC.md#fn-req-svc-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-002)
- **호출 화면·소비자:** User Web — 내 서비스 생성/편집/삭제, 쓰기는 Owner 행동 중 `DELETE`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Services application / 검증된 정적 카탈로그. 서비스 삭제; D07 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `DELETE /api/workspaces/:workspaceId/services/:serviceId` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ServiceDeleteRequest`:** query expectedRevision:int. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ServiceDeleteResponse`:** 204 body 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 소유서비스만 제거.
- **저장·rollback·이력:** T: 서비스+의도/tombstone. 독립문서 항목과 원본카탈로그는 보존. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SERVICE-05+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 전용 서비스 controller 없음. 제거된 과거 Product 테이블/공개 Bonsai API와 동일 계약 아님. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [service-types.ts](<../../../../FE/user-web/src/features/services/model/service-types.ts>) · [service-values.ts](<../../../../FE/user-web/src/features/services/model/service-values.ts>) · [create-service-store.ts](<../../../../FE/user-web/src/features/services/data/create-service-store.ts>). event key `onehand.service.delete.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-service-06"></a>
## API-SERVICE-06 — 카탈로그 서비스 독립 복사

- **연결 요구·관계:** [REQ-SVC-003](../../FUNCTIONAL_SPEC.md#fn-req-svc-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-003)
- **호출 화면·소비자:** User Web — 서비스의 템플릿 탐색/상세→내 서비스로 복사, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Services application / 검증된 정적 카탈로그. 카탈로그 서비스 독립 복사; D07 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/service-template-copies` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ServiceCopyRequest`:** body templateId:id. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ServiceCopyResponse`:** 201 ServiceDetail,categoryId. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 검증된 정적카탈로그→sourceCategoryId 공간분류 재사용/생성→독립서비스 생성.
- **저장·rollback·이력:** T: 신규분류(필요시)+서비스+의도. 실패시둘다 rollback. 원본은 불변. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SERVICE-06+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 404/409 미수록/없는원본, 같은키 다른선택409. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 전용 서비스 controller 없음. 제거된 과거 Product 테이블/공개 Bonsai API와 동일 계약 아님. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [service-types.ts](<../../../../FE/user-web/src/features/services/model/service-types.ts>) · [create-service-store.ts](<../../../../FE/user-web/src/features/services/data/create-service-store.ts>). event key `onehand.service.copy.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
