# 청구 기본값과 공간 표시 설정 · D14

2026-12-27 KST · draft · **[5-18 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](../../EXECUTION_PLAN.md#stage5-18-review-20261227)**. [소유 범위](../../DETAILED_DESIGN_PLAN.md#unit-5-18) · [자체 점검](../../EXECUTION_PLAN.md#stage5-18-draft-20261227) · [07~09](../API-SPEC/INVOICE_API.md#invoice-settings-wire) · [D09](INVOICE.md) · [공통 제약](COMMON.md#constraints). Invoices 소유의 신규 후보이며 현재 운영 테이블·실행한 migration은 없다.

<a id="ownership"></a>
## 1. 원본과 소비 시점

| 값·판본 소유자 | 수량과 변경 조건 | 읽는 곳·충돌 범위 |
| --- | --- | --- |
| InvoiceDefaults.id/revision | 준비된 작업공간 W당 한 원본. 08 성공만 +1 | 07 기본값, 01 생성 초기 기한, 03 최초 의도. 같은 원본의 낡은 08만 충돌 |
| InvoicePresentation.id/revision | W당 한 원본. 09 성공만 +1 | 07 설정, 02 상세·미리보기의 현재값. 낡은 09만 충돌. 파일·금액·문서 판본 불변 |
| SavedSetting<T> | FE에서 id·workspaceId·revision·values로 조립한 조회본 | draft·latest·attempt는 화면 상태. 사용자별 설정·표본·임시 저장 행 없음 |
| InvoiceCommand.capturedDefaults | CREATE의 BOUND 동안 한 사본 | 03 T1에서 원본 한 판본을 고정. T2 실패 시 보존, 적용·마감 때 원장에서 제거 |
| Invoice.defaults.sourceId/sourceRevision | D당 생성 시 한 사본, 변경 금지 | 원본 식별값과 그때의 판본. 현재 원본 FK로 과거 판본 일치를 강제할 수 없어 사본 안에 보존. 출처·세율·기한 등을 재조회로 교체하지 않음 |
| Invoice.revision | D당 0부터 [문서 명령](INVOICE.md)에 따라 조건부 변경 | 초기 tax·taxId·note·dueDate 등은 실제 문서 열. 04에서 개별 변경해도 최초 defaults 불변. 08·09 및 개인·회사 변경은 D의 쓰기가 아님 |
| WorkspaceCompany.settingsRevision / brandingRevision | 회사 세부·로고·공개 저장과 브랜드 기본값 저장에서 각 판본 검사. 5-6의 로고 동반 04는 두 판본을 함께 올림 | 03 T2의 회사·주소·로고 [시점값](COMPANY.md#snapshot). 표시 레이아웃으로 브랜드를 대체하거나 로고 참조를 재연결하지 않음 |
| [계정별 개인 설정·프로필](USER_SETTINGS.md#display) | 계정별 5-7 소유 변경만 해당 판본 검사 | 언어·기본 통화·시간대·표시 프로필은 W의 조건·권한·USD 계산을 결정하지 않음. 발신자 원본은 5-17 기준 |

- Workspace, WorkspaceCompany에 열을 추가하면 접근 변경·회사 저장과 같은 행에 쓰기가 몰린다. 개인 설정·generic Object/Attribute/Record·보기 그룹·제품 이용 구독은 소유자·제약·수명이 다르다. 단일 InvoiceSettings에 두 판본을 두어도 PostgreSQL 행 변경 잠금은 공유된다. 두 PUT·T1·미리보기의 독립성과 고정 필드 CHECK를 위해 설정 두 행을 분리한다. JSON 부분 갱신·항목별 테이블·모든 판본의 원문 이력은 필요 없다.
- [저장 결과](#result) 한 종류를 두 PUT이 공유한다. InvoiceCommand에는 프로젝트·고객·문서 및 최초 조건 결합 수명이 있으며 설정에는 이들이 없다. 두 개의 독립 원장이나 문서 원장의 nullable 확장 대신 최초 결합과 최소 결과만 분리한다. [현행 조사](../../EXISTING_BACKEND.md#invoice-settings-evidence)와 [이행](#transition)을 함께 적용한다.

<a id="models"></a>
## 2. 물리 후보와 제약

테이블·열·enum은 아래 Prisma 이름 그대로 PostgreSQL에 인용한다. ID=String @db.Uuid/uuid, 수=Int/integer, 문=String @db.Text/text, 참=Boolean/boolean, 시=DateTime @db.Timestamptz(3)/timestamptz(3), 지문=Bytes @db.ByteA/bytea CHECK octet_length=32. ?만 SQL NULL 허용·초기 NULL, 나머지 NOT NULL, 명시 외 DEFAULT·암묵적 변환 없음. 모든 FK는 ON UPDATE/DELETE RESTRICT, 참조용 UNIQUE는 비부분·비지연. 모든 CHECK의 최종 조건은 IS TRUE로 감싸고 조건부 열은 필수일 때 IS NOT NULL, 금지일 때 IS NULL을 명시한다. FK의 MATCH SIMPLE이 NULL 부분을 건너뛰어도 조합 검사는 남는다. W=workspaceId, M=membershipId, A=actorId, R=0..2147483647 정수. 업무 시각은 대기 후 DB UTC 밀리초.

### InvoiceDefaults·InvoicePresentation 각각에 실제로 두는 공통 열

| 열 | 타입·기본 | 의미·무결성 |
| --- | --- | --- |
| id, workspaceId | ID PK, ID UNIQUE | 설정별 서버 UUID v4와 대상 W → Workspace.id. **각 테이블** UNIQUE(id,W) 추가. 단일 W 조회·자식 귀속에 각각 사용 |
| revision | 수 DEFAULT 0 | 최초 공급 판본, CHECK 0..2147483647. 이행 시 입증된 기존 R 보존 |
| createdAt, createdByActorId | 시, ID? | 원본 공급 시각·생성한 사람. 신규 공간은 생성 Owner A, 시스템 이행은 증명 없는 사람을 넣지 않음 |
| updatedAt, updatedByActorId | 시, ID? | 최종 확정 시각·수정한 사람. 최초는 생성 쌍과 동일, 08·09 때 현 A 필수. createdAt≤updatedAt. 이행한 과거 미상 행위자는 NULL 보존 |

각 Actor 열과 W → Actor(id,workspaceId). [소속·사람](WORKSPACE_TEAM.md#access)의 동일 W, A.workspaceMemberId=M, M.userId=현재 계정, 사람 type과 유일성은 잠근 행으로 추가 검사한다. A의 과거 이름은 인가 자료로 쓰지 않는다. 결손·중복은 중단한다. 생성 열·W·id 불변, 두 표 모두 초기 공급 → 유효 원본 → 유효 원본만 허용. 신규 INSERT는 R0·동일 생성/갱신 시각·생성자와 수정자 IS NOT DISTINCT FROM 비교를 강제한다. 시스템 보충은 양쪽 NULL, 일반 가입은 같은 Owner A를 사용한다. 일반 쓰기는 편집 가능한 열 전부와 갱신 쌍·R만 변경, OLD.R+1 및 시각 비역행·수정자 필수 전이 검사. 표현의 timesheet는 SQL 전이 검사에서도 OLD와 동일해야 한다. R 최댓값에서는 +1 평가 전에 중단한다. 원본당 생성자·최종 수정자는 각각 0..1명이고 A는 공간 안에서 여러 원본에 참여할 수 있다. 이행은 별도 검증된 적재 경로로 제한하며 사용자 삭제·초기화·복구 API는 없다.

### InvoiceDefaults · 신규 청구 조건

| 열 | 타입 | 복사 전 의미·CHECK |
| --- | --- | --- |
| clientPaysFees | 참 | 고객 수수료 부담 선택. false도 값 |
| lateFeeBps, taxBps | 수?, 수? | 연체율·기본 세율 각각 NULL 또는 0..10000 bp. 1bp=0.01% |
| dueDays | 수? | 지급 기한 일수 NULL 또는 0..3650. 30 대체는 소비할 때만 |
| taxId, note | 문, 문 | 세금 ID·기본 노트. 양끝 trim 완료, 빈 문자열 허용. 각각 UTF-16 100·5000 이하 |

저장 문자열은 PostgreSQL UTF8의 올바른 스칼라만 허용한다. 앱에서 JSON decode 전후 잘못된 UTF-8·NUL·고립 surrogate를 거절한다. JS trim 집합(U+0009~000D, 0020, 00A0, 1680, 2000~200A, 2028, 2029, 202F, 205F, 3000, FEFF)을 명시한 양끝 제거 함수와 원문이 같아야 한다. 기본 btrim, char_length만으로 검증하지 않는다. UTF8 고정 DB에서 STRICT IMMUTABLE SQL 길이 함수는 문자마다 U+FFFF 초과는 2, 나머지 1로 합산한다. 문자 단위로 분리한 각 c의 octet_length(c)=4 여부로 가산한다. 합은 bigint, 빈 집합은 coalesce로 처리한다. 빈 문자열은 0이다. 함수 변경 때는 관련 CHECK를 재생성·재검증한다. NFC 변환·내부 공백 병합 없음. taxId의 내부 CR·LF를 거절한다. note는 내부 탭·개행·CRLF를 보존한다. UTF-16 한도 100이면 이모지 50개 가능, 51개 거절. 결합문자는 각각 센다.

### InvoicePresentation · 현재 표현

| 열 | 타입 | 의미·제약 |
| --- | --- | --- |
| layout | InvoiceLayout | 청구 문서 배치 Studio, Foundation, Classic |
| paymentLayout | InvoicePaymentLayout | 결제 영역 배치 SIDE_BY_SIDE, SINGLE_COLUMN. wire와 일대일 매핑 |
| timesheet, lockAttachments | 참, 참 | 시간표 링크 허용 표시·입금 전 첨부 안내. 09의 입력·SET 목록에서 제외하고 UPDATE 후 timesheet는 OLD와 동일해야 함 |
| partialPayments, tipping | 참, 참 | 일부 지급·팁 허용 선택 기록 |
| projectName, hideUnits | 참, 참 | 별도 프로젝트명 표시·항목 수량/단위 숨김 |
| preciseRate, otherPayment | 참, 참 | 단가 세 자리 표시·기타 지급 방식 안내 |

동명 Prisma/PostgreSQL enum으로 제한한다. 옵션 간 배타 조건·결제 수단·문서 상태 FK 없음. 모든 값을 명시하고 [표시 효과](../API-SPEC/INVOICE_API.md#presentation-effects) 외에 새로운 실행 동작은 없다. 두 원본 모두 PK와 W 조회 및 결과 FK 외 정렬·값 검색 인덱스는 두지 않는다. W별 한 건으로 충분하고 각 변경의 인덱스 비용을 줄인다.

<a id="initialization"></a>
## 3. 최초 공급과 시점값

1. 신규 공간은 공간 개설 조정자가 같은 transaction context로 User·자격 → Workspace.InitializeOwner(W·최초 Owner M·사람 A·초기 이력과 5-11 순번) → 도입한 경우 Clients 초기 사전 → Invoices.InitializeWorkspaceSettings(W,M,A,context)를 완료한 뒤 기기·세션과 가입 결과까지 확정한다. AUTH-02 즉시 완료·04 명시 signup·09 확인 뒤의 일반 가입 완료 T만 해당한다. 초대 수락·재로그인·기존 계정에는 호출하지 않는다. 각 종류에 별도 id와 R0을 넣고 한쪽·가입·필수 이력 실패 시 전부 rollback한다. 공간 접근 모듈이 Invoices를 다시 호출하지 않도록 상위 조정자에서 공개 초기화 port를 조립한다. 고객 청구 문서·개인 설정·목 표본 생성 없음.
2. 기존 W는 live 개방 전 W별 독립 이행으로 같은 초기화 절차를 사용한다. 구 writer 중지와 진행 요청 배출 뒤 READ COMMITTED에서 W를 처음부터 FOR UPDATE한 후 **새 문장**으로 두 원본·과거 출처·완료 근거를 확인한다. 이미 검증된 한쪽은 유지하고 처음인 것이 입증된 종류만 생성한다. W 없음·충돌·깨진 자료·소실 의심은 격리한다. 부모 잠금과 UNIQUE(W) 양쪽 사용. 두 이행자가 와도 뒤쪽은 앞 commit 후 재조회, rollback이면 직접 공급한다. 시스템 이행은 사람이 제출한 것으로 만들지 않는다. 확인된 이행 이력과 함께 최초 공급 시 생성·수정 A는 둘 다 NULL, 두 시각은 같은 DB 시각이다. 충돌 INSERT 시 트랜잭션을 되돌려 W부터 다시 판정한다. 존재하지 않는 설정의 행 잠금에 기대지 않는다.
3. 실제 설정 ID가 필요한 D09와 읽기 전용 GET 때문에 논리값 합성·최초 PUT/03의 지연 생성을 택하지 않는다. W 배타는 초기화·복구 시만 사용한다. 기존 W에 최초 공급하는 INSERT는 항상 W 배타가 선행하므로 08·09로 임의 초기화하지 않는다. 정상 쓰기는 W 공유로 대기 후 새 문장에서 조회한다. 읽기 snapshot이 초기화보다 앞서면 준비 전 실패 후 새 읽기로 복구한다. 선조회가 먼저면 준비 전 실패, 이후면 완성된 R0 또는 저장된 최신 R만 본다. 미준비 원본은 07/01/02 조회 503 READ_FAILED, 08/09의 원본 필요 분기는 503 WRITE_FAILED, 03 T1은 기존 409 SOURCE_NOT_READY. 건전한 다른 종류·이미 고정된 T2·결과 확인을 함께 막지 않는다. 게이트 밖 GET으로 행·이력·판본을 만들지 않는다.
4. 초기 프로필 후보는 invoice-seed의 순서대로 기본값 (false,0,0,NULL,"",""), 표현 (Studio,SIDE_BY_SIDE,true,false,false,false,true,false,false,false). 목의 "0.0" 두 개는 공란이 아니다. ID 접두사·표본 회사명·시각을 이식하지 않는다. 배포 전 운영 초기값과 누락 공간 분류를 승인하고 명시된 열로 넣는다. 프로필 변경은 기존 행을 덮지 않는다.

5. **공급 책임**. 일반 가입 조정자가 같은 T에서만 호출하는 write port는 W·M·A와 내부 승인 초기값으로 각 원본을 정확히 하나씩 만들고 두 id·R0을 내부 확인용으로만 반환한다. 기존 W는 별도의 이행 진입점에서만 처리한다. 공급 port의 구현은 W를 재생성하거나 Workspace·Auth의 상위 use case를 역호출하지 않는다. Invoices의 일반 사용자 인가 port와 초기화 writer의 주입을 분리한다. 로그인 이전이므로 기존 App 세션을 요구하지 않는다. 이 구조는 가입의 로컬 실패 범위를 두 행까지 넓힌다. 비동기 공급은 신규 공간 공개 직후 01·03·07이 사용할 실재 id와 판본을 보장하지 못하며 별도 미준비 상태와 재처리를 요구한다. 최초 GET이 무변경이고 초기 공급은 외부 호출 없는 두 INSERT이므로 기존 공간 개설 T에 포함한다.
6. **이행 증거**. 적용 대상·완료 W·원본 id와 R·시각을 승인된 이행 기록, 기존 사본·접수 및 보존 이력, 백업과 비교한다. 최초 도입이 입증된 종류만 공급할 수 있다. 완료 기록 뒤 결손, 과거 사본과 현 id 불일치, R 감소, 근거 부재는 새 R0으로 덮지 않는다. 원본과 이력 대사 또는 검증된 복원 전 그 종류의 읽기·새 쓰기를 차단한다. 가입/이행 R0은 업무 PUT이 아니므로 제출 행을 만들지 않는다. 이행 검증 완료 전 구 writer와 신규 writer의 동시 접근을 열지 않는다.

<a id="capture"></a>
### 01 초기화 → 03 생성 → 02·04 소비

- Invoices 내부 ReadDueDays(W,주체,context)는 일반 생성 권한에서 dueDays ?? 30만, CaptureDefaults는 N+O+J 및 잠근 W·M·P·고객 확인 후 **같은 T1**에서 W의 기본값을 FOR SHARE하고 {v:1,sourceId:id,sourceRevision:revision,clientPaysFees,lateFeeBps,taxBps,dueDays:dueDays ?? 30,taxId,note}를 반환한다. 07 HTTP 또는 클라이언트 설정 전체를 사용하지 않는다. 01의 today와 유효 일수는 입력 초기화 도움값이다. 03은 화면에서 확인한 명시적 dueDate를 검증해 저장한다. 초기 30일, 이후 0일로 바뀌어도 확인한 날짜를 당일로 강제하지 않는다.
- 예를 들어 07에서 R2, 생성창에서 R3, PUT 확정 후 T1에서 R4이면 사용자가 정한 날짜와 R4 사본을 결합한다. 요청 도착 순서와 무관하게 08이 먼저 행을 잡으면 commit된 새 R, T1이 먼저면 08이 대기하여 이전 R. 08 rollback은 이전 R. T1 rollback은 의도·사본 없음. FE creations.set이 첫 await 전에 기억한 값과 서버 최초 확정 시점은 다를 수 있다. 변경을 비교해 생성을 차단하는 제안/계약 관찰 증표는 불필요하다.
- T1 commit → 08로 R5 → 03 T2 실패 → 같은 의도 재실행도 R4. T2는 회사·주소·브랜드 및 로고 참조·연락처·고객·프로젝트·작성자 원본을 그때 검증해 D와 함께 확정한다. 회사 contactId는 작성 계정이 아니다. 목은 세션 이름·로그인 주소·회사 주소와 국가·기본 담당자 또는 고객명·빈 문자열 대체를 쓴다. live는 작성자 표시와 실제 계정 주소를 구분하며 회사 또는 기본 담당자가 준비되지 않았으면 409 SOURCE_NOT_READY로 T2를 중단하고 동일한 T1 사본을 유지한다. 접근 변경도 D09 인가 실패·rollback을 따른다. 문서 세금은 taxBps ?? 0, taxId와 note는 복사, 수수료·연체율은 조건 사본만 유지한다. 신규 의도는 03의 기존 대체/재확인 절차 후 최신값 사용. APPLIED 재생은 R5나 최신 회사·파일을 요구하지 않는다.
- CurrentPresentation(W,주체,view,context)는 N+J로 허용된 D에 한해 [02의 목적별 필드](../API-SPEC/INVOICE_API.md#api-invoice-02)를 제공한다. detail은 현재 id·R·layout, preview는 여기에 paymentLayout과 timesheet·lockAttachments·projectName·hideUnits·preciseRate·otherPayment를 같은 읽기 문맥에서 반환한다. 02는 저장 문서와 함께 읽고 최종 인가 및 D·표시 판본이 달라졌으면 폐기·재조회한다. 04는 D 판본만 업무 조건으로 본다. [후속 전달 경계](../API-SPEC/INVOICE_API.md#presentation-effects)는 전달이 실제로 소비하는 값만 해당 시점에 동결한다.

<a id="result"></a>
## 4. InvoiceSettingWrite · 제출 결합과 확정 결과

원본의 최신 R만으로는 A의 저장 직후 B가 바꾼 경우 A의 성공을 식별할 수 없다. 성공 행만 남기는 단일 T도 실패한 08의 키를 09가 선점한 뒤 늦은 08이 도착하는 경우 최초 입력을 보호하지 못한다. 따라서 **접수 T1은 입력의 결합만**, **적용 T2는 설정 한 행과 최초 결과·필수 이력만** 확정한다. 원문·유형별 이력 테이블·실행 큐 없이 같은 모델 한 행을 전이한다. HTTP는 PUT 한 번이고 서버가 이어서 T2를 수행한다. BOUND만으로 설정을 쓰거나 자동 실행하지 않는다.

| 물리 열 | 타입 | 한글 의미·제약 |
| --- | --- | --- |
| workspaceId, membershipId, actorId | ID, ID, ID | 원 공간·제출 소속·사람. W → Workspace.id, (M,W) → WorkspaceMember(id,workspaceId), (A,W) → Actor(id,workspaceId). W·M·A마다 제출 0..N |
| intentHash | 지문 | 무작위 제출 키 검색값. PK(W,M,intentHash), 두 PUT 공용. 문서·시간 키와 별개 |
| state | InvoiceSettingWriteState | 아래 네 상태와 같은 PostgreSQL/Prisma enum. 서버만 전이 |
| kind, defaultsId, presentationId | InvoiceSettingKind?, ID?, ID? | DEFAULTS 또는 PRESENTATION enum과 원본 ID 한 개. 각각 (defaultsId,W), (presentationId,W) → 해당 원본의 (id,W). 원본마다 파기 전 제출 0..N |
| expectedRevision, resultRevision | 수?, 수? | 최초 편집 R(0..2147483646), 성공 직후 R(1..2147483647). 후자는 전자보다 1 큰 값 |
| bindingHash, executionHash | 지문?, 지문? | 정규 입력 비교와 미완료 실행 문맥 검사용. 각각 존재할 때 32바이트 |
| bindingVersion, keyVersion | 수?, 수? | 직렬화 규격과 용도별 서버 키 묶음의 번호. 각각 양수 |
| boundAt, executeUntil, replayUntil | 시, 시, 시 | 접수 판정 시각과 실행·결과 확인의 배타 상한. boundAt < executeUntil < replayUntil, 재시도로 연장하지 않음 |
| appliedAt, closedAt, retiredAt | 시?, 시?, 시? | 성공·미적용 종료·실제 결과 최소화 시각. 아래 분기 이외 NULL |

**행 검사와 전이**. 아래 표의 필수값은 각각 IS NOT NULL, 다른 상태 전용 열은 IS NULL을 검사한다. RETIRED 전까지 kind·기대 R·입력 지문·두 버전은 필수다. DEFAULTS면 defaultsId만 필수, PRESENTATION은 presentationId만 필수다. 두 비부분 복합 UNIQUE를 FK로 참조한다. 열 조합과 범위 전체를 IS TRUE로 검사해 한 FK가 생략되는 MATCH SIMPLE·SQL UNKNOWN의 빈틈을 닫는다.

| 상태 전이 | 필요한 값·시간 | 실패·재확인 |
| --- | --- | --- |
| 부재 → BOUND 결합 | executionHash 필수, 결과 R·종결 세 시각 NULL. 일반 INSERT는 이것만 | T1 commit 전에는 결합 보장 없음. 이후 다른 종류·원본·기대 R·정규값 거절 |
| BOUND → APPLIED 적용 | executionHash 제거, resultRevision과 appliedAt만 추가. boundAt ≤ appliedAt < executeUntil. bigint로 승격해 기대 R+1 검사 | 원본 UPDATE RETURNING과 같은 id·새 R·수정 A·시각을 검증. T2 rollback이면 BOUND와 기존 설정 유지 |
| BOUND → CLOSED 미적용 마감 | executionHash 제거, closedAt만 추가. closedAt ≥ boundAt. 실행 기한 도래 또는 잠근 동일 원본의 확정 R이 더 커져 재실행 불가 | 이후 같은 키로 쓰지 않음. 로그인 변경·일시 장애만으로 다른 세션의 BOUND를 닫지 않음 |
| APPLIED 또는 CLOSED → RETIRED 파기 | retiredAt ≥ replayUntil 및 이전 종결 시각 이상. PK·A·세 고정 시각·state·retiredAt만 남기고 나머지 nullable 열 전부 NULL | 재활성화·동일 키 재발급 금지. 원본 FK를 해제하고 권한이 있는 원 제출자에게만 410 |

- SQL 전이 검사로 PK·A·세 고정 시각 불변, 종결 전까지 대상·판본·지문·버전 교체 금지, 위 화살표 밖 UPDATE 및 업무 role DELETE 금지. 원본 UPDATE와 APPLIED는 소유 writer만 수행하고 같은 T에서 양쪽 일치·수 1을 검사한다. 결과 R이 있는 두 부분 UNIQUE (defaultsId,resultRevision) WHERE state='APPLIED' AND defaultsId IS NOT NULL, (presentationId,resultRevision)은 같은 조건에 presentationId를 사용한다. 같은 원본의 BOUND 경쟁은 허용하고 한 판본에 두 성공은 막는다. FK 대상이 아니다.
- 만기 후보는 (executeUntil,W,M,intentHash) WHERE state='BOUND', (replayUntil,W,M,intentHash) WHERE state IN ('APPLIED','CLOSED') 순으로 소량 순회한다. 장기 BOUND는 먼저 CLOSED로 전이하고 다음 정리에서 RETIRED로 바꾼다. 미리 선택한 후보는 잠금 후 다시 검사한다. 보존 만료 후 정리가 늦어도 410이다. 적용 R의 역행 금지와 PK 보존은 파기 이후에도 필요하다. tombstone도 W·M·A로 사람을 연결할 수 있다. Q-005에서 분리 보존·최종 파기와 옛 요청의 유입 차단을 함께 승인하기 전에는 자동 물리 삭제하지 않는다. 연결을 없앤 뒤에는 개인 결과 복구나 영구 중복 판정을 약속하지 않는다.

### 입력과 실행의 판정

- [D09](INVOICE.md)의 방식에서 용도를 분리한다. 규격 1의 intentHash는 ASCII INVOICE-SETTING-INTENT, 0바이트 하나, v4 키의 네트워크순 16바이트를 차례로 연결한 SHA-256이다. 검색값은 서버 키 교체와 무관하다. bindingHash는 ["INVOICE-SETTING","1",W,M,A,kind,id,expectedRevision,values], executionHash는 ["INVOICE-SETTING-EXEC","1",W,M,A,intentHash,User.id,최초 M 판본,sessionId,loginVersion]을 각각 별도 키로 HMAC-SHA256 한다. ID·지문은 소문자 UUID·hex 문자열, kind는 DB enum 문자열, 정수는 십진 JSON 숫자, bool·null은 리터럴, 전체는 공백 없는 JSON.stringify 배열의 UTF-8이다. 세션 PK와 로그인 세대는 서버 내부 식별자다. bearer·refresh 원문·쿠키·request ID·refresh 회전값은 결합하지 않는다.
- 기본값 순서는 [clientPaysFees,lateFeeBps,taxBps,dueDays,taxId,note], 표현은 [layout,paymentLayout(HTTP 표기),lockAttachments,partialPayments,tipping,projectName,hideUnits,preciseRate,otherPayment]. 읽기 전용 timesheet 제외. 08은 trim·정규화한 **저장 의미**로 비교한다. "007.25"와 "7.25"는 같고 null과 0, 내부 LF와 CRLF는 다르다. 원문·키·세션값은 행에 넣지 않는다.
- 기존 행은 최초 규격의 검증기·직렬화와 keyVersion으로 상수 시간 비교한다. 현재 규격으로 먼저 재해석하지 않는다. 구조적 수신 검사 후 키를 찾아 버전별 DTO를 선택한다. 구 reader·parser·검증 키는 해당 확인 기한까지 유지한다. 불명 규격·키 유실이면 PUT 503 WRITE_FAILED, 07은 입력 재판정 없이 읽을 수 있는 최소 상태만 확인한다. 구 결과를 새 명령으로 간주하지 않는다. 공급자·워커·처리권·outbox·예약 실행 없음.

<a id="atomic"></a>
## 5. 접근·경합·장애 순서

1. Invoices application이 [공간](WORKSPACE_TEAM.md#atomic)과 [D09](INVOICE.md)의 순서대로 TransactionManager를 사용한다. 각 T 안에서는 하나의 TransactionContext를 참여 port에 끝까지 전달한다. T1에서 T2로 잠금·Prisma client를 넘기지 않는다. 사전 인증·형식 검사 뒤 각 쓰기 T와 07 result는 READ COMMITTED. ["INVOICE-SETTING-LOCK",W,M,intentHash 소문자 hex] 배열을 위와 같이 인코딩한 SHA-256의 앞 8바이트 signed big-endian을 transaction advisory 키로 쓴다. PUT·정리 배타, result 공유. 잠금 대기 뒤 **새 문장**으로 전체 PK를 먼저 읽어 분기를 고른다. 해시 충돌은 대기만 늘린다. 없는 행을 FOR UPDATE로 보호하지 않는다.
2. 필요한 대상만 의도 → User·자격 → W → M·사람 A → 해당 업무의 P·관계·회사·고객 → 기본값 → 표현 → 번호·D·자식·시간·파일 → 기기·세션 → 제출 행 → 필수 이력 순으로 잠근다. 같은 종류 PK순, 읽기 FOR SHARE, 변경은 처음부터 FOR UPDATE. 08·09는 P부터 고객까지와 D·파일을 생략하고 W·M·A·계정·세션은 공유한다. 해당 설정만 T1 공유, T2 배타다. 03 생성 T1은 기본값 공유, 02 최종 확인은 표현 공유, 04는 두 설정 모두 불필요하다. 로그인을 갱신하는 쓰기·회수·정지는 해당 보호 행 배타다. 접근 조회가 lastSeen 등을 암묵 갱신하지 않는다. 잠금 승격·공간 전체 쓰기 금지.
3. **T1**. 분기와 무관하게 현재 계정·W·유효 N+O·현재 헤더 M과 판본·유일한 A·기기/세션을 확인한다. 기존 키는 원 M·A와 확인 기한 → 해당 규격 입력 일치 → 상태 순으로 확인한다. APPLIED는 최신 원본이나 옛 로그인 세대 없이 당시 결과만, CLOSED는 재실행 불가다. BOUND는 기한 안에 원 실행 문맥일 때만 T2로 간다. 잠금 후 판정 시각이 replayUntil 이상이면 RETIRED와 같이 410이 먼저다. 그 전 닫힌 건·실행 기한이 지난 BOUND·실행 문맥 불일치는 409 STATE_CONFLICT다. 새 키만 W에서 해당 원본을 찾아 id·R·상한·업무값 검증 후 최종 인가와 키 부재를 확인하고 BOUND를 INSERT한다. 선행 거절·T1 rollback에는 접수된 명령이 없다. PK 충돌이면 rollback 후 같은 키부터 다시 확인한다. 동일 키에서 **최초 요청 도착**이 아닌 **최초 T1 commit**이 결합 기준이다.
4. **T2**. 같은 순서로 새로 잠그고 이미 끝났으면 T1의 재생 규칙으로 끝낸다. BOUND일 때만 대상 원본을 배타로 잡고, 제출 행까지 확보한 뒤 주체·세션·두 지문·결합 상태·실행 기한·id·R을 다시 확인한다. 대기 중 시한이 지난 경우 T1과 같은 410 또는 409로 쓰기를 중단한다. 확정 R이 높아졌으면 설정 변경 없이 CLOSED만 commit하고 409 REVISION_CONFLICT. 불명 원본·판본 역행·시계 역전은 쓰기 중단·격리한다. 정상은 WHERE workspaceId=W AND id=입력 AND revision=expectedRevision AND revision<2147483647 조건으로 허용 열·수정자·시각을 쓰고 +1 RETURNING id,revision. 두 번째 조건부 변경은 같은 PK·BOUND·기한·기대 R에 한해 APPLIED로 전이한다. 필수 이력과 최종 인가·기한 검사를 같은 T에 둔다. 0행·이력 실패·교착·timeout은 T2 전부 rollback, 입력 유지 후 같은 키 확인. DB commit 결과가 불명이면 새 쓰기를 만들지 않는다.
5. **시각·정리**. 잠금 뒤 DB clock_timestamp()의 UTC 밀리초를 사용한다. 원본의 updatedAt 또는 직전 사건보다 이른 값이면 503으로 중단하고 시계를 대사한다. 실행은 최종 조건 검사 시각이 executeUntil 미만이고 세션 유효 중이어야 한다. 기한을 넘겨 기다렸으면 새로 적용하지 않는다. 이미 검사 후 commit 중인 T와 마감은 같은 키 잠금으로 직렬화한다. 독립된 내부 정리는 의도 → 제출 행만 배타로 잡고 기한·상태를 재판정한다. 접수 당시 정해진 기한이 지난 BOUND는 원 로그인 없이 마감할 수 있다. DB 시계 역행이나 장애 복원으로 기한 판정이 후퇴할 우려가 있으면 쓰기·재개를 중지하고 이전 시계 상한 및 종료 여부를 대사한다. Q-026의 실행·잠금·transaction 한도와 Q-005의 보존 기한·복원 시계가 검증되기 전 운영 쓰기를 열지 않는다.
6. **07**. 단일 원본은 짧은 READ COMMITTED에서 접근·원본 공유 잠금, 기기·세션까지 최종 확인하고 읽는다. D09의 다중 조회 REPEATABLE READ와 별도 최신 인가 검사를 중복 적용하지 않는다. result는 원본을 잠그거나 쓰지 않고 같은 키 공유 → 현재 접근 → 제출 행 공유 순으로 읽는다. replayUntil 이상 또는 RETIRED면 먼저 410, 그 전 실행 기한이 지난 BOUND는 closed로 투영한다. DB 시계의 역행·복원 무결성을 확인하지 못하면 마감으로 투영하지 않고 조회도 503으로 중단한다. 조회가 마감·파기·이력 INSERT를 수행하지 않는다. 모든 T에서 외부 HTTP나 진단 전송 대기 금지.

| 경합·장애 | 확정 순서와 복구 |
| --- | --- |
| 같은 키 두 PUT | 첫 T1 뒤 같은 결합은 T2 중 선행 한 건만 적용, 후행은 같은 200. 다른 종류·id·R·정규 입력은 첫 T2가 실패해도 409. T1 자체가 실패했으면 먼저 결합되는 유효 요청만 기준이 됨 |
| 다른 키로 같은 08 또는 같은 09 | 같은 R의 T1 둘이 성립해도 T2가 먼저 확정한 R+1만 유효. 후행은 409. 첫 T2 rollback이면 뒤쪽이 적용 가능. 동일 값도 같은 규칙 |
| 08과 09 동시, 다른 키 | 원본별로 R0→1 가능. 상대 종류의 결과·행·실패와 독립. 같은 W의 초기화·권한 변경과만 필요한 범위에서 대기 |
| 응답 유실 → 타인 R+2 → 07 result | 원래 R+1을 확인하고 최신값은 해당 종류의 GET에서 따로 확인. 파기와 겹치면 공유 잠금 내 판정 시각 기준 결과 또는 410 |
| unobserved 직후 옛 PUT 도착 | 미관측은 취소가 아니다. 같은 id·R에서 수정본이 먼저 성공하면 옛 요청은 409, 역순이면 수정본을 보존해 최신값과 비교한다. 기대 R 자동 치환 금지 |
| 저장과 회수 | 회수 선행이면 새 결합·T2·조회 거절. T2 선행이면 이력 유지, 회수 뒤 늦은 응답 폐기. 재가입 M으로 과거 결과 열람 불가 |

**교체 대안**. 5-15 규칙 추가·5-16/17 생성은 서로 다른 두 키가 각각 자식을 만들 수 있다. 이 두 PUT은 원본 id·기대 R이 같은 동안 한 번만 적용된다. 입력 변경에 새 키를 쓰되 **옛 요청의 취소를 보장하지 않는다**. 불명 시 먼저 결과를 확인하고, BOUND이면 동일 입력 복구 또는 종료 확인까지 다음 제출을 보류한다. 지속 미관측·키 유실은 [수정본 충돌](../API-SPEC/INVOICE_API.md#settings-lifetime) 기준으로 위험을 알리고 별도 제출 여부를 확인한다. 충돌한 수정본은 직접 비교·재확인하고 새 기준으로만 제출한다. 다른 탭의 독립 제출에도 같은 조건이 적용된다. 따라서 두 키를 함께 잠그는 replaceIntent·연쇄 대체·자동 재실행은 두지 않는다.

<a id="transition"></a>
## 6. 이행·보존·검증

- 5-4의 W·M·A 비부분 키 → enum·문자 함수 → 두 원본 → 결과 → 검사·권한·인덱스·한글 COMMENT 순, 순환 FK 없음. Prisma @id/@@id·@unique/@@unique·관계 필드와 native type, 별도 SQL로 CHECK·전이·부분 UNIQUE·정리 인덱스·COMMENT·쓰기 권한을 관리한다. 테이블 설명 문구는 “신규 청구에 복사하는 공간별 기본값”, “저장 문서의 현재 공간 표시 설정”, “청구 설정 제출별 입력 결합과 적용·마감 결과”이다. 각 열 설명은 위 표의 같은 순서 한글 의미 및 허용값·부재 의미로 나눈다. 시각은 앱 클록이나 임의 @updatedAt으로 대체하지 않는다. [주석](COMMON.md#comments)에 따라 Prisma 모델·열·enum/값에 `/// 기능 :` 한글 설명과 단위·NULL 의미, DB TABLE·COLUMN·TYPE에 실제 COMMENT를 두고 migration 재생 후 카탈로그와 drift를 확인한다.
- 이행 전 W별 원본 수·id·R·불완전 열·목 여부·D09 과거 사본·진행 CREATE를 조사한다. 목 레코드 자동 반입 없음. 과거 문서 사본은 당시 근거로만 연결하며 sourceId 또는 sourceRevision을 입증 못하면 가짜 R0·새 id로 채우지 않는다. 원문·번호·금액·접근 통제를 유지한 채 구 읽기 경로에 격리하고 해당 문서의 신규 쓰기/전환을 막는다. 설정 최초 도입 전 문서가 있는 공간은 출처 없는 과거 문서와 새 공급의 근거를 따로 검증한다. 누락·고장·과거값 불명은 종류별 재개 조건을 기록한다.
- 구 writer 정지·배출 → W별 backfill → 검증용 읽기 대조 → 새 reader·writer 순으로 전환한다. 독립 저장을 모르는 전체 store·옛 PUT의 무조건 덮어쓰기나 이중 쓰기는 차단한다. 실패 전에는 해당 W rollback, 성공 후에는 덮어쓰기 없는 호환 읽기로 되돌리고 새 쓰기를 멈춘다. 백업 복구 시 사본·명령·감사와 최고 R/ID·시각을 대조하고 역행 또는 결과 소실이면 요청 배출·대사 전 재개 금지. R 고갈은 503, 확장 이행 후 구 reader 호환 검증까지 초기화·id 재발급으로 우회하지 않는다.
- 과거 W·User→M→Actor의 CASCADE가 새 RESTRICT에 막힐 수 있다. 계정 정지·회수는 물리 삭제가 아니다. 설정·사본·업무 감사·보안 사건·결과 지문·백업별 보존과 가명화·권한·복구 가능 시점은 Q-005로 분리한다. 원문 변경 이력 표는 추가하지 않는다. 필수 이력은 같은 T의 업무 종류·W·M/A·결과 대상·새 R·시각을 결과 행에서 확인하며 추가 필수 감사 저장이 지정되면 같은 context에서 실패까지 결합한다. 장기 보안 이력은 결과 보존 기간이나 사용자 화면 로그로 대체하지 않는다.

## 3차 재검토 · 공급·편집 판의 장기 대조 (draft)

신규 W에는 가입 T가 두 종류의 실제 원본과 각각의 최초 ID·판 0 이력을 함께 공급한다. 초대 수락·회사 상세 첫 저장·표시 프로필 변경은 공급 T가 아니다. 기존 W는 검증된 이행 시작점이 필요하다. 한쪽 부재·ID 교체는 그 원본의 장애로 격리하고 기본값 합성·읽을 때 INSERT를 금지한다.

08·09는 [공통 DB04~06](COMMON.md)에 따라 실제 해당 행의 OLD→NEW 한 건, 종류·W·ID·직전/결과 판·M/A·키 식별·시각을 가진 필수 이력 한 건과 최초 적용을 함께 확인한다. 동일 값의 명시 저장도 +1이다. 실행하지 않은 다른 종류와 09의 읽기 전용 값은 변경 0이다. 현재 최고 판과 기준점 이후의 실변경은 원본별로 맞아야 한다. APPLIED 부분 UNIQUE는 RETIRED 시 원본 FK와 함께 보호 범위가 줄어든다. 업무별 최소 이력의 (W,종류,원본 ID,결과 판) 유일 대응을 먼저 검산하고 유지해야 파기 가능하다. 이력으로 원 입력·파기한 응답을 재구성하지 않는다. 07 result의 최초 결과 확인은 최신 값 조회와 독립이며 손상이 확인된 범위는 대사 전 격리한다.
