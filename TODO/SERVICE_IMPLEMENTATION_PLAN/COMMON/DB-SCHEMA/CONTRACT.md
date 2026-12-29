# D08 계약 작성·전환·작성자 서명

2026-12-27 KST · **draft · 5-16 별도 검토·보완 완료** · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-16-review-20261227) · [작업 단위](../../DETAILED_DESIGN_PLAN.md#unit-5-16) · [작성 근거·자체 점검](../../EXECUTION_PLAN.md#stage5-16-draft-20261227) · [DOCUMENT-10~13](../API-SPEC/DOCUMENT_API.md#contract-transport) · [결정과 미결](../../OPEN_QUESTIONS.md#contract-5-16)

## 1. 저장 경계와 물리 사전

Contracts가 소유할 신규 **Contract**(변경할 수 없는 작성 내용과 한 번씩만 가능한 유형 전환·작성자 서명), **ContractCommand**(실행 결합·단기 결과·지연 중복 차단) 두 표다. PRJ-006, CON-001~004와 QUA-001~012에 적용한다. 단일 Design 문서의 당사자 두 자리·한 세트의 지급 조건·0..1 서명은 함께 조회·보존하며 독립 편집·다중 서명·외부 시도가 없다. 같은 행의 열과 CHECK로 원자성과 귀속을 보장한다. 별도 자식·서명 FK 역참조·JSON 전체 덮어쓰기·전달 outbox가 필요 없다. 표시 본문은 생성 당시 text, 검색·관계·검사·서명 근거는 열, 일시적인 실행 전제만 닫힌 JSON이다. 제안의 패키지·발송·설정과 권한·결과 수명이 달라 ProposalCommand의 분기나 FK를 더 늘리지 않는다. 키 처리와 잠금 규칙만 공용화한다.

현행 BE의 User, Workspace, WorkspaceMember(M), 사람 Actor(A)는 재사용한다. ObjectDefinition·AttributeDefinition·RecordDefinition은 정의 관리이고 계약 상태·당사자·파일·서명의 불변식을 제공하지 않는다. 과거 Deal·Product·FollowUpMessage와 전달 시도는 제거됐으며 계약 행으로 추정 이행하지 않는다. [5-4](WORKSPACE_TEAM.md) 접근, [5-5](ASSET.md) 파일, [5-6](COMPANY.md) 회사, [5-7](USER_SETTINGS.md) 작성자 표시, [5-8](CLIENT.md) 고객 C, [5-9](PROJECT.md) 프로젝트 P의 후보 제약이 먼저 필요하다. 브라우저 안내·검색·단계·서명 입력·미제출 파일은 계약 행을 만들지 않는다.

표 제목·열 이름은 Prisma와 PostgreSQL 인용 식별자 공통이다. 각 표 제목과 각 행의 설명을 한글 TABLE/COLUMN COMMENT 원안으로 쓴다. ID = String @db.Uuid / uuid, 문 = String @db.Text / text, 수 = Int / integer, 장 = BigInt / bigint, 논 = Boolean / boolean, 일 = DateTime @db.Date / date, 시 = DateTime @db.Timestamptz(3) / timestamptz(3) UTC instant, 지문 = Bytes / bytea(각각 32바이트 CHECK), J값 = Json @db.JsonB / jsonb. enum은 동명 Prisma/PostgreSQL enum. ?만 nullable, 명시 외 기본값 없음. W는 workspaceId, ID, Workspace.id FK. 업무 신규 ID는 서버 UUID v4. 같은 표의 여러 사람 FK는 관계 이름을 분리한다. 모든 FK ON DELETE/UPDATE RESTRICT, 참조 키는 PK 또는 **비부분** UNIQUE다. 조건 CHECK는 개별 NULL/NOT NULL을 명시하고 전체를 IS TRUE로 닫는다. JSON null은 SQL NULL을 대신하지 못한다.

<a id="contract-row"></a>
## 2. Contract · 하나의 작성본과 내부 확정 사실

| 열 | 타입·기본 | 한글 의미·출처 |
| --- | --- | --- |
| id, workspaceId | ID PK, W | 생성된 계약과 소유 공간 |
| clientId, projectId | ID, ID | 선택한 기존 고객·해당 프로젝트. 재연결 금지 |
| authorMembershipId, authorActorId | ID, ID | 작성 때 인증 계정의 원 소속과 그 유일한 사람. User는 원 소속으로 확인 |
| authorName, authorEmail | 문, 문 | 당시 작성자 표시 이름과 계정 원본에서 허용된 문서 주소. 대표자 입력·개인 표시 주소와 별개 |
| companyId, settingsRevision, brandingRevision | ID, 수, 수 | 생성 시 실제 회사와 회사 상세·브랜드 판본 각각 0 이상. 사용자 입력 회사명과 별도 |
| brandFormat, brandHeader, hasLogo | 수, BrandHeader, 논 | 5-6 규격 1, NONE 없음·ABSTRACT 추상·PLANT 식물. 당시 독립 로고 참조 존재 |
| templateId, contentVersion, title, body | 문, 수, 문, 문 | 고정 contract-template:design, 서버 본문 생성 규격 1, Design Contract, 해당 규격으로 생성한 불변 영문 일반 텍스트 |
| country, region, throughCompany | 문, 문, 논 | US 미국·CA 캘리포니아 고정, 회사 명의 여부 |
| companyName, businessType, jobTitle, representative | 문?, 문?, 문?, 문? | 회사 명칭·사업 형태·직함(basics.title) 또는 개인 명의자. 비활성 칸은 NULL |
| clientKind, clientName | 문, 문 | company 회사 또는 individual 개인, 사용자가 확정한 상대방 표기. 고객 담당자 FK나 현재 displayName으로 덮지 않음 |
| scopeText, hasSow | 문, 논 | 앞뒤 공백을 제거한 업무 범위와 별도 첨부 1개 유무 |
| method, currency, invoiceWhen | 문, 문, 문 | hourly 시간제·USD 미국 달러·end 프로젝트 종료 시 청구 문구 고정 |
| rateMinor, depositMinor | 장, 장 | 시간당 센트 1..99999999999와 계약금 센트 0..99999999999. 빈 계약금은 저장 불가 |
| days, lateFeeBasisPoints, autoSend | 수, 수, 논 | 지급 유예 0..365일, 월 연체율의 0.01% 단위 0..10000, 자동 발송 선택 표시. 실행 근거로 사용 금지 |
| start, end | 일, 일 | 업무 시작·종료 달력일. 양끝 1900-01-01..9998-12-31, 시작 ≤ 종료 |
| status, type, revision | ContractStatus 기본 DRAFTED, ContractType 기본 STANDARDIZED, 수 기본 0 | 작성/내부 서명 확정 FINALIZED, 표준/전환 FULLY_EDITABLE, 문서 전체 판본 |
| createdAt, convertedAt, convertedByActorId | 시, 시?, ID? | 생성 시각, 12 실제 전환 시각과 처리 사람. 작성자와 다를 수 있음 |
| signatureId, signerActorId, signatureName, signedAt, signedRevision | ID?, ID?, 문?, 시?, 수? | 13에서 신규 발급한 내부 서명, 사람, 표시 입력, 확정 시각, 확인한 **변경 전** 문서 판본. 모두 한 번만 채움 |

- FK (clientId,W) → Client(id,W), (projectId,clientId,W) → Project(id,clientId,W), (companyId,W) → WorkspaceCompany(id,W), (authorMembershipId,W) → WorkspaceMember(id,W), 각 (사람 ID,W) → Actor(id,W). M의 계정·A의 원 M·사람 종류와 유일성은 잠긴 상태에서 추가 검사한다. 고객의 기본 담당자·회사 contactId는 계약 당사자나 서명 자격의 근거가 없으므로 복제하지 않는다. M.userId는 JOINED 이후 고정하고 회수 후에도 다른 계정에 재배정하지 않는다. A의 type·workspaceMemberId·W도 참조 이후 불변이다. 5-4의 부분 UNIQUE는 사람 중복만 막는다. (A,W)와 (M,W)가 각각 맞아도 A.workspaceMemberId≠M이면 작성·서명·결과 결합 모두 거절한다. 최초 생성·이행 검사와 Workspace 쓰기 경로의 재귀속 금지를 함께 적용한다.
- UNIQUE(id,projectId,W)로 명령 결과의 공간과 프로젝트를 함께 보호한다. 별도 (id,W) FK 소비자가 없어 중복 인덱스를 만들지 않는다. UNIQUE(signatureId)는 NULL 다수 허용. INDEX(W,createdAt,id), INDEX(W,projectId,createdAt,id)는 목록·프로젝트 카드 순. 생성 시각 동률은 UUID 오름차순, 물리 commit 순서 약속 없음. 제목·본문·메일·서명 검색 인덱스나 순번 시퀀스 없음. C/P·회사·사람 삭제는 통상 경로에 없으므로 FK별 인덱스 증설은 삭제 점검 비용·실행 계획 확인 후 판단한다. signatureId는 계약 ID와 별개의 업무 식별자다. 현재 활동과 상세의 동일 서명을 연결하며 사용자당 하나로 제한하지 않는다.
- 고정값·숫자·날짜·열거·문자 길이는 표와 [11 검증](../API-SPEC/DOCUMENT_API.md#api-document-11)대로 CHECK. true는 companyName·businessType 필수, representative NULL, 개인사업자는 jobTitle NULL, 나머지는 jobTitle NOT NULL(빈 값 가능). false는 representative만 필수이고 나머지 세 열 NULL. 4종 사업 형태 외 거절. 당사자·서명명 1..200, 직함 0..200, 업무 범위 1..4000, 작성자명 1..241, 주소 1..254, body 비공백. UTF8 DB에서 char_length와 명시적 ECMAScript trim 문자 집합으로 필요조건 검사, 단일행은 CR/LF 금지. UTF-16 단위·원문 길이·주소 유효성·본문 대조는 application과 이행 검증에서 추가 강제한다. 날짜는 시간대로 변환하지 않는다. DB에서 필수 원문은 지정 집합으로 양끝을 제거한 값과 동일하고 비어 있지 않아야 한다. 활성 jobTitle만 trim 결과가 빈 문자열일 수 있다. 원문 비교에는 결정적인 바이트 비교를 사용한다. 고정 문자열·enum 허용 집합도 대소문자를 구별한다.
- DRAFTED는 서명 다섯 열 모두 NULL, FINALIZED는 다섯 열 모두 NOT NULL, signerActorId=authorActorId, signedRevision=revision−1, signedAt≥COALESCE(convertedAt,createdAt). STANDARDIZED면 전환 두 열 NULL, FULLY_EDITABLE이면 둘 다 NOT NULL 및 convertedAt≥createdAt. CHECK revision = 전환 유무(0/1)+서명 유무(0/1). 실제 상한 2. 시각 역행·허용 조합 위반이면 전체 실패. 판본은 서버 비교값이다.
- 일반 계약 INSERT는 반드시 작성 표준 R0만 허용하고 이행은 별도 대조 경로에서만 한다. 사용자 역할에는 테이블 쓰기 권한 없음. 저장 adapter는 INSERT, 전환/서명 열만 바꾸는 조건부 UPDATE로 제한한다. 별도 SQL 전이 검사에서 OLD→NEW 허용 열·한 방향·불변 내용과 종결 후 갱신 금지를 적용한다. 단순 행 CHECK만으로 과거 값 불변을 주장하지 않는다. stored body·표지 출처·금액·SOW·작성자와 당사자는 생성 이후 수정 경로가 없다. 서명 당시 유형은 현재 type과 항상 같고 원 본문을 다시 생성하지 않는다. 서명에 별도 복사본이나 발송·고객 서명 열은 없다.

**불변식 적용 지점**. 일반 쓰기 역할은 DELETE·TRUNCATE와 내용 열 UPDATE를 허용하지 않는다. BEFORE INSERT/UPDATE 전이 검사는 생성 시 R0과 두 사건 미발생, 갱신 시 OLD가 작성 상태이고 다음 둘 중 하나인지 검사한다. ① 표준에서 전환은 type·convertedAt·convertedByActorId·revision, ② 서명은 status·서명 다섯 열·revision만 바뀐다. 허용 목록 밖 열은 NULL까지 포함해 IS NOT DISTINCT FROM으로 같아야 한다. ①과 ②를 한 UPDATE로 합칠 수 없다. 실제 행위자·시각은 서버가 정한다. 무변경은 Contract UPDATE 자체가 없다.

**본문과 증거**. 내용 규격별로 고정 문구·삽입 위치·개행·금액 표기를 보존한다. INSERT 직전 정규화한 열로 한 번 렌더하고, 저장 반환 열에서 같은 규격으로 복원한 UTF-8 바이트와 body를 대조한다. 상세·전환·서명 및 이행·복원에서도 당시 규격과 대조한다. 비교용 복원문을 기존 본문 위에 쓰지 않는다. 열과 본문이 다르거나 옛 검증 규격이 없으면 정상 상세·신규 변경을 중단하고 원문과 구조값 양쪽을 격리 대조한다. 의도 결과만으로 내용을 복구하지 않는다. DB CHECK는 문장 의미를 보증하지 않는다. 변경 금지·동일 판본·자산 결합 검사와 별도 복구점의 교차 대조를 사용한다. 같은 행에 본문을 복제하거나 같은 쓰기 주체가 바꿀 수 있는 해시를 두어도 독립적 서명 증거가 되지 않는다. 실제 외부 증명은 범위 밖이다.

| 현재 | 자격·요청·시점 | 성공 결과 | 실패·재시도 |
| --- | --- | --- | --- |
| 없음 | O+J, 11 최종 확인 | 작성 표준 R0, 계약과 참조·결과 함께 생성 | 어느 하나 실패해도 계약 없음. 임시 수신은 독립 |
| 작성 표준 | 현재 O+J 누구나 12, R0 | 전환 두 열·유형·R1 | 낡은 판본은 409, 상세 복귀 |
| 작성 전환 R1 | 12 재지정, 유효 기대 0 또는 1 | 이미 전환, 동일성 비교 전 무변경 결과 | 미래 기대값은 충돌, 확정 상태 우선 거절 |
| 작성 두 유형 | O+J 원 작성 계정·M·A, 13 현재 R | 서명 다섯 열·FINALIZED·R+1 공동 확정 | 다른 유형/판본이면 409, 서명 입력 보존 후 다시 읽기 |
| 확정 | 원 작성자의 새 13, 기대 R=signedRevision 및 같은 trim 이름 | 같은 작성본에 남은 서명 확인만, 무변경 결과. 새 서명으로 기록 금지 | 다른 판본·다른 이름·12는 409. 원 키 재생은 별도 |

<a id="contract-command"></a>
## 3. ContractCommand · 동일 제출의 결정과 확정 당시 최소 결과

| 열 | 타입·기본 | 한글 의미·출처 |
| --- | --- | --- |
| workspaceId, membershipId, actorId, intentHash | W, ID, ID, 지문 | 원 공간·소속·사람·제출 키 식별값. PK(W,membershipId,intentHash), 세 동작 공통 |
| operation, state | ContractOperation, ContractCommandState | CREATE 생성·CONVERT 전환·SIGN 작성자 서명, 아래 처리 단계 |
| bindingVersion, keyVersion, bindingHash, executionHash | 수?, 수?, 지문?, 지문? | 입력 규격·비밀키 묶음 판본, 불변 요청·실행 세대 검증값 |
| clientId, projectId, contractId, expectedRevision | ID?, ID?, ID?, 수? | 원 고객·프로젝트, 대상 또는 생성 결과, 12·13 확인 판본 |
| guard | J값? | BOUND 재개 전제만 보관. 원문·인증 토큰·파일명·제출 키 금지 |
| resultRevision, changed | 수?, 논? | 확정 당시 문서 판본과 실제 상태를 바꿨는지. false도 유효함 |
| superseded | 논 기본 false | 명시적 입력 변경이 원 실행을 닫았는지 |
| createdAt, executeBefore, replayUntil | 시, 시, 시 | 최초 결합, 실행 마감, 결과 확인 마감. 생성 < 실행 < 결과, 양쪽 마감 시각 자체 제외 |
| endedAt, retiredAt | 시?, 시? | 적용 또는 미적용 종료 판정, 결과 파기 시각 |

- M·A·(P,C,W)는 2절과 같은 복합 FK다. (contractId,projectId,W) → Contract(id,projectId,W), MATCH SIMPLE. 생성 전에는 대상 계약이 없다. 파기 전 각 열 NOT NULL 조건을 아래처럼 강제한다. SIGN 결과의 signatureId는 불변인 해당 행에서만 읽는다. 다른 문서의 서명 ID를 별도 주입할 열이 없다. CREATE·CONVERT 당시 유형/상태는 동작으로 복구한다. SIGN은 이후 변경 불가다. C·P는 CREATE 입력 또는 대상 계약에서 얻은 값이다. 같은 (P,W)에서 C가 유일하므로 두 FK를 함께 검사하면 명령과 계약의 고객이 같다. MATCH SIMPLE은 선택 열 하나만 NULL이어도 검사하지 않는다. 아래 열 조합 CHECK가 선행 조건이다.
- 상태별 CHECK는 아래 교집합만 허용한다. 표에서 값이 있는 칸은 모두 IS NOT NULL, 없음은 각 열 IS NULL이다. 파기 전에는 두 규격 번호가 양수이고 bindingHash와 C·P가 필수다. CREATE의 기대값은 항상 없고 contractId는 APPLIED에서만 있다. CONVERT·SIGN은 파기 전 contractId와 기대값이 있다. 신규 실행 전제에 맞는 0 또는 1만 결합한다. 결과가 없는 경우 changed도 NULL이다. 전송 가능한 기대 R2는 최종 판본이라 신규 결합 전에 거절한다. 기대 R1도 표준 서명 완료본에서는 signedRevision=0이므로 결합 불가다. 재생용 원 키 조회를 신규 상태 판정보다 먼저 한다.

| 상태 | executionHash·guard | resultRevision·changed | endedAt·retiredAt | superseded |
| --- | --- | --- | --- | --- |
| BOUND | 둘 다 있음 | 없음 | 없음 | false |
| APPLIED | 없음 | 둘 다 있음 | endedAt만 | false |
| CLOSED | 없음 | 없음 | endedAt만 | 교체로 닫은 CREATE·SIGN만 true |
| RETIRED | 없음 | 없음 | 둘 다 있음 | false. C·P·계약·기대값·두 규격 번호·결합 지문도 NULL |

- APPLIED의 (결과,변경)은 CREATE=(0,true), CONVERT=(1,true일 때 기대 0, false일 때 기대 0 또는 1), SIGN=(기대+1,true 또는 false)만 허용한다. false는 다른 의도에서 이미 같은 상태에 이른 사실의 확인이다. SIGN 결과의 원 서명·사람·기대값 일치와 CONVERT 결과의 전환 사실은 application이 잠근 행 및 RETURNING과 대조한다. 후행 서명으로 실제 판본이 달라져도 전환 결과는 1이다. 상태·동작의 허용 조합 전체가 IS TRUE인 경우에만 CHECK 통과다. guard의 SQL NULL, JSON null, 키 없음은 따로 검사한다. 상태 전이는 원장 쓰기 전용 경로의 OLD 상태·PK·기존 결합 조건부 갱신으로 한 행만 허용하며 PK·주체·동작·세 시점은 변경하지 않는다.
- 부분 UNIQUE(W,contractId,operation) WHERE state='APPLIED' AND changed는 같은 계약의 실변경만 한 번으로 제한한다. false 확인은 여러 건 가능하다. 결과 파기 후에도 Contract 전이가 재변경을 막는다. INDEX(executeBefore,W,membershipId,intentHash) WHERE state='BOUND', INDEX(replayUntil,W,membershipId,intentHash) WHERE state IN ('APPLIED','CLOSED')는 순차 마감·파기 선별용이다. 지문 외 입력·이름 검색 인덱스 없음.
- **정규형 v1**. intentHash = ASCII CONTRACT-INTENT, 0 바이트, 원 UUID 네트워크 순 16바이트를 이은 SHA-256. bindingHash와 executionHash는 각각 별도 서버 키의 HMAC-SHA256. UTF-8 공백 없는 JSON 배열, JSON.stringify 문자열 이스케이프, 소문자 UUID·hex, 정수는 십진 문자열, boolean/null은 JSON 값. 입력은 ["CONTRACT-INPUT","1",W,M,operation,경로 ID 또는 null,기대 R 또는 null,이전 intentHash 또는 null,입력], 실행은 ["CONTRACT-EXEC","1",W,M,intentHash,User.id,A,최초 M 판본,sessionId,loginVersion]. refresh 회전·추적 ID 제외. 11 입력은 [templateId,contentVersion,C,P,observed의 API 표 순 값 배열,basics의 표 순 값 배열,payment의 표 순 값 배열,X-Asset-Draft 또는 null]. 비활성 칸은 null로 고정, 문자열은 검증 전 전송 원문 그대로 결합한다. 12는 [type], 13은 [trim한 이름]이다. 목 hook과 G43 동시 요청의 외곽 공백 차이는 같은 서명 입력, 내부 공백·문자 변경은 다른 입력이다. 11은 공백·금액 표현도 고정한다. 키와 ID는 UUID로 파싱한 뒤 정규화한다.
- BOUND guard는 11에서 {contentVersion:수,throughCompany:논,contextHash:64자 소문자 hex,sowAssetId:ID|null,draftId:ID|null}, 두 ID는 동시 유무. contextHash는 별도 목적 키로 ["CONTRACT-CONTEXT","1",W,M,C,P,throughCompany,관찰값 배열]의 HMAC-SHA256. 관찰은 [Defaults 순서 배열,clientDisplayName,projectName]이다. 개인은 회사명 위치만 null로 치환한다. 11 원본과 ASSET-01 귀속, 13 기존 확인 이름의 가용성을 원문 없이 판별하되 result는 원 입력 제출을 대신하지 않는다. 11의 개인 명의 전송에서도 해당 위치는 null이다. 12는 {}, 13은 {nameHash:64자 소문자 hex}로 별도 목적 키와 ["CONTRACT-NAME","1",W,M,contractId,trim한 이름] 사용. 이미 서명된 경우 기대 R=signedRevision과 이름 일치를 함께 확인한다. CHECK로 JSON 객체·정확한 키(빠짐·추가 없음)·타입·버전·길이(두 ID 모두 JSON null 또는 둘 다 UUID 문자열, 빈 객체는 12만), application에서 UUID·해석과 실제 부모·파일·내용 대조. 서명 입력의 진실성이나 실제 열람 증명은 아니다.
- 기존 키는 저장 당시 규격·키로 검증한다. 새 실행에 쓰는 양식 자료와 재생용 판독기는 분리한다. 승인된 동일 규격의 내용 일치와 서버별 허용 목록을 배포 전에 대조한다. 자료 철회 시 11의 신규·재개 T1과 T2를 모든 writer에서 차단하고 진행 중 두 T의 종료·미결 명령을 대사한 뒤 승인된 버전만 재개한다. 구 브라우저는 명시 재확인, 기존 성공/읽기는 원본 가용성에 의존하지 않는다. 검증기·구 양식 판독기·키 교체 이력은 관련 기한까지 유지하고 유실·미지원이면 503으로 닫는다. 새 요청으로 바꾸지 않는다. 시간 간격·보안 이력·최소 거절 표식 보존은 Q-004·005·026 적용 전 확정 필요. 무작위 UUID만으로 파기된 키를 과거 제출로 식별할 수 없으므로 재사용 차단 증거 또는 동등한 구 키 거부 정책 없이 PK 제거 금지. 신규 형식으로 처음 도입하는 v1의 필드 위치는 [요청 정규화](../API-SPEC/DOCUMENT_API.md#contract-binding)로 고정한다. 이후 변경 시 새 bindingVersion을 쓰며 이전 키의 의미를 재해석하지 않는다. 10 result의 APPLIED/CLOSED는 입력 지문을 검증할 필요가 없으므로 현재 조회 자격과 행 무결성이 확인되면 구 HMAC 키 없이도 반환한다. BOUND 판정이나 POST 대조에 필요한 키 유실은 503이다.

| 현재 → 다음 | 전제·갱신 | 실패와 재확인 |
| --- | --- | --- |
| 없음 → BOUND 결합 | T1 현재 O+J·원본·입력 확인, 실행 지문과 guard 필수. endedAt·retiredAt NULL | T1 실패는 신규 행 없음. 무응답은 미적용 증거가 아님 |
| BOUND → APPLIED 처리 확정 | T2 같은 실행, 마감 전 종료 시각·결과 필수. 무변경도 1회 기록 | T2 rollback은 BOUND 유지. 적용 후 재시도는 같은 결과 |
| BOUND → CLOSED 미적용 종료 | 잠금 후 시간 경과·불가역 충돌 또는 아래 대체. 종료 시각 필수 | 단순 오류·로그아웃·이탈·다른 기기의 조회는 종료 근거가 아님 |
| APPLIED/CLOSED → RETIRED 결과 파기 | retiredAt≥max(endedAt,replayUntil). PK·actorId·operation·state·시각만 유지, superseded=false, 나머지 NULL | 410, 재활성화 금지. 대상·입력·결과 노출 없음 |

BOUND 외 실행 지문·guard NULL. endedAt≥createdAt, 적용이면 endedAt<executeBefore, 파기 전 retiredAt NULL. DB 실제 시각은 대기 후 조건부 판정 순간 기준이다. 마감 후 commit 응답이 와도 같은 결과다. T2의 최종 CAS에는 현재 실행 지문·BOUND·마감 전 조건까지 포함한다. 회수가 먼저 확정되면 업무를 쓰지 않는다. 저장이 먼저면 업무는 유지하되 회수된 요청자에게 뒤늦게 원 결과를 제공하지 않는다. 전이 외 갱신·불변 식별 변경은 금지한다. DB 전이 검사는 최초 BOUND부터 표의 화살표만 허용한다. 결합·대상·기한·주체를 고정하고 CREATE 성공 시에만 최초 contractId를 채운다. 파기는 정해진 열만 지운다. 기한 검사는 대기 전 now() 대신 잠금 후 DB 실시간을 저장 정밀도(밀리초)로 한 번 산출해 비교·저장한다. 시간 역행이면 갱신을 중단한다. 업무 확정과 응답 전달의 경계가 갈리면 재연결 후 원 키로 현재 조회 자격을 다시 확인한다. 이미 송신한 응답을 소급 회수하지 못하므로 FE도 현재 세대가 맞을 때만 반영한다.

<a id="contract-order"></a>
## 4. 저장·읽기와 실패 시 순서

1. **진입**. [공통](../API-SPEC/COMMON.md) C02~06·09~12와 DOCUMENT-10~13을 적용한다. Contracts use case가 application의 TransactionManager port로 단일 TransactionContext를 받아 각 공개 port에 전달한다. infrastructure에서만 manager가 감싼 Prisma client를 해석하고 쓰기 협력에 context 누락·일반 client 대체를 허용하지 않는다. T1 결합과 T2 업무는 각각 READ COMMITTED. 11은 같은 내용의 새 계약을 허용해야 하고 12·13은 후속 판본과 원 결과를 구분해야 한다. 단일 T 실패로 키 결합까지 사라지면 늦은 요청과 수정 재시도를 구분할 수 없어 두 T를 사용한다. DB 내부 호출만 같은 T에 들어간다. 큰 본문 조립용 고정 자료는 검증한 불변 규격을 사용하고, 저장소 통신·ASSET-01·브라우저 확인은 밖에서 끝낸다. 상대 모듈의 repository·HTTP 재호출·중첩 commit 금지.
2. **잠금**. T1·T2·마감·파기는 ["CONTRACT-LOCK",W,M,intentHash]의 위 직렬화 SHA-256 앞 8바이트 signed big-endian transaction advisory 배타 잠금, result는 공유. 충돌 시 대기 후 **새 문장**에서 전체 PK를 본다. 대체는 두 번호를 중복 제거해 signed 오름차순. 이후 User·자격과 필요 표시 원본 → W(권한 변경자는 배타) → M·A → P·참여 → 회사 → C → 계약 → AssetObject → AssetLink → 기기·세션 → 명령 행·필수 이력. 종류 안은 ID/PK 순, 처음부터 최강 모드, 읽는 행 FOR SHARE, T2 변경·소모·정리 행 FOR UPDATE. W 공유 아래 누락·관계 집합을 보호하며 자격/표시 행 최초 생성자도 해당 User를 먼저 잠근다. 권한 변경·파일 정리도 원 소유 순서를 지킨다. 누락 행의 행 잠금에 기대지 않고 신규 계약·서명은 PK/UNIQUE, 최초 명령은 의도 잠금+PK가 막는다. 탐색과 실제 부모 집합이 다르면 처음부터 재탐색한다. 명령 행의 최초 읽기는 의도 잠금 뒤 탐색이며, 최종 행 잠금과 구분한다. 11의 소모 SOW와 참조를 늘릴 로고 객체 모두 처음부터 배타, 회사·출처 LOGO는 공유다. T1과 결과 판정은 소모하지 않고 공유한다. C의 기본 담당자가 표시명 원천이면 해당 ClientContact도 C 다음에 잠근다. 계정 이름·주소의 읽기와 표시 행 최초 생성도 5-7 순서로 직렬화한다.
3. **T1**. 현재 계정·요청 세대·같은 M·A와 실제 대상의 권한을 먼저 확인하고, 결과 파기 행은 원 W·M·A와 현재 O 확인 후 대상 복원 없이 410만 준다. 그 외 원 행이 있으면 기한→원 규격 결합→결과/종료/재개 순으로 판단한다. APPLIED면 원 입력과 현재 결과 자격만 검사하고 파일 소모·회사 변경·현재 문서 판본보다 먼저 원 결과를 준다. 없으면 새 실행 전제·현재 입력·최신 세션을 재검사해 BOUND만 독립 확정한다. 기기·세션과 권한은 기존 결과 반환 직전에도 확인한다. 원 행이 없을 때 12·13은 계약을 공유로 잠그고 2절 자격과 현재 상태를 같은 순서로 검사한다. 아직 결과로 기록하지 않고 T2의 배타 잠금 뒤 다시 판정한다. 12·13의 기대 판본과 상태는 실제 신규 결합 가능성만 판단한다. 동일 키의 원 결과·결합 오류를 지금의 Finalized 오류로 바꾸지 않는다.
4. **입력 변경**. 11·13만 명시적 수정에 이전 키 replaceIntent를 허용한다. 실패 후 사용자가 입력을 고치는 경로가 있고 기존 BOUND가 늦게 실행될 수 있다. 단순 신규 키는 둘 다 실행될 수 있고 마감만 기다리면 바로 고칠 수 없다. 12는 고칠 입력이 없다. 새 키가 이미 있으면 그 결합(이전 지문 포함)만 먼저 판정한다. 없으면 같은 W·M·A·operation, 13은 같은 계약·기대 판본, 11은 원 C/P와 새 C/P 모두 현재 권한을 확인한다. 기존 BOUND·마감 전·원 키와 그 규격으로 재구성한 executionHash 일치 및 새 입력 유효가 필요하다. 이전 키와 새 키 동일 금지. 이전 1행 CLOSED·superseded=true와 새 BOUND를 같은 T1에 쓴다. 신규 키 미결합 때 이전 행 없음·APPLIED·CLOSED·RETIRED·타 대상·실행 세대 변경은 동일 409, 이전 정보 미공개. 검사·신규 충돌·commit 전 실패면 둘 다 rollback. a가 먼저 적용되면 대체 불가, a→b가 먼저면 늦은 a 및 a→c 차단. b 응답 소실은 b 결과 또는 같은 a→b 재시도로만 복구한다. b→c도 b 기준으로 반복한다. 새 실행에 a의 파일 유효성·생존은 불필요하다.
5. **T2**. 현재 입력·실행 지문·기한·BOUND를 다시 확인한다. T1에서 본 키가 사라지면 재생성 없이 중단·대사한다. 11은 10 관찰에 사용한 같은 원본을 잠가 실제 값과 대조하고 P.clientId=C·W, 허용 규격·역할·파일을 재검사한다. ID 발급 → 내용·시점값·본문을 포함한 계약 INSERT → 링크 생성과 수량 검사. 12·13은 동일 계약을 배타로 읽고 상태표 순으로 무변경 또는 기대 R·현재 상태·유형(13은 원 작성자 포함) 조건 UPDATE 정확히 한 행이다. 12가 먼저면 13의 R0은 실패, 13이 먼저면 12 거절. 두 기기의 기대 R까지 같은 동명 요청은 서명 한 건과 기존 확인 한 건, 다른 이름 또는 전환 전 기대값은 패자 409다. 최종 현재 계정·권한·세대·기기·세션·실제 마감 검사, 필수 변경/보안 증거와 BOUND→APPLIED 한 행을 공동 확정한다. 대기 후 만료·0행·FK 실패·교착이면 전부 rollback한다. 한정된 충돌 재시도도 원 키로 T 시작부터 한다. commit 불명은 별도 연결 result 우선이다. SOW는 소모 UPDATE의 현재 시각이 expiresAt 미만이고 STAGED인 정확히 한 행이어야 한다. 반드시 잠금 대기 후 판정한다. 최초 연결·파일 수 검사 뒤 최종 명령 마감이 지났어도 모두 취소한다.
6. **마감·복구**. 오류 뒤 새 T에서 같은 잠금을 얻고 BOUND의 마감 또는 실제 불가역 거절(다른 이름 확정 등)만 CLOSED로 만든다. 시간 인덱스로 후보를 읽고 키별로 같은 순서로 재판정한다. 다른 실행자가 적용했다면 결과 우선. 파기도 같은 순서. result는 READ COMMITTED에서 실행 지문·현재 원본·guard로 재개 전제만 판단하고 접수하지 않는다. 일반 10은 읽기 전용 REPEATABLE READ로 같은 시점의 허용 투영을 만든 뒤 별도 짧은 READ COMMITTED에서 W.accessRevision·M·사람·대상 접근과 세션을 재확인한다. 결과 집합의 P는 일괄 대조한다. 회수·정지 선행이면 반환 금지, 범위 변화면 폐기 후 재조회한다. 정상 반환 이후 새 변경은 재조회로 반영한다. 이미 화면에 도달한 정보의 소급 회수는 보장할 수 없다.

### 4.1 잠금 후 분기와 복구 반례

- **일반 조회**. 첫 RR 집합의 W 접근 판본·M·목적별 권한과 반환 대상 P(필터 후보 포함)를 고정한다. 두 번째 RC에서 권한을 바꿀 수 있는 User·W·M·필요한 P 및 관계·기기·세션을 위 순서로 공유 잠그고 마지막 잠금 뒤 새 문장으로 허용 범위와 세대를 확인한다. 문서 전량을 배타 잠그지 않는다. 읽은 뒤 전환·서명된 행은 이전 시점 표시일 수 있으므로 변경은 항상 기대 판본과 대조한다. result는 의도 공유 잠금이 필요해 일반 RR 조회와 합치지 않는다.
- **동일 키**. T1이 끝나도 T2가 이어서 같은 잠금을 가지고 있다고 가정하지 않는다. 매 T에서 잠금 후 새 문장으로 원 행과 실제 주체를 다시 읽는다. 같은 키 두 T1이 BOUND를 보더라도 첫 T2만 업무를 쓴다. 이후 T2는 원 결합이 같으면 APPLIED 재생, 다르면 409, CLOSED/RETIRED는 각각 거절한다. 결과 읽기에는 입력 지문 대조가 없다. 최초 명령 PK 충돌이면 T를 전부 취소하고 다시 읽는다. 발급한 계약·서명 UUID 충돌은 그 행을 재사용하지 않고 rollback 뒤 동일 결합에서 재발급한다. 다른 제약 위반은 중복 성공으로 처리하지 않는다.
- **대체**. a→b, b→a는 같은 두 잠금 순서다. 둘 다 있으면 신규 키 재사용이 불가하고, a만 있으면 b→a는 기존 a 결합과 불일치한다. a→b가 먼저 끝나도 a는 이미 닫혔다. a→b와 a→c의 패자는 b를 조회할 자격을 자동으로 얻지 않는다. 교체 T1은 a의 저장 규격·키와 **a의 지문**으로 실행 세대를 재구성한다. b의 지문과 직접 비교하지 않는다. 원·신규 P 집합을 함께 정렬하고 13은 같은 대상·판본에서 이름만 수정 가능하다. 11은 C/P 재선택·명시 재확인을 허용하되 새 조합의 임시 파일과 원본으로 다시 검증한다. 새 T1이 commit된 뒤 b의 T2가 실패해도 a는 닫힌 채로 남는다. a 만료·파기 후에도 b의 재생은 요청에 실린 a 키의 고정 intentHash만으로 대조하고 a 행이나 a의 실행 키에 의존하지 않는다. b→c도 직전 한 건만 검사한다. 대체의 두 키 모두 없을 때에도 이전 행을 추정 생성하지 않는다. 원 행 잠금을 PK 순으로 얻고 a 종료와 b 삽입 중 어느 쪽이든 기대 행 수가 다르면 공동 취소한다. 이미 b가 있으면 a가 나중에 파기됐어도 b 재생 규칙을 우선한다. a의 정상 마감·APPLIED·기타 CLOSED·RETIRED·실행 세대 불일치는 b 최초 결합을 모두 거절한다. 이전에 superseded로 닫힌 a에 대한 동일 제출도 새 실행을 만들지 않는다.
- **선후**. a 실행자가 먼저 APPLIED를 쓰면 교체 T1 전체 거절, 교체가 먼저면 a의 늦은 실행은 CLOSED다. 마감과 실행도 같은 배타 잠금 후 판정한다. 마감 작업은 인덱스 후보 조회에서 행을 먼저 점유하지 않는다. 마지막 CAS가 기한을 넘기면 업무·자산·결과 전부 취소하고 마감 T에서 다시 확인한다. 보안 이력 실패도 같은 rollback이다. 응답을 잃었을 때 새 연결로 확인하기 전에는 재발급하지 않는다. 마감 중 자격이 사라진 사용자에게 결과를 주지 않는다. 내부 마감·파기는 원 세션의 유지 여부와 무관하게 해당 키 배타 잠금과 원장 행만 순서대로 얻어 상태·기한을 재확인한다. 별도 업무 판정이 필요하면 업무 잠금을 먼저 얻는 전역 순서를 따른다.
- **파기와 세대**. 현재 원 W·M·A·O 및 남아 있는 대상의 J와 서명자 자격을 먼저 확인한다. 10의 결과와 POST 재생은 활성 세대면 가능하되, 이전 실행 지문으로 새 세대에서 이어 쓰거나 대체하지 못한다. 결과 기한 경과 후 미정리 행도 내용 없이 410이다. RETIRED에는 대상이 없어 원 소속·사람·O까지만 검사한다. 재가입하면 새 M의 키 공간에서 옛 결과를 찾지 않는다. 현행 세션 회전과 재로그인을 구분하고 철회된 소속의 요청을 새 헤더로 바꿔 제출하지 않는다.

## 5. 시점값·파일과 전환

- 10은 [회사](COMPANY.md) 이름·규격·기본값과 유효 로고 식별, [작성자](USER_SETTINGS.md) 표시 이름·허용 계정 주소를 동일 시점에 읽는다. 초기 관찰과 11의 사용값 비교 범위는 API 표와 같다. 상세·기본값의 실제 판본은 11 확정 시 기록한다. 회사 담당자·주소·개인 알림·P 요율·고객 담당자 이메일 변경은 소비하지 않는다. 본문과 로고는 서명 전후 같은 계약에 고정한다.
- [자산 결합](ASSET.md)의 WORKSPACE/W, ownerKind CONTRACT, ownerId와 slotId 계약 ID, boundRevision=0. hasSow와 hasLogo는 각각 ACTIVE SOW/CURRENT 및 BRAND/SNAPSHOT 정확히 한 건과 동치다. 부모 생성 후 SOW는 해당 작성자의 W·M·C·P·draftId로 STAGED→LINKED 한 번, BRAND는 같은 공간에서 잠근 COMPANY.LOGO의 유효 참조로부터 별도 refId를 만든다. 같은 바이트여도 회사 로고 변경·종료와 독립이다. 실제 AssetLink의 다형 소유는 정적 계약 FK로 가장하지 않고 부모·객체·참조 일괄 검사와 자산 제약으로 보호한다. 누락·다른 공간·중복·만료면 계약 전체 실패. 정리 선점 시 새 연결을 거절하고 연결 선점 시 보존한다. 증거 없는 외부 쓰기/삭제는 5-5 미확정·대사 경로만 사용한다. 두 슬롯은 slot 값으로 구분한다. refId=AssetLink.id, assetId=AssetObject.id다. 계약 소유 링크의 행 ID·슬롯·객체·범위·판본 변경과 ACTIVE 참조 종료를 일반 업무 경로에서 금지한다. 5-5의 부분 UNIQUE는 최대 한 건만 보장한다. 계약 생성 T 종료 전 각 true=1·false=0, 그 밖의 슬롯 0과 실제 불변 객체 버전·표시명·출처를 확인한다. 같은 검사를 이행·복원과 서명 시 반복한다.
- 유형 전환·서명은 파일 판본·소유를 바꾸지 않는다. 상세는 AssetReferenceQuery로 참조 수·귀속을 검사하고 전환·서명은 잠긴 계약에서 AssetBinding의 검증 전용 분기로 같은 파일 집합과 사용 가능 상태를 점검한다. 손상·불명은 복구 전 확정하지 않는다. 소속 회수는 현재 열람을 끊는다. 서명은 파일 접근 종료 사유가 아니다. 계약 삭제 경로는 없고 보존 정책 확정 전 참조 종료·바이트 정리·익명화 금지. 장래 종료 시에도 다른 ACTIVE·RETAINED와 백업 조건 확인이 선행된다. 계약 상세 허용 범위와 같은 읽기 인가를 계약 BRAND에 적용한다. 변경 T에서 바이트를 외부에서 읽지 않고 검증된 객체·버전·참조 상태를 본다. 서명자가 보는 화면의 로고 수신 실패는 FE에서도 확정을 보류한다.
- **도입 순서**. 현행 Prisma·최종 SQL에서 전용 자료 없음 → W/M/A와 회사·C·P·자산 및 복합 UNIQUE·원 계정 연결 선검사 → enum·Contract → ContractCommand → CHECK·부분 인덱스·전이 검사·COMMENT → 합성 검증 후 연동. Prisma는 모델·복합 참조와 enum을 표현하고 중첩되는 W/FK의 관계 이름·생성 클라이언트 표현을 확인한다. 표현 못 하는 중첩 FK, CHECK·부분 UNIQUE·전이 제약·주석은 명시 SQL로 유지하고 drift와 실제 카탈로그를 비교한다. 각 설명을 Prisma `/// 기능 : ...`, migration의 `COMMENT ON TABLE`·`COMMENT ON COLUMN`과 맞춘다.
- 과거 목 Map·Blob·화면 ID는 자동 이행하지 않는다. 실자료 발견 시 쓰기 분리 후 임시 대조에서 원 ID→새 UUID, 작성 M/A, 회사·C/P, 문서 원문·표시 연체율과 실제 값, 날짜·금액·모드·서명 근거·시각·자산 실물·명령 결합을 확인한다. 작성자 없는 행, 기존 반올림 충돌, 누락 파일·중복 서명·구 지역 등은 격리한다. 최신 회사값·재생성 본문·가상 서명/명령으로 메우지 않는다. 적용 전 실패는 기존 읽기로 복귀하고 이후에는 쓰기 중지, 동일 복구점의 DB·자산·증분·차단 키와 확정 판본을 대사한다. 결과 유실·판본 역행·이전 실행 재개 가능성 해소 전 쓰기를 재개하지 않는다. 원본 양식·구 렌더러와 서명 시점 자료는 제한 영역에 그대로 보존한다. 반올림된 문구를 저장 비율에 맞춰 조용히 다시 쓰거나 표시값으로 원 비율을 역산하지 않는다. 같은 ID·R에 다른 원문/파일이 돌아올 가능성이 있으면 재개 전 이전 세션·열린 확인과 낡은 실행을 무효화하고 다시 열람한다.
- 실제 W·User에서 M·Actor로 이어지는 CASCADE는 새 RESTRICT 때문에 실패할 수 있다. 계정 삭제 요청·재가입을 물리 삭제나 서명 위임으로 구현하지 않는다. 본문·파일·지급/서명 증거, 명령 지문, 보안 로그의 목적·열람·보존과 삭제/백업 복구는 별도다. Q-003·004·005·012·026 및 자산 조건 확정 전 이행·파기와 운영 승인을 보류한다.

## 6. 3차 재검토 · 전환·서명 결과의 복원 (draft)

11은 계약 한 건과 실제 복사 슬롯, 최초 작성 W/M/A 및 판 0, 12·13은 잠근 계약의 전이 전후·작성자·서명 전 판·불변 본문과 슬롯을 [제한 함수](COMMON.md) 안에서 대조한다. 서명은 생성 때 정한 작성자만 가능하다. 같은 표시명·Owner 재부여·동일 계정의 새 M은 대리 자격이 아니다. SOW의 단순 표시명으로 바이트나 새 참조를 만들지 않는다.

실변경 성공만 (W,계약,결과 판) 한 건이다. 예컨대 전환 뒤 서명한 판 2는 판 1 전환 근거와 signedRevision=1, 판 2 서명 근거를 모두 요구한다. 표준에서 바로 서명한 판 1에는 전환 사건이 없어야 한다. 같은 이름·정당한 서명 전 판의 재확인은 새 명령 결과 changed=false와 확인 근거만, 본문·첨부·서명 시각·활동 변경 0이다. 원 키 재생은 그 근거도 추가하지 않는다. 부분 UNIQUE가 사라진 뒤 실제 변경 여부는 최소 이력과 계약의 불변 사실로 대조한다. 같은 판의 확인 명령을 변경 증거로 세거나 마지막 판만 보고 앞선 전환을 합성하지 않는다. 불일치 시 재서명으로 수선하지 않고 대사한다.
