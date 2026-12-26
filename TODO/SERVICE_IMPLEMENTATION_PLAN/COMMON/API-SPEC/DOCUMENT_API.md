# DOCUMENT API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Proposals 또는 Contracts application; Clients/Projects/Company/Services/Scheduling 공개 port. 데이터 객체: [D08](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-DOCUMENT-01](#api-document-01) | 제안 목록·상세 | `GET /api/workspaces/:workspaceId/proposals` | 신규 |
| [API-DOCUMENT-02](#api-document-02) | 제안서 생성 | `POST /api/workspaces/:workspaceId/proposals` | 신규 |
| [API-DOCUMENT-03](#api-document-03) | 제안 패키지 항목 명령 | `POST /api/workspaces/:workspaceId/proposals/:proposalId/item-commands` | 신규 |
| [API-DOCUMENT-04](#api-document-04) | 제안 스타일·표지 저장 | `PUT /api/workspaces/:workspaceId/proposals/:proposalId/style` | 신규 |
| [API-DOCUMENT-05](#api-document-05) | 제안 전달 의도 접수 | `POST /api/workspaces/:workspaceId/proposals/:proposalId/deliveries` | 신규 |
| [API-DOCUMENT-06](#api-document-06) | 제안 만료·내부 수락·보관 | `POST /api/workspaces/:workspaceId/proposals/:proposalId/actions` | 신규 |
| [API-DOCUMENT-07](#api-document-07) | 제안 리마인더·규칙 조회 | `GET /api/workspaces/:workspaceId/proposals/:proposalId/automation` | 신규 |
| [API-DOCUMENT-08](#api-document-08) | 제안 리마인더 저장 | `PUT /api/workspaces/:workspaceId/proposals/:proposalId/reminder` | 신규 |
| [API-DOCUMENT-09](#api-document-09) | 제안 후속 규칙 독립 저장 | `POST /api/workspaces/:workspaceId/proposals/:proposalId/automation-rules` | 신규 |
| [API-DOCUMENT-10](#api-document-10) | 계약 목록·상세 | `GET /api/workspaces/:workspaceId/contracts` | 신규 |
| [API-DOCUMENT-11](#api-document-11) | 계약 기본·지급 조건 확정 | `POST /api/workspaces/:workspaceId/contracts` | 신규 |
| [API-DOCUMENT-12](#api-document-12) | 계약 유형 전환 | `POST /api/workspaces/:workspaceId/contracts/:contractId/conversion` | 신규 |
| [API-DOCUMENT-13](#api-document-13) | 작성자 본인 서명 기록 | `POST /api/workspaces/:workspaceId/contracts/:contractId/author-signature` | 신규 |

<a id="api-document-01"></a>
## API-DOCUMENT-01 — 제안 목록·상세

- **연결 요구·관계:** [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001) · [REQ-PRO-003](../../FUNCTIONAL_SPEC.md#fn-req-pro-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-003) · [REQ-PRO-005](../../FUNCTIONAL_SPEC.md#fn-req-pro-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-005) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-PRO-004](../../FUNCTIONAL_SPEC.md#fn-req-pro-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-004) · [REQ-PRO-002](../../FUNCTIONAL_SPEC.md#fn-req-pro-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-002)
- **호출 화면·소비자:** User Web — `/app/proposals`, 프로젝트 문맥의 생성, Owner / 제안 항목 구성·서비스 선택 중 현재 제안 판본 확인과 실패 재조회 / 제안 스타일/표지/미리보기, Owner·미보관 Drafted의 변경 / 제안의 만료·수락·보관 메뉴, Owner / 프로젝트 개요의 연결 문서 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Proposals application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/proposals` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentProposalsRequest`:** query proposalId?:id,projectId?:id,clientId?:id,q?:string,status?:enum + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentProposalsResponse`:** 200 ProposalSummary[] 또는 ProposalDetail:id,title,templateId,clientId,projectId,currency,status,sections[],packages[],style(표지 AssetRef|null, 전달 창 미리보기 포함),sender/recipient snapshot,deliveries[],acceptance:null 가능,archivedAt/expirationDate:null 가능,brandSnapshot(생성 시 고정한 [로고 참조](ASSET_API.md#consumers) 또는 로고 없음),revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정. PRO-001의 생성 권한을 확인한 선조회에만 [회사·발신자 비교 근거](../DB-SCHEMA/COMPANY.md#snapshot)를 함께 제공한다. 현재 목록·기존 문서에 새 발신 정보를 섞지 않는다. 프로젝트 개요의 제안 카드는 허용된 해당 P의 id·title·status·createdAt·archivedAt(미보관 null)을 포함한다. 일반 목록의 프로젝트 필터에는 문서가 없는 허용 P도 포함해 내부 ProjectScope로 얻은 projectOptions:{id,name}[]를 목록과 구분해 제공한다. 생성 권한과 분리한다. PRO-002의 패키지 식별·금액·단위·출처와 제안 판본은 현재 문서에서 얻는다. 원본 삭제 후에도 읽을 수 있어야 한다.
- **처리·데이터 연결:** Proposals query로 현행read범위자료. 미리보기는 동일상세렌더, 공개고객수락 API 없음. 선저장 전에 생성 주체와 공간, 회사 두 판본·현재 로고 및 발신자 원본을 같은 시점으로 묶어 비교할 수 있는 불투명 값을 제공하는 후보다. 편집 자격이나 파일 접근권이 아니며 발신 이메일 원문을 노출하지 않는다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [proposal-style](<../../../../FE/user-web/src/features/proposals/model/proposal-style.ts>) · [proposal-delivery](<../../../../FE/user-web/src/features/proposals/model/proposal-delivery.ts>) · [proposal-actions](<../../../../FE/user-web/src/features/proposals/components/proposal-actions.tsx>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>). event key `onehand.document.proposals.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-02"></a>
## API-DOCUMENT-02 — 제안서 생성

- **연결 요구·관계:** [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001)
- **호출 화면·소비자:** User Web — `/app/proposals`, 프로젝트 문맥의 생성, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Proposals application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/proposals` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentProposalcreateRequest`:** body templateId:id,clientId:id,projectId:id. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용. PRO-001의 선조회에서 받은 비교값도 인계한다. 전송 형식·시도 결합과 실패 재시도는 5-14에서 구체화한다.
- **응답 DTO 후보 `DocumentProposalcreateResponse`:** 201 ProposalDetail(Drafted). 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 제안은 [회사 원본 관찰과 확정](../DB-SCHEMA/COMPANY.md#snapshot)에 따라 발신 회사명·브랜드를 선저장 전에 함께 읽는다. 고객/프로젝트 독립 선저장 후 본 생성에서 현재 권한·관계·템플릿과 비교값의 회사·로고·발신자 원본을 재확인한다. [개인 표시 경계](../DB-SCHEMA/USER_SETTINGS.md#display)에 따라 회사명 대체에 사용한 계정 이름도 해당 원본으로 대조한다. 충돌로 제안을 중단해도 선저장은 유지한다. 확인된 기존 생성 결과는 현재 결과 접근을 검사해 먼저 복구한다. 프로젝트 선저장은 PROJECT-03의 제안 경로로 수행한다. 새 P를 확정하면 NAV-01로 최신 공간·소속 판본을 얻되 선저장 전 회사·발신자 관찰을 임의로 새 값으로 대체하지 않는다. 최초 제안 입력과 확정된 하위 ID의 결합을 5-14에서 재확인한다.
- **저장·rollback·이력:** T: 제안초기내용/브랜드 snapshot+의도. 앞서CLIENT/PROJECT로 만든자료는독립, 제안실패/취소로삭제안함. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-02+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>). event key `onehand.document.proposalCreate.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-03"></a>
## API-DOCUMENT-03 — 제안 패키지 항목 명령

- **연결 요구·관계:** [REQ-PRO-002](../../FUNCTIONAL_SPEC.md#fn-req-pro-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-002)
- **호출 화면·소비자:** User Web — 제안 상세 항목/서비스 복사, Owner·미보관 Drafted 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Proposals application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/proposals/:proposalId/item-commands` · O+미보관 Drafted. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentProposalitemsRequest`:** body expectedRevision:int,action:update/copy-service,itemId?:id(update 필수),item?:{title:string(1~200),description:string(≤10000),price:decimal≥0}(update 필수),serviceId?:id,serviceRevision?:int(copy-service 둘 다 필수, update 전용 값과 혼합 금지). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentProposalitemsResponse`:** 200 ProposalDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** update는 기존 package/item ID의 제목·설명·가격만 저장. copy-service는 같은 공간/통화와 serviceRevision을 확인해 새 package를 독립 복사. 자유 항목 생성·삭제·중첩 package 구조는 현재 근거가 없어 후보에서 제외. [5-13 인계](SERVICE_API.md#service-documents). copy-service는 01 proposal의 ID·판본을 받아 문서 T에서 활성 원본과 같은 USD를 공개 port로 다시 확인한다. 같은 원본도 새 의도마다 독립 패키지다. 결과 재생은 원본 재복사보다 먼저 판단한다. 현재 N+O와 프로젝트·고객 관계를 검사한다. [복사 시점·금액 경계](SERVICE_API.md#service-documents)에 따라 새 packageId·문서 판본·정확한 합계와 원 추가 결과를 구분한다. 5-14에서 큰 합의 정수 문자열 표시와 원 결과 복구를 확인한다.
- **저장·rollback·이력:** T: 해당항목/합계/revision+의도. 서비스원본불변. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 Sent/Accepted/archived/revision,400 통화/항목오류. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 saveItem/addService와 대조해 불필요한 create/delete 명령을 제거했다. 원본 서비스 버전 검증을 명시했으며 복사 후 원본 수정과 독립이다. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>). event key `onehand.document.proposalItems.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-04"></a>
## API-DOCUMENT-04 — 제안 스타일·표지 저장

- **연결 요구·관계:** [REQ-PRO-003](../../FUNCTIONAL_SPEC.md#fn-req-pro-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-003)
- **호출 화면·소비자:** User Web — 제안 스타일/표지/미리보기, Owner·미보관 Drafted의 변경 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Proposals application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/proposals/:proposalId/style` · O+미보관 Drafted. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentProposalstyleRequest`:** body expectedRevision:int,theme:Classic/Cover/Splash,title/headerText/bodyText/background/border:{hex:string(6자리),alpha:number0~100},borderWidth:int0~10,coverAssetId:id|null,hideCover:boolean,customTitle:boolean,customHeader:boolean. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentProposalstyleResponse`:** 200 ProposalDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** HEX6자리대문자정리, cover이미지2MB 검증→문서스타일 저장. 테마변경에 사용자색/표지 유지.
- **저장·rollback·이력:** T: 스타일/표지참조+revision. 회사브랜드와 기존다른문서는불변. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-04+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [proposal-style](<../../../../FE/user-web/src/features/proposals/model/proposal-style.ts>). event key `onehand.document.proposalStyle.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-05"></a>
## API-DOCUMENT-05 — 제안 전달 의도 접수

- **연결 요구·관계:** [REQ-PRO-004](../../FUNCTIONAL_SPEC.md#fn-req-pro-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-004)
- **호출 화면·소비자:** User Web — 제안 발송 창, Owner·Accepted/보관 아님 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Proposals application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/proposals/:proposalId/deliveries` · O+Accepted/보관 아님. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentProposalsendRequest`:** body expectedRevision:int,subject:string(1~300),message:string(1~10000),expiration:{kind:none/date/relative,date?:date,days?:7/14/30/60/90}; 수신자는서버저장주소. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentProposalsendResponse`:** 202 Delivery{id,status:pending,resultUrl}; 실제확정시문서/전달결과 GET. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 저장수신자·유효기간검증→문서/메시지시점값으로전달접수. 공급자접수/전달결과분리.
- **저장·rollback·이력:** E: 전달의도+snapshot T→메일port/outbox→결과/문서상태 T. 동일키재발송안함. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-05+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 문서변경/만료,400 본문,502/503 공급자. 결과불명시기존delivery조회. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재목은즉시Sent. 실연동에서는pending을Sent성공으로속이지않는 adapter변경필요. 실제메일결과 확인은후속. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [proposal-delivery](<../../../../FE/user-web/src/features/proposals/model/proposal-delivery.ts>). event key `onehand.document.proposalSend.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-06"></a>
## API-DOCUMENT-06 — 제안 만료·내부 수락·보관

- **연결 요구·관계:** [REQ-PRO-005](../../FUNCTIONAL_SPEC.md#fn-req-pro-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-005)
- **호출 화면·소비자:** User Web — 제안의 만료·수락·보관 메뉴, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Proposals application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/proposals/:proposalId/actions` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentProposalactionsRequest`:** body expectedRevision:int,action:set-expiration/accept/archive,expirationDate?:date|null,packageIds?:id[] (accept시1개이상). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentProposalactionsResponse`:** 200 ProposalDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 만료일설정은과거허용; 내부수락은Sent·유효패키지·미보관확인(만료일자체로차단안함). 보관은archivedAt별도.
- **저장·rollback·이력:** T: 문서+수락행위자/선택/시각 또는보관+revision+의도. 고객동의/계약생성안함. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-06+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [proposal-delivery](<../../../../FE/user-web/src/features/proposals/model/proposal-delivery.ts>) · [proposal-actions](<../../../../FE/user-web/src/features/proposals/components/proposal-actions.tsx>). event key `onehand.document.proposalActions.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-07"></a>
## API-DOCUMENT-07 — 제안 리마인더·규칙 조회

- **연결 요구·관계:** [REQ-PRO-006](../../FUNCTIONAL_SPEC.md#fn-req-pro-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-006)
- **호출 화면·소비자:** User Web — 제안 리마인더/자동화 설정, Owner·미보관 제안. Accepted도 설정 가능하며 본문/스타일의 수락 후 변경 제한과 다름 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Proposals application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/proposals/:proposalId/automation` · N+해당 제안 조회 범위. Owner·미보관은 변경 조건이며 조회 권한과 구분한다. 보관 제안의 저장 설정은 읽기 전용으로 반환한다.
- **요청 DTO 후보 `DocumentAutomationRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentAutomationResponse`:** 200 reminder:boolean,settingsRevision:int,rules:{id,event:proposal-accepted,action:schedule-event,eventTypeId,subject,message,createdAt:UTC,state:configured-local-only}[],readOnly:boolean; 예약 유형의 표시명/경로/available은 Scheduling 조회 projection으로 연결한다. 규칙 자체 revision은 현행에 없다.
- **처리·데이터 연결:** 규칙과리마인더의별도저장결과조회; Accepted도현재설정허용.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [proposal-automation.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-automation.ts>) · [proposal-automation-settings](<../../../../FE/user-web/src/features/proposals/components/proposal-automation-settings.tsx>) · [use-proposal-automation](<../../../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts>). event key `onehand.document.automation.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-08"></a>
## API-DOCUMENT-08 — 제안 리마인더 저장

- **연결 요구·관계:** [REQ-PRO-006](../../FUNCTIONAL_SPEC.md#fn-req-pro-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-006)
- **호출 화면·소비자:** User Web — 제안 리마인더/자동화 설정, Owner·미보관 제안. Accepted도 설정 가능하며 본문/스타일의 수락 후 변경 제한과 다름 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Proposals application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/proposals/:proposalId/reminder` · O+미보관. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentReminderRequest`:** body expectedRevision:int,enabled:boolean. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentReminderResponse`:** 200 reminder,settingsRevision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 상위저장리마인더만변경; 기존rules유지.
- **저장·rollback·이력:** U: 리마인더+설정revision. 실제발송/outbox없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-08+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [proposal-automation.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-automation.ts>) · [proposal-automation-settings](<../../../../FE/user-web/src/features/proposals/components/proposal-automation-settings.tsx>) · [use-proposal-automation](<../../../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts>). event key `onehand.document.reminder.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-09"></a>
## API-DOCUMENT-09 — 제안 후속 규칙 독립 저장

- **연결 요구·관계:** [REQ-PRO-006](../../FUNCTIONAL_SPEC.md#fn-req-pro-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-006)
- **호출 화면·소비자:** User Web — 제안 리마인더/자동화 설정, Owner·미보관 제안. Accepted도 설정 가능하며 본문/스타일의 수락 후 변경 제한과 다름 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Proposals application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/proposals/:proposalId/automation-rules` · O+미보관. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentRulecreateRequest`:** body event:proposal-accepted,action:schedule-event,eventTypeId:id,subject:string,message:string(각 trim1~175 codepoints). 새 규칙 추가는 부모 settingsRevision 조건 없이 현재 settings에 append하며 기존 규칙/리마인더를 덮어쓰지 않는다.
- **응답 DTO 후보 `DocumentRulecreateResponse`:** 201 rule{id,event,action,eventTypeId,subject,message,createdAt:UTC,state:configured-local-only},settingsRevision:int
- **처리·데이터 연결:** 예약 유형 query port로 같은 공간의 유효 ID 확인→현재 설정에 독립 규칙 append→설정 revision 증가. 상위 미저장 리마인더는 포함하지 않는다. 상위 reminder 저장만 expectedRevision을 검사한다.
- **저장·rollback·이력:** T: 규칙+설정revision+의도. 완료후조회실패도규칙보존. 실제예약/메일worker없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-09+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 제목/메시지/유형,403 권한,404 대상,409 같은 의도 다른 입력/보관 상태. 규칙 확정 후 조회 실패는 GET만 재시도; 새 규칙에 존재하지 않는 expectedRevision 검사를 추가하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [proposal-automation.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-automation.ts>) · [proposal-automation-settings](<../../../../FE/user-web/src/features/proposals/components/proposal-automation-settings.tsx>) · [use-proposal-automation](<../../../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts>). event key `onehand.document.ruleCreate.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-10"></a>
## API-DOCUMENT-10 — 계약 목록·상세

- **연결 요구·관계:** [REQ-CON-001](../../FUNCTIONAL_SPEC.md#fn-req-con-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-001) · [REQ-CON-003](../../FUNCTIONAL_SPEC.md#fn-req-con-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006)
- **호출 화면·소비자:** User Web — `/app/contracts` 및 프로젝트 문맥 생성, Owner / 계약 목록/상세·가이드는 계약 읽기 범위. 계약 유형 변경은 Owner·Drafted이며, 개인 가이드 진행과 구분 / 프로젝트 개요의 연결 문서 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Contracts application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/contracts` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentContractsRequest`:** query contractId?:id,projectId?:id,clientId?:id + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentContractsResponse`:** 200 ContractSummary[] 또는 ContractDetail:id,title,client/project 식별(basics),basics/payment/body,authorId/name/email,brandSnapshot(생성 시 고정 로고 AssetRef|null),signature:null 가능,status,type,createdAt,revision; sentAt/customerSignature는 현행 미제공 null. basics의 SOW는 [첨부 참조](ASSET_API.md#consumers) 또는 null로 반환하고 이름만 표시한다. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정. 계약 생성 선택이 허용된 조회에만 회사명 기본값과 별도 작성자 이름을 구분해 투영한다. 계약의 당시 당사자와 구분한다. 프로젝트 개요의 계약 요약은 해당 P의 id·title·status·createdAt을 포함한다. 일반 목록의 projectOptions:{id,name}[]는 제안과 같은 권한 분리 원칙으로 허용 P 전체를 내부 조회한다. 당사자·본문을 후보에 넣지 않는다.
- **처리·데이터 연결:** 저장계약과당시본문읽기. 개인가이드진행은workspace+user+contract 브라우저상태, API저장없음. 회사명 선택은 Company.DocumentDefaults의 제한 조회를 쓰며 개인 설정·전체 회사 편집 권한은 요구하지 않는다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [contract-types.ts](<../../../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [기본 조건/첨부](<../../../../FE/user-web/src/features/contracts/model/contract-basics.ts>) · [create-contract-store.ts](<../../../../FE/user-web/src/features/contracts/data/create-contract-store.ts>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>). event key `onehand.document.contracts.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-11"></a>
## API-DOCUMENT-11 — 계약 기본·지급 조건 확정

- **연결 요구·관계:** [REQ-CON-001](../../FUNCTIONAL_SPEC.md#fn-req-con-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-001) · [REQ-CON-002](../../FUNCTIONAL_SPEC.md#fn-req-con-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-002)
- **호출 화면·소비자:** User Web — `/app/contracts` 및 프로젝트 문맥 생성, Owner / 계약 생성의 지급 조건 단계, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Contracts application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/contracts` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentContractcreateRequest`:** body templateId:id(지원 Design),clientId:id,projectId:id,basics:{country:US,region:CA,throughCompany:boolean,companyName:string,businessType:string,representative:string,title:string,clientKind:company/individual,clientName:string,scopeText:string1~4000,sowAssetId:id|null},payment:{method:hourly,currency:USD,invoiceWhen:end,rate:decimal>0,deposit:decimal≥0,days:int0~365,lateFee:decimal0~100,start:date,end:date,autoSend:boolean}. 회사/개인 분기에 맞는 당사자명 trim1~200, 회사 businessType4종, 적용되는 title≤200; 금액상한999999999.99·소수2자리, 날짜1900~9998·start≤end.
- **응답 DTO 후보 `DocumentContractcreateResponse`:** 201 ContractDetail(Drafted/Standardized). 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 고객/프로젝트·지원 양식·전체 조건 검증→회사/작성자 port snapshot→계약/본문 확정. 개인이면 companyName/businessType/title은 저장 시 공란, sole proprietorship이면 title 공란으로 현재 정규화 보존. 화면 분기 중 초안 보존과 최종 저장 정규화를 구분하며 비활성 값을 일괄 필수화하지 않는다. [회사 원본 관찰과 확정](../DB-SCHEMA/COMPANY.md#snapshot)에 따라 사용자 당사자 입력은 유지하고 생성 시점의 브랜드·로고를 별도로 고정한다.
- **저장·rollback·이력:** T: 계약+조건/첨부참조/snapshot+의도. 실제자동청구/법적동의외부처리없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-11+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [contract-types.ts](<../../../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [기본 조건/첨부](<../../../../FE/user-web/src/features/contracts/model/contract-basics.ts>) · [contract-payment.ts](<../../../../FE/user-web/src/features/contracts/model/contract-payment.ts>). event key `onehand.document.contractCreate.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-12"></a>
## API-DOCUMENT-12 — 계약 유형 전환

- **연결 요구·관계:** [REQ-CON-003](../../FUNCTIONAL_SPEC.md#fn-req-con-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-003)
- **호출 화면·소비자:** User Web — 계약 목록/상세·가이드는 계약 읽기 범위. 계약 유형 변경은 Owner·Drafted이며, 개인 가이드 진행과 구분 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Contracts application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/contracts/:contractId/conversion` · O+Drafted. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentContractconvertRequest`:** body expectedRevision:int,type:FullyEditable. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentContractconvertResponse`:** 200 ContractDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 같은계약유형만전환, 본문편집기/고객서명기능추가없음.
- **저장·rollback·이력:** U: 계약유형+revision. 사용자별가이드와별도. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-12+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [contract-types.ts](<../../../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [create-contract-store.ts](<../../../../FE/user-web/src/features/contracts/data/create-contract-store.ts>). event key `onehand.document.contractConvert.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-13"></a>
## API-DOCUMENT-13 — 작성자 본인 서명 기록

- **연결 요구·관계:** [REQ-CON-004](../../FUNCTIONAL_SPEC.md#fn-req-con-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-004)
- **호출 화면·소비자:** User Web — 계약 작성자 본인의 서명 창, Owner Drafted 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Contracts application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/contracts/:contractId/author-signature` · O+Drafted+본인작성자. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentContractsignRequest`:** body expectedRevision:int,name:string(trim1~200). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentContractsignResponse`:** 200 ContractDetail(Finalized),authorSignature. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 본인작성관계확인→서명명/서버행위자/시각+Finalized.
- **저장·rollback·이력:** T: 작성자서명+문서상태/revision+의도. 고객서명/외부전자서명공급자/outbox없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-13+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 이미확정/다른이름/revision,403 타작성자. 같은의도동일결과. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [contract-types.ts](<../../../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [create-contract-store.ts](<../../../../FE/user-web/src/features/contracts/data/create-contract-store.ts>). event key `onehand.document.contractSign.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
