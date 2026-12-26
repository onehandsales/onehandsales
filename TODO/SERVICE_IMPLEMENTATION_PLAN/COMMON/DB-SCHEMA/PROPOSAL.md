# D08 제안서 · 5-14

2026-12-27 KST · **draft · 5-14 별도 검토·보완 완료**. [문서 01~06](../API-SPEC/DOCUMENT_API.md#proposal-wire) · [DB01~08](COMMON.md) · [단위](../../DETAILED_DESIGN_PLAN.md#unit-5-14) · [작성 근거](../../EXECUTION_PLAN.md#stage5-14-draft-20261226) · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-14-review-20261227). Proposals가 제안 본문·패키지·전달·내부 수락을 소유한다. **5-15의 리마인더와 독립 규칙 구역은 미작성**이다. 계약·청구·공개 서명이나 실제 메일 실행 승인도 이 문서의 범위 밖이다.

<a id="proposal-source"></a>
## 1. 값의 출처와 수명

| 요구와 실제 근거 | 저장 판단 | 재조회 시 기준 |
| --- | --- | --- |
| PRJ-006·PRO-001 · ProjectDocuments, ProposalWorkspace, create-proposal-store.create | W=Workspace 하나에 제안 0..N, 각 제안은 고객 C·그 기본 담당자 한 명·그 고객의 프로젝트 P 한 개에 귀속. C와 P는 각각 별도 확정 | 제목·당사자·본문은 문서 생성본, 목록의 프로젝트 이름과 연결 링크는 현재 허용 P에서 읽는다. 전체 목록에서 보관 제외, 프로젝트 카드에는 보관 포함 |
| PRO-001·003 · proposal-templates, ProposalDocument, 회사 snapshotDocumentBranding | 승인된 정적 양식 한 판본의 제목·표지 유무·섹션과 초기 패키지, 회사·발신 계정·수신자·브랜드를 새 ID에 고정 | 현재 회사·계정·고객으로 재렌더링하지 않는다. 고객 담당자 변경·재가입·작성자 정지에도 최초 값 유지. 접근은 현재 자격으로 판정 |
| PRO-002 · saveItem, addService | 패키지 하나가 편집 항목 하나다. 0..N행, 합계는 정확한 행 합. 서비스 원본은 복사 시에만 필수 | 서비스 개명·재분류·종료 후 사본만 편집. 사본은 단위와 출처를 유지한다 |
| PRO-003·004 · saveStyle, send | 스타일 한 벌은 제안 필드, 바이트는 [5-5](ASSET.md) 소유. 전달마다 확정한 문서와 전용 파일 참조, 처리 시도는 별도 보존 | 편집 초안·내부 미리보기는 비영속. 실제 발송 근거와 의도 접수를 구별한다 |
| PRO-005 · setExpiration, accept, archive | 만료일 0..1, 내부 수락 0..1의 행위자·시각과 선택 행 1..N, 독립 보관 시각 | 선택되지 않은 가격도 유지한다. 수락 후 패키지와 선택은 불변이므로 수락 전용 항목 사본이나 접합 테이블은 불필요 |

**기존 기반**. 아래 5개 표는 신규 후보다. User·인증 세대·[WorkspaceMember M과 사람 Actor A](WORKSPACE_TEAM.md)·[C](CLIENT.md)·[P](PROJECT.md)·[회사](COMPANY.md)·[개인 표시](USER_SETTINGS.md)·[서비스](SERVICE.md)·자산은 원 소유 모듈의 공개 port만 쓴다. 정적 양식, 단순 상태·표현 옵션, 검색 조건, 합계 캐시, 미리보기, 만료 작업, 별도 outbox 테이블은 신설하지 않는다. 입력 결합/단기 결과, 장기 업무 사실, 외부 처리 시도의 수명이 다르다.

**물리 사전**. 표 제목과 열 이름 그대로 PostgreSQL 인용 식별자와 Prisma 모델·필드에 사용한다. ID = String @db.Uuid / uuid, 문 = String @db.Text / text, 수 = Int / integer, 장 = BigInt / bigint, 논 = Boolean / boolean, 시 = DateTime @db.Timestamptz(3) / timestamptz(3) UTC instant, 일 = DateTime @db.Date / date, J값 = Json @db.JsonB / jsonb, 지문 = Bytes / bytea(32바이트 CHECK). enum은 아래 명칭의 Prisma/PostgreSQL enum. ?만 SQL NULL 허용, 각 열에 따로 적용한다. 표시 기본 외에는 기본값 없음. id PK는 서버가 새 UUID v4 발급, FK 자동 발급 없음. W 열명 workspaceId는 전부 ID FK → Workspace.id. 모든 명시 FK는 ON DELETE/UPDATE RESTRICT. 날짜 범위·값·길이는 [wire](../API-SPEC/DOCUMENT_API.md#proposal-wire)와 같다. 판본 0..2147483647, 증가 전 상한 검사. 양수 순번은 재사용하지 않는다.

각 표의 행 설명을 컬럼별 한글 COMMENT 원안으로 적용한다. 필수·선택 분기는 CHECK에서 `IS [NOT] NULL`을 명시하고 복합 판정은 `(...) IS TRUE`로 닫는다. JSON null과 SQL NULL을 바꾸지 않는다. J값은 규격별 닫힌 객체/배열로 파싱해 잘못된 키·타입·중복·깊이·원소를 거절한다. CHECK로 외형·필수 키·버전·범위·열 간 배타성을, application과 이행 검사로 UTF-16·중첩 값·행 간 일치까지 보장한다. 표별 제약·인덱스는 아래와 같다. CHECK에는 다른 행 조회·현재 시각을 넣지 않는다. 중복 키는 JSONB 변환 전에 검사한다. 정수 범위·enum·배열 길이·객체 키는 타입 확인 후 안전하게 비교한다. JS의 한글·보조평면 길이는 원문과 trim 결과 각각 명세대로 검사하고 DB char_length 상한만으로 대체하지 않는다.

<a id="proposal-rows"></a>
## 2. Proposal · 제안 한 건의 작성본, 표현과 상태

| 컬럼 | 타입·기본 | 한글 설명·입력 출처 |
| --- | --- | --- |
| id, workspaceId | ID PK, W | 새 문서와 소유 공간. 원 양식·프로젝트 ID와 독립 |
| clientId, recipientContactId, projectId | ID 각각 | 확정 고객, 생성 당시 기본 담당자, 현재 연결 프로젝트. 셋 모두 생성 후 고정 |
| createdByActorId, createdAt | ID, 시 | 02를 확정한 사람 Actor(원 소속을 가리킴)과 서버 시각. 고객/회사 담당자와 구분 |
| templateId, templateVersion, contentVersion | 문, ID, 수 기본 1 | 서버가 검증한 양식 키와 배포 판본, 저장 JSON 해석 규격. 양식 테이블 FK 없음 |
| title, templateCover, sections | 문, 논, J값 | 원제, 기본 표지 그림 유무, 표시 순서의 {id:ID,kind:문,title:문,text:문} 배열. 생성마다 새 section id. kind는 원본 키 overview/timeline/objective/audience/notes. notes만 패키지 뒤에 배치 |
| companyId, settingsRevision, brandingRevision | ID, 수, 수 | 생성 당시 회사 키와 두 원본 판본. 비교를 끝낸 의미상 출처, 현재 설정을 다시 찾아 표시하지 않는다 |
| brandFormat, brandHeader, hasLogo | 수, BrandHeader, 논 | 회사의 지원 규격·헤더 값을 복사, 실제 BRAND 1개 존재 여부. 규격 1의 defaults는 [5-6](../API-SPEC/SETTINGS_API.md)과 동일. 당시 해석기 보존 |
| senderName, senderEmail, recipientName, recipientEmail | 문 각각 | 생성 시 회사명과 작성 계정의 허용 주소, 고객 displayName과 기본 담당자 주소. 개인 표시 주소·회사 담당 계정 주소·외부 인증 ID 대입 금지 |
| currency, style, hasCover | 문 기본 USD, J값, 논 기본 false | USD 고정. 04의 theme·5색·borderWidth·customTitle·customHeader·hideCover만 저장, 초기값은 02. hasCover는 현행 파일 1개 존재, 기본 그림과 구분 |
| status, expirationDate | ProposalStatus 기본 DRAFTED, 일? | DRAFTED 작성, SENT 발송 확인, ACCEPTED 내부 수락. 만료 없음은 NULL, 날짜 변경은 상태를 만들지 않음 |
| acceptedByActorId, acceptedAt | ID?, 시? | 내부 수락자와 확정 시각. 미수락 시 둘 다 NULL |
| archivedByActorId, archivedAt | ID?, 시? | 보관자와 보관 시각. 미보관 시 둘 다 NULL |
| revision, updatedAt, updatedByActorId | 수 기본 0, 시, ID | 생성은 최초 시각·작성자. 변경 시각·책임자(전달 결과는 의뢰인, 실행 경로는 시도에서 구분)와 문서 전체 조건부 판본 |

- UNIQUE(id,workspaceId). (clientId,W) → Client(id,W), (recipientContactId,clientId,W) → ClientContact(id,clientId,W), (projectId,clientId,W) → Project(id,clientId,W), (companyId,W) → WorkspaceCompany(id,W). 뒤 두 부모의 **비부분 UNIQUE**를 먼저 둔다. 담당자의 기본 여부는 생성 시 C와 잠근 담당자로 확인한다. 이후 기본 담당자가 달라져도 그때의 참조는 유지한다. 모든 *ActorId는 (해당 ID,W) → Actor(id,W). 사람 type·원 M·User 일치는 실행 시 확인한다.
- CHECK contentVersion=1, brandFormat=1, 승인 규격의 양식 키/표지 조합, 비공백 제목·당사자·주소, currency='USD', sections 배열, style 객체, 일 1900~9998년. **배포 중인** 양식 목록을 DB CHECK로 강제하지 않는다. 고정 키와 내용의 일치는 생성 검증과 이행 대사로 확인한다. 수락 두 열은 둘 다 NULL 또는 둘 다 NOT NULL이고, status=ACCEPTED와 두 열 NOT NULL이 동치, 보관 쌍은 모두 존재 또는 모두 NULL. createdAt ≤ 각 사건 ≤ updatedAt, 함께 있으면 acceptedAt ≤ archivedAt. 상태/보관 조건과 [전이표](../API-SPEC/DOCUMENT_API.md#proposal-states)는 조건부 쓰기로 제한한다. 기간 만료로 DB 전이 없음.
- INDEX (W,createdAt,id) WHERE archivedAt IS NULL은 전체 목록, (W,projectId,createdAt,id)는 보관 포함 카드와 P 검증용이다. 시각 오름차순, 동시각 UUID 바이트순. 목 push와 같은 등록 방향이며 동시 commit 순서나 별도 드래그 순서는 요구되지 않는다. 제목 원문은 FE에서 찾는다. 하위가 필요한 상세는 PK로 조회한다. 01 hasAny는 같은 허용 P 집합에서 보관 조건 없이 존재만 검사한다. 전송·조립 비용을 분리해 확인한다. 원본·하위 행과 W 부모 삭제 검사, 활동용 Actor 역조회 등 추가 인덱스는 규모 측정 후 결정한다.

### ProposalPackage · 편집·선택 단위와 가격

| 컬럼 | 타입·기본 | 한글 설명·입력 출처 |
| --- | --- | --- |
| id, workspaceId, proposalId | ID PK, W, ID | 이 문서에서 편집·수락할 영속 키와 부모. itemId와 packageId가 가리키는 같은 행 |
| position | 수 | 1부터 원 배열 순서, 추가는 문서 배타 잠금 후 마지막+1, 빈 문서는 1. 고갈 시 전체 실패 |
| title, description | 문, 문 | 원 양식·서비스 또는 03 입력. 원 양식의 생략 설명은 빈 문자열. 1~200, 0~10000 UTF-16 단위 |
| amountMinor | 장 | USD cent 정수 0..99999999999. 수량 곱셈 없이 행당 한 금액 |
| sourceServiceId, sourceServiceRevision, unit | ID?, 수?, 문? | 양식 행은 모두 NULL, 복사 행은 세 값 필수. 최초 서비스 ID·판본과 fixed/hour/day/item. 편집에도 유지하는 출처, 원본 생존 FK 없음 |
| selected | 논 기본 false | 06 내부 수락 시에만 참으로 변경 가능. 미선택도 보존 |
| createdAt, updatedAt, createdByActorId, updatedByActorId | 시, 시, ID, ID | 최초 생성/추가와 최근 편집 또는 선택 변경의 시각·사람. 생성 때 동일 |

- (proposalId,W) → Proposal(id,W). UNIQUE(id,proposalId,W)로 명령 결과 귀속을 보장한다. UNIQUE(W,proposalId,position)로 중복 차단·순서 조회. 출처 재사용 허용, 양수 순서·금액·출처 조합·판본·문자 길이 상한·시각 순서 CHECK. 패키지 생성과 명시 편집 때에는 title의 trim 후 비공백과 실제 UTF-16 길이도 검사한다. 동일 패키지 편집과 서비스 추가도 한 문서 판본으로 충돌시킨다. 별도 항목 판본은 합계와 발송/수락 경쟁을 대체할 수 없다. 세 출처 열은 모두 NULL이거나 모두 NOT NULL이며 판본 ≥0, 단위는 네 값 중 하나다. selected는 수락 T에서만 false→true, 나머지 행은 갱신하지 않는다. 일괄 선택은 문서 잠금 뒤 고유 요청 ID 집합과 실제 갱신 ID 집합의 양방향 차집합이 비어야 한다.
- 조건부 변경과 같은 T에서 행 수·위치·선택 집합을 재확인한다. 수락 전 선택 0, 수락 뒤 1개 이상과 제출 집합의 일치. 수락 후 행/가격/선택 변경 금지. 전체·선택 합은 `COALESCE(sum(amountMinor::numeric),0)` 및 selected 조건으로 산출한다. 선택 합은 미수락이면 null. 제안 가격 열을 이중 갱신하지 않는다. 원 추가 결과의 ID·판본은 명령에 고정한다. 수락 금액과 내용은 이후 변경할 수 없는 선택 행 자체로 보존한다.

<a id="proposal-mail"></a>
## 3. ProposalDelivery · 발신 의뢰 한 건과 동결한 전달본

05 접수 T의 **영속 발송 대기열**이다. 가변 처리 열과 불변 전달 내용을 한 행에서 분리한다. 별도 메일 queue에만 기록하고 이 업무 행과 이중 쓰지 않는다. 최초와 사용자가 새로 확인한 Sent 알림은 각각 다른 행이다.

| 컬럼 | 타입·기본 | 한글 설명·출처 |
| --- | --- | --- |
| id, workspaceId, proposalId | ID PK, W, ID | 원 전달 ID, 공간과 제안. 재대사·재시도에 같은 ID 사용 |
| membershipId, requestedByActorId, requestedAt | ID, ID, 시 | 접수 당시 소속과 사람, 상대일 계산·접수의 동일 서버 시각 |
| sourceRevision, sourceStatus | 수, ProposalStatus | 확인한 직전 판본과 DRAFTED/SENT 중 하나. 접수한 문서 판본은 sourceRevision+1 |
| subject, message, expirationDate | 문, 문, 일? | 확인한 원 제목·본문과 결정한 만료일. 없음은 NULL. 수신처는 불변 snapshot.recipient.email 하나 |
| snapshotVersion, snapshot | 수 기본 1, J값 | 승인 렌더링 규격과 해당 시점 문서. 하단 구조, 생성 후 불변 |
| provider, dispatchKey | 문, ID UNIQUE | 승인한 공급자·계정 namespace(비밀 제외), 이 전달 전용 불변 외부 중복 방지 UUID. 다른 계정·경로로 자동 전환 금지 |
| state, version, attemptCount | ProposalDispatchState 기본 QUEUED, 수 기본 0, 수 기본 0 | 아래 처리 상태, 처리권/결과 CAS 판본과 마지막 시도 번호. 의뢰인 입력 불가 |
| nextCheckAt, leaseUntil | 시?, 시? | 대기/결과 확인의 다음 착수 하한, 현재 처리권 만료. 수동 증거 대기에는 다음 시각 없음 |
| providerMessageId, receivedAt | 문?, 시? | 공급자 범위 내 검증한 원격 접수 번호(제공 시), 접수 확인 시각. 발송 증거와 구분 |
| sentAt, failedAt, failureCode | 시?, 시?, 문? | 발송 확정 시각 또는 확실한 미발송 종료 시각과 안전한 분류(unavailable 경로 중단, expired 기한 경과, access 권한 종료, declined 명시 거절). 외부 원문 없음 |
| outcome, outcomeAt, outcomeEvidenceId | ProposalReceipt 기본 UNCONFIRMED, 시?, 문? | 실제 도달 미확인 / DELIVERED 도달 확인 / BOUNCED 반송 확인. 검증 결과가 있을 때만 확인 시각과 공급 경로 안의 증거 식별자 |
| updatedAt | 시 | 마지막 로컬 전이 시각. 최초 requestedAt |

- (proposalId,W) → Proposal(id,W), (membershipId,W) → WorkspaceMember(id,W), 사람 FK는 2절. UNIQUE(id,proposalId,W), UNIQUE(W,proposalId,sourceRevision). **부분 UNIQUE(W,proposalId) WHERE state IN ('QUEUED','IN_FLIGHT','UNKNOWN','RECEIVED')** 로 미결 전달 하나. 다른 키도 두 번 발송하지 않는다. 동일 제안의 이력은 sourceRevision 순. INDEX(nextCheckAt,id) WHERE nextCheckAt IS NOT NULL과 (leaseUntil,id) WHERE leaseUntil IS NOT NULL은 대기/중단 건 탐색용. providerMessageId를 제공하면 비어 있지 않아야 하며 제공 계정 범위까지 provider에 포함해 (provider,providerMessageId) 부분 UNIQUE WHERE providerMessageId IS NOT NULL. 공급자가 유일성을 보장하지 않으면 그 값만으로 대사하지 않고 연동 계약을 먼저 수정한다.
- snapshot v1은 01 detail의 **문서 부분만** 담는다. id·revision(직전)·title·currency·sections·packages(원 순서)·totalMinor·sender·recipient·templateCover·brand·style·firstSentAt(기존 최초 발송의 UTC 시각 또는 null)과 메일 렌더에 필요한 language(ko/ja/en)·routeVersion(불변 발신/렌더 구성 UUID)를 고정한다. 문서의 과거 만료값 대신 행의 expirationDate를 사용한다. 당시 contentVersion·templateId·templateVersion을 함께 담아 고정 그림을 복원한다. 파일은 새 DELIVERY의 AssetRef로 대체하고 숨긴 이미지는 제외한다. 원 소속·로그인 자격·과거 발송 메시지 배열·원 명령 지문을 넣지 않는다. 참조 소유자·표시 권한과 렌더 입력의 숫자·이름·원문·순서를 T 안에서 대조한다. 파일 수신·렌더링·공급자 호출은 T 밖에서 이 입력에 한정한다. 숨긴 그림은 style.hideCover=true, style.cover=null이며 기본 그림 존재 표시는 그대로 둔다. 승인된 변환기·고정 자원·템플릿 판본과 본문/파일 의미를 재현할 수 있어야 한다. 읽기 권한과 저장 암호화·백업·폐기·대사 접근은 분리한다(Q-005·023·027).
- CHECK 양수 snapshotVersion=1, 두 문자열 길이·비공백과 제목 헤더 삽입 금지, 일 범위, 원 판본 0..2147483645(접수와 종료 두 번 증가 여유), 판본·시도 수 비음수, requestedAt ≤ updatedAt. 처리 시각은 로컬 증거 확인 UTC로 기록하며 외부 시계값으로 순서를 덮지 않는다. RECEIVED는 receivedAt 필수, SENT와 sentAt 존재는 동치, FAILED만 failedAt·failureCode 둘 다 필수, 나머지는 해당 종결 열 NULL. 받은 번호·시각은 증거가 있으면 유지, QUEUED 최초에는 둘 다 없음. SENT 외 도달 결과는 UNCONFIRMED, 이 값이면 outcomeAt·outcomeEvidenceId 모두 NULL, 나머지는 둘 다 필수이며 공백 없는 키와 outcomeAt ≥ sentAt. QUEUED는 nextCheckAt 필수. 종결은 다음 처리·lease 없음. lease는 처리 중인 IN_FLIGHT 또는 판정 중인 RECEIVED/UNKNOWN에만, nextCheckAt과 동시 설정 금지. IN_FLIGHT는 lease 필수. 유효한 시각과 시도 번호·행 존재의 일치는 T에서 검사한다.
- providerMessageId가 있으면 receivedAt 필수다. 최초 또는 안전 재대기 QUEUED와 IN_FLIGHT는 원격 접수 증거가 없고, UNKNOWN은 접수를 확정하지 못한 상태다. 세 상태의 receivedAt·providerMessageId는 모두 NULL이다. SENT는 접수 시각을 별도로 알지 못해도 가능하다. 이때 검증된 메시지 번호가 있으면 늦어도 발송 확인 시각에 접수 사실도 확인한 것으로 기록한다. RECEIVED에서 종결해도 기존 접수 근거를 지우지 않는다. 모든 관찰·종결 시각은 requestedAt 이상이고 updatedAt 이하, 접수와 종결이 모두 있으면 receivedAt은 해당 종결 시각 이하이다.

### ProposalDeliveryAttempt · 외부 호출과 조회의 처리권 및 증거

한 전달에 0..N회. lease 회수로 마지막 결과만 남기면 이전 실행자가 외부에서 성공한 사실을 대사할 수 없다. 본문·파일·이메일을 복제하지 않는다.

| 컬럼 | 타입·기본 | 한글 설명·출처 |
| --- | --- | --- |
| workspaceId, proposalId, deliveryId, number | W, ID, ID, 수 | (deliveryId,number) PK, 1부터 부모를 잠그고 할당. 부모의 비부분 3열 UNIQUE로 (deliveryId,proposalId,W) FK |
| kind, claimVersion | ProposalAttemptKind, 수 | SUBMIT 최초/증명된 안전 재시도, LOOKUP 결과 확인만. 획득 직후 부모의 증가 판본 |
| claimedAt, leaseUntil, endedAt | 시, 시, 시? | 획득·처리권 마감·로컬 판정 시각. 앞 두 시각은 고정, 처리 중만 종료 NULL |
| submitAuthorizedAt | 시? | 준비를 마친 현재 SUBMIT의 외부 제출 허가 시각. NULL은 이 시도에서 제출 금지, 값이 있으면 호출 가능성이 생겼다는 뜻 |
| result, evidenceId, observedAt | ProposalAttemptResult 기본 OPEN, 문?, 시? | OPEN 진행, NOT_SENT 미제출 확증, UNCERTAIN 불명, RECEIVED 접수, SENT 발송, FAILED 미발송 종결, LOST 처리권 소멸. 공급자가 제공하는 검증 가능한 사건 식별자와 근거 확인 시각 |
| lateResult, lateEvidenceId, lateMessageId, lateObservedAt | ProposalAttemptResult?, 문?, 문?, 시? | LOST 또는 UNCERTAIN 뒤 도착한 원 호출의 단일 검증 결과와 선택 증거 키·원격 메시지 번호·확인 시각. 부모 전이를 직접 수행하지 않는다 |

- UNIQUE(deliveryId,claimVersion), 부분 UNIQUE(deliveryId) WHERE result='OPEN'. CHECK number·claimVersion 양수, claimedAt < leaseUntil, 종료·관찰 시각은 획득 이상, OPEN은 결과 관련 모든 선택 열 NULL이고, 나머지는 endedAt 필수다. LOST는 endedAt ≥ leaseUntil, 일반 증거 열 NULL. 그 외 종료는 observedAt 필수, observedAt ≤ endedAt < leaseUntil. 지연 열은 모두 NULL 또는 LOST 또는 UNCERTAIN에 한해 최종 관찰값(OPEN·LOST 제외)·시각 필수, ID는 공급 시만. 같은 결과를 다시 읽는 LOOKUP이 있어 evidenceId 자체를 시도 UNIQUE로 쓰지 않는다. 불일치 증거는 자동 덮어쓰기와 자동 재발송을 중지하고 대사한다.
- submitAuthorizedAt은 SUBMIT에서만 claimedAt 이상·leaseUntil 미만으로 한 번 설정하며 종료 시각을 넘지 않는다. LOOKUP은 항상 NULL이다. SUBMIT의 RECEIVED·SENT·UNCERTAIN 및 늦은 제출 증거에는 사전 허가가 필요하다. 늦은 LOOKUP은 허가 열을 쓰지 않는다. LOOKUP에서 NOT_SENT를 쓰지 않으며 미발송 종결 근거가 부족하면 UNCERTAIN이다. OPEN·종료·LOST별 열 조합 전체를 IS TRUE로 닫는다. 모든 지연 열은 한 묶음으로, 값이 있으면 lateObservedAt ≥ endedAt, 두 선택 식별자는 있을 때 비공백이다. 외부 판정은 증거 ID 또는 동일 원격 건을 재확인할 수 있는 공급자 근거가 있어야 한다. 단순 문자열 성공 응답으로 확정하지 않는다.
- 업무 조회와 처리자 모두 검증된 결과만 반영한다. 폴링·대사 경로를 기본 후보로 두고 별도 외부 수신 HTTP를 전제하지 않는다. 이벤트 수신이 필수라면 공급자 범위·서명·이벤트 ID 원자 중복 방지·순서 역전·시각과 보존을 계약 확정 전에 추가 심사한다. 미구현 경로로 성공을 확정하지 않는다.

<a id="proposal-dispatch"></a>
### 외부 전이와 실패 순서

| 처리 전 | 행동 주체와 조건 | 같은 T로 남길 값 | 실패·재개 |
| --- | --- | --- | --- |
| 없음 | 05의 현 Owner, T2에서 허용 판본·유효일 확인 | QUEUED, 요청 시각=nextCheckAt, 시도 0, 전달본·파일·202 결과 | 미확정은 원 키 대사 |
| QUEUED | 내부 발신 처리자, 현재 시각 ≥ nextCheckAt일 때 최신 권한·기한·문서 확인 | SUBMIT 1건 OPEN과 IN_FLIGHT, lease 설정·nextCheckAt 제거. 제출 전 영구 거절이 확실하면 새 시도 없이 FAILED와 문서 종료 갱신 | 검사 장애는 대기 유지. 미제출 확정 전에는 FAILED 금지 |
| IN_FLIGHT | 현재 처리자가 유효 lease 안에 검증한 허가 전 중단 또는 제출 결과 | OPEN → RECEIVED/SENT/FAILED/UNCERTAIN/NOT_SENT. 부모는 각각 RECEIVED/SENT/FAILED/UNKNOWN/안전한 재시도일 때만 QUEUED | 소멸 시 LOST. 제출 허가 전이면 QUEUED, 허가 후면 UNKNOWN. 미제출·재시도 안전성이 불확실하면 UNKNOWN |
| UNKNOWN·RECEIVED | 내부 대사자만 예약 시각 도래 또는 승인된 증거 재판정 시 LOOKUP 처리권 획득. 원 사용자 권한을 대신해 새 제출 불가 | 조회(또는 확보된 지연 증거 확인)에는 같은 상태에서 OPEN·lease, 완료 시 검증한 RECEIVED/SENT/FAILED(명시적 최종 미발송 증거 필요). 불충분하면 시도 UNCERTAIN과 부모 직전 상태 유지 | 기한 경과는 LOST, 원 상태 유지. 접수된 건을 QUEUED로 되돌리지 않는다 |
| SENT·FAILED | 실행 종결. SENT에서만 미확인 도달 증거를 내부 대사자가 현재 판본으로 한 번 반영 | 도달/반송 근거가 검증되면 outcome·outcomeAt·outcomeEvidenceId와 version·updatedAt만 변경 | 같은 증거 무효과, 모순은 대사. 종결을 재개하지 않는다 |

표의 착수·종결·회수는 각각 전달 version을 1 올린다. 모든 종료/회수에서 lease를 지우고 다음 대기 시각 또는 수동 대기 NULL을 정한다. LOST·UNCERTAIN 지연 기록은 해당 시도에만 조건부 반영한다. 정해진 횟수·시각·판본의 범위를 넘기기 전에 새 착수를 멈추고 진행 시도 종료·후속 대사에 필요한 증가 여유를 확보한다. 도달 근거는 검증된 발송 결과와 함께 오거나 기존 공급자 상태 조회에서 나중에 올 수 있다. 후자는 발신 처리권 없이 DB 밖에서 읽기만 하고, 전달·공급자·원격 요청과 증거를 대조한 뒤 미확인 조건으로 반영한다. 신뢰할 근거가 없으면 UNCONFIRMED를 유지한다. 조회 중복에 외부 효과가 있거나 서명 검증·기한·유일성을 입증하지 못하면 이 경로를 열지 않는다.
- IN_FLIGHT에는 정확히 한 OPEN SUBMIT, UNKNOWN/RECEIVED의 lease가 있으면 정확히 한 OPEN LOOKUP, 그 외 OPEN 0이다. 부모의 lease·attemptCount·version은 OPEN의 leaseUntil·number·claimVersion과 일치해야 한다. 종료·회수 전이로 OPEN을 닫은 뒤에만 다음 번호를 쓴다. 첫 착수 전 attemptCount=0이고 이후 최대 number와 실제 시도 수는 attemptCount와 일치하고 이전 번호를 재사용하지 않는다. 획득 전 판본에 획득·종료·도달 확인 여유가 없으면 자동 착수 중단과 대사 대상으로 둔다. 정수 덧셈 전에 bigint로 상한을 검사한다.

1. **접수**. 05의 T2에서 갱신 가능한 문서·기간·필수 자산과 전체 금액을 검사한다. 전달 행과 자산 참조를 만들고 문서 revision+1, 명령 APPLIED를 같이 확정한다. 상태·원 만료일은 그대로 두고 열린 전달의 존재로 편집·발송·06을 막는다. 실패하면 행·참조·판본 모두 rollback. commit 뒤 처리자 알림이 사라져도 DB 대기 건을 찾는다. 공급 경로·콘텐츠가 미승인이면 신규 접수 전 차단한다.
2. **착수 T**. 처리 후보는 잠금 없이 찾고 5절 정방향으로 재확인한다. 새 제출은 같은 의뢰인의 계정 활성·원 M/A·현재 N+O+J와 P/C, 문서 판본·상태·만료·보관·파일·실행 가능 경로를 다시 확인한다. 기한은 전달 행에서 확정한 expirationDate로 검사한다. 부모 CAS와 OPEN 한 건, number=attemptCount+1·lease·version+1을 함께 저장하고 commit한다. 발신 전에는 원 요청자의 세션 토큰을 보관하지 않는다. 05 commit 전 로그아웃은 거절, 이미 승인된 의뢰는 단순 창 닫기·로그아웃으로 취소되지 않는다. 업무 권한 회수·계정 정지·기한 경과가 선행하고 미제출이 확실하면 FAILED로 닫는다. 자격이나 파일 **조회 장애**는 거절 증명이 아니다. OPEN을 처음 만든 조건부 쓰기의 반환값을 받고 착수 commit까지 확인한 내부 실행만 그 번호를 사용한다. 단순 후보 SELECT·프로세스 재시작·commit 불명으로 기존 OPEN을 인수하지 않는다. LOOKUP도 같은 번호 규칙이며 제출 허가는 없다.
3. **제출 허가와 외부 호출**. SUBMIT만 해당한다. 처리자는 짧은 인가 후 외부 저장소에서 이 전달에 귀속된 파일만 읽고 승인된 routeVersion으로 발송 자료를 준비한다. 파일 접근마다 현재 자격·소유·처리권을 확인한다. 저장소 결과 불명은 5-5로 대사한다. 실제 제출 직전 짧은 T에서 2번 조건과 해당 OPEN과 부모 attemptCount=number·version=claimVersion·유효 lease를 다시 잠가 검사하고, submitAuthorizedAt IS NULL인 시도 한 행을 조건부 갱신한다. 부모 상태·version은 그대로다. 허가 CAS는 바뀐 한 행을 반환해야 한다. 이 변경의 commit 성공을 직접 확인한 호출자만 T 밖에서 **한 번** 제출한다. 허가 commit 불명, 재기동, 이미 값이 있는 시도, 마감 후에는 호출하지 않는다. SDK·전송 계층의 숨은 자동 재시도도 금지한다. 허가 전 일시 준비 실패는 유효 처리권 안에서 NOT_SENT와 QUEUED·다음 시각으로 닫는다. 영구 거절은 시도와 부모를 FAILED로 닫고 문서 판본을 함께 갱신한다. 허가 직후 회수·정지·자정이나 프로세스 중단은 외부 접수와 원자화할 수 없다. 제출 가능성이 생긴 건은 증거로만 판정한다.
4. **결과 T**. 문서→전달→시도 순 잠금 후 attemptCount=number·claimVersion=version·OPEN·DB 판정 시각 < leaseUntil과 대상·증거 일치 조건으로 한 번만 닫고 처리 판본을 올린다. 검증된 공급자 접수만이면 RECEIVED, 발송 자체가 확인되면 SENT. RECEIVED·UNKNOWN은 LOOKUP만 착수 가능하며 원 상태로 확인 중임을 유지한다. 실제 발송 확정 시 문서의 sourceRevision+1과 원 상태, 유일한 진행 건을 검사하고 status=SENT, expirationDate=이번 값, revision+1과 함께 고정한다. 동시에 받은 도달 근거는 함께, 이후 도달·반송은 별도 증거로 전달 행만 조건부 갱신한다. 최초 발송일과 전체 전달 이력을 유지한다. 실패가 입증된 종료는 FAILED와 문서 잠금 해제용 revision+1만 확정한다. 재발송 실패로 이전 Sent·만료일·이력을 없애지 않는다. 실행 후 회수된 의뢰인도 **내부 대사**를 차단하지 못한다. 증거 보존과 사용자 조회는 다른 권한이다. 종료 T가 실패하면 외부 호출을 반복하지 않고 5번에 따른다.
5. **복구**. DB 저장 실패·타임아웃·처리권 경과·외부 성공 후 commit 불명은 기존 전달/시도를 다시 읽는다. 미종결 lease가 만료되면 잠금으로 LOST 처리와 판본 증가·lease 해제, IN_FLIGHT는 허가가 없으면 QUEUED로 회수하고 있으면 UNKNOWN, LOOKUP은 직전 상태를 유지한다. 늦은 응답은 지연 증거 한 번만 기록하고 현 처리자가 검증해 새 판정 T로 반영한다. 허가 없는 LOST는 해당 번호의 허가 CAS가 영구 차단되므로 뒤늦은 제출이 불가능하다. 허가가 있으면 소멸만으로 재제출하지 않는다. 허가 후에는 일시 미제출이 확실하고 이전 실행자의 뒤늦은 제출까지 차단되며 공급자 멱등 범위·유효기간이 충분할 때만 동일 키·동일 전달로 QUEUED 복귀가 가능하다. 단순 조회 부재는 미제출 증거가 아니다. 기한·조회·취소 보장 부족 시 새 키·다른 공급자로 우회하지 않는다. 재조회 가능하면 nextCheckAt을 정하고 한계 초과나 상충·증거 부족은 자동 호출을 멈춰 미결로 보존한다. 정책상 장기 차단 해소와 증거 대사·늦은 도달 결과 처리 절차는 연동 전 필수다. 서버 장애 중에도 진행된 발송을 두 번째 메일로 보상하지 않는다. 결과 근거가 아직 없는 열린 건만 중단 상태에서 재대사한다. 허가 후 안전 재시도는 현재 SUBMIT이 미제출을 확인하고 처리권 안에서 끝나는 경우에만 자동으로 예약한다. 이미 UNKNOWN인 건은 추측 재시도 없이 검증된 발송 또는 미발송 종결을 기다린다.

### 외부 증거의 판정 경계

- **동일 전달**. provider의 계정 범위와 dispatchKey를 고정한다. 처리자 간에 먼저 확보한 번호를 외부 중복 방지 키로 쓰지 않는다. routeVersion은 승인한 발신/회신 주소·도메인 정책·본문 표현기·고정 리소스·전송 규격을 가리킨다. 비밀·세션 토큰은 담지 않는다. 문서 sender.email이 곧바로 공급자 From이 될 수 없다. 05 당시의 언어·원문·파일·금액과 정해진 날짜 기준만 사용한다. 최초 제출용 firstSentAt은 null이며 미래의 성공 시각을 미리 찍지 않는다. 공급자의 멱등 비교 대상에 포함되는 헤더·바이트까지 동일하게 재현할 수 없으면 자동 재제출을 허용하지 않는다.
- 공급자가 발급한 실제 식별자와 지연된 메시지 번호는 같은 provider·전달의 검증된 근거에서만 채운다. 기존 값과 다르거나 다른 전달의 번호와 충돌하면 해당 결과 T를 되돌리고 기존 근거를 유지하며 대사한다. 다른 전달로 성공을 이전하지 않는다.
- **미발송 판단**. 허가 후의 NOT_SENT→QUEUED 또는 FAILED로 잠금을 풀기 전에 **모든 앞선 제출 가능성**을 닫아야 한다. 공급자의 확정 거절/취소 등 최종 근거와 지연된 기존 호출까지 무효가 될 보장이 필요하다. 단순 조회 부재·타임아웃·키 기한 경과·lease 만료·주소 반송은 그 증거가 아니다. RECEIVED에서 FAILED로 가려면 접수 뒤 실제 발송 없이 끝난 동일 건임을 입증한다. 이미 발송된 건의 반송은 SENT/BOUNCED다. 안전한 동일 키 재시도의 유효 기산점·남은 기간과 허용 횟수를 입증하지 못하면 자동으로 대기열에 돌려놓지 않는다.
- **확인과 뒤늦은 결과**. 메시지 번호가 남지 않은 외부 성공은 원 계정과 dispatchKey로 조회하거나 승인된 외부 증거와 대사한다. 간접 ID만으로 다른 요청에 귀속하지 않는다. 열린 시도의 마감과 응답이 겹치면 잠금 후 현재 시각을 보고 먼저 LOST로 회수한 뒤 늦은 증거를 같은 번호에 기록한다. 이미 LOST이거나 원 호출을 UNCERTAIN으로 닫은 뒤 응답이 온 경우도 해당 번호의 빈 지연 열에만 쓴다. lateObservedAt은 증거를 기록한 로컬 시각이다. 종결 후 지연된 상충 근거는 원 상태를 재개하지 않고 별도 대사한다. 동일 근거 반복은 무효과다. 오래된 접수로 SENT를 되돌리거나 서로 모순된 근거를 도착순으로 채택하지 않는다. 미확정 증거는 보호된 대사 경로로 격리하고, 최신 LOOKUP만 부모 전이를 수행한다. 외부 확정 후 DB 실패는 동일 번호의 결과 기록을 재시도하되 이전 처리권으로 업무를 갱신하지 않는다.
- **가동 조건**. 제출 중단 시 발신자와 대사자를 분리해 신규 제출을 차단한다. nextCheckAt·leaseUntil 도래 건을 각 인덱스 순으로 소량 탐색한 뒤 잠금 아래 다시 판정한다. 권한 조회 장애 등에는 재확인 간격·상한을 적용한다. 계정·권한 회수 뒤의 LOOKUP은 내부 대사 권한으로만, 제출·새 파일 열람 없이 한다. UNKNOWN/RECEIVED에서 증거가 없으면 nextCheckAt=NULL과 lease 없음으로 자동 조회를 중지한다. 승인 증거를 확보한 뒤 LOOKUP으로만 다시 판정한다. 미결 동안 문서 읽기는 유지하고 시간 경과로 쓰기를 풀지 않는다. 외부 조회·멱등·늦은 호출 차단·증거 보존·수동 대사·장기 잠금 해소 절차가 불충분하면 Q-027 검증 전 실제 경로를 열지 않는다. 공급자/키 교체나 복원 시 구 실행자 차단과 외부 접수·발송 이력 대사 전에는 QUEUED도 실행하지 않는다.

<a id="proposal-command"></a>
## 4. ProposalCommand · 한 소속이 제출한 의도와 확정 결과

| 컬럼 | 타입·기본 | 한글 설명·출처 |
| --- | --- | --- |
| workspaceId, membershipId, actorId, intentHash | W, ID, ID, 지문 | PK(W,membershipId,intentHash). 원 M·사람 FK와 동일인 검사는 3절과 동일. 02~06 공통 키 공간 |
| operation, state | ProposalOperation, ProposalCommandState 기본 BOUND | CREATE 생성, UPDATE_ITEM 편집, COPY_SERVICE 추가, STYLE 표현, SEND 접수, EXPIRATION 만료일, ACCEPT 내부 수락, ARCHIVE 보관. 네 상태는 아래 표 |
| bindingVersion, keyVersion, bindingHash, executionHash | 수?, 수?, 지문?, 지문? | 입력 규격과 목적별 키 묶음 판본, 입력 결합과 원 실행 문맥 검증값 |
| clientId, projectId, proposalId, expectedRevision | ID?, ID?, ID?, 수? | 현재 결과 접근 재검사용 고객·P와 원 문서·기대 판본. 신규 제안 ID는 확정 후에만 존재 |
| guard | J값? | BOUND 재개 판정용 최소 전제만 보관. 아래 형식. 원 요청 재구성용 아님 |
| resultRevision, packageId, deliveryId | 수?, ID?, ID? | 최초 반영 판본, 변경 패키지 또는 접수한 전달 ID |
| createdAt, executeBefore, replayUntil, endedAt, retiredAt | 시, 시, 시, 시?, 시? | T1 결합 시각과 실행/결과 마감, 적용/미적용 종료와 결과 파기 시각. 서버 정책으로 고정, 재시도로 연장 없음 |

- (projectId,clientId,W) → Project(id,clientId,W), (proposalId,W) → Proposal(id,W), (packageId,proposalId,W) → ProposalPackage(id,proposalId,W), (deliveryId,proposalId,W) → ProposalDelivery(id,proposalId,W). nullable 복합 FK는 MATCH SIMPLE과 아래 전열 CHECK를 같이 적용한다. P/C와 문서 일치는 잠근 부모에서 검사한다. UNIQUE(W,proposalId) WHERE operation='CREATE' AND state='APPLIED', UNIQUE(deliveryId) WHERE deliveryId IS NOT NULL, INDEX(W,proposalId) WHERE proposalId IS NOT NULL, INDEX(executeBefore,W,membershipId,intentHash) WHERE state='BOUND'와 replayUntil 기준 APPLIED/CLOSED용 부분 인덱스를 둔다. 결과 확인·마감·파기·참조 조사에 쓰고 입력 전문 인덱스를 만들지 않는다.
- **행 CHECK**. createdAt < executeBefore < replayUntil. 파기 전 clientId·projectId·두 양수 규격·bindingHash 필수. CREATE는 expectedRevision 항상 NULL, proposalId는 APPLIED 때만 필수. 나머지는 파기 전 proposalId·expectedRevision 모두 필수. APPLIED만 resultRevision 필수(CREATE=0, 그 외 기대+1을 bigint로 비교), 이때에만 UPDATE_ITEM/COPY_SERVICE는 packageId, SEND는 deliveryId 필수. 그 외 결과 열은 모두 NULL. 원장 FK 때문에 문서가 원장을 부모로 참조하지 않는다.
- 파기 전 CREATE 이외의 expectedRevision은 0..2147483646, SEND는 2147483645까지다. CREATE의 미적용 행에는 새 ID가 없어야 한다. 실행 지문·guard는 BOUND에서만 둘 다 존재, 종료 세 상태의 endedAt은 필수다. RETIRED는 4절 표의 보존 열 이외 전부 NULL 조건으로 분리한다. 부분 유일키는 FK 대상으로 쓰지 않는다.

| 허용 전이 | 남는 값과 판정 |
| --- | --- |
| 없음 → BOUND | 현재 권한·입력과 실행 전제 확인 후 T1 독립 commit. executionHash와 guard 필수, endedAt·retiredAt NULL |
| BOUND → APPLIED | T2 업무·이력과 공동 확정. createdAt ≤ endedAt < executeBefore, 실행 지문·guard 제거. SEND에서는 202 접수 사실까지만 증명 |
| BOUND → CLOSED | 같은 의도 잠금 뒤 마감 또는 불가역 판본 충돌 등 미적용이 입증되면 종료. endedAt ≥ createdAt, 실행 지문·guard 제거. 응답 소실·이탈·일시 오류·재로그인만으로 닫지 않음 |
| APPLIED/CLOSED → RETIRED | retiredAt ≥ max(endedAt,replayUntil). 원 PK·actorId·operation·상태와 시간만 남기고 나머지 NULL. 다른 상태는 retiredAt NULL. 되살리거나 늦게 적용하지 않음 |

**지문과 호환**. intentHash는 ASCII PROPOSAL-INTENT + 0 바이트 + UUID 네트워크 순 16바이트의 SHA-256. 입력과 실행은 별도 서버 키로 HMAC-SHA256. v1은 공백 없는 UTF-8 JSON 배열, JSON.stringify 문자열 이스케이프, 소문자 UUID, 판본은 선행 0 없는 십진 문자열, boolean/null은 JSON 값이다. `[PROPOSAL-INPUT,v1,W,M,operation,경로 문서ID 또는 null,기대 판본 또는 null,입력 묶음]`과 `[PROPOSAL-EXEC,v1,W,M,intentHash 소문자 hex,User.id,A,최초 M 판본,sessionId,loginVersion]`을 사용한다. 구분자와 v1은 문자열이다. refresh 회전·request ID는 제외한다.

| 명령 | 입력 묶음(순서 고정) | guard v1 JSON 객체의 필수 키 |
| --- | --- | --- |
| CREATE | [templateId,templateVersion,clientId,projectId,observation] | templateId,templateVersion,observation. 01의 재현 가능한 비교값, 의도는 이 행의 intentHash로 비교, 인증 자격 없음 |
| UPDATE_ITEM | [itemId,정리 전 title,description,price] | itemId |
| COPY_SERVICE | [serviceId,serviceRevision] | serviceId,serviceRevision |
| STYLE | [theme,title,headerText,bodyText,background,border,borderWidth,customTitle,customHeader,coverAssetId,hideCover]. 색=[대문자 hex,alpha], 수치=유한 JSON 수의 JS 표준 직렬화, 음의 0은 0 | coverAssetId(없으면 null) |
| SEND | [subject,message,만료 배열,language]. 만료 배열은 [none], [date,일], [relative,days 정수] 중 하나 | expiration(동일 만료 배열) |
| EXPIRATION / ACCEPT / ARCHIVE | [expirationDate 또는 null] / UUID 바이트순 중복 제거한 packageIds 배열 / 빈 배열 | 각 {}. 패키지는 T1에서 검사하고 문서 판본으로 보호 |

숫자 표현을 제외한 텍스트·개행·결합문자 그대로, 가격 표기의 선행 0도 보존한다. 규격 변경 전 기존 입력 parser·관찰 비교키·지문 키와 테스트 벡터를 보존한다. 키 교체는 새 결합부터, 알 수 없는 판본은 차단·대사한다. 원 요청·제출 키·메시지·인증 토큰을 원장에 담지 않는다. 파기 행의 실제 삭제는 이전 요청 재접수 차단과 복구 수단이 승인된 뒤에만 가능하다. 행을 없애고도 410·중복 방지가 영구 보장된다고 가정하지 않는다. 실행/결과 기간과 키 보존은 Q-004·005·026의 확정 조건이다.
- guard에는 표에 나열한 키만 둔다. UPDATE_ITEM의 제목은 trim 전 입력을, 가격은 FE가 외곽 공백을 뺀 wire 원문을 묶는다. STYLE은 검증 후 대문자 6자리와 플래그, ACCEPT는 모든 원소 검증 뒤 고유 ID 집합을 결합한다. 같은 입력의 정의를 판본별로 유지한다. X-Proposal-Intent로 01을 읽어도 원장 행은 생기지 않는다. 제안 요청 지문과 외부 dispatchKey는 교환하지 않는다. 검증키 유실은 미적용 증거가 아니다. 해석·결합 실패를 구 규격으로 확인할 수 없으면 원장과 업무 결과를 보존하고 503으로 중단한다.

<a id="proposal-tx"></a>
## 5. 처리 순서·협력·복구

1. 단일 NestJS 내 Proposals application이 검증된 사용자와 행위, 필요한 ID와 TransactionManager가 제공한 동일한 불투명 TransactionContext를 전달한다. 각 모듈의 읽기 전용 provider는 명령 조정자를 다시 주입하지 않는다. Auth.CurrentSession·허용 계정 주소 확인, Workspace.RequireAccess, Projects.ProjectScope, Company.DocumentDefaults, Clients의 고객·기본 담당자 조회, Services.ReadForProposal, Assets.AssetBinding은 각자 소유 행과 조건을 반환한다. Services의 선택지 조회와 Assets의 바이트 인가는 별도 Proposals 읽기 port에서 허용 여부·대상/판본만 얻는다. 인증·권한·실행 가능 상태를 분리한다. domain/application에는 HTTP·Prisma·저장소·메일 SDK 타입을 노출하지 않는다.
2. **일반 01**. 짧은 읽기 전용 REPEATABLE READ로 허용 목록·연결명·합계 또는 동일 상세와 파일 식별자를 읽는다. 닫은 뒤 잠금을 허용한 새 READ COMMITTED T에서 같은 로그인·M·W.accessRevision·P 접근 및 노출하는 문서/전달 판본과 참조를 집합으로 비교한다. 정적 생성 관찰도 같은 원본을 다시 확인한다. 변경 시 오래된 값을 반환하지 않고 한 번 재조회, 지속 변경은 409. 목록의 새 행은 다음 조회에서 보인다. 비공개 값·자격 변경이면 폐기한다. 결과 조회는 아래 순서로 짧은 READ COMMITTED, 업무 DML·실행·마감·기간 연장 없이 현재 권한과 원장/결과를 함께 읽는다.
   - 01의 재검사에는 목록·상세의 P 이름/순서 원본과 필요한 C 귀속, 상세의 최근 전달 ID·version, delivery의 해당 전달 version, create-context의 발신 조합·양식 공급 판본을 포함한다. 문서 판본만으로는 처리권·도달 상태 변화를 검출할 수 없다. 목록과 카드에는 개별 전달 잠금이 필요 없다. 허용 행에 한해 집합 비교하고 권한 변화가 의심되면 이전 응답을 내보내지 않는다.
3. **순서**. T1·T2·원장 마감/파기와 결과 조회는 각각 READ COMMITTED. 시작에 [공통 의도](../API-SPEC/COMMON.md)별 transaction advisory 잠금 한 개(UTF-8 JSON 배열 ["PROPOSAL-LOCK",W,M,intentHash 소문자 hex]의 SHA-256 앞 8바이트 signed big-endian, W·M은 소문자 UUID 문자열). 충돌은 대기만 늘리고 전체 PK로 일치 판정한다. T1/T2는 배타, 조회는 공유·짧은 대기 상한, 마감/파기는 사전 탐색 후 키별 배타. 고객·프로젝트 선저장과 ASSET-01 수신은 각각 독립 종료하므로 잠금을 겹쳐 잡지 않는다. 처리자는 3절의 부모 잠금과 전달·시도 CAS를 사용하며 제출 잠금을 뒤늦게 얻지 않는다.
4. 선조회로 필요한 집합을 계획하고 **User·자격 → W → M·사람 A → P·접근 → 회사·필요한 설정 → C·담당자 → 제안·패키지 → 필요한 서비스 → 전달·시도 → AssetObject → AssetLink → 기기·세션 → 원장** 순서, 같은 종류는 UUID 바이트순(시도는 번호순)이다. 부모와 권한은 FOR SHARE, 접근 변경자는 W 배타, T2 변경 문서·변경 행과 파일 참조 쓰기의 원본은 처음부터 FOR UPDATE. 마감·파기도 의도 후 원장 순서다. 신규 문서·패키지·전달은 부모가 확보된 다음에 생성하고 새 참조를 잇는다. 보이지 않는 신규 행을 잠그지 않는다. 02·04·05에서 새 소유 ID를 미리 할당하고 불변 snapshot용 새 refId도 같은 T에서 확보해, 소유 행→링크→최종 대응 검사 순으로 저장한다. 새 부모 등 중간 변경은 뒤의 검사 실패 시 모두 rollback한다. FK에 의한 숨은 역순 잠금을 피하도록 기존 참조 부모도 선확보한다.
   - 결과 조회/재생은 의도 잠금 후 원장을 일반 SELECT하여 대상과 규격을 먼저 계획한다. APPLIED는 원 업무와 확정 결과만, BOUND의 실행 가능 여부는 guard의 원본까지 정순으로 얻는다. 재검사에서 집합이 바뀌면 처음부터 다시 계획한다. 신규 행은 FK 부모 선확보 후 저장한다. 05의 미결 조회와 06의 선택 검사는 문서 잠금 후 새 문장으로 검사하며 동일 문서의 신규 시도·종료도 문서부터 잠근다.
5. 잠금 대기 후 새 문장에서 **현재 요청이 인증한** 로그인 세대·기기·활성 계정·M 귀속과 판본·사람·실제 현재 권한을 확인한다. 최초 BOUND 실행 세대와의 일치는 실행 재개에만 필요하다. 정상 완료된 같은 요청은 현재 결과 접근과 결합만 비교하고 원본 생존·수정 가능 여부보다 먼저 복구한다. 새 실행은 T1에서 필요한 원본·기대 판본과 입력을 검증해 BOUND 등록(동시 최초 PK 충돌은 전체 rollback 후 기존 키 재판정), T2에서 같은 의도 잠금을 다시 얻고 권한·세대·판본·guard·원문과 모든 관계를 재검사한다. 현재 권한 확인 후에는 보존 기한부터 판정한다. 파기된 원장은 원 M·사람과 현재 N+O를 확인해 410만 주며 과거 대상은 노출하지 않는다. 기한 내 원장이 있으면 그 규격으로 결합을 비교한 뒤 APPLIED 재생, CLOSED 거절, BOUND 재개 검사를 구분한다. 현재 시각은 대기 전 transaction 시작값을 쓰지 않는다. 최종 DB 시각이 실행 마감 미만인 BOUND 조건부 갱신과 문서 INSERT/조건부 갱신은 각 1건, 하위 변경은 요청한 정확한 집합이어야 한다. 이 시점에 세션 만료·임시 파일 사용기한·05 날짜도 재판정한다. 05의 requestedAt은 마지막 인가 후 한 번 정한 접수 시각이다. 최종 검사까지 UTC 일자가 바뀌어 상대일 계산이 달라지거나 날짜가 만료되면 T2를 되돌리고 새 시각으로 재판정한다. 처리 완료 판정 시각은 이 DB 변경 시점이며 commit 전 성공 응답은 없다.
   - T1이 끝난 뒤 동시 요청의 T2가 먼저 확정될 수 있다. 뒤의 T2도 잠금 직후 동일한 기한·결합·상태 분기를 처음부터 적용한다. result는 원장과 문서의 P/C, 해당 packageId의 문서 귀속과 출처 열 조합, SEND의 전달 sourceRevision·의뢰인과 202 판본을 대조한다. 원 입력이 있는 명령 재생에서만 UPDATE_ITEM의 itemId, COPY_SERVICE의 출처 ID·판본 등 요청값까지 비교한다. 해당 원본·활성 양식·현재 파일로 과거 결과를 재구성하지 않는다. 원 요청을 받지 않는 result는 원장·현재 대상만 검사하며 canResume은 실행 승인으로 쓰지 않는다.
6. T2의 거절·교착·부분 실패는 그 T 전체를 되돌린다. 잠금 집합 변경은 역순 획득 없이 다시 계획한다. 교착/직렬화 등 rollback이 확실할 때만 같은 입력·키로 해당 T 전체 1회 재시도, 타임아웃/commit 불명은 원 결과부터 확인한다. 마감 처리자는 같은 잠금과 현재 BOUND 조건으로만 닫는다. 승인된 보안·업무 증거는 해당 T에서 남기고 로그 전송 실패가 확정을 바꾸지 않는다. 세션 회수·정지·소속 회수가 먼저면 거절, 저장이 먼저면 결과 보존 후 다음 인가부터 차단한다. DB 밖에서 수행하는 메일·저장소 효과는 [전달](#proposal-dispatch)·5-5의 대사 규칙으로만 복구한다.
   - T2 거절 뒤 BOUND 자체를 없애지 않는다. 새 T에서 같은 의도 잠금과 원 행을 다시 얻어 마감 또는 더 높은 단조 문서 판본 등 재실행 불가가 확실한 경우에만 CLOSED로 갱신한다. 다른 T2가 먼저 APPLIED이면 그 결과가 우선이다. 문서 상태 변경과 이력 완료를 기다리는 외부 전달은 이 마감 처리의 대상이 아니다.

<a id="proposal-migration"></a>
## 6. 이행과 설명 검증

- [기존 조사](../../EXISTING_BACKEND.md)에서 확인한 범용 ObjectDefinition·AttributeDefinition·RecordDefinition과 값·관계는 동일 부모 패키지 선택, 금액·전달 판본·단일 미결 전달을 보장하지 않는다. 제거된 Deal·Product·FollowUpMessage·FollowUpDeliveryAttempt는 영속 제안이나 성공 증명이 아니다. 기존 접근 query의 소속 존재·첫 Actor와 목 ID·mock-email을 신뢰하지 않는다.
- 5-4의 기존 CASCADE 경로(User·W·M→Actor 등)와 다른 참조를 먼저 조사하고 하드 삭제/키 변경 경로를 통제한다. 자식 RESTRICT가 기존 삭제를 실패시킬 수 있다. M 회수·계정 삭제 요청·제안 보관은 물리 삭제나 파일 해제가 아니다. Q-005 확정 전 기존 발신자·담당자·선택·전달 증거·참조를 임의 익명화/파기하지 않는다.
- 구 writer와 외부 발신을 차단하고 복원 지점·원본 대응표를 확보한다. W/M/A와 C/P/회사 복합 키·자산 무결성 검증 → enum·비부분 UNIQUE와 표 생성 → 검증된 원본만 부모, 패키지, 전달·시도, 파일 참조, 확인 가능한 원장 순으로 적재 → 고아·타 공간·원문·숫자·판본/순서·수락 선택·상태/미결·전달 증거·파일 대응 대사 → CHECK/FK 검증 및 필수화·부분 인덱스 적용 → 소비자 전환 순이다. 중간 적재는 격리 영역에서 수행한다. 근거 없는 과거 발송·양식·수신자·가격과 불완전한 행은 격리하고 정상 0건으로 숨기지 않는다.
- 이행 시 DRAFTED에는 발송 확정 0건, SENT/ACCEPTED에는 1건 이상, 미결이 있으면 미보관·미수락 및 sourceRevision+1과 원 상태 일치, acceptedAt은 최종 발송 확인 이상이다. 미결 이외에 과거 실패 행이 있어도 된다. 패키지의 중복/누락 순서·선택과 발송 총합, 시도 번호·현재 처리권·주체·파일을 함께 대조한다. 기존 작성본의 현재 만료일이 마지막 발송일의 설정과 다를 수 있다.
- Prisma 일반 관계·복합 키와 별도 SQL CHECK·부분 UNIQUE·조건부 행 잠금·advisory·집합 대사를 구분한다. 겹치는 FK 열과 매핑은 생성 SQL로 확인한다. 설계 한글 설명과 Prisma `/// 기능 : ...`, migration `COMMENT ON TABLE/COLUMN`, 실제 카탈로그·인덱스·삭제 동작을 비교한다. 전환 전 실패는 원본 보존 후 새 경로 차단·재이행, 새 확정/외부 제출 후에는 단순 되돌리기를 금하고 후속분·공급자 결과·명령 차단 키·자산을 먼저 대사한다. 복원 중 이전 실행자와 만료된 lease가 재발송하지 못하게 한다. 실측·공급자 검증·실행은 남아 있다.
