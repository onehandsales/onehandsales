# 파일의 수신·보관·업무 참조

2026-12-23 KST · [5-5](../../DETAILED_DESIGN_PLAN.md#unit-5-5) · **draft** · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-5-review-20261223) · D16 중 파일만 상세화한다. [HTTP·형식·용도표](../API-SPEC/ASSET_API.md#purposes)와 [DB01~08](COMMON.md)을 함께 적용한다. 아래 이름·제약·처리 순서는 설계 제안이다. DB나 외부 저장소에서 실행한 결과는 없다.

<a id="boundary"></a>
## 1. 누가 무엇을 보관하는가

| 범위 | 원본과 수량 | 결정 근거 |
| --- | --- | --- |
| Assets의 `AssetObject` 신설 | 수신 의도 1건에 행 1개, 저장 위치 1개, 검증된 불변 바이트 0..1개. 파일 ID는 서버 발급 | 한 파일씩 수신한다. 예약·실제 쓰기·대사·정리의 처리권까지 같은 행에서 관리한다. 같은 내용도 새 업로드면 새 ID다. digest로 사용자 간 중복을 탐지하거나 합치지 않는다 |
| Assets의 `AssetLink` 신설 | 바이트 1개에 현재·복사·보존 참조 0..N개. 각 참조는 소유 업무의 특정 슬롯 1개에 귀속 | 서로 다른 권한, 교체 시점과 보존 수명을 구분한다. 임시 수신에는 참조가 없다. 파일별 공개 여부 플래그, 직접 다운로드 주소, 별도 파일 목록, 화면별 업로드 테이블이 필요 없다 |
| 업무 모듈 | 부모·하위 ID, 첨부 순서·표시, 현재 revision, 공개 여부, 삭제/복원과 snapshot의 원본. 참조 ID를 보유 | 임시 키·일회성 proof·공개 slug·제목은 FK가 아니다. [소비표](../API-SPEC/ASSET_API.md#consumers)에서 어떤 결과를 고정할지 정한다. 5-22의 제출 문맥/영수증은 Forms가 소유한다 |
| 외부 비공개 저장소 | Assets infrastructure만 쓰는 위치, 검증한 동일 바이트와 저장 증거 | 기존 오류 신고의 screenshot 전용 경로와 분리한다. [현행 조사](../../EXISTING_BACKEND.md#assets-5-5). 실제 공급자·격리·검사·보존 조건은 [미결](../../OPEN_QUESTIONS.md#assets-5-5)이다 |

**호출 방향**. 단일 NestJS 안에서 업로드/읽기 application → 인증 및 공간 공개 port → 해당 업무의 `FileAccessQuery` 구현(주체, 목적, 부모·하위 키, 판본, 필요 시 동일 TransactionContext → 허용된 범위·현재 슬롯·사용 가능 상태 또는 거절) → Assets 저장소와 `PrivateObjectStore` port다. 제출 자격은 Forms가 검증한다. 원 접수 의도의 잠금 키와 현재 세대의 내부 제출 문맥 ID·허용 범위·마감을 전달하고 파일 행에 자격 원문을 넘기지 않는다. 저장소 port는 조건부 최초 쓰기, 작업 결과·버전·길이·무결성 확인, 제한 크기 읽기, 해당 버전만 제거를 구분한다. 미접수 확정과 확인 불가를 다른 결과로 반환한다.

업무 확정은 **업무 application → Assets 공개 `AssetBinding` port**로만 들어온다. 잠긴 부모와 인가된 주체, 같은 범위, 현재/새 슬롯, 기존 참조 또는 수신 ID, 복사 원본, 동일 context를 받아 검증·연결/해제한 새 참조 대응 또는 실패를 반환한다. 이 port는 상위 업무를 재호출하지 않는다. 파일 접근 조회 구현은 각 업무의 읽기 하위 모듈에 두고 Assets 명령 모듈을 import하지 않는다. 수신·조회 조립 모듈과 업무 명령 모듈이 공통 하위 모듈에 의존하도록 구성한다. 조립·호출 양쪽에서 순환과 타 모듈 Prisma repository 공유를 검사한다. 인프라만 Prisma/공급자/실제 stream을 해석한다. DTO·multipart·헤더는 presentation, 규칙은 domain, 권한·transaction은 application의 책임이다. 5-16 전환과 본인 서명에서 AssetBinding은 기존 결합을 검증만 한다. 잠근 계약의 W·ID·hasSow·hasLogo, 요청자와 동일 context로 5-5 순서에 따라 객체·링크를 공유 잠근다. ACTIVE 집합과 LINKED 객체의 귀속·불변 버전·슬롯·개수가 모두 맞아야 성공이다. 새 링크·바이트·자격을 반환하지 않는다. 없는 슬롯은 계약 부모 잠금과 생성 외 신규 연결 금지로 보호한다. 일반 조회의 AssetReferenceQuery와 구분한다.

**업무 화면의 역조회**. 업무 query가 허용한 소유자·슬롯·표시 범위와 읽기 context를 Assets 하위의 공개 `AssetReferenceQuery`에 넘긴다. 이 port는 동일 scope 및 소유/슬롯의 ACTIVE와 LINKED를 일괄 대조해 참조 대응과 허용 메타데이터만 반환한다. 업무가 순서와 노출 필드를 정한다. 미등록·비표시·인가 거절·필수 참조 손상을 구분한다. 이 port와 AssetBinding은 FileAccessQuery를 부르지 않는다. 반대로 02의 FileAccessQuery는 **원본 업무 데이터만** 읽고 첨부 투영을 다시 호출하지 않는다. 기존 화면용 전체 조회를 재사용해 순환시키지 않는다.

<a id="object"></a>
## 2. 물리 사전

모델명·필드명과 PostgreSQL 물리명이 같다. 아래 표의 마지막 칸은 해당 이름 순서의 한글 COMMENT 문구다. `?`만 nullable(기본 NULL), 따로 쓰지 않은 필수값은 기본값 없이 지정 주체가 넣는다. `ID`는 Prisma String @db.Uuid / uuid, `문`은 String @db.Text / text, `수`는 Int / integer, `시`는 DateTime @db.Timestamptz(3) / timestamptz(3), `지문`은 Bytes @db.ByteA / bytea, CHECK 32바이트다. enum은 표기한 동명 Prisma/PostgreSQL enum 후보다. 사건은 서버 UTC instant, ISO UTC 반환이다. 표시 시간대는 만료 계산에 쓰지 않는다. 서버가 UTC 사건과 상한을 같은 밀리초 정밀도로 기록하고 잠금 뒤 실제 시각으로 배타 마감을 판정한다. 현지 날짜·시각 입력, 금액·환산·반올림은 없다.

### AssetObject

테이블 설명은 ‘업무에 연결하기 전 검증한 한 파일의 수신 의도와 비공개 바이트의 저장·정리 결과를 추적한다’다.

| 컬럼 | 타입·기본값 | 한글 설명과 결정 주체 |
| --- | --- | --- |
| id | ID PK, gen_random_uuid() | 서버가 발급한 파일 ID. 바이트 교체 시 새 ID를 쓴다 |
| scopeKind, scopeId | AssetScope, ID | 소유 경계 종류와 그 내부 ID. PERSONAL은 본인 User.id, WORKSPACE는 Workspace.id. 공개 폼 제출도 게시 공간에 보관 |
| workspaceId, uploaderId, membershipId, submissionId | ID? 각각 | 검증된 공간, 업로더 계정, 당시 소속 행, Forms가 검증한 현재 세대의 제한 제출 문맥. 없는 주체는 아래 조합대로 비운다 |
| purpose | AssetPurpose | 수신 시 고정한 허용 용도. [용도표](../API-SPEC/ASSET_API.md#purposes)의 영문 16개 값과 각 한글 용도가 enum 사전이다 |
| targetId, draftId, childId, clientChildKey | ID? 각각 | 확인한 기존 부모, 새 부모/항목의 편집 식별자, 기존 하위 행, 신규 질문의 클라이언트 키. 해당 없는 분기는 NULL. 영속 ID와 편집 키의 종류를 보존 |
| projectId, publishedVersion, shareId | ID?, 수?, ID? | 입력 또는 부모 원본에서 수신 때 검증한 프로젝트, 공개 제출이 읽은 양수 게시 판본, 지정한 공유 행. 프로젝트 없는 비용·일반 링크 등에는 해당 값이 없다 |
| reserveUntil | 시 | 최초 예약 시 서버가 정한 새 쓰기 착수의 배타적 마감. 예약만 남은 행도 찾을 수 있어야 한다. 만료가 진행 중인 외부 호출의 종료 증거는 아니다 |
| stageNotAfter | 시 | 예약 때 정하는 최초 연결의 절대 상한. 대사 지연으로 보관 허용 시간이 새로 시작하지 않도록 한다 |
| intentHash, inputHash, keyVersion | 지문, 지문?, 수 | application이 만든 범위별 파일 명령 키 지문, 같은 입력 판별 지문, 양수 키 판본. 원 키·제출 자격은 저장하지 않는다 |
| displayName | 문? | 안전한 사용자 표시명이 필요한 슬롯에서만 보호해 저장한다. 미사용·파기 후 NULL. 업무의 200자 제한은 원 입력 단계에서 적용 |
| mediaType, sizeBytes, contentDigest | 문, 수, 지문? | 서버 판독 MIME, 실제 바이트 수, 전체 바이트 SHA-256. digest는 쓰기 전부터 필수이며 정리 완료 후 삭제 가능 |
| storeId, objectKey, storageVersion | 문, 문, 문? | 설정으로 해석하는 저장소 구획, 임의 비공개 불변 키, 공급자가 확인한 정확한 버전 또는 동등한 불변 객체 증거. 미확인 중 버전은 NULL. 경로에 사용자 입력을 쓰지 않는다 |
| writeDisposition | AssetWriteDisposition 기본 NOT_STARTED | 저장 전·진행 불명·최종 부재·실물 확인의 구별. 정리 처리권을 넘긴 뒤에도 제거 대상 판단을 보존 |
| state, revision | AssetState 기본 RESERVED, 수 기본 0 | 실제 저장·사용·정리 단계, 처리권을 포함한 변경 판본. 모든 전이와 처리권 획득·재획득 때 증가 |
| leaseUntil, nextCheckAt | 시? 각각 | 외부 작업 또는 대사 처리권의 배타 기한과 다음 확인 가능 시각. 실행·대사 대상이 없거나 자동 재시도 중단 시 해당 값은 NULL |
| createdAt, updatedAt | 시 각각 기본 now() | 수신 예약과 마지막 변경 시각. 이후 변경 시 application이 같은 T에서 updatedAt 갱신 |
| verifiedAt, expiresAt | 시? 각각 | 저장 증거와 검증 결과를 확정한 시각, 최초 연결의 배타적 마감. 성공 전 둘 다 NULL. 연결 뒤에도 원래 기한은 이력으로 유지 |
| unreferencedAt, purgeAfter | 시? 각각 | 마지막 보존 참조가 끝난 시각, 정리를 허용할 최초 시각. 보존 중·정책 미결은 정리 시각 NULL. 미사용 만료도 정리 가능 시점을 따로 계산 |
| deletedAt, replayUntil | 시? 각각 | 제거 또는 최종 부재를 검증한 시각, 같은 성공 결과를 재조회할 수 있는 마감. 삭제 전·수신 성공 전 각각 NULL |

**제약과 조회**

- `scopeKind, scopeId`는 다형 FK로 처리하지 않는다. PERSONAL은 uploaderId 필수, scopeId=uploaderId, workspaceId·membershipId·submissionId 모두 NULL이고 개인 사진만 가능하다. WORKSPACE는 workspaceId 필수, scopeId=workspaceId. 내부는 계정·소속 필수, 제출 ID 없음. 공개 제출은 submissionId 필수, 계정·소속 없음. 목적과 조합을 양방향 CHECK한다. SQL NULL 비교가 통과하지 않게 각 분기에 IS [NOT] NULL을 명시한다.
- uploaderId → User.id, workspaceId → Workspace.id, (membershipId,workspaceId) → [WorkspaceMember](WORKSPACE_TEAM.md#dictionary)(id,workspaceId)의 복합 UNIQUE. NULL 조합은 위 CHECK로 먼저 제한한다. 수신·최초 연결·임시 접근 때 소속과 업로더의 일치·JOINED와 접근 판본을 검사한다. 연결 후 읽기·복사의 권한 주체는 **현재 요청자**다. 보존된 업로더의 탈퇴나 옛 소속 회수로 타인의 유효한 업무 참조가 무효화되지 않는다. 모든 명시 FK는 ON UPDATE/DELETE RESTRICT 후보로 두고 회수·탈퇴 요청 때 실제 행을 제거하지 않는다. User/Workspace 물리 삭제와 충돌하는 기존 CASCADE는 [이행 조건](#transition) 전 실행 금지다.
- targetId 등은 [요청 분기](../API-SPEC/ASSET_API.md#stage-fields)별 필수·금지 조합 CHECK다. FORM_ANSWER에만 publishedVersion>0과 childId가 필수이고 shareId 선택이다. FORM_DOWNLOAD는 기존/신규 질문 중 하나만 받는다. projectId는 계약에는 필수, 비용에는 신규 파일 수신 시 최종 선택에 따라 기록한다. 기존 비용은 현재 부모의 접근 범위와 바뀔 목적지를 별도로 검사한다. 다른 기존 업무에서 부모가 소유한 프로젝트는 서버가 원본에서 고정하며, 없는 경우 NULL이다. 최초 연결 때 일치와 권한을 다시 검사한다. 연결 후 프로젝트 이동은 해당 업무가 원본/목적지 모두의 권한을 확인하고, 다음 열람은 최신 부모 기준이다. 여러 대상 종류와 미작성 부모에 가상의 FK를 만들지 않는다. 업무 port가 실제 부모·프로젝트·제출 의도·공유·질문의 소속과 판본을 잠금 아래 확인한다. 소유 단위가 생성되는 순서와 실제 복합 키를 재대조하기 전 해당 연결은 열지 않는다.
- 요청의 `targetId/draftId/childId/clientChildKey` 조합은 [01 용도표](../API-SPEC/ASSET_API.md#purposes)의 값만 허용한다. 특히 TEMPLATE_IMAGE는 targetId와 (childId 또는 draftId), CONTRACT_SOW는 targetId와 draftId를 **함께** 저장한다. FORM_ANSWER는 기존 폼·게시 질문·판본 및 submissionId가 필수다. submissionId는 [Forms의 G.id](FORM.md#public-data)다. 접수 전이므로 응답 FK가 아니다. Forms port로 현재 U/G를 대조한다. 이름은 수신 시 개인 사진·제안 표지에만 NULL, 나머지는 비어 있지 않아야 하며 DELETED에서 모두 파기한다. DB 문자 수로 UTF-16 입력 길이를 대체하지 않는다.
- CHECK 크기 1..5,242,880, 예약 로고 외 2,097,152 이하, 용도별 MIME 집합, 공백 아닌 저장소·키, revision≥0, keyVersion>0, createdAt < reserveUntil ≤ stageNotAfter. verifiedAt과 expiresAt·replayUntil은 함께 존재하고 createdAt ≤ verifiedAt < 각 마감, expiresAt ≤ stageNotAfter다. 최초 예약과 쓰기·쓰기 불명에는 세 시각이 모두 NULL이다. STAGED/LINKED/ORPHANED에는 저장 버전·검증 시각·digest가 필수다. 마지막 참조 종료 뒤에만 unreferencedAt을 설정하며 ORPHANED에서 필수이고 재연결은 없다. 제거 단계(DELETING·DELETE_UNKNOWN·DELETED)는 purgeAfter가 필수다. ABSENT는 검증·만료·재생 시각과 저장 버전을 모두 NULL로 유지한다. 실제 쓰지 않은 예약은 verifiedAt·expiresAt·replayUntil·storageVersion 없이도 최종 부재 증거로 종료할 수 있다. DELETED 전에는 contentDigest 필수, 이후 contentDigest·displayName은 NULL이다. deletedAt은 DELETED에만 필수다. 처리권은 WRITING/DELETING에 필수, WRITE_UNKNOWN/DELETE_UNKNOWN의 대사 중 선택, 나머지는 NULL이다. 실제 참조 수와 상태 일치는 행 간 CHECK로 흉내 내지 않고 같은 T에서 검사한다. 예약부터 DELETED 전까지 inputHash 필수, DELETED에서 제거한다. 종결 키는 NULL 지문 비교 전 재사용부터 거절한다.
- `writeDisposition` CHECK는 RESERVED의 NOT_STARTED(시작 전) 또는 ABSENT(이전 실행 종료와 미생성 입증), WRITING·WRITE_UNKNOWN의 UNRESOLVED(접수 여부 또는 실제 결과를 판정 중), STAGED·LINKED·ORPHANED의 PRESENT(정확한 저장 버전 확인)를 허용한다. 정리 세 상태에서는 ABSENT 또는 PRESENT만 허용한다. PRESENT에만 비어 있지 않은 storageVersion 필수다. PRESENT는 **제거 전 증거**이므로 DELETED에도 유지한다. 미검증 쓰기 결과는 소유·버전이 입증된 정리 전환에서만 PRESENT와 storageVersion을 함께 남길 수 있다. 이 경우 verifiedAt은 NULL이다. 예약·쓰기 중인 행을 조회하는 것만으로 수신 성공을 추정하지 않는다.
- UNIQUE(intentHash)로 동시 최초 요청을 하나로 제한한다. 키 판본이 달라지면 이 제약만으로는 부족하다. 전환 중에도 동일한 범위+원 의도 키에서 도출하는 고정 잠금값으로 직렬화하고 보존 중인 모든 판본으로 검색해 기존 행의 판본으로 inputHash를 비교한다. 값을 로그에 싣지 않는다. 구 키 폐기나 잠금 기준 변경 전 구 쓰기 차단·대사·중복 방지 수명 확인이 필요하다. UNIQUE(storeId,objectKey)로 경로 재사용을 막는다. UNIQUE(id,scopeKind,scopeId)는 아래 FK용이다. (membershipId,workspaceId), (uploaderId,createdAt,id), (submissionId,id) WHERE submissionId IS NOT NULL은 귀속·보존/제출 대사에 사용한다. (reserveUntil,id) WHERE state=RESERVED, (expiresAt,id) WHERE state=STAGED, (purgeAfter,id) WHERE purgeAfter IS NOT NULL AND deletedAt IS NULL, (state,nextCheckAt,id), (state,leaseUntil,id) 중 실행 대상 부분 인덱스는 기한 순 소량 탐색용이다. 본문·이름·내용 digest 인덱스는 만들지 않는다. 추가 인덱스의 쓰기 비용과 계획은 실제 분포로 검증한다.

<a id="link"></a>
### AssetLink

테이블 설명은 ‘현재 업무와 독립 복사본 및 보존 버전이 각각 어떤 불변 파일을 쓰는지 기록한다’다.

| 컬럼 | 타입·기본값 | 한글 설명과 결정 주체 |
| --- | --- | --- |
| id | ID PK, gen_random_uuid() | 서버가 발급한 첨부 참조 ID. 복사·게시 때 새로 부여한다 |
| assetId, scopeKind, scopeId | ID, AssetScope, ID | 원본 파일 ID와 동일한 개인/공간 경계. 함께 AssetObject를 참조한다 |
| ownerKind, ownerId | AssetOwner, ID | 소유 업무 종류와 해당 소유자가 발급한 영속 행 ID. 아래 사전의 고정 원본을 가리킨다 |
| slot, slotId | AssetSlot, ID | 업무 필드와 슬롯 식별자. 단일 필드는 ownerId, 질문은 해당 버전의 영속 질문 ID, 다중 첨부는 업무가 부여한 항목 ID다. 응답은 그 게시본의 질문 ID를 쓴다. 정렬 순서와 별개 |
| bindingKind, boundRevision | AssetBindingKind, 수 | 현재/복사/시점 보존 구분과 연결 당시 0 이상 업무 판본. 새 소유 행이면 초기 판본을 쓴다. 이후 접근 판정에는 최신 부모를 쓴다 |
| state, revision | LinkState 기본 ACTIVE, 수 기본 0 | 업무가 현재 가리키는지, 보존만 하는지, 참조 종료인지와 행 변경 판본. 전이마다 증가 |
| createdAt, updatedAt | 시 각각 기본 now() | 연결 시각과 최종 상태 변경 시각. 변경마다 같은 T에서 갱신 |
| retainedAt, releasedAt | 시? 각각 | 열람에서 제외해 보존을 시작한 시각과 보존까지 끝난 시각. 해당 전이 전에는 NULL |

- `AssetOwner`는 PROFILE 개인, COMPANY 회사, PORTAL 포털 설정, CLIENT 고객, TEMPLATE_ITEM 템플릿 구성 작업, TASK 적용한 작업, PROPOSAL 제안, CONTRACT 계약, INVOICE 청구, DELIVERY 발송 저장본, FORM 편집본, PUBLICATION 폼 게시본, RESPONSE 접수본, EVENT 예약 유형, EXPENSE 비용이다. 버전·발송·접수는 각각 별도 불변 소유 ID로 식별한다. 프로필과 공간별 단일 설정에 독립 행 ID가 없으면 각각 계정/공간 ID를 쓴다.
- `AssetSlot`은 PHOTO 사진, LOGO 로고, HEADER 헤더, AVATAR 고객 이미지, IMAGE 작업 이미지, COVER 표지, SOW 업무 범위, ATTACHMENT 청구 첨부, BRAND 문서 생성 때 고정한 회사 로고, BACKGROUND 배경, DOWNLOAD 내려받기 질문, ANSWER 응답자 파일, RECEIPT 영수증이다. [용도와 소비표](../API-SPEC/ASSET_API.md#purposes) 외 조합은 불허한다. 한 부모 아래의 첨부 수와 슬롯의 실제 존재는 부모와 하위 행을 잠근 상태에서 변경 후 전체 집합으로 검사한다. 예컨대 RESPONSE의 ANSWER는 PUBLICATION의 DOWNLOAD가 될 수 없다. PERSONAL ↔ PROFILE 전용 CHECK. ownerKind별 허용 슬롯·단일 슬롯 ID·판본 범위 CHECK, 원본 용도→복사 대상 허용 목록은 port에서 확인한다. COPY는 TEMPLATE_ITEM.IMAGE→TASK.IMAGE다. SNAPSHOT은 COMPANY.LOGO→PROPOSAL·CONTRACT·INVOICE의 BRAND, PROPOSAL의 표시 BRAND·COVER→DELIVERY의 같은 슬롯, INVOICE의 HEADER·LOGO·BRAND·ATTACHMENT→DELIVERY의 같은 슬롯, FORM의 DOWNLOAD·BACKGROUND·LOGO→PUBLICATION의 같은 슬롯이다. DELIVERY의 같은 슬롯에는 발송 시 고정한 원본만 들어간다. 파일의 존재와 실제 표시·전달 대상 선택값은 별도로 보존한다. [계약](CONTRACT.md#contract-row)은 같은 ownerId=slotId에 SOW/CURRENT와 BRAND/SNAPSHOT을 구분한다. 각각 boundRevision=0이며 최초 생성 이후 전환·서명으로 교체하거나 종료하지 않는다. ACTIVE 부분 UNIQUE로 강제할 수 없는 필수 개수는 계약과 함께 검사한다.
- FK(assetId,scopeKind,scopeId) → AssetObject(id,scopeKind,scopeId), ON DELETE/UPDATE RESTRICT. 참조가 남으면 메타데이터 삭제 금지다. UNIQUE(id,scopeKind,scopeId)는 후속 소비자의 같은 범위 FK용이다. 업무의 연결 행이 이를 참조하거나 업무가 소유한 슬롯과 이 표를 같은 T에서 대조한다. 새 부모·하위 ID 할당 → 부모/하위 생성 → 참조 생성 → 업무의 참조 대응·판본·이력 확정 순서로 묶는다. 양방향 필수 FK나 임시 초안 FK를 요구하지 않는다. 업무→파일 단방향 FK를 실제 추가할 때도 같은 범위와 owner·slot 일치를 별도 검증한다. DELIVERY는 발송별 새 ID를 확보하고 소유 업무·W·문서·발송 ID·슬롯과 refId의 유일한 대응을 검증한다. 다른 업무의 전달과 혼동하거나 소유자를 결정할 수 없으면 연결·읽기를 거절한다. 제안 발신 처리자는 그 전달의 ACTIVE SNAPSHOT만 내부 port로 읽는다. 전달 실패·문서 보관으로 참조를 풀지 않는다.
- 부분 UNIQUE(scopeKind,scopeId,ownerKind,ownerId,slot,slotId) WHERE state=ACTIVE로 현행 슬롯 하나를 보장한다. 교체는 기존 행을 먼저 보존/종료한다. 같은 부모의 같은 용도 배열에 동일 파일 ID 중복은 거절한다. 위치 이동은 업무 배열만 바꾼다. (assetId,state,id)는 정리 시 전체 참조 확인, (scopeKind,scopeId,ownerKind,ownerId,state)는 상세·이력 대사용이다. FK/부분 UNIQUE·CHECK의 실제 SQL과 Prisma 표현 차이를 이행 때 명시한다.
- 부분 UNIQUE(assetId) WHERE bindingKind=CURRENT는 최초 연결 하나의 신원을 보존한다. 교체 후 RETAINED·RELEASED가 되어도 재부착하거나 COPY를 최초 결과로 재생하지 않는다. 같은 부모·슬롯 종류에서 같은 파일의 ACTIVE 중복은 부분 UNIQUE(scopeKind,scopeId,ownerKind,ownerId,slot,assetId)로도 막는다. 기존 첨부 배열은 잠근 소유 행의 assetId → slotId·refId 대응으로 유지하고 신규 항목만 영속 ID를 발급한다. 다른 질문으로 옮기거나 같은 명칭으로 대체한 입력은 유지로 보지 않는다. 원본과 복사본의 수명은 독립이다. 출처가 필요한 복사·발송은 업무 이력에서 원본 판본과 참조를 기록하며 원본 ACTIVE를 복사본의 계속 사용 조건으로 두지 않는다.
- `CURRENT`는 최초 업무 연결, `COPY`는 독립 편집 가능한 새 소유자, `SNAPSHOT`은 표시값과 파일 버전을 고정한 불변 연결이다. 파일명은 같은 원본의 보호된 표시명을 사용하고 업무가 이름을 따로 바꾸는 기능을 가정하지 않는다. 부모/자식 ID, 표시 순서, 게시 판본, 당시 로고 선택·숨김, 전달 첨부 선택 등 변경 가능 값은 해당 업무의 저장본에 고정한다.

<a id="asset-delivery-owner"></a>
### DELIVERY 소유 ID와 전달본 접근

- [제안](PROPOSAL.md)과 [청구](INVOICE.md#invoice-fulfilment)는 W 안에서 DELIVERY 이름을 공유한다. ACTIVE 슬롯 유일성은 두 부모의 슬롯이 다르면 충돌을 잡지 못한다. 양쪽 접수 T와 이행 모두 신규 전달 UUID 결정 뒤, 전달 INSERT·자산 잠금 전에 Assets의 동일 context port로 소유 키를 선점한다. 요청자에게 전달 ID를 받지 않는다.
- W와 전달 ID(각 UUID 네트워크 순 16바이트)를 ASCII `ASSET-DELIVERY`·0바이트 뒤에 붙여 SHA-256 앞 8바이트를 signed big-endian int32 쌍으로 해석한다. `pg_try_advisory_xact_lock(int,int)` 실패 시 대기 없이 T 전체를 되돌린다. 시간 키와 우연히 겹쳐도 역순 대기하지 않는다. 이후 별도 READ COMMITTED 문장에서 양 모듈의 존재 확인 port와 기존 모든 상태의 DELIVERY 링크를 검사한다. 기존 부모·고아 참조와 겹치면 미확정 ID만 다시 발급한다. 확인 불능은 중단한다. T당 한 전달, 같은 T의 FK·슬롯·중복 검사도 유지한다. 다른 모듈 repository를 직접 열지 않는다. 기존 충돌은 이행 격리한다.
- 제안은 5-14 당시본 규칙, 청구는 5-19의 HEADER·LOGO·BRAND·ATTACHMENT 전체를 SNAPSHOT으로 연결한다. 노출 대상과 보존 대상은 다르다. 발신용 내부 읽기는 처리권·소유자·허용 슬롯·선택 집합·ACTIVE를 확인해 보존 중인 링크로 제한 크기 버퍼를 T 밖에서 읽는다. 미해소 제출 동안 ACTIVE를 종료하지 않는다. 버전·길이·digest와 자격을 실제 제공 직전 새 T에서 다시 확인하고 실패하면 버퍼를 버린다. 대기 중 물리 삭제를 막는 근거는 보호 참조다. 원격 읽기 동안 DB 잠금을 잡지 않는다. 수신자나 브라우저가 DELIVERY ID만으로 읽지 못한다.

<a id="lifecycle"></a>
## 3. 상태와 외부 처리

각 전이는 Assets application의 짧은 T다. 잠금 뒤 DB의 실제 현재 시각으로 `now < 기한`일 때만 유효하다. 대기 전 시각·transaction 시작 시각·브라우저 시각으로 판정하지 않는다. 행 상태·revision과 처리권을 조건부 비교한다. 변경 0건이면 늦은 결과를 버리고 재조회한다. 표에 없는 전이, 바이트 덮어쓰기, 종료된 참조 복원, 정리 대상의 재활성화는 금지한다.

| AssetState와 진입 | 허용 동작·조건 → 변경과 다음 상태 | 실패·재시도 |
| --- | --- | --- |
| 없음 → RESERVED 예약 | 01이 권한·원시 입력·전체 파일 검증 후 지문·위치와 예약을 먼저 commit. reserveUntil 전 같은 의도 실행자만 revision과 기한을 잡아 WRITING 쓰기 중으로 전환 | 예약 rollback이면 외부 호출 없음. RESERVED에서 중단되면 마감 전 동일 입력으로 이어가거나 마감 뒤 미실행을 확인해 정리 |
| WRITING → STAGED 임시 보관 | RESERVED→WRITING 때 UNRESOLVED와 처리권을 함께 확정한다. T 밖에서 신규 키에만 PUT한다. 정확한 객체·버전·digest·길이를 확인해 PRESENT와 저장 증거·verifiedAt·expiresAt·replayUntil을 함께 기록하고 처리권 해제. 201 직전 현재 결과 접근권 재확인 | 늦은 쓰기까지 배제하면 ABSENT로 RESERVED로 돌려 원 요청만 허용. 타임아웃·결과 T 실패·처리권 만료면 현재 행 재확인 후 미확정 WRITING만 WRITE_UNKNOWN. 유실된 응답을 근거로 새 객체 생성 금지 |
| WRITE_UNKNOWN 쓰기 결과 불명 | 회수한 대사권으로 동일 키·버전의 완료를 확인하면 같은 성공 조건·필드로 STAGED. 미접수와 지연 쓰기 불가능을 모두 증명하면 ABSENT로 RESERVED. 더는 유효한 대상이 없으면 쓰기 종료 증거 확보 후 정리 | 손상·다른 객체·증거 부족이면 격리 유지. 바이트 확인 전 결과 제공·업무 연결 금지. 원 파일을 서버가 다시 만들 수 없으므로 미접수 재전송에는 같은 입력 필요 |
| STAGED → LINKED 사용 중 | 마감 전 한 번만 원 업무의 첫 ACTIVE와 함께 확정. 연결 시 기존 purgeAfter는 비우고 최초 기한은 보존. 사용 이후는 권한 있는 참조에서만 복사. 수신 재생으로 임시권을 되살리지 않는다 | 마감과 동시에 거절. 만료·포기 후에도 보존 정책이 허용할 때만 purgeAfter 지정. 부모 저장 실패면 원래 마감까지 STAGED |
| LINKED → ORPHANED 참조 종료 | ACTIVE와 RETAINED가 모두 0일 때 unreferencedAt을 기록하고 허용 시 purgeAfter 지정. 하나라도 남으면 LINKED 유지 | 정리 시 참조 존재·원장 불일치면 중단·대사. 확정된 ORPHANED를 ID로 다시 연결하지 않는다 |
| RESERVED / WRITE_UNKNOWN / 만료 STAGED / ORPHANED → DELETING 제거 중 | RESERVED는 reserveUntil 경과, WRITE_UNKNOWN은 종료·귀속이 입증된 수신 포기 건만 허용한다. 완료·미실행·격리 처리 증거로 늦은 쓰기가 없고 보존 결정·purgeAfter 도래·참조 0을 동일 잠금에서 확인. 미검증 객체는 해당 예약의 소유 증거도 필수. 미생성은 ABSENT, 정확한 실물은 PRESENT와 그 버전을 고정하고 처리권을 확보해 commit 후 제거 판단 | 호출 전 crash도 기한 뒤 DELETE_UNKNOWN으로 대사한다. 사용 중 또는 다른 버전은 삭제 금지 |
| DELETING / DELETE_UNKNOWN 제거 결과 불명 → DELETED 제거 확인 | 확인된 정확한 버전만 제거하거나 미생성 증거로 호출을 생략한다. 지연 쓰기 불가와 최종 부재(버전이 남는 삭제 표시만으로는 부족)를 확인하고 deletedAt 기록, 처리권 해제와 이름·내용 digest 파기. 대사에서 정확한 객체가 남았고 이전 처리가 종료됐으면 새 revision으로 DELETING 재획득 가능 | 미응답·보관 잠금·결과 기록 실패면 DELETE_UNKNOWN 유지 후 재확인. DELETED는 종결, 원 키의 재수신·새 참조 금지 |

- 호출·대사 시 `(id,state,revision,leaseUntil)`을 고정한다. 기한이 지나면 이전 실행자가 쓰는 DB 결과는 거절한다. 공급자 지연 쓰기 자체는 DB 판본으로 취소되지 않는다. `storeId + objectKey`를 공급자 작업의 안정 식별로 사용할 수 있고, 조건부 생성·버전 고정·내용 검증·요청 종료/부재 증거가 있을 때만 재개한다. 단순 404·ETag·기한 경과 하나로는 부족하다. 호출별 ID가 별도로 필요한 공급자는 호출 **전** 영속 대응과 조회 계약을 보강할 때까지 채택을 보류한다. 키를 다른 작업에 재배정하지 않는다.
- **처리권과 저장소의 경계**. 최초 호출 직전 DB에서 처리권을 확인하더라도 멈췄던 실행자가 나중에 전송할 수 있다. 저장소가 해당 키·실행 판본에만 허용한 쓰기 권한을 종료하고, 종료 전 접수한 호출도 확정/취소됐음을 확인할 수 있어야 한다. 또는 같은 효과의 공급자 보장이 필요하다. 과거 실행이 다시 시작해도 새로 쓰지 못함을 확인하기 전에는 부재 확정·재실행·제거를 모두 보류한다. 장기 권한으로 무제한 PUT할 수 있는 adapter나 조건부 최초 생성만으로는 삭제 뒤 재생성을 막지 못한다.
- **실패 후 인계**. 외부 호출은 실행권 T의 commit을 확인한 실행자만 한다. commit 불명이면 새 연결에서 먼저 원장을 확인한다. 최종 결과 T에서 commit을 확인할 수 없으면 이미 확정된 STAGED·LINKED·DELETED의 판본을 과거 UNKNOWN으로 덮지 않는다. WRITING·DELETING 기한 경과 시 이전 판본과 만료를 조건으로 대응 UNKNOWN에 넘기며 leaseUntil을 비운다. UNKNOWN에서는 처리권 없음/만료와 동일 판본을 비교해 한 실행자만 새 기한을 잡는다. 대사 실패는 UNKNOWN 유지, 처리권 해제·다음 확인 지정 또는 보류다. 결과를 반영할 때마다 revision을 늘리고 다음 작업이 없으면 nextCheckAt을 비운다. 이전 실행자는 기한 안이라도 판본이 다르면 결과를 덮지 않는다. 삭제도 이전 호출의 종료와 정확한 버전 확인 전에는 반복하지 않는다.
- **기한과 정리 진입**. 최초 예약 시 정책으로 정한 stageNotAfter를 고정하고 S는 제출 변경권의 마감 이내로 제한한다. 남은 시간으로 createdAt < reserveUntil ≤ stageNotAfter를 충족할 수 없으면 예약하지 않는다. 정상·대사 성공 모두 expiresAt은 이 상한과 검증 시각 기준 허용 기한 중 이른 값이다. 잠금 뒤 이미 상한에 닿았거나 사용 불가가 확정된 쓰기는 성공 시각을 만들지 않고 WRITE_UNKNOWN에서 종료 증거를 확보해 정리한다. 처리권·격리 해제만으로 최초 마감을 연장하지 않는다. 보존 결정 전에는 대상 상태에 그대로 둔다. 정리 가능 시 동일 파일 잠금에서 purgeAfter를 한 번 지정하고 도래 시 상태·귀속·지연 실행 종료·보존 참조 0을 다시 검사한다. 만료되지 않은 STAGED는 FE가 닫혔다는 이유로 제거하지 않는다.
- nextCheckAt 도래 후보를 소량 선별하고 재잠금·조건부 획득한다. 원장 행이 후속 대사/정리 기록이므로 별도 메시지 outbox는 현재 불필요하다. 외부 이벤트를 발행하게 되면 업무 T의 전달 기록을 다시 결정한다. 동기 수신 중 메모리의 제한된 임시 버퍼는 오류·취소·종료 시 해제한다. 프로세스 재기동 후에는 DB와 공급자 증거만 쓴다. 자동 대사 횟수·간격·보존이 결정되지 않았거나 안전 증거가 없으면 자동 재실행을 중단하고 격리 수량과 경과 시간을 운영 확인 대상으로 남긴다(Q-005·026·027).
- 만료와 정리는 독립이다. reserveUntil이 지나면 새 PUT은 거절한다. 이전에 시작한 PUT은 결과만 대사하고 이미 상실한 자격을 되살리지 않는다. 만료된 최초 연결권·조회권은 정리가 지연돼도 거절한다. 기한 값은 정책이 정해진 뒤 서버가 계산하고 재시도·재조회로 연장하지 않는다. 결과 보존 만료 후에도 재생성 방지 지문을 남긴다. 이 지문과 파일 귀속도 보호 데이터다. 정리 완료 후 식별자까지 지워야 하는 시점, 지문 보존·키 교체, 백업·복구본 삭제 범위와 재사용 방지는 Q-005에서 합의하기 전 임의 삭제하지 않는다.

<a id="atomic"></a>
## 4. 참조와 권한의 확정 순서

| LinkState와 주체 | 전이 조건과 변경 | 거절·복구 |
| --- | --- | --- |
| 없음 → ACTIVE 사용 | 원 업무의 현재 권한·판본·수량·용도 검사 후 최초 수신을 소모하거나 잠긴 유효 원본에서 COPY/SNAPSHOT을 발급한다. 원본과 새 소유자는 같은 scope다 | 다른 사람의 STAGED, 다른 소속·공간·질문·목적·제출 문맥, 임의 기존 ID 끼워넣기는 거절. 일부만 저장하지 않는다 |
| ACTIVE → RETAINED 보존만 | 교체·삭제·게시 교체로 현재 노출을 끊되 보존할 때 retainedAt 기록. 정책 미결도 이 경로로 보존 | 이 행으로 새 다운로드·복사 금지. 별도 ACTIVE인 과거 문서·응답 참조는 자기 권한으로만 사용 |
| ACTIVE 또는 RETAINED → RELEASED 종료 | 소유 업무의 참조 해제와 함께 보존 종료 근거가 있을 때만 releasedAt 기록. 보존을 거쳤다면 retainedAt 유지 | 실패 시 원상태, 같은 의도 재처리로 두 번 감소하지 않는다. 고정된 과거 참조를 정리 기간만으로 종료하지 않는다 |

ACTIVE는 retainedAt·releasedAt 둘 다 NULL, RETAINED는 retainedAt만 필수, RELEASED는 releasedAt 필수다. 생성≤보존 시작(있으면)≤종료를 CHECK한다. 소유 업무가 열람을 계속 허용하는 snapshot은 ACTIVE를 유지한다. 보관·소속 회수는 업무의 현재 접근 판정을 바꾸며 파일을 일괄 해제하지 않는다. 공개 중단은 즉시 공개 조회에서 제외한다. 과거 화면의 숨김과 바이트 보존을 분리한다.

**폼 판본**. [5-21 슬롯](FORM.md#files)에서 편집 소유자는 Form.id, 게시 소유자는 FormPublication.id다. 새 질문은 수신 clientChildKey와 03의 clientQuestionKey를 결합한 뒤 영속 질문 ID로 슬롯을 만든다. 질문이 다른 타입에서 download로 바뀌어도 기존 질문은 childId를 검증하며, 제거/교체와 달리 재정렬·표시만 끈 로고는 참조를 끊지 않는다. 제출 T에서 Forms는 불변 게시본 ID와 해당 시점의 질문·표시값을 응답에 결합하고 같은 판본에 대한 보존 근거를 남긴다. 이때 응답의 ANSWER만 새 비공개 참조로 만든다. 동일한 두 저장 판본을 다시 게시할 때는 기존 게시본과 참조를 유지한다. 새 판본으로 교체할 때만 옛 PUBLICATION을 즉시 P에서 제외한다. 해당 판본의 응답·보존 의무가 남아 있으면 기존 파일 참조를 유지하고, 열람하지 않는 참조도 RETAINED 아래 보호한다. 게시본과 응답을 함께 잠그고 마지막 보존 근거 종료를 확인하기 전 RELEASED로 바꾸지 않는다. 옛 게시본 보존은 새 열람권을 주지 않는다. 미접수 G의 게시 FK만으로 바이트 보존을 늘리지 않는다. RESPONSE.ANSWER는 R.id와 게시 질문 ID별 CURRENT·boundRevision=0으로 최초 생성한다. 숨김 T에 전부 RETAINED, 승인된 원문 파기 T에서만 OLD 답변 대조 뒤 RELEASED다. CURRENT의 boundRevision은 연결한 C/S 각각의 저장 판본이다. 현행 로고를 숨겨도 연결은 보존하며 내부 재표시용 O 외에 숨김 바이트 권한은 없다. FORM.DOWNLOAD의 보존은 내부 바이트 읽기 자격을 주지 않는다.

1. **잠금**. [5-4 전역 순서](WORKSPACE_TEAM.md#atomic)와 [C06](../API-SPEC/COMMON.md#atomicity)를 적용한다. 짧은 쓰기 T는 READ COMMITTED 제안이다. 의도 잠금 → 해당 User·자격 → Workspace 공유(권한 변경자 배타) → 현재 소속 → 프로젝트·접근 관계 → 업무 부모·하위·공개 판본/제출 의도 → AssetObject → AssetLink → 기기·세션 → 이력·결과 순서다. 종류 내 UUID 오름차순, 원본과 대상을 합쳐 획득한다. 각 행은 처음부터 필요한 가장 강한 모드로 획득하고 공유→배타 승격에 의존하지 않는다. 개인정보 변경·역할 회수·게시 교체와 충돌하는 읽기 검증은 공유, 실제 변경·모든 참조 쓰기의 파일 원본은 배타다. 정리·대사는 원본부터 잠그고 상위 업무를 역으로 잠그지 않는다. 대사로 STAGED가 된 경우에도 01 결과 제공과 연결 전에 별도 최신 인가가 필요하다. 01의 최초 성공·재생은 02의 최종 판정과 같은 순서로 현재 주체·범위·마감과 결과를 검사한다. 결과를 읽는 도중 첫 연결이 끝나면 STAGED 대신 현행 CURRENT를 다시 검사한다. 필요한 선행 키가 바뀌면 T를 풀고 다시 수집한다.
   - FORM_ANSWER는 최초 응답 행이 없어도 Forms가 검증한 **원 접수 의도의 고정 논리 키**(변경권 세대별 submissionId와 구분)를 선두 의도들과 합쳐 정렬한다. 01 예약·착수·결과 반환 판정과 stage 최종 제공은 공유, 제출 소모·폐기는 배타다. 게시 교체는 게시 원본의 배타 잠금으로 차단한다. 외부 쓰기 동안 소모·교체가 먼저 확정되면 결과 제공과 신규 연결은 불가하다. Forms가 같은 원 의도당 접수 1건과 유효한 변경권 세대 하나를 보장하고 현재 submissionId를 같은 T에서 검사할 수 있어야 한다. 이행·교체로 문맥이 바뀌면 옛 ID의 업로드·연결은 거절한다. 업무 의도 잠금과 자산 수신 키 잠금을 역으로 중첩하지 않는다. [5-22의 잠금 순서](FORM.md#response-files)를 적용한다. OPEN에서만 stage를 허용하고 READY는 원 답변 연결 전용이다. ANSWER는 RESPONSE/R.id 아래 질문별 CURRENT·boundRevision=0, 10에서 RETAINED로 전이한다.
   - 복사·저장에 참여하는 업무 종류 간에도 고정 순서를 둔다. 회사 설정 → 고객 → 필요한 청구 기본값·표현 → 문서/템플릿/폼 등 부모 → 그 하위 → 게시·발송·응답 순으로 필요한 것만 잡고, 프로젝트는 앞선 5-4 위치에서 잡는다. 정리 작업은 AssetObject 배타 뒤 AssetLink만 읽는다. 상위 보존 결정이 필요한 경우 소유 업무가 먼저 정방향 T로 RELEASED를 확정한다. 과거 링크 보존 중에는 별도 업무 조회 없이 정리를 거절한다.
2. **확정**. 공유/배타 잠금 뒤 최신 권한·주체·판본·상태와 입력 전체를 재확인한다. 같은 결과의 조회권 → 일반 업무 의도·입력 일치와 완료 확인 → 새 명령의 판본·대상 검증 순서다. 없는 행은 부모 잠금·조건부 INSERT와 UNIQUE로 경합을 판정한다. 저장할 때 유지하는 파일은 그 부모·슬롯의 ACTIVE만 허용한다. 다른 소유자의 공개 자산까지 재사용할 수 있는 임의 연결 명령은 없다. 신규·유지·제거 집합, 기존 슬롯 해제, 새 참조와 배열 순서, 부모 판본, 필수 업무·보안 이력 및 최소 결과를 같은 TransactionManager의 TransactionContext에서 확정한다. 소유 판본 변경은 해당 명령만 담당한다. 전달하지 않은 독립 설정은 건드리지 않는다. 실패 시 전부 rollback하고 먼저 저장한 고객·프로젝트·수신은 유지한다.
3. **경합**. 같은 수신의 두 연결은 먼저 확정한 한 명령만 유효하다. 나중 요청은 동일 업무 결과 복구 또는 충돌이다. 정리가 잠금을 먼저 얻어 DELETING이면 사용 금지, 연결이 먼저면 정리는 참조를 다시 세고 보류한다. 원본 해제와 복사도 같은 순서로 잠근다. 복사가 이기면 새 참조가 남고 해제가 이기면 옛 슬롯의 복사는 실패한다. 조회한 참조 수나 저장소의 수명 정책만으로 삭제하지 않는다. 교착·직렬화 충돌은 외부 효과 없는 동일 T만 제한 재시도한다. commit 불명은 해당 의도의 결과를 먼저 읽는다.
4. **권한 회수**. 회수가 먼저 확정되면 수신 재생·업무 확정·새 바이트 제공을 거절한다. 업무 확정이 먼저면 그 결과는 남고 이후 회수된 주체는 읽지 못한다. 같은 계정의 재가입도 옛 소속을 대체하지 않는다. [실제 바이트 제공](../API-SPEC/ASSET_API.md#api-asset-02)은 외부 읽기를 사이에 둔 두 번의 최신 판정이다. 이미 전달된 바이트와 회수 뒤 새 요청을 구분한다.
5. **02의 최종 인가 시점**. 처음에는 후보 키와 현재 읽기 가능 여부를 확인한다. 외부 읽기 종료 후 별도 짧은 READ COMMITTED T에서 1의 순서대로 필요한 자격·업무·파일·세션 행을 공유 잠금하고 마지막 잠금 뒤 새 질의와 DB 시각으로 재판정한다. 접근 관계의 생성/부재도 안정된 부모의 잠금과 동일한 변경 측 규약으로 보호한다. 조회한 키 집합이 달라지면 버퍼를 폐기하고 다시 인가한다. 마지막 인가가 성공하고 T가 끝난 경우에만 지체 없이 제공한다. 이 판정이 회수와의 선후 기준이며 DB 확정과 소켓 송신은 원자적이지 않다. 이미 인가한 전송의 중단 수준은 Q-003·026에 남긴다. 네트워크 송신 중 잠금 유지나 기존 읽기 전용 snapshot runner만으로 이 순서를 구현하지 않는다. 실제 transaction port에서 잠금과 context 공유가 가능해야 한다.

<a id="transition"></a>
## 5. 전환 및 구현 검증 조건

- [기존 BE·Prisma·SQL](../../EXISTING_BACKEND.md#assets-5-5)에는 이 두 모델이 없다. 오류 신고·삭제된 import 자료·브라우저 File/Blob·정적 예시를 이관 원본으로 사용하지 않는다. 다른 기존 첨부가 실제 발견되면 소유자·크기·검증 결과·중복 키·공간·고아 참조를 대조해 격리 후 이행한다. 확인되지 않은 데이터 보정이나 타인 연결 금지.
- 5-2/4의 자격·복합 키 준비 → 새 enum/행/인덱스·제약·주석 → 저장소 비공개·삭제 제한·복원 연습 → 업무별 동일 T port와 양쪽 참조 대조 → 해당 소비자 순차 전환이다. 기존 소속 존재만 검사하는 경로·참조 없는 구형 쓰기는 전환 전 차단한다. 보호된 실자료가 생기면 mock으로 되돌려 숨기지 않는다. 불일치 시 쓰기·정리 중지, 읽기도 증명 가능한 범위만 유지하고 원장·버전·백업을 함께 대사한다. 외부 객체의 영구 제거 뒤 DB rollback만으로 복구할 수 없다.
- Q-005 확정 전 강제 CASCADE나 FK 비활성화로 탈퇴를 처리하지 않는다. 삭제 요청 기록·현재 세션 종료, 소속 회수, 실제 계정/공간 제거를 나누고 기존 User→WorkspaceMember·Actor 등의 관계 및 신규 RESTRICT·보존 행과 익명화 영향을 함께 시험한다.
- [DB07](COMMON.md#comments) 기준으로 표의 업무 설명·단위·기본값·NULL·관계·삭제 의도와 상태표를 Prisma `/// 기능 : ...` 및 migration `COMMENT ON TABLE`·`COMMENT ON COLUMN`에 대응한다. SQL CHECK·부분 인덱스, enum 값과 FK 방향, 실제 카탈로그의 테이블/열 설명, 제약·쿼리 계획, 동시 최초 INSERT·rollback·만료 경계·백업 복원 뒤 바이트 무결성은 후속 구현 검증이다.

### 5-24 · 예약 유형 로고

[EVENT.LOGO](SCHEDULING.md#event-dependencies)는 EVENT_LOGO 목적 하나, scope는 W, ownerId=slotId=EventType.id, 최초 연결은 CURRENT·ACTIVE와 연결한 유형 판이다. 05 신규는 원 draftId, 06은 기존 targetId로 검증한다. 내부 편집 O와 공개 가능 유형의 P를 분리한다. 04 카드·제안용 선택지는 로고 소유권을 주지 않는다. 공개 판정에 필요한 승인자·연결·달력은 먼저 계획하고 유형 → Object → Link 순으로 양쪽의 hasLogo와 현재 참조를 확인한다. 교체되지 않은 파일의 boundRevision은 최초값을 유지한다. expiresAt은 최초 연결 마감이므로 이후 유지·제공은 LINKED와 현재 참조·부모의 권한을 검사한다. 유형 저장이나 공개 조회에 회사 브랜드 복사·파일 신규 쓰기를 넣지 않는다.

[5-24 공동 검사](SCHEDULING.md#event-transaction). EVENT의 ACTIVE 진입·이탈은 같은 T의 Y 생성/판 증가와 D 적용을 요구한다. Y.hasLogo=true일 때만 해당 유형의 정확한 CURRENT·ACTIVE 한 건을 허용한다. 새 링크는 그 판, 유지된 링크는 불변인 최초 연결 판(1 이상 현재 판 이하)이다. RETAINED→RELEASED만으로 Y를 쓰지 않는다. 업무에서 정리로 역잠금을 만들지 않으며 신규 연결은 STAGED의 동일 Object와 현재 마감까지 확인한다.

### 5-25 비용 증빙 조회 경계

[장부](LEDGER.md)에서 비용별 현재 EXPENSE.RECEIPT 활성 참조 0..1을 확인한다. 존재 필터는 EXISTS, 원문과 보존용 참조는 목록에 내보내지 않는다. O와 현재 비용·귀속 P 권한으로만 메타와 바이트를 읽는다. 일괄 개인 전환으로 남은 P도 재검사한다. 청구 입금 ID는 증빙 참조가 아니다. [비용 저장](EXPENSE.md#expense-asset)은 X.hasReceipt와 ACTIVE 0..1, 판과 참조 변경을 같은 T에서 양방향 대조한다. 기존 참조 유지는 최초 수신 문맥을 바꾸지 않고 현재 X의 P로 인가한다. RETAINED를 현재 증빙으로 열지 않는다. 비용의 FileAccessQuery 구현은 Bookkeeping에 둔다. 수신 시 목적 P와 최초 연결 P를 일치시키고 이후 keep은 현재 X의 귀속으로 인가한다. [7절](EXPENSE.md#expense-asset)의 슬롯 전후 대조에는 AssetBinding, 업무 조회에는 AssetReferenceQuery를 쓴다. 전용 잠금·연결 함수와 지연 제약을 통해 현재 링크만 별도 확정할 수 없도록 한다.

### 2차 보완 · 수신을 실행한 주체와 보관 책임

- AssetObject에 bindingVersion(수 NOT NULL, 양수, 입력·실행 직렬화 판, 기본 없음)과 executionHash(지문?, 별도 용도 HMAC-SHA-256)를 둔다. CHECK로 RESERVED·WRITING·WRITE_UNKNOWN에만 32바이트 필수, 나머지 NULL. 최초 예약에서 의도·판·서버 확인 계정·sessionId·loginVersion 및 공간 업무면 W·M·M 판·동일인 Actor를 결합한다. 제한 제출은 계정 대신 Forms의 현재 U/G와 게시 판·공유 문맥으로 한정한다. 토큰·proof·refresh 회전 순번은 넣지 않는다. ABSENT 재예약도 최초값을 보존하고 마감과 자격을 다시 본다. 입력·실행 비교 판이 없는 구 예약은 자동 재개 금지, 원 지문 키와 처분 증거 대사 후 닫는다.
- 처리권 T의 commit 불명이면 외부 쓰기를 시작하지 않는다. 같은 의도 잠금에서 처리권·판·기한·실행자와 미발송을 입증한 경우에만 원 실행자가 진행한다. 입증 실패 시 새 쓰기 없이 대사한다. 세대 회수 후에도 정확한 버전의 실물 확인·격리·정리 책임은 남는다. 작업자가 사용자 대신 새 수신·부모 연결을 하지 않는다. 최종 상태와 전이별 처리권 및 필수 이력을 같은 T로 제한한다. DELETED 뒤에도 의도 점유·키/버전 재사용 금지와 부재 증거가 필요하다. DB 지문 제거와 저장소 복제본·백업의 실제 파기는 따로 대사한다.
- AssetBinding은 별도 저장 모델이 아니다. Assets의 공개 port에서 소유 업무가 같은 연결로 넘긴 조건을 실제 AssetLink의 부모·슬롯·자식·버전과 양방향 대조한다. 최초 연결 뒤 유지 슬롯의 boundRevision은 매 저장마다 덮지 않는다. 교체는 원 ACTIVE 종료와 신규 ACTIVE 1건, 제거는 종료만, 유지·취소는 0건이다. 정리와 복사 모두 원본 및 목적지 권한을 앞에서 확정하고 객체·참조를 정렬 잠근 뒤 실제 참조 집합과 폐기 가능 여부를 다시 본다.
