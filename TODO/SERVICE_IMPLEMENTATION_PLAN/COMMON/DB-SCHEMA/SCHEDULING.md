# 캘린더 연결·선택과 예약 유형·공개 슬롯 · D11

2026-12-28 KST · **5-23 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · draft. [소유 단위](../../DETAILED_DESIGN_PLAN.md#unit-5-23) · [API 01~03·08](../API-SPEC/SCHEDULING_API.md#calendar-wire) · [근거·점검](../../EXECUTION_PLAN.md#stage5-23-draft-20261228) · [미결](../../OPEN_QUESTIONS.md#calendar-open). 5-23은 1~8절의 C/I/T/E/K를 소유한다. [5-24](#event-source)는 9절 이후의 유형·가용 시간·공개 슬롯을 소유한다. [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-23-review-20261228) · [5-24 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-24-review)

<a id="calendar-source"></a>
## 1. 어느 값이 남는가

[실제 store](../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts)와 [형식](../../../../FE/user-web/src/features/scheduling/model/scheduling-types.ts)의 read·linkCalendar·selectCalendar·newDraft를 [S4-RV03](../../EXECUTION_PLAN.md#stage4-second-review-20261217)과 대조했다. [기존 DB 조사](../../EXISTING_BACKEND.md#calendar-baseline) 기준 전용 모델은 모두 Scheduling 신규 후보다. 현행 서버가 운영 중인 계약으로 읽지 않는다.

| 값·소유자 | 생성·수명·변경 | 영속 경계 |
| --- | --- | --- |
| SchedulingState.version / contextRevision / SchedulingScenario | 목 publish마다 version 증가. 시나리오·runtime 변경은 generation·contextRevision도 증가하고 실패 플래그 초기화. Reset만 Map·sequence 초기화 | UI 무효화용. 서버의 W.accessRevision·M.revision·로그인 세대·연결 판본으로 쓰지 않는다 |
| ConnectionInput.provider/accountId/consent · intent | 모달 latest의 최초 유효 동의에서 키·입력 고정. targets는 W+actor+link+키별 공급자·목 계정, completed는 해당 키의 연결 ID. 대기 전 결합하고 성공 뒤 재호출은 현재 행 복사 | [02](../API-SPEC/SCHEDULING_API.md#api-scheduling-02)는 지원 경로와 사용자 요청만 결합. 외부 계정은 검증 뒤 결정, 재생은 K의 최초 결과 |
| CalendarConnection.id·workspaceId·ownerId | 목 W별 배열에 최초 append. ownerId=scope.actorId=preview.session.id. 로그인 User, 공간의 소속 M, 그 소속의 사람 Actor A는 서버에서 분리 | C는 공간 W 귀속, 시작·완료한 M/A 고정. 회사 담당 User, 개인 표시명, 로그인 Google 주체, 이용권, 유형 작성자와 동일하다고 가정하지 않는다 |
| provider·accountId·accountLabel·status | 목 google, sample-primary/secondary, example.test 표시, mock-connected. 기존 행 재사용 때 값과 순서 그대로 | 공급자 범위와 검증된 주체만 비교. 화면에는 구분 별칭. 동의 체크나 목 성공으로 실제 연결·사용 가능 판정 금지 |
| calendars[].id/label · calendarId | 계정 안의 primary/work와 최초 primary. selectCalendar는 특정 행의 calendarId만 바꿈 | I의 내부 키와 C.selectedCalendarId. 목록 변경·현재 선택·인증 상태를 별도 판정 |
| EventDraft·EventType·PublicEventType | 최초 1회 첫 연결에서 복사, 기존 유형은 저장된 draft의 connectionId/calendarId/includedCalendars와 자체 revision(목 최초 1). 공개는 표시용 투영 | 5-24 소유. 선택 저장은 유형·공개 주소·일정·고객 예약을 만들거나 갱신하지 않는다 |

**소유·동등성 판단.** User·UserOAuthAccount에 합치면 로그인 자격과 여러 공간의 동의를 섞는다. W나 M에 배열을 두면 독립 쓰기·달력 FK·소속 종료 뒤 참조를 잃는다. W+공급자+계정만 유일하게 하면 서로 다른 행위자의 동의를 합친다. 목의 행위자별 조건을 현재 소속 수명에 맞춰 **W+연결한 M+공급자 범위+검증 주체**로 보존한다. A 단독은 시스템 Actor 혼입과 재매핑 위험이 있고 M별 사람 A 하나를 별도 검사한다. 같은 M·같은 주체의 새 동의는 기존 ID·순서·최초 시각·선택·유형을 유지하고 마지막 검증과 목록만 새로 확정한다. 같은 M의 다른 주체는 추가 연결이다.

다른 M이나 W는 별도 귀속으로만 가능하다. 같은 외부 계정을 공유할 수 있는지, 동의가 정말 공간 사용과 다른 Owner의 설정을 허용하는지, 재동의가 이전 자격을 무효화하는지는 Q-027이다. 독립 위임을 입증하지 못하면 해당 경로 활성화 금지. 공급자가 전역 배타를 요구하면 활성화 전 범위별 점유·경합 규칙을 추가 검토한다. 이름·메일 변경은 동일성에 무관하고 같은 주소로 재생성한 다른 주체는 새 대상이다. 식별 범위 변경·키 유실·재가입은 자동 병합/승계 금지다. 연결자의 권한 상실 뒤 행과 선택은 보존한다. 독립적인 공간 위임 지속이 확인된 경우만 현재 O가 사용한다. 그렇지 않으면 원 M 정지·회수·탈퇴와 동시에 유효성 판정에서 차단하고 재검증 없는 재활성화를 금지한다. 다른 O는 기존 시도의 진행권·개인 자격을 인수하지 않는다.

<a id="calendar-schema"></a>
## 2. 물리 사전

[DB01~08](COMMON.md#schema-template) 적용. 아래 영문 모델·열과 enum은 대소문자를 보존하는 Prisma/PostgreSQL 동명 후보, 각 표의 제목과 설명은 각각 테이블·열 한글 COMMENT 원안이다. I는 CalendarItem, T는 CalendarConnectionAttempt, E는 CalendarConnectionEvidence, C는 CalendarConnection, K는 CalendarCommand다. ?만 nullable(기본 NULL), 명시 외 필수·기본값 없음. ID = String @db.Uuid / uuid, R = Int / integer 0..2147483647, H = Bytes @db.ByteA / bytea 32바이트 CHECK, 시 = DateTime @db.Timestamptz(3) / timestamptz(3) 유한 UTC 순간, 문 = String / text, 참 = Boolean / boolean. 양수는 R 중 1 이상. enum은 동명 Prisma/PG 열거형이며 아래 값 외 금지. PK id는 서버 발급 UUID v4(INSERT 전 준비), 관계 ID는 서버 검증값이다. 기한은 고정한 정책/공급자 상한 중 짧은 값, 연장·기기 시계 대입 금지. 현지 날짜·금액 입력 없음.

- 모든 신규 FK는 양쪽 RESTRICT(UPDATE/DELETE), 각 W=workspaceId ID는 Workspace.id, 각 (membershipId,W)와 (actorId,W)는 [WorkspaceMember·Actor](WORKSPACE_TEAM.md#dictionary)의 비부분 UNIQUE(id,workspaceId)를 참조한다. 별도 변경자 쌍도 동일하다. A.type=WORKSPACE_MEMBER, A.workspaceMemberId=M.id, M.userId=검증 User를 작성 시 검사하고 재배정 금지. 과거 FK만으로 현재 권한을 복원하지 않는다. 세션 사본은 FK로 세션 청소를 막지 않는다.
- 아래 복합 참조 대상은 적은 열 순서 그대로 **비지연 비부분 UNIQUE**다. nullable FK의 MATCH SIMPLE은 하나라도 NULL이면 검사를 생략한다. 각 묶음의 전부 있음/없음과 상태 분기를 `num_nonnulls`·IS NULL/NOT NULL로 먼저 강제하고 CHECK의 전체 술어에 IS TRUE를 적용한다. 부분 UNIQUE는 동시 점유 전용이다. 부모마다 자식 0..N, 필수 부모 한 건을 기본으로 한다.

### CalendarConnection · 공간 안에서 확인한 연결과 한 개의 선택

| 열 | 타입·초기값 | 의미·출처 |
| --- | --- | --- |
| id, workspaceId, membershipId, actorId | ID PK, ID, ID, ID | 연결 번호, 공간, 최초 승인 소속과 사람 |
| provider, providerScopeId, subjectHash, subjectKeyVersion | CalendarProvider(GOOGLE), ID, H, 양수 | google 요청 경로, 서버의 불변 환경·발급자·앱·테넌트 식별 범위, 검증한 외부 계정 비교값과 판 |
| grantAttemptId | ID | 현재 채택한 승인과 경로의 출처인 완료 시도. 재확인 성공 때만 교체 |
| itemCount | 양수 | 차단 항목까지 보존하는 해당 연결의 I 총수. 최초 전체 수에서 신규 I 수만큼 증가 |
| grantMembershipRevision, grantCutoffOrder | R, BigInt / bigint ≥0 | 직전 승인 확정 때 최초 M의 판본과 최초 User의 정지·해제·삭제 차단 순번. 내부 검증 전용 |
| ordinal, connectedAt | 양수, 시 | 공간 내 최초 연결 확정 순번과 시각. 변경 금지 |
| checkedAt, validUntil, catalogRevision | 시, 시, R 기본 0 | 최근 완전한 관찰 시각, 이용 근거 만료 상한, 목록·권한 관찰 판본 |
| access, catalog | CalendarAccess, CalendarCatalog | 각각 GRANTED 확인·REVOKED 회수·HOLD 신뢰 보류와 COMPLETE 전체 관찰·UNAVAILABLE 확인 실패 |
| selectedCalendarId, revision | ID, R 기본 0 | 이 연결의 선택된 I와 선택 변경 판본 |
| changedAt, changedMembershipId, changedActorId | 시, ID, ID | 최초 선택 또는 마지막 실변경 시각·변경 소속·사람. 최초는 연결 시각·최초 M/A |

- UNIQUE(id,W), (W,ordinal), (W,membershipId,providerScopeId,subjectHash). scope가 provider를 유일하게 결정하며 다른 환경의 주체를 재사용하지 않는다. connectedAt ≤ checkedAt < validUntil, changedAt ≥ connectedAt. 시각만으로 정렬하지 않는다. **최초 순서**는 [아래 잠금](#calendar-locks)의 공간별 완료 잠금 뒤 새 문장으로 max(ordinal)+1(없으면 1). createdAt 동률+UUID는 확정 순서를 복구하지 못하고 별도 기본 포인터는 변경 경로만 늘린다. 연결 삭제·재정렬·번호 재사용 금지.
- (selectedCalendarId,id,W) → I(id,connectionId,W)는 별도 SQL **DEFERRABLE INITIALLY DEFERRED** FK다. 첫 I UUID를 미리 배정해 C를 필수 선택과 함께 INSERT, I 1..N을 같은 transaction에서 INSERT한 뒤 검사한다. I→C는 즉시 검사한다. FK의 RESTRICT 삭제/갱신 동작은 지연하지 않는다. 선택 행을 따로 두는 경우의 1:0..1 누락과 양쪽 선택 플래그 불일치를 피한다. 생성·선택 변경 시 새 선택의 C 귀속과 대상 적격을 검사한다. 이후 차단된 I를 가리키는 기존 선택은 유효한 보존 상태이므로 항상 적격이어야 한다는 CHECK는 두지 않는다.
- 최초·재확인 때 검증한 T와 같은 원 M의 revision·[User.authCutoffOrder](AUTH.md) 관찰 쌍을 C에 고정한다. 공급자 범위마다 검증된 위임 방식을 불변으로 둔다. 공간 위임 자체와 현재 O의 업무 사용 근거가 없으면 활성화할 수 없다. 연결자가 계속 유효해야 하는 방식에서는 조회·08·유형 사용마다 원 User 활성·차단 순번·원 M의 현재 O 자격과 판본까지 잠금 비교한다. 불일치는 파생 hold로 표시하며 이름·항목·사용을 막는다. 일시 정지 해제나 역할 복구로 쌍이 다시 맞지 않는다. 새 유효 동의가 있어야 쌍을 갱신한다. 연결자와 무관한 공간 위임 지속이 입증된 범위에서만 이 추가 비교를 생략한다. 원 사용자의 세션 종료는 이미 완료된 업무 위임을 철회하는 명령이 아니다.
- 첫 connectedAt은 실제 DB 확정 작업 시각, checkedAt은 같은 T에서 검증한 관찰을 받아들인 시각이다. 외부 획득 시각으로부터 계산한 원 상한을 넘기지 않는다. 과거 자격·관찰 시각만으로 권한을 연장할 수 없다. 최초 access=GRANTED, catalog=COMPLETE, 선택은 적격 기본 I다.

- **현재 승인 식별**. C(grantAttemptId,id,W) → T(id,connectionId,W)는 비부분·비지연 UNIQUE를 향하는 두 번째 지연 FK(DEFERRABLE INITIALLY DEFERRED)다. T는 02에서 이미 존재한다. 최초에는 READY인 T 잠금 → T.id를 담은 C → 전체 I → T.connectionId와 COMPLETED → K·이력 → 제약 검사 순이다. T→C의 즉시 FK도 이때 성립한다. 재승인 시 같은 C에 새 출처를 지정한 뒤 새 T만 종결한다. 매 완료에서 W/M/A·provider·scope·승인 E의 검증 주체·해당 경로와 기한이 일치해야 한다. 기존 완료 T 여러 건 중 현재 근거는 정확히 하나다. 승인 **채택** 기한을 장기 사용 기한으로 연장하거나 반대로 시도 마감으로 완료한 C를 만료시키지 않는다.
- 다른 T의 폐기·회수·늦은 결과는 같은 계정이라는 이유로 현재 C에 적용하지 않는다. 잠금 뒤 grantAttemptId와 catalogRevision을 다시 읽는다. 독립성이 확인된 옛 위임만 수습하고, 현재 위임까지 영향이 확인되거나 분리가 불가능할 때만 해당 C를 격리한다. 같은 시각·같은 주체여도 새 승인과 구 승인을 구별한다. 위임 독립성·사용자 의존 방식은 providerScopeId의 불변 조건이며 바뀌면 새 경로의 자동 재사용을 중지한다.
- 같은 ID의 재승인 완료는 grantAttemptId·itemCount·위 승인 쌍과 기존 C의 checkedAt·validUntil·catalogRevision(+1)·access·catalog 및 I만 갱신한다. 6절의 대상 0건 확증을 제외하고, 접근 상실/확인 실패를 신뢰할 수 있는 출처로 반영할 때는 마지막 완전 관찰 시각·만료와 I를 보존하고 해당 상태와 catalogRevision만 변경한다. 기한 경과는 파생 EXPIRED이며 GET 쓰기 없음. 이때 최초 A/M과 선택 열은 불변이다. 보류·회수 해제는 상충 해소와 새 승인 없이 허용하지 않는다. 08만 선택 5열(selectedCalendarId·revision·changedAt·변경자 쌍)을 바꾼다.

### CalendarItem · 연결별로 확인한 개별 캘린더

| 열 | 타입 | 의미·출처 |
| --- | --- | --- |
| id, connectionId, workspaceId | ID PK, ID, ID | 내부 달력 키, 소유 연결·공간 |
| externalHash, externalKeyVersion | H, 양수 | 해당 연결에서 검증된 외부 달력의 비교값·키 판 |
| label, eligibility | 문, CalendarEligibility | 인가된 Owner용 표시 이름, BOTH 양쪽 가능·TARGET 기본 선택만·BUSY 가용 검사만·BLOCKED 사용 불가 |
| lastSeenAt | 시 | 해당 항목이 실제 포함된 마지막 완전 관찰 시각 |

UNIQUE(id,connectionId,W), UNIQUE(connectionId,externalHash), FK(connectionId,W)→C(id,W). label은 빈 표시 거절, 유효 Unicode 일반 텍스트, 제어·인증 값 제거, 개인정보 최소화·보호 후 표시. 정제 후 비거나 비밀·개인정보가 남을 수 있는 값은 무해한 별칭으로 바꾼다. 이름 변경 시 기존 id를 유지한다. 최초 lastSeenAt=C.checkedAt. 완전 관찰 시 포함 항목만 해당 시각·이름·적격 갱신, 빠진 항목은 마지막 시각 보존·적격 차단, 재등장 시 안정 ID가 입증된 항목만 같은 I를 쓴다. I의 W·C·외부 주체는 불변이다. 같은 이름, 계정별 같은 외부 번호, 공유 달력은 충돌하지 않는다. 대상/가용 능력은 승인된 최소 권한 매핑에서만 계산한다. 읽기 전용이라는 이유로 양쪽을 허용하거나 일정 생성 권한을 요구하지 않는다. 매핑 근거 없으면 BLOCKED. I는 같은 연결의 관찰 갱신에서 label·eligibility·lastSeenAt만 변경한다.

매 요청 외부 조회는 비용·권한·부분 실패를 전파하고 캐시나 선택 한 건만으로는 기존 유형의 참조와 선택지를 검증할 수 없다. JSON 배열보다 관계형 I가 부모 일치·중복·과거 참조 검사에 적합하다. 완전한 관찰만 집합으로 반영하고 누락 항목은 BLOCKED로 남긴다. 일부 페이지·불명확한 부재로 삭제/회수를 단정하지 않는다. 현재 선택 I가 막혀도 포인터·유형은 유지한다. C와 I 불일치·누락은 손상이다. 단일 목록의 페이지 수·총 항목·라벨 바이트·수집 시간·메모리 예산은 승인된 경로별로 유한해야 한다. 항목별 스트리밍 검사와 격리된 불완전 관찰 폐기를 전제로 하며 한도 초과·반복 페이지·비일관 커서에서는 완료하지 않는다. 원격 규격이 없는 현재 숫자 한도를 업무 규칙으로 정하지 않는다(Q-026·027). 외부 원격 ID는 지문으로 복원할 수 없다. 역조회가 필요하면 승인된 경로가 원 ID를 다시 제공하거나 별도 보호된 대응을 갖추기 전 해당 업무를 차단한다.

**목록의 완전성**. 새 관찰은 같은 원 승인·같은 주체의 단일 수집본만 쓴다. 외부 안정 키의 중복, 충돌, 권한 누락, 페이지 반복이나 사이의 계정 변경은 수집 실패다. C 배타 아래 기존 I 전체와 관찰 집합을 비교해 새 ID·유지·차단을 한 번에 반영한다. 시각 동률은 포함 증거가 아니다. 전체 I 수=itemCount, 선택 I 정확히 하나, 직전 확정 집합과 신규 키의 합집합 일치를 검사한다. 변경·이행에서 전체 비교하고 페이지 조회에서는 같은 문장의 전체 수와 소속·선택·해당 C의 판을 확인한다. 비선택 I가 사라져도 0건으로 축소하지 않는다. 시각/수량만으로 원격 누락·위변조까지 검출할 수 없으므로 복원 검산과 공급자의 완전성 근거가 별도로 필요하다. 실패 관찰은 정상 관찰을 덮지 않으며 이미 사용 중인 근거의 신뢰 상실이 별도로 확인되면 `UNAVAILABLE`로 전환하고 판을 올린다. 이미 반영한 같은 차단의 재도착은 판을 올리지 않고 같은 사건의 이력도 중복 생성하지 않는다. 이 경로에서 재활성화는 새 전체 승인 완료로 한정한다.


<a id="calendar-attempt"></a>
### CalendarConnectionAttempt · 한 소속의 연결 시도와 외부 처리 경계

| 열 | 타입·초기값 | 의미·출처 |
| --- | --- | --- |
| id, workspaceId, membershipId, actorId | ID PK, ID, ID, ID | 서버 시도 번호, 공간과 시작 소속·사람 |
| membershipRevision, sessionId, loginVersion | R, ID, R | 검증된 시작 소속 판본·세션 키 사본·로그인 세대 |
| provider, providerScopeId, routeVersion | CalendarProvider, ID, 양수 | 서버가 허용한 공급자·주체 범위·실행 경로 판 |
| generation, version | 양수, R 기본 0 | W/M별 시작 순번, 이 시도에서의 상태 전이 번호 |
| startedAt, deadline, updatedAt | 시, 시, 시 | 요청 수락·신규 진전 상한·최근 상태 변경 시각. 최초 updatedAt=startedAt |
| state, stopCause, endedAt | CalendarAttemptState, CalendarStopCause?, 시? | 아래 단계, 중단 원인, 최종 종료 시각 |
| authorizedAt, dispatchId | 시?, ID? | 일회 효과를 허가한 시각·고유 서버 작업 키. UNIQUE(dispatchId) |
| approvalId, approvalUntil | ID?, 시? | 이 시도에 채택한 검증 증거 E와 연결 확정 한계 |
| connectionId | ID? | 완료로 귀속된 C. 다른 상태에선 없음 |

UNIQUE(id,W), (id,W,providerScopeId), (id,connectionId,W), (W,membershipId,generation). `UNIQUE(W,membershipId) WHERE endedAt IS NULL`. W 하나 제한은 별개 Owner를 가로막고 공급자별 병렬이나 무제한 시도는 현재 단일 모달·재진입에서 취소 대상을 잃는다. M당 하나를 택한다. 원 계정 재가입은 새 M이다. 동일 W의 다른 Owner는 독립 시도를 시작할 수 있다. 같은 외부 효과가 격리되지 않는 공급자는 Q-027 확인 전 실행 금지다. 세대는 최대값에서 증가하고 종결 후에도 보존한다.

**없는 행과 순서**. 01의 첫 행은 정확히 ordinal=1이다. C가 있는데 1이 없거나 전체 count·최대 순번이 맞지 않으면 READ_FAILED, 덮어쓰기·자동 대체 금지다. 정상 0건과 전체 유실은 행 조회만으로 구분할 수 없다. W/M의 T도 generation=1부터 연속, 미종결이면 가장 높은 generation이어야 한다. 신규 확정은 이 불변식과 유일키 아래 하나씩 전진한다. sequence의 rollback 공백·커밋 역순을 피하고 별도 카운터 행을 두지 않는다. 동시 최초 완료는 먼저 commit한 행만 1이다. 1번 INSERT가 rollback되면 다음 성공이 1이다. 기확정 순번은 회수해도 재사용하지 않는다. 전체 유실·끝부분 유실·역행 의심은 8절 격리 규칙을 적용한다.

(connectionId,W)→C(id,W), (approvalId,id,W)→E(id,attemptId,W)는 각각 값이 있을 때만 검사한다. T 먼저, E 추가 후 T에 E를 지정한다. created C 또는 재확인 C의 최초 M/A·공급자 범위와 E의 주체가 일치해야 한다. 시작 M/A·세대·경로·시간 한계는 고정, startedAt < deadline, startedAt ≤ updatedAt, endedAt은 종결 시 updatedAt과 같다. 일반 진전·허가는 잠금 후의 DB 실시간 < deadline. 종료와 증거 보전은 기한 후 가능하다.

<a id="calendar-evidence"></a>
### CalendarConnectionEvidence · 검증한 승인·미처리·폐기 근거

| 열 | 타입 | 의미·출처 |
| --- | --- | --- |
| id, workspaceId, attemptId, providerScopeId | ID PK, ID, ID, ID | 증거 번호와 원 공간·시도·공급자 범위 |
| origin, outcome | CalendarEvidenceOrigin, CalendarEvidenceOutcome | RETURN 검증 복귀·EXCHANGE 교환·LOOKUP 대사·CLEANUP 폐기 확인, GRANTED 승인·DENIED 명시 거절·NO_EFFECT 효과 없음 확증·DISPOSED 격리 자격 처리 완료 |
| approvalHash | H? | 공급자가 입증한 일회 승인 단위 비교값. GRANTED·그 승인에 대한 DISPOSED에 필수, DENIED·NO_EFFECT에 금지 |
| eventHash, claimHash, keyVersion | H, H, 양수 | 같은 범위의 원 사건 비교, 확정 내용·귀속 비교, 내용 키 판 |
| subjectHash, subjectKeyVersion, validUntil | H?, 양수?, 시? | GRANTED에만 세 열 모두 필수. 계정 동등성·비교 키 판·증거 유효 상한 |
| observedAt | 시 | 서버가 검증 관찰한 시각. 공급자 발생 순서의 근거로 쓰지 않는다 |

FK(attemptId,W,providerScopeId)→T(id,W,providerScopeId), UNIQUE(id,attemptId,W), UNIQUE(providerScopeId,eventHash,claimHash), INDEX(attemptId,observedAt,id). E는 수정 금지, T 1→0..N. 채택한 E의 결과는 GRANTED, approvalUntil=min(deadline,E.validUntil), 당시 유효해야 한다. 이미 만료된 진짜 증거도 대사에는 남길 수 있다. RETURN/EXCHANGE/LOOKUP은 귀속이 검증된 승인·거절·미효과, DISPOSED는 CLEANUP 또는 해당 폐기 LOOKUP의 확증에만 허용한다. 단순 timeout·미발견·미검증 원문은 E가 아니다. 처리 보류는 T와 필수 이력에 남긴다.

- 서버 처리자는 검증한 복귀/허가 결과와 처분 결과에 각각 맞는 서비스 권한을 사용한다. EXCHANGE 결과는 원 T의 허가 쌍과 dispatchId·경로를 검증한 경우만, LOOKUP은 원 T의 실제 조회 근거로만, CLEANUP은 처분 대상 귀속을 입증한 경우만 수용한다. RETURN은 검증된 복귀 전용이다. 중단·기한 뒤 결과도 동일한 인증을 거치며 단순히 T.id를 아는 호출자는 E를 쓸 수 없다.
- 원 사건 비교는 scope별 안정적인 사건 식별 규격을 고정한다. 내용은 원 사건이 증명하는 T·교환 작업(직접 승인이라면 null)·결과·일회 승인 단위·안정 주체·검증한 동의 범위·공급자 유효 상한을 포함하며 전송 출처·수신 시각을 제외한다. 같은 사건의 제출 응답/조회는 한 건, 같은 ID의 다른 귀속·내용은 별도 E와 상충 이력으로 보존한다. 양쪽 귀속을 신뢰할 근거가 없으면 수용하지 않는다.
- 검증된 사건별 잠금 후 선행 E·영향받는 모든 W/T/C를 다시 찾는다. 동일 증거면 재적용 없이 반환한다. 상충하면 기존 종결·선택을 바꾸지 않고 관련 미종결 T를 HOLD 또는 STOPPING에 두며 기존 C의 위임 자체가 의심될 때만 access=HOLD와 catalogRevision 증가로 격리한다. 새 증거 INSERT와 해당 판정·이력은 함께 commit한다. 실패 시 재수신/조회, 확인 불가 시 제출을 반복하지 않는다. 오래된 실행자가 증거를 전달할 수 있어도 현재 연결을 갱신할 권리는 없다.
- T만으로는 종결 뒤의 상충 근거를 잃고 단순 로그로는 일회 채택을 제약할 수 없다. 별도 E는 승인과 폐기 근거에 한정한다. 동일 사건의 두 번째 내용과 키 교체는 최초 비교 판으로 재계산한다. 비교 불가하면 경로 중단. 여러 T에서 같은 승인 증거를 채택할 수 없도록 사건 잠금과 지연 검사로 같은 범위·eventHash 및 approvalHash 각각의 채택 T를 최대 하나로 제한한다. 주체 자체를 사건 ID로 쓰지 않는다.

**검증한 사실의 동일성**. approvalHash는 CAL-APPROVAL, 규격, scope, null, 원격의 불변 *일회 승인 식별자*를 4절 방식으로 비교한다. 계정 ID나 재사용되는 장기 grant 이름으로 대신할 수 없다. 발급자·테넌트·앱, 요청과 실제 부여 권한, 계정·시도·원격 작업·유효 한계가 인증된 결과로 확인되어야 한다. 일반 동의 클릭, code 수신, 계정 조회 성공만으로 GRANTED를 만들지 않는다. 승인 단위나 사건 ID를 안정적으로 재검증할 수 없으면 해당 공급자 경로를 열지 않는다.

- `claimHash` 입력은 `["CAL-CLAIM",1,scope,eventHash,T.id,dispatchId|null,outcome,approvalHash|null,subjectHash|null,정렬한 실제 권한 코드 집합,validUntil|null]`이다. 시각은 UTC 밀리초 Z, 권한은 검증된 내부 코드만 중복 없이 ASCII 오름차순, 해당 없으면 빈 배열이다. 조회 시점의 잔여 시간·현재 T 값으로 원 사실을 다시 만들지 않는다. 비교 판을 고정하고 같은 사건을 다른 출처에서 받으면 E는 한 건이며 후속 관찰 출처만 필요한 보안 이력에 남긴다. 부가 원격 자료가 있어야 대사 가능하면 승인된 별도 보호·조회 수단을 Q-027에서 확보하기 전 차단한다.
- `INDEX(providerScopeId,approvalHash) WHERE approvalHash IS NOT NULL`로 다른 사건의 같은 승인도 찾는다. 사건과 승인 키를 함께 잠근 뒤 해당 E·채택 T·영향 C를 다시 계획한다. 충돌이 가리키는 기존 승인 키까지 필요하면 모두 넣어 처음부터 재시작한다. 다른 W도 동일하다. 승인 단위 하나는 한 T의 한 E만 채택한다. 같은 사실의 다른 사건은 증거만 추가한다. 서로 다른 T 귀속, 승인과 거절 상충은 어느 쪽의 기존 성공도 재작성하지 않고 격리한다. 위조/귀속 불명은 보안 거절만 한다. **폐기 확증은 같은 승인 단위에만** 효력이 있다. 폐기 선도착 후 뒤늦은 승인으로 READY를 만들지 않는다. 이미 채택된 승인 폐기는 미종결 시 진행 중지, 완료 후 현 위임이면 접근 회수다. 사건 간 순서는 공급자의 검증된 인과 근거로만 판단한다. 증거가 다른 결론을 가리키면 시간순 자동 해제 금지다.
- EXCHANGE의 dispatchId는 T의 불변 허가 쌍에서 얻는다. LOOKUP도 같은 작업에 대한 결과인지 검증한다. RETURN의 직접 승인은 교환 없는 경로만, 교환 경로의 단순 복귀는 허가 절차로만 간다. 진위·귀속이 확인되지 않은 결과나 미인증 호출자는 E·HOLD를 만들 수 없다. 모든 전이의 근거 E.id·영향 T/C·이전/다음 상태·판정 이유를 제한 이력에 묶는다. 종결 후 상충·중단 뒤 미수습은 이력으로 대사 대상으로 유지하고 업무 행을 재개하지 않는다.

<a id="calendar-states"></a>
## 3. 시도와 기존 연결의 독립 전이

CalendarAttemptState와 CalendarStopCause(CANCEL 사용자 중단, EXPIRED 만료, REVOKED 자격 상실, REJECTED 거절·영구 실패, CONFLICT 검증 상충)다. 모든 행에서 적지 않은 action은 금지한다. **원 O**는 현 N+O, 같은 W/M/A·M 판본·원 User/sessionId/loginVersion. **처리자**는 호스트가 검증한 목적별 서비스 주체로, 진전에는 원 O 유효성까지 검사한다. 권한 종료 후에는 진행 중단·격리·기존 효과 대사만 허용한다.

| 현재 · 화면 | 행동·자격·조건 | 변경·다음 상태와 복구 |
| --- | --- | --- |
| 로컬 준비·제공자/동의 | 최초 유효 요청 02, O 및 시작 세대 일치 | 서버 ID·다음 generation, WAITING v0. 취소 전송할 행 없는 닫기는 로컬 종료 |
| WAITING · 동의/복귀 대기 | 검증한 복귀와 원 O. 외부 효과가 필요한 경우에만 별도 허가 T | 일회 허가 쌍 기록 후 EXCHANGING. 효과 없는 직접 승인 검증이면 E와 승인 쌍을 넣어 READY. 거절·미효과는 아래 안전 종결 조건에서만 FAILED. 돌아오지 않으면 만료 처리 |
| EXCHANGING · 계정 확인 중 | 최초 허가 실행자의 결과 또는 처리자의 검증 조회 | 승인 E 채택 시 READY, 안전한 거절/무효 확증 시 FAILED, 불명 시 HOLD. 같은 허가 재호출 금지 |
| READY · 계정 확인됨 | 원 O의 03 complete, 정확한 판본·approvalUntil 미만. 목록 읽기는 외부에서, 확정은 아래 T2 | 전체 확인과 6절의 신규/재승인별 조건이 성립하면 C/I와 COMPLETED. 일시 조회 실패는 기존 C와 READY 유지, 같은 키로 읽기부터 재개. 영구 불가 시 중단 절차 |
| WAITING·EXCHANGING·READY·HOLD | 원 O의 03 cancel 또는 처리자의 권한 상실·기한 경과 | T 잠금 후 진전 차단. 외부 효과 없음이 증명되고 늦은 효과도 차단되면 즉시 CANCELLED/EXPIRED/FAILED. 아니면 stopCause 기록 후 STOPPING. 기존 C 해제 금지 |
| HOLD · 외부 결과 확인 중 | 대사만, 원 O는 중단 요청 가능. 미접수 추정 금지 | 일회 허가 결과 불명은 검증된 동일 승인과 원 O·기한이 남으면 READY, 안전한 무효 확증이면 FAILED. 상충은 채택 이력이 없어도 자동 승인 불가, 중단 뒤 폐기 확인 필요 |
| STOPPING · 중단 확인 중 | 처리자만. 늦은 승인은 채택 없이 E에 남기고 격리 | 미제출·늦은 호출 불가 또는 독립 폐기/효력 종료 확증 후 원 사유로 종결. 불명은 점유 유지. 사용자 완료·재허가 금지 |
| COMPLETED · 연결됨 | 같은 명령 결과 확인만 | connectionId 고정. 새 동의는 다음 시도. 늦은 취소는 409 |
| CANCELLED·EXPIRED·FAILED · 중단·만료·실패 | 각각 CANCEL, EXPIRED, REVOKED/REJECTED/CONFLICT | 시도 재사용 불가. 최신 세대로 다시 시작. 기존 C·선택·유형 유지 |

**열 조합과 변경 제한**. 미종결 5상태는 endedAt·connectionId NULL, STOPPING만 stopCause 필수, 그 외 NULL. 종결 4상태는 endedAt 필수, COMPLETED만 connectionId 필수·stopCause NULL, 나머지는 위 사유 필수·connectionId NULL. 허가 쌍과 승인 쌍은 각각 0/2개, 최초 설정 뒤 불변이다. WAITING은 둘 다 금지, EXCHANGING은 허가만 필수, READY와 COMPLETED는 승인 필수(교환 경로면 허가도 필수). HOLD는 허가 또는 검증된 상충 E가 필요하다. HOLD·STOPPING·실패 종결은 앞서 존재한 쌍만 유지한다. 기존 E와 신뢰 가능한 다른 귀속·결과의 상충 이력이 하나라도 있으면 HOLD→READY 금지다. 진정한 상충은 어느 미종결 상태에서도 진전 차단, 이미 중단 중이면 STOPPING과 원 사유를 유지한다. 보류 중 같은 상태 관찰은 E/이력만 추가한다. HOLD에서 기존 승인과 모순된 새 승인을 대입할 수 없다.

각 상태 변경은 이전 version 일치 및 +1, 같은 상태 UPDATE 금지. 일반 진전에는 적어도 STOPPING과 종결 두 칸을 남기고, 격리 전이가 필요하면 최소 세 칸과 아래 최장 경로의 잔여를 남긴다. 부족하면 진전 대신 중단 경로로만 닫는다. HOLD→READY는 상충 없는 미채택 건의 1회뿐이다. stopCause가 먼저 확정되면 만료/회수로 덮지 않는다. 기한이 먼저 지났다면 새 cancel/complete를 성공으로 처리하지 않고 마감을 맡긴다. 시간 초과 자체로 외부 효과 소멸을 추정하지 않는다.

**마감과 안전 종결**. WAITING은 원격 효과 가능성까지 살핀다. 교환이 미허가여도 공급자 동의가 이미 별도 효과를 냈다면 즉시 종료할 수 없다. 승인 거절·미처리·처분이 해당 T의 모든 효과를 덮고 지연 실행자가 더 이상 효과를 만들 수 없을 때만 직접 종결한다. 불충분하면 STOPPING과 최초 사유를 유지한다. EXCHANGING의 결과만 불명이고 중단 사유가 없으면 HOLD, 상충은 재승인 금지 HOLD에서 CONFLICT 중단으로 보낸다. 권한 상실 확증은 REVOKED, 승인·시도 만료는 EXPIRED, 영구 실패는 REJECTED다. 담당 처리자가 T를 잠그고 새 SQL로 재검사한다. 이미 종결한 T는 그대로 둔다.

- READY의 진전 마감은 approvalUntil, 그 밖의 진전은 deadline이다. READY에서 더 이른 마감에도 처리자가 중단을 시작한다. 기한은 `startedAt ≤ authorizedAt < deadline`(허가 시), `승인 채택 시각 < approvalUntil ≤ deadline`이며 승인 채택 시각은 READY 전이 이력에서 확인한다. 시각 동률은 상태 순번으로 구별한다. 상태 전이 시 updatedAt은 이전보다 작아질 수 없다. HOLD·STOPPING의 확인은 마감 뒤에도 가능하다.
- 최장 경로의 한 예는 WAITING 0 → EXCHANGING 1 → 불명 HOLD 2 → READY 3 → 상충 HOLD 4 → STOPPING 5 → FAILED 6이다. 이 두 HOLD는 승인 쌍 유무와 상충 이력으로 구별한다. 새 허가·재채택·동일 상태 증분은 없어 정상 0 시작에서 R 고갈에 이르지 않는다. 구 이행행은 남은 최장 전이 수를 검산하고 부족하면 전환 전 확장한다. 격리나 종결도 기록할 수 없는 자료는 사용 차단 후 복구한다.


<a id="calendar-command"></a>
## 4. CalendarCommand · 사용자 의도 결합과 최초 적용 결과

[공통 C06](../API-SPEC/COMMON.md#atomicity) 및 [5-18](INVOICE_SETTINGS.md#result)·[5-20](PAYMENT_CONNECTION.md#commands)·[5-21](FORM.md#commands)·[5-22](FORM.md#delete-bind)의 경합을 반영한다. T만 보면 취소 전 201이나 재확인 전 선택을 복원할 수 없다. 별도 명령별 테이블 대신 아래 K 하나로 같은 키의 action 변경까지 막는다.

| 열 | 타입·초기값 | 의미·출처 |
| --- | --- | --- |
| workspaceId, membershipId, actorId, intentHash | ID, ID, ID, H | 현재 공간·요청 소속·사람과 원 제출 키 비교값. PK(W,membershipId,intentHash) |
| state, operation | CalendarCommandState, CalendarOperation | BOUND 결합·APPLIED 적용·CLOSED 미적용 종결·RETIRED 결과 마감, BEGIN/COMPLETE/CANCEL/SELECT |
| bindingVersion, keyVersion, bindingHash, executionHash | 양수?, 양수?, H?, H? | 입력·결과 규격, 용도별 키 묶음 판, 최초 입력 비교값·원 실행 세대 비교값 |
| attemptId, connectionId, calendarId | ID?, ID?, ID? | 시도 대상/결과, 연결 대상/결과, 선택 대상 |
| expected, expectedCatalog, expectedOrder | R?, R?, R? | 본문 기대 세대/시도 판본/선택 판본, 관찰 판본, 요청 소속의 해당 연결 선택 명령 순번 |
| providerScopeId, routeVersion | ID?, 양수? | BEGIN 때 서버가 고정한 공급자 범위와 경로 |
| resultState, resultVersion, resultRevision, changed | CalendarAttemptState?, R?, R?, 참? | 시도의 최초 적용 상태와 그 판본, 선택 결과 판본, 실제 변경 여부 |
| choiceOrder | 양수? | 이 소속·연결에서 적용한 선택 명령 순번. no-op도 진행하는 재도착 차단선 |
| boundAt, executeUntil, replayUntil | 시, 시, 시 | 최초 결합 시각, 신규 확정과 결과 확인의 배타적 상한 |
| appliedAt, closedAt, retiredAt | 시?, 시?, 시? | 최초 적용, 미적용 마감, 최소화 시각 |

- FK(attemptId,W)→T(id,W), (connectionId,W)→C(id,W), (calendarId,connectionId,W)→I(id,connectionId,W). T와 K의 M/A는 동일, SELECT는 원 연결자와 달라도 된다. UNIQUE(W,membershipId,connectionId,choiceOrder) WHERE choiceOrder IS NOT NULL, UNIQUE(attemptId,resultVersion) WHERE resultVersion IS NOT NULL. 최대값과 복구 조회는 각각 첫 인덱스와 PK로 한다.
- boundAt < executeUntil < replayUntil. 03의 executeUntil은 T.deadline 이내이며 READY에서 결합한 완료·취소 모두 approvalUntil도 넘지 않는다. 02의 결합 마감과 생성 뒤 T의 진행 기한은 별개다. 08은 실제 적용 순간의 C.validUntil도 만족해야 한다. 기한은 server 정책으로 산정하며 정확한 길이는 Q-005·026·027에서 확정한다. 최초 INSERT는 BOUND만 허용한다. bindingVersion·keyVersion·bindingHash·expected는 RETIRED 전까지 필수. executionHash는 BOUND에만 존재하며 APPLIED·CLOSED 전이에서 NULL로 지운다. 원 실행 세대를 증명할 필요가 없는 결과 확인과 마감에는 다시 만들지 않는다. BOUND는 세 종결 시각 NULL. APPLIED는 boundAt ≤ appliedAt < executeUntil, CLOSED는 boundAt ≤ closedAt(영구 전제 상실 확증 또는 실행 기한 경과), 각각 나머지 시각 NULL. 마감 지연으로 replayUntil을 넘겨도 실행 불가. APPLIED/CLOSED→RETIRED에서만 retiredAt ≥ max(replayUntil,실제 종결 시각). PK·A·operation·state·세 기한 기준 열·retiredAt과 **적용 SELECT의 connectionId·choiceOrder 쌍**만 유지하고 나머지는 NULL. 과거 명령을 다시 실행시키지 않는다.
- 아래 표는 RETIRED 전이다. 공통 열 외 기재한 열만 필수며 나머지 NULL이다. 원 입력 열은 RETIRED 직전까지 고정한다. BOUND/CLOSED에는 결과 추가 열이 없다. 결과의 단일성·귀속과 변경 전후 판본은 확정 T에서 원본 및 필수 이력과 함께 검사한다. 과거 K를 현재 C 값과 항상 같게 강제하지 않는다.

| 명령 | 최초 결합 값 · expected | APPLIED에서 추가하는 열·원 응답 |
| --- | --- | --- |
| BEGIN | providerScopeId·routeVersion, 이전 generation(최초 0) | attemptId, resultState=WAITING, resultVersion=0. 201과 generation=expected+1 |
| COMPLETE | attemptId, READY의 version | connectionId, resultState=COMPLETED, resultVersion=expected+1. 200 |
| CANCEL | attemptId, 중단 대상 version | resultState=CANCELLED면 200, STOPPING이면 202. resultVersion=expected+1. 후속 마감도 최초 202 불변 |
| SELECT | connectionId·calendarId·expectedCatalog·expectedOrder, C.revision | changed, resultRevision=expected+(changed면 1 아니면 0), choiceOrder=expectedOrder+1. 200 |

**입력 지문.** 키는 무작위 UUID v4, intentHash=SHA-256(ASCII CALENDAR-INTENT + 0바이트 한 개 + UUID 네트워크순 16바이트). 범위 W/M 안에 operation·대상 통합. 다른 W의 키에는 그 공간의 권한·대상·별도 요청이 필요하며 결과 공유 없음. 원 키를 공간 전환 시 이식하지 않는다. 규격 1은 고정 순서 JSON 배열의 UTF-8, 공백 없음, ID 소문자, R은 정규 십진, boolean과 null은 JSON 값 그대로, H는 소문자 hex. HMAC-SHA-256의 용도별 분리 키로 다음을 비교한다.

- bindingHash = `["CAL-BIND",1,W,M,A,operation,expected,args]`. args는 BEGIN `["google",true]`, COMPLETE/CANCEL `[attemptId]`, SELECT `[connectionId,calendarId,expectedCatalog,expectedOrder]`. scope·route는 최초 서버 결정값으로 보존해 재개 때만 검사한다. 최초 입력과 원 응답 reader를 같은 판으로 보존한다.
- executionHash = `["CAL-EXEC",1,W,M,A,intentHash,userId,M.revision,sessionId,loginVersion]`. refresh는 동일 세대, 재로그인·소속 변경 후 실행 금지. scope별 주체·달력·사건도 구분한 `[용도,규격,scope,부모,검증한 안정 ID]`를 쓴다. 부모는 달력에서 C.id, 나머지 null. claimHash는 별도 CAL-CLAIM과 2절의 고정 순서 사실로 만든다. 이메일·임의 표시값·code·token·동의 원문은 지문 입력에서도 제외한다.
- 비교 키의 순환은 단순히 새 판을 UNIQUE에 더하지 않는다. 사건·승인 단위용 비교 키는 범위 수명에 고정하고 감싸는 키를 교체한다. 주체·항목·내용은 보존된 판으로 먼저 비교하고 원자료 재검증·전체 재색인과 동시 쓰기 차단 없이는 비교 규격을 바꾸지 않는다. H만으로 원 ID를 복구할 수 없다. 옛 판/키/reader 유실은 503 RESULT_UNKNOWN 또는 해당 범위 격리다.

### T1과 T2를 나누는 이유

1. 구조·권한·기본 전제가 맞은 최초 요청을 T1에서 결합하고 commit한다. 형식 오류·T1 rollback은 결합되지 않는다. T1이 도착하지 않은 의도는 서버가 알 수 없다. 단일 T의 성공 기록만 두면 목록 확인 실패나 T2 rollback 후 같은 키를 다른 행동으로 바꿀 수 있다. BEGIN·CANCEL은 짧지만 같은 키를 COMPLETE와 바꿔 쓰는 것을 막고 최초 실행 세대를 고정한다. SELECT도 변경과 no-op을 비교하기 전 같은 결합을 쓴다. 외부 결과·목록 관찰에는 사용자 K를 새로 만들지 않는다.
2. 매 T 진입 때 현재 접근과 키를 잠금 확인한다. 마감된 결과는 410. 기존 결합 불일치는 409, APPLIED면 당시 응답만 재생한다. CLOSED는 재개 금지다. BOUND만 원 세대·입력·기한·대상·경로·판본을 다시 검증한다. 이미 실행 중이면 409 OPERATION_PENDING 또는 대기 뒤 같은 판단을 반복한다. 외부 읽기 사이 같은 K의 병행자는 읽기만 중복 가능하며 T2 한 번만 적용된다.
3. T2가 원본·필수 이력·APPLIED를 함께 확정한다. 기술 실패는 이 T 전체 rollback, T1 보존. 영구적인 판본/세대 불일치는 업무 변경 없이 잠근 K만 CLOSED로 마감한다. 권한 불명·일시 조회 실패를 영구 실패로 간주하지 않는다. 제한된 마감자는 K 잠금과 새 문장으로 기한 지난 BOUND만 닫는다. 과거 결과 조회는 그 자체로 마감·진전하지 않는다.
4. **이전 입력 방지**. M별 최근 T.generation을 02에 보낸다. 늦은 시도와 새 시도 중 첫 T2만 다음 세대를 쓴다. 이전 시도가 이기면 그 ID를 확인·중단한 후 다시 시작한다. 창만 닫고 서버에 닿지 않은 요청은 WAITING까지 늦게 생길 수 있다. 02만으로 외부 교환·연결이 발생하지 않는다. 03은 정확한 T.id·version에만 적용하며 늦은 완료는 취소와 경합에서 진 뒤 부활하지 못한다.
5. **08의 예외**. C별 기대 revision만 쓰면 A1→A2의 지연 요청보다 나중에 확인한 A1 no-op이 먼저 와도 여전히 A2가 적용될 수 있다. 이에 같은 M·C의 K 중 max(choiceOrder), 없으면 0을 01 manage로 관찰한다. C 잠금 뒤 새 문장으로 같은 순번을 확인하고 변경/no-op 양쪽에서 다음 순번을 K에만 남긴다. 이전 요청 먼저면 새 요청은 409 후 재확인, 새 요청 먼저면 과거 순번은 409다. 다른 O의 no-op은 내 입력을 폐기하지 않는다. 양쪽에서 실제 변경이 있으면 C.revision으로 충돌한다. 서버에 도착한 순서가 사용자 의도 순서임을 가정하지 않는다.
6. 입력 변경에는 현재 결과와 최신 전제를 확인하고 새 키를 쓴다. 결과 미관찰 직후도 위 경쟁 검사를 건너뛰지 않는다. 최초 모달은 계정 변경 불가, 시도는 종결 후 새 세대, 선택은 변경 없는 요청까지 차단선이 있다. 따라서 별도 replaceIntent/연쇄 대체를 두지 않는다. 이미 확정한 선택을 취소로 되돌리거나 후행 입력을 무음 폐기하지 않는다. 탭 간 최신 의도 승리를 약속하지 않는다. 원 키만 있으면 조회만, 원 입력만 남거나 둘 다 없으면 현재 상태와 본인 시도만 확인한다. 과거 확정 여부를 추측해 재실행하지 않는다.

### 명령별 적용과 복구 검사

| 분기 | 잠금 뒤 신규 T1 → T2의 공통 전제 | 재생·마감 시점의 반례 |
| --- | --- | --- |
| BEGIN | O, 활성 경로, 같은 W/M의 최대 generation과 기대값 일치·미종결 없음. T1은 현재 상태 확인 후 K만 결합, T2는 START 뒤 다시 확인하고 T 한 건과 결과 생성 | 동일 키 APPLIED는 현재 경로 폐쇄 뒤에도 당시 201. 새 시도 시작 권한·외부 이동 승인이 되지 않는다. T1 이전 지연이나 rollback 뒤 먼저 도착한 유효 요청의 입력만 결합 가능 |
| COMPLETE | 본인의 원 세대, 대상 READY, 기대 version, 유효 승인·경로·잔여 기한. T1 뒤에만 계정/목록 조회. T2에서 같은 승인과 관찰 근거 재검사 | 명시적으로 거절된 시도는 마감한다. 일시 읽기 실패는 BOUND와 기존 C를 보존한다. 목록 검증 뒤 취소가 선점하면 완료 금지. 완료 선점 시 취소는 충돌 |
| CANCEL | 같은 본인·세대와 정확한 대상/판본, 중단 가능 상태·기한. 승인 진행 경로가 고장나도 내부 중단을 허용한다 | 최초 202와 종결 상태를 따로 읽는다. 시도 종료 뒤 새 키로 취소·중단 재접수 불가. 세대 상실 시 서비스가 중단을 수습한다 |
| SELECT | 해당 C와 I의 W/부모, 유효 위임, 사용 가능 목록과 대상 적격, 현재 revision·catalogRevision·M별 choiceOrder를 T1과 T2에서 검사. K와 C를 통한 재확인 후 동등성 비교 | 최초 APPLIED는 당시 결과다. 이후 회수된 달력명·실시간 권한은 주지 않는다. 다른 키에 같은 값이라도 구 기대값이면 거절한다 |

- 모든 분기에서 현재 O·유일 사람과 원 키 소유 확인이 우선이다. T1은 기존 대상 공유, 새 K 삽입, T2는 업무별 변경 잠금을 사용한다. 최초 결합 뒤에는 다른 입력·대상·operation으로 바꿀 수 없다. 명령별 전제(경로 활성은 BEGIN·COMPLETE만)와 원 세대·기대값은 **신규 또는 BOUND 실행에만** 요구한다. 다른 로그인에서 온 요청은 원 실행 세대의 영구 종료를 확인하지 않고 남의 유효 BOUND를 닫을 수 없다. 재로그인 후 새 기기에서 원 결과는 볼 수 있어도 해당 요청으로 실행을 인수할 수 없다. 실행·폐기 마감자는 K/기한만 다루며 T의 사용자 중단·외부 처분을 대신하지 않는다.
- K의 BEFORE 전이는 BOUND→APPLIED/CLOSED, 두 상태→RETIRED만 허용한다. 비결과 열은 위 표와 4절에서 허용한 소거만 가능하다. RETIRED의 C·순번 쌍은 **OLD가 적용 SELECT인 경우에만 둘 다** 이전 값으로 남긴다. C 배타 뒤 `choiceOrder IS NOT NULL`인 같은 W/M/C의 가장 큰 한 건을 내림차순 인덱스로 읽는다. APPLIED만 찾으면 파기 시 역행한다. 같은 잠금에서 K를 한 건만 적용하고 결과 검사에는 명령 전/후 C 선택 5열과 순번을 사용한다. 변경이면 이전 대상과 달라야 하며 변경자=M/A, changedAt=적용 DB 시각이다. 최초 T 생성 및 사용자 완료·취소도 각 전이 한 건과 K 한 건을 **양방향** 검사한다. 외부 전이와 처리자 마감은 K를 만들지 않는다. 후일 마감이 최초 원본 대조를 다시 요구하지 않는다.
- 같은 M의 탭은 로그인 세대가 달라도 이 순번을 공유한다. A1/판0/순번0에서 지연 A2와 새 A1이 겨루면 새 no-op 선점 시 0/1, 구 A2는 T1 전·BOUND 모두 409다. A2 선점 시 1/1, 구 기대값으로 A1을 적용하지 않는다. 새로 확인한 A1은 2/2다. 다른 M의 no-op은 별도 0→1이며 상대의 지연 명령을 취소하지 않는다. 다른 M의 실변경은 공통 revision으로 막는다. 단순 UI 차단은 탭 간 무효이고 C 증분은 동일 선택 불변을 깬다. 이전 키를 요구하는 교체는 키 유실·다른 탭을 다루지 못한다.
- 별도 순번 행은 M/C별 한 건으로 줄일 수 있지만 최초 부재·마감·복원과 K의 원 키 재사용 차단은 별개다. 현 후보는 RETIRED 최소 PK와 순번까지 유지해 추가 테이블을 피한다. 비용은 명령당 행·인덱스 누적이다. 원 결과·전체 원문 장기 보관은 필요 없다. 키를 수용하는 동안 PK 제거 금지, 순번을 정리하려면 선행 차단선 이관·원자적 전환·구 키 거절과 복원 검산을 입증해야 한다. revision 상한에서 증가 없는 no-op은 순번 여유가 있을 때만 가능하다. 순번 상한에서는 no-op도 충돌이다.

**확정별 열 검사**. 승인 근거(T.approvalId)와 승인 단위(E.approvalHash), 실제 외부 credential은 다른 값이다. 시도 T와 DB transaction을 구별한다. C의 최초·새 승인에서는 원 M/A가 유효하며 이후 의존 위임만 같은 차단선 검사를 요구한다. M/A 복합 FK 두 개만으로는 동일인이 입증되지 않아 사람 부분 유일성·A.workspaceMemberId·User 일치와 역변경 금지를 함께 검사한다. E의 (origin,outcome)·조건부 열은 2절 조합만 허용하고 DB에는 원문 권한·토큰을 넣지 않는다. T의 채택 E와 현재 C는 실제 진전 때만 유효 기한을 검사하므로 과거 T가 만료돼도 FK는 남는다.

- T의 허가 쌍은 WAITING→EXCHANGING에서만, 승인 쌍은 최초 READY 진입에서만, connectionId는 READY→COMPLETED에서만 설정한다. stopCause는 처음 중단/실패할 때만 넣고 endedAt은 종결에서만 쓴다. WAITING·EXCHANGING·READY·HOLD에서 중단 가능, STOPPING에서 원 사유 종결만 가능하다. 서비스에 의한 마감 시에도 직접 실패·중단·종결 조건과 이력을 동일하게 적용한다.
- `C.validUntil`은 승인 후 사용 가능한 위임·목록 관찰의 독립 상한이다. 일회 승인 증거 E.validUntil이 위임 자체의 만료도 뜻하면 그 시각도 상한에 포함한다. 관찰 직전 시각과 완료 commit 사이에 권한/기한이 끝나면 완료 금지다. 현재 작업자에게 보이는 승인 상태는 외부 보증의 대체물이 아니다.


<a id="calendar-locks"></a>
## 5. 실제 잠금과 원자적 경계

Scheduling application → Auth.CurrentSession, Workspace.RequireAccess, 의존 위임에서만 User의 계정 상태 조회·Workspace.RequireGrantMember, Scheduling의 자체 저장·조회 port, 필수 이력 port가 **동일 TransactionContext**를 받는다. infra만 Prisma client로 변환한다. 임의로 내부 T를 새로 열지 않는다. [Workspace 순서](WORKSPACE_TEAM.md#atomic)와 [Auth의 세대 판정](AUTH.md#payment-session)을 따른다.

1. 신뢰 가능한 예비 인증·구조 검증 후 필요한 키를 계산한다. `["CAL-K",W,M,intentHash]`, `["CAL-START",W,M]`, `["CAL-ORDER",W]`, `["CAL-EVENT",scope,eventHash]`, 승인 단위가 있는 경우 `["CAL-GRANT",scope,approvalHash]`를 4절 방식으로 직렬화한 SHA-256 앞 8바이트를 signed big-endian bigint로 읽어 transaction advisory lock을 건다. 겹치는 실제 수치는 강한 모드로 합치고 오름차순. K는 사용자 T1/T2·마감/파기 배타, result 공유. START는 새 BEGIN T2만 배타, ORDER는 C 신규 가능 COMPLETE T2만 배타, EVENT와 GRANT는 E 수용·채택에서 해당 비교 범위만 배타다. 해시 충돌은 대기만 늘리고 실제 키는 항상 전부 검사한다.
2. READ COMMITTED의 **잠금 다음 새 SQL**로 후보를 재확인한다. User·자격 → W → M → 사람 A → T → C → I → E → 참조 예약 유형(5-24가 필요할 때만) → 기기·세션 → K → 필수 업무·보안 이력. 관계 검사에 필요한 기존 FK 부모와 변경 전후 인물을 미리 수집하여 종류 안 UUID순, 여러 공간도 동일 순서다. 참가자 집합이 바뀌면 역순 추가 대신 rollback 후 재계획한다. 프로젝트·회사·고객·브랜드 행은 불필요하다. E의 새 사건은 T를 잠근 뒤 삽입한다. 원본 없는 최초 T/C/K는 각각 START/ORDER/K 잠금과 UNIQUE가 보호한다. READY를 만들거나 중단하는 처리자도 T를 처음부터 배타로 잡는다. 별도 권한·목록 관찰 반영은 원 C와 관찰 판본을 잠금 뒤 비교하고 교체된 grant에 구 경로의 결과를 적용하지 않는다.
3. 보호 행 FOR SHARE, 변경·정리 대상은 처음부터 FOR UPDATE. W/M/A는 권한 확인용 공유이며 연결 저장으로 W.accessRevision이나 M.revision을 올리지 않는다. 권한 변경자는 해당 행을 먼저 배타로 잠근다. 기존 시도 T는 03 T2·외부 상태 전이·마감 때 배타, C는 08·재확인·접근 격리에서 배타다. I 변경은 항상 해당 C 선행 배타, 기존 I 정렬 후 배타, 08은 대상 I 공유. 다른 C의 08과 교차 잠금 없음. R 조회도 짧은 현재 인가 T를 사용한다. 목록은 인가 잠금 후 **한 문장**으로 필요한 집합·count·첫 행·판본을 얻고 응답 직전 현재 권한·관련 판본·시각을 확인한다. 서로 다른 snapshot을 합치지 않는다. 변경 충돌은 재조회, 지속되면 409. 고정된 RepeatableRead read-only client로 최신 권한 재확인이나 FOR SHARE를 대체하지 않는다.
4. 기존 K 후보는 advisory 뒤 읽되 공개·판정은 현재 인가 뒤다. APPLIED/마감 분기에는 최신 원본 활성 조건을 걸지 않는다. 신규 적용·재개에서는 원 세대·역할·대상·상태·버전·기한을 최종 잠금 직후와 확정 직전에 확인한다. DB clock_timestamp()의 밀리초 UTC 표본으로 비교·기록하고 경계와 같으면 만료다. transaction 시작 시각·브라우저·DST로 연장하지 않는다. 선행 시각보다 역행하거나 시간원이 의심되면 신규 실행·만료 단정·재활성화를 정지한다.
5. 전이 UPDATE는 PK·부모·직전 상태·판본을 WHERE에 넣어 정확히 1행, 목록은 예상 집합과 변경 건수까지 검사한다. 0행·중복·지연 제약·필수 이력 실패는 전부 rollback한다. 일시 lock timeout/transaction timeout/deadlock은 제한된 동일 로컬 T만 처음부터 재시도, 한도는 Q-026. commit 불명은 K 또는 T/E부터 읽는다. 외부 제출·승인·회전은 DB 재시도에 포함하지 않는다. 진단 로그 실패는 확정에 영향 없다.

| 경합 | 잠금 이후의 관찰과 결과 |
| --- | --- |
| 02↔02, 02↔취소 | 같은 M은 START 뒤 최대 generation·미종결 T를 다시 읽는다. 진행 중이면 거절, 취소가 먼저 종결됐을 때만 최신 순번에서 새 T. 다른 키의 동시 최초 시도도 하나만 확정 |
| 03↔03 | 완료 두 건은 T 선점자만 진전. 다른 M의 첫 완료 두 건은 ORDER 뒤 C 중복 검사와 순번 부여를 직렬화한다. cancel 먼저면 진행 금지, 완료 먼저면 취소로 C를 변경하지 않는다 |
| 완료↔08 | 목록의 외부 확인 전 C가 있다면 id·catalogRevision을 관찰, T2에서 재검사. 08 먼저면 재확인은 잠근 최신 선택을 유지한다. 관찰 갱신 먼저면 08의 이전 catalogRevision 거절. 새 C는 commit 뒤에만 선택 가능 |
| 08↔08 | 초기 A1 revision 0, 두 O의 변경 중 한 건이 A2/1. 다른 키의 옛 0은 같은 A2라도 409. 새 1에서 A2 재선택은 1 그대로, A1 복귀는 2. 첫 키는 계속 A2/1. A와 B는 독립 |
| 신뢰 상실·갱신↔08·유형 | 상태 변경자는 C 배타 후 catalogRevision 증가. 먼저 차단되면 저장 불가, 나중이라면 과거 선택/유형 보존·다음 사용 차단. 원격 회수를 아직 모르는 시간은 DB 잠금으로 보장할 수 없다 |
| 승인↔회수·정리 | 원 권한이 먼저 사라지면 진행 불가, 늦은 증거 수습만 허용. 마감·파기와 실행·재생은 K 잠금 뒤 새 상태와 현재 시각으로 단 한 분기만 허용 |

**필수 기록**. 시작·허가·승인·보류·중단·종결은 T.id+신규 version, C 신규·재확인·격리는 C.id+catalogRevision, 실제 선택 변경은 C.id+revision, 상충·늦은 증거는 E.id별로 종류를 포함해 한 번만 기록한다. 동일 T의 이력 port에 W·업무 키·주체(M/A 또는 서비스 구분)·행동·이전/새 상태나 내부 선택 ID·판본·서버 시각·안전 사유만 넘긴다. 사용자 적용에는 K 귀속을 내부 참조한다. 동일 전이 중 여러 사실을 각각 적을 때도 중복 전달하지 않는다. no-op·결과 재생·메뉴 방문은 업무 이력이 없다. E는 진위가 확인된 사건 근거, K는 재시도 판단 원본이다. 해당 이력과 진단 로그를 서로 대신할 수 없다. 공통 이력의 실제 동일 DB 참여·유일성·접근 분리·보존 검증 전에는 전환을 막는다. rollback과 독립해 필요한 인증 거절 기록은 보안 경계에서 남기며 업무 성공으로 기록하지 않는다. 외부 요청을 재구성할 비밀/표시명은 이력에도 넣지 않는다. 전용 행만으로 입증되지 않는 필수 단계는 [독립 전이 근거](COMMON.md#transition-evidence)를 같은 T에서 사용한다.

목록의 경우 원 승인자 확인이 필요한 **해당 페이지와 첫 C**만 미리 구해 인증 순서대로 보호한다. 인가 후 집합·원 승인자·첫 행이 달라졌으면 새 T에서 다시 읽는다. status는 연결 유무만 판단한다. 본인 K 결과는 현재 N+O·원 W/M/A와 키 범위로 제한하며 이전 계정 원문이나 목록 접근을 복원하지 않는다. 08·유형은 요청자와 해당 C 원 승인자 외 다른 연결의 인가 행을 읽을 이유가 없다. 권한·실행 한계는 사용자에게 반환/commit하기 위한 최종 DB 판정 시점 기준이며 이미 전달한 정보나 DB 밖 효과의 철회까지 보장하지 않는다.

**실제 획득 범위**. 01 status는 요청자와 존재 판정만, manage는 요청자·해당 페이지의 의존 위임 주체·본인 시도, choices는 해당 묶음과 필요한 첫 연결을 계획한다. 01 result는 CAL-K 공유 아래 K를 예비 확인해 BOUND에만 재개 전제를, 202에는 정확한 원 T를 포함한다. APPLIED/CLOSED의 과거 접근을 되살리지 않는다. 사용자 요청의 Auth·Workspace 검사는 관련 계정·공간·M·A의 선행 보호와 마지막 세션 검사로 나눠 같은 context에서 한다. 후보 ID·시도 상태·페이지 구성이 바뀌어 역순의 보호가 필요하면 rollback 후 계획부터 다시 한다. 응답 직전 현재 조건과 선택·순번·첫 행을 확인한다. 시작 세대는 해당 M에서만 전진한다. 취소와 02가 겹쳐 아직 미종결인 경우 02는 실패하거나, 종료 뒤 새 문장으로 확인한 경우에만 전진한다.

- COMPLETE는 동일 주체 C의 부재를 관찰한 때만 CAL-ORDER를 포함한다. 중복 재확인은 해당 C만 잠근다. C가 새로 발견되면 관찰부터 다시 한다. READY를 바꾸는 모든 처리자는 같은 T를 잠그므로 E 수용과 완료가 직렬화된다. 사건 키가 달라도 동일 T나 같은 일회 승인에서 채택 둘을 허용하지 않는다. 전용 처리자는 인증된 업무 범위 내에서만 원 승인자 잠금을 계획한다. 대사 중 사용자 세션 부재로 증거 보전을 생략하지 않는다.
- 지연 FK 대상도 기존 행은 앞순서에서 미리 보호한다. 신규 부모는 자신의 INSERT로 보호한다. T·C·I·E·K 전이의 이전/새 키를 수집해 같은 transaction의 최종 집합을 검사한다. 지연 trigger에서 최초 변경 시점의 NEW만 보고 반쪽 생성을 거절하지 않는다. 최종 쓰기 뒤 해당 지연 제약을 IMMEDIATE로 검사하고 이미 잠근 권한·기한을 마지막으로 다시 검사한다. 실패하면 이력까지 rollback한다. 독립 C의 08에는 W 배타·CAL-ORDER·유형/제안 잠금이 없다. READ COMMITTED에서 대기 전 읽은 MAX나 같은 문장의 선행 CTE를 재사용하지 않는다.
- 기술 근거는 [PostgreSQL 참조 제약](https://www.postgresql.org/docs/current/sql-createtable.html), [격리](https://www.postgresql.org/docs/current/transaction-iso.html), [행 잠금](https://www.postgresql.org/docs/current/explicit-locking.html), [Prisma 사용자 지정 migration](https://www.prisma.io/docs/orm/prisma-migrate/workflows/unsupported-database-features)이다. 적용 시 BE가 사용하는 Prisma 6 계열과 대상 PostgreSQL에서 양방향 관계명·복합열·지연 속성을 실제 검증한다. FK 검사 지연과 삭제 RESTRICT를 구분한다. Prisma가 생성한 즉시 FK를 남긴 채 지연 FK를 중복 추가하지 않는다. introspection 결과만으로 승인하지 않는다.

<a id="calendar-provider"></a>
## 6. 외부 계약의 한계와 대사

[Q-027](../../OPEN_QUESTIONS.md#calendar-open) 확정 전에는 실제 경로를 열지 않는다. **현재 쓸 수 있는 계약**은 승인된 서버 adapter가 동일 T에 귀속된 검증 사실과 특정 승인에 결합한 전체 관찰을 제공할 때의 내부 인수 조건이다. 운영에서 그 제공 방법이 확인됐다는 의미는 없다.

| 외부 행동 | 허가·결과 기록과 장애 뒤 책임 |
| --- | --- |
| 이동 준비·사용자 동의 | 02 commit 전 외부 동작 없음. 응답 유실은 result/본인 T로 확인. 서버가 allowlist로 계산하는 무효과 URL 준비만 반복 가능. 원격 요청을 생성하는 방식이면 별도 효과 계약 없이는 금지. 사용자의 이탈·동의 체크는 증거가 아니다 |
| 복귀·증거 교환 | 검증된 경로가 T·현재 원 O·미소모 상관값을 확인한다. 한 번의 변경 효과가 필요하면 WAITING→EXCHANGING과 authorizedAt·dispatchId·상관값 소모·보안 이력을 먼저 commit한다. **확정 응답을 직접 받은 유일한 실행자**만 T 밖에서 1회 호출한다. 승인 결과는 새 transaction에서 E와 상태에 함께 반영한다. 일회 복귀 상관값은 원 T와 고정 경로·서버 키 판을 검증하고 WAITING 이탈이 소모 경계다. 추가 원문 보관이나 별도 일회 상태가 필요한 방식은 공급자별 저장·폐기 계약 전 차단한다. 직접 검증만 있으면 효과 허가 없이 검증·소모와 E를 함께 확정한다 |
| 계정·달력 읽기 | READY에서 03 T1 뒤 검증된 동일 계정과 전체 목록을 읽는다. 읽기 전용으로 입증된 조회만 제한 재시도, 자동 갱신·동의 변경 비활성. 페이지 토큰 일관성·끝·중복·스코프·주체·권한·신선도 검증 실패 시 부분 반영 금지. 기존 C가 있으면 그 관찰보다 오래된 결과 금지 |
| 내부 확정 | T2에서 원 T/선택·승인·목록의 귀속·기한을 다시 확인한다. 목록은 불변의 서버 관찰 입력(원 T.id/version·approvalId·범위·검증 주체·현재 C.id/관찰 판 또는 부재·각 달력의 안정 ID와 능력·기본 근거·전체 수집 시점과 상한)으로 그 처리에만 쓰며 브라우저에 넘기지 않는다. 새 C 예상과 달리 같은 주체의 C가 생겼으면 덮지 않고 재관찰한다. 새 C는 확인된 선택 가능 기본 달력 하나와 전체 I가 필요하다. 빈 계정·선택 불가·기본 근거 부재 시 신규 C 없음. 재확인은 선택이 유효하면 기존 ID로 완료, 막혔다면 다른 달력으로 몰래 바꾸지 않고 아래 조건을 따른다. C/I·순번·T 완료·K 최초 결과·이력과 필요한 안전한 자격 참조의 연결은 한 로컬 T여야 한다 |
| 실패·늦은 결과 | 허가 전 장애는 미허가 확인 뒤에만 재개한다. 허가 commit 불명·직후 호출 전 장애·외부 성공 뒤 로컬 실패·응답 소실은 자동 재제출 금지. 확정된 허가가 있으면 이미 호출됐을 수 있다. 조회 미발견·키 유효기간 경과도 미제출 증거가 아니다. 기존 실행자가 여전히 호출 가능하면 단순 미처리 관찰로 닫지 않는다 |
| 처리자·대사 | T가 후속 책임과 일회 허가를 겸한다. 발송 큐나 lease 회수 후 재호출이 필요 없는 대화형 흐름이다. 읽기와 검증 증거의 재수신만 병행 가능하며 E와 T 조건으로 중복 반영을 막는다. 만료된 실행자도 검증된 사실을 제출할 수 있다. dispatchId는 공급자가 인식한다고 가정하지 않는다. 처리권·DB 잠금만으로 외부 중복을 보장하지 못한다 |
| 자격 격리·폐기 | 취소 후 교환·목록 반환은 진행 금지, 늦은 승인은 해당 시도 자격만 격리한다. 기존 C와 공유되는 grant를 임의 철회하지 않는다. 종결 뒤에도 별도로 도착한 신뢰 가능한 승인·폐기 증거는 E와 필수 이력에 보존한다. 이미 종결한 T의 승인 쌍·사유·연결을 바꾸지 않는다. 명시적 미접수와 늦은 효과 차단, 독립 폐기 확인 또는 객관적 권한 소멸을 증명해야 마감한다. 실제 폐기에 또 다른 변경 요청이 필요하면 별도 효과별 허가·작업 키·세대 및 대사 계약 없이는 호출하지 않는다 |

읽기 일시 실패는 READY·기존 C 보존, 실패 확정은 중단 절차다. 예전 C의 권한을 잃었다는 별도 검증 결과가 있는 경우만 해당 C를 차단한다. 검증된 최신 전체 목록에서 기존 선택 I만 사용할 수 없고 계정·다른 대상은 유효하면, 재확인으로 C/I 관찰과 T/K를 함께 확정하고 기존 선택을 대상 부적격으로 표시한다(BUSY 능력이 남으면 BUSY, 둘 다 잃으면 BLOCKED). 01에서 선택 복구가 필요함을 알리고 08로 직접 다시 선택한다. 전부 사용 불가면 연결 성공으로 처리하지 않는다. 기존 C의 현재 승인에 대해 적격 대상 0개가 권위 있게 확증되면 새 T의 실패와 분리해 **기존 사용 제한만** 확정한다. C 배타 아래 기존 I의 능력을 새 증거와 교집합으로 줄인다. BOTH는 busy가 여전히 확인되면 BUSY, TARGET·사라진 항목·남은 권한이 없는 항목은 BLOCKED다. 기존 BUSY도 계속 확인한 경우만 유지한다. 신규 I·표시 이름·lastSeenAt·itemCount·checkedAt·validUntil은 바꾸지 않는다. 실제 제한이 달라졌으면 catalogRevision을 한 번 올리고 근거와 함께 확정한다. 상위 차단 사유가 없을 때 empty를 투영한다. C의 기존 승인 출처·승인 쌍·선택은 교체하지 않는다. 같은 C·같은 관찰 판으로 검증한 별도 신뢰 상실만 기존 C를 변경할 수 있다. 불완전한 관찰을 정상 전체 목록으로 바꾸지 않는다.

STOPPING·HOLD·기한 지난 EXCHANGING과 미진행 WAITING/READY는 기한 인덱스 및 상태별 조회로 처리자가 재검사한다. 대사 조회 자체의 지연으로 오래된 승인/거절이 뒤집히지 않는다. 호출 직전 원 권한·상태 재검사에도 DB 밖 지연은 남는다. 중단 뒤 재개할 수 있는 제출자를 공급자도 차단하는 근거와 결과 조회가 없다면 허가만 남은 요청이 장기 점유할 수 있다. 자동 재제출·강제 해제 없이 해당 효과의 계약 확정을 막는다. 별도 outbox·발급 lease·시도별 독립 행은 다중 효과·위임 재실행이 필요해질 때 다시 판단한다. 단일 효과 T를 회전·폐기까지 재사용하지 않는다.

### 비밀과 운영 전제

- 일반 DB에 남는 값은 서버 허용 provider·범위 번호, 목적별 비교값, 검증 시각·판·상태와 최소 표시명이다. 표시 계정은 **공급자와 순번으로 만든 별칭**이다. 원 계정 ID·이메일은 저장·반환하지 않는다. I.label은 계정 주소 등 민감한 원문을 그대로 쓰지 않고 필요 시 구분 별칭을 쓴다. 내부 이름도 저장·백업 암호화와 최소 열 접근을 적용한다. E와 K는 가명 비교값도 보호한다. 원문 승인 자료·code·state·PKCE verifier·토큰·secret·공급자 원문·전체 일정은 일반 DB/로그/APM/캐시에서 제외한다.
- 실시간 busy 사용은 아직 없다. 외부 목록을 다시 읽을 필요가 없다면 장기 자격은 보관하지 않고 확인된 관찰 한계까지만 쓴다. 공급자 관리형 위임으로 가능하면 권한이 제한된 서버 참조를 우선 비교한다. 장기 읽기에 필요한 자격이 입증되면 업무 열 직접 암호화(권한·백업 결합), 격리 자격 테이블(공동 확정·회전 비용), 비밀 저장소(접근·키 교체 분리, 이중 저장 실패)를 비교한다. 확정 전 실제 토큰 열·형식·기간 신설 없음.
- 별도 저장소가 필요하면 원 T별 불활성 보관→검증된 참조와 C의 버전을 한 DB 확정으로 활성화→미연결 잔여 대사가 가능해야 한다. 기존 C가 쓰는 참조를 사전 교체하지 않는다. 응답·자격 유실 후 동일 T/공급자 계정 확인이나 잔여 처리 불가 시 해당 경로 중지. 서버의 전용 서비스만 복호화하며 키 판·감사·재암호화·폐기 검증이 필요하다.
- refresh 지원이 필요하면 grant별 단일 작성자, 최초 세대/경로 조건, 회전 허가·기존 token 사용 중지·성공한 새 판의 조건부 교체·구 판 재사용 차단을 별도 확정한다. 두 처리자 중 한쪽만 허가하고 실패/불명·계정 변경·권한 회수 시 격리한다. 리스 만료로 회전 재호출 금지. 구 토큰을 다시 사용해 결과를 시험하지 않는다. 원격 회전 후 저장 실패는 권위 있는 조회·안전한 재동의 근거 전까지 사용 금지다. 이는 **향후 승인 조건**이며 현재 refresh·주기 동기화·사용자 연결 해제 기능이 없다.


<a id="calendar-port"></a>
## 7. 5-24에 넘기는 최소 계약

| 호출 | 반환·권한·확정 |
| --- | --- |
| 01 choices → Scheduling.ListCalendarChoices(ctx,W,M,현재 문맥,connectionId 또는 전체,page,pageSize) | O, 같은 공간의 연결·개별 달력 최소 투영과 첫 연결 기본값. [01](../API-SPEC/SCHEDULING_API.md#api-scheduling-01)과 같은 판정. 기본값은 첫 연결에서만 도출한다 |
| 05/06 → Scheduling.RequireCalendars(ctx,W,M,connectionId,calendarId,includedCalendars,관찰 catalogRevision) | 현재 O와 C 공유→I ID순 공유→유형 원본 순으로 동일 T에서 확인. C의 현 사용 가능성·목록 판본·대상 적격·모든 포함 ID의 귀속/능력을 검사해 검증된 ID와 관찰 판만 전달한다. 다른 계정 혼입·비어 있는 개별 집합·중복은 거절한다. "all"은 해당 연결의 가용 검사 가능 집합을 의미하는 토큰으로 유지한다. 실제 busy 조회 시점·권한·범위는 5-24와 Q-027에서 다시 확인한다. 적격 가용 달력을 확인할 수 없는 상태를 빈 일정으로 간주하지 않는다. 같은 C에서 유형의 대상 달력만 변경하면 포함 목록은 보존하고 다른 C로 직접 이동하면 all로 초기화한다. 목에서 마지막 개별 항목을 빼는 행동도 all로 돌아간다 |
| 04/07·제안 협력 | 04의 기존 저장 참조는 선택 변경과 독립, 비가용 표시 뒤 신규 확정 차단. 07은 공개 표시·계산용 투영만 쓴다. 5-15 DOCUMENT-07 화면은 [04 proposal](../API-SPEC/SCHEDULING_API.md#api-scheduling-04), DOCUMENT-09는 [RequireProposalEvent](PROPOSAL.md#automation-tx)를 사용한다. 가용성에 C가 필요해지면 유형 선조회와 원 승인자 선행 보호 후 C/I→유형 순으로 보호하고 유형을 잠근 뒤 C로 역호출하지 않는다. 변경 충돌 시 재계획, 비가용 과거 참조 보존. [제안의 같은 잠금 순서](PROPOSAL.md#automation-tx)를 참조한다. 5-29에 연결 정보 제공 없음 |

04의 EventTypeDetail 후보 중 연결·달력·포함 ID는 편집 전용이다. N 목록·제안용 available 계산에는 01의 계정 정보를 우회 반환하지 않는다. 5-24의 [유형 협력](#event-dependencies)과 [공개 반환](../API-SPEC/SCHEDULING_API.md#api-scheduling-07)에서 이 경계를 구체화했다.

01 목록과 항목은 같은 W/M·허용된 C별로 나눠 01의 Group/Default 또는 Option과 전체 수·사용 관찰 상한을 반환한다. 05/06은 명시한 대상과 포함 목록에 대해 동일 context의 사용 가능한 C·catalogRevision과 실제 I를 확인한다. 달력 조회 장애·관찰 소실은 503, 타 W/C·확인할 수 없는 ID는 404, 노출된 목록의 잘못된 형식·빈 배열·중복은 400, 관찰 판 충돌·사용 불가는 409다. 대상은 TARGET/BOTH, 개별 포함은 BUSY/BOTH만 가능하다. 관리 기본값이 selectionRequired여도 유형의 명시 대상·포함값이 유효하면 해당 참조를 따로 검사한다. 전체 집합이 확인되지 않거나 가용 검사 후보가 없으면 임의로 ‘항상 가능’으로 판단하지 않는다. "all"의 실시간 조회가 필요한 경로는 Q-027 근거까지 차단한다. 실제 일정 조회를 현행 목 슬롯의 전제로 추가하지 않는다. 5-24의 [저장 시 검증](#event-transaction)이 이 조건을 적용한다.

A(순번 1,A1)에서 초안 D1=A/A1/all. B(2,B1) 추가 후 B2를 선택해도 D2=A/A1/all이다. A2로 바꾼 다음 D3=A/A2/all이다. 열어 둔 D1과 기존 유형 A/A1/[A1]은 그대로다. 선택 저장이 유형 저장보다 먼저라도 명시한 원 달력이 여전히 유효하면 선택 revision 변화만으로 저장을 막지 않는다. 반대로 목록/권한 판본이 달라지면 최신값 확인 전 자동 교체하지 않는다. 첫 C가 만료·격리되면 기본값 없음과 원인을 표시하고 B로 전환하지 않는다. 직접 선택은 이미 열린 편집기의 유효한 선택지만 허용한다.

<a id="calendar-migration"></a>
## 8. 제약·보존·전환

- Prisma로 스칼라·enum·PK·비부분 UNIQUE와 표현 가능한 관계를 적고 별도 SQL로 CHECK, 부분 UNIQUE, 지연 FK와 양방향 constraint trigger를 추가한다. W/M/A와 공통 이력 경계 → enum → C(선택·출처 FK 제외) → I → 선택 FK → T(승인 FK 제외) → C의 출처 FK → E → 승인 FK → K → 필수 인덱스·함수·trigger·한글 COMMENT 순서다. Prisma introspection/후속 migration에서 지연 설정 소실과 중복 FK를 대조한다.

- 필수 순환·공유 복합 열을 한 번의 nested create로 전제하지 않는다. 사전 배정한 UUID와 FK 스칼라를 같은 transaction의 순차 쓰기로 전달한다. 생성 client가 표현하지 못하는 제약·쓰기만 검토된 migration SQL 및 infra의 매개변수화 SQL로 처리한다. 두 지연 FK는 삽입·변경 뒤 참조 존재를 최종 검사하며 RESTRICT의 부모 삭제·참조 키 변경 거절은 즉시다. READY T의 connectionId를 채울 때 기존 C가 새 T의 미완성 키를 참조하는 상태로 commit할 수 없다. 재확인은 새 T가 동일 C를 가리키도록 마치고 출처를 교체하며 과거 T의 키는 변경하지 않는다. 제약을 없애거나 최초 필수 선택을 NULL로 완화하지 않는다.
- 단일 행 BEFORE 검사로 최초 상태, OLD→NEW 전이·허용 열·판본 증가·시간 불변을 강제한다. 교차 행은 관련 C/I/T/E/K와 귀속 변경 양쪽에서 지연 검사한다. 첫 C와 전체 I·선택 일치, 완료 T와 같은 주체/공간, 해당 전이와 K 최초 적용, 원 M/A 일치, 증거 채택 유일성, no-op과 실제 변경 차이를 검사한다. 과거 완료 T는 C의 **최초 귀속**만 비교한다. RETIRED 뒤 상세 K 재구성 요구 금지. 필요 부모·선행 사실은 5절에서 미리 잠그고 검사 함수에서 뒤늦은 역순 잠금이나 외부 조회 금지. 원격 증거 진위·현재 로그인은 application 책임이다.
- T (state,deadline,id) WHERE endedAt IS NULL, (approvalUntil,id) WHERE state=READY, K (executeUntil) WHERE state=BOUND 및 (replayUntil) WHERE state IN (APPLIED,CLOSED)는 각 마감용이다. 연결·달력 조회는 W/ordinal, connectionId/외부 비교 UNIQUE와 I(connectionId,id)를 사용한다. FK 역조회 비용은 삭제·이행에서 측정한다. 범위 불명 이름 검색·무조건적인 FK별 중복 인덱스는 두지 않는다. 판본·순번 계산은 bigint 승격 후 범위 확인, 고갈 직전 확장, 순환 금지. 상한에서 증분이 필요한 조작은 409, 격리 기록조차 불가능하면 해당 경로를 별도 차단하고 복구 전 사용 금지다.
- 신규 FK로 기존 W/M/A의 CASCADE 삭제가 막힐 수 있다. 소속 회수와 물리 삭제를 분리한다. 로그인 세션은 청소 가능하되 과거 M/A·연결·유형 참조를 무단 제거하거나 재귀속하지 않는다. T와 K의 최고 순번·종료 사실, C와 I의 과거 키, 사건 중복 차단값 및 필수 이력을 구 요청/증거 수용 기간에 보존한다. Q-005에서 탈퇴·가명화·참조 분리·구 키 수용 종료·백업 폐기를 결정하기 전 hard delete 금지. 기한 만료는 결과 조회 종료이며 원격 자격 폐기 증명이 아니다.
- 현재 전용 데이터 이행 자료 없음. 삭제된 외부 일정 테이블·목 표본을 seed하지 않는다. 실제 기존 자료가 발견되면 W/M/A 유일성, 원 주체·위임, 첫 연결 순서, 달력 관계, 중복·고아·NULL·유형 참조, 판본 및 시간 근거를 조사한다. 구 쓰기 차단→호환 reader와 제약 준비→입증된 값만 이행→양방향 검산·제약 검증→읽기/쓰기 일괄 전환. 순서 추측·중복 병합 금지. 실패 시 미전환 유지, 신규 commit 뒤에는 구 writer로 회귀하지 않고 정방향 복구한다.
- 복원 후 별도 보존한 확정 이력·최고 순번·로그인/키 세대·외부 작업과 대조하기 전 격리한다. 중간 공백·끝 행 유실은 max나 UNIQUE만으로 검출 불가다. 복구 근거가 없으면 비어 보이는 공간도 미사용으로 시작하지 않는다. 장기 미사용·회수·복원 시 자격을 먼저 무효화/격리하고 검증된 재승인 전 원격 사용을 금지한다. Q-026 규모·지연·복구 검증과 Q-027 대사가 선행한다.

<a id="event-source"></a>
## 9. 5-24 예약 유형·가용 시간·공개 슬롯

2026-12-28 KST · **5-24 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · draft · [별도 검토](../../EXECUTION_PLAN.md#stage5-24-review). [단위](../../DETAILED_DESIGN_PLAN.md#unit-5-24) · [04~07](../API-SPEC/SCHEDULING_API.md#event-wire) · [근거·자체 점검](../../EXECUTION_PLAN.md#stage5-24-write) · [미결](../../OPEN_QUESTIONS.md#q524-review). 이후 절에서 유형은 Y, 포함 달력은 B, 유형 명령은 D로 적는다. C/I/T/E/K는 앞 절과 같다.

| 관찰·값의 수명 | D11의 소유와 대안 판단 |
| --- | --- |
| SchedulingState.version은 publish, contextRevision은 시나리오 등 실행 문맥 교체, intent는 편집기 최초 유효 요청과 Retry를 잇는다 | 목의 참조 동일성·배열 인덱스·페이지 방문 키는 저장하지 않는다. C.revision(기본 선택), K.choiceOrder(같은 소속 선택 순번), C.catalogRevision(달력 사용 관찰), Y.revision(유형 전체), D.generation(입력 교체)은 독립이다 |
| [store](../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts)의 eventTypes, eventCompanyNames와 draft | **Scheduling 소유 신규 Y**. 카드와 제안은 같은 ID·삽입 순서, 편집은 전체 입력 하나, 공개는 최신 검증본이다. 테마·요일·알림만 별도 저장하거나 독립 조회하지 않아 설정 행·요일별 7행·구간별 FK 대신 엄격한 JSON 배열과 단일 판본을 택했다. 단일 무형식 JSON은 달력 귀속과 조회 인덱스·판본 비교에 부적합하다 |
| 가용 검사 목록과 사진 | 외부 참조가 있는 개별 포함만 **신규 B**로 분리한다. 같은 연결의 I와 관계를 SQL로 보장하고 순서를 보존한다. 로고는 5-5 Assets의 기존 설계 Object/Link에만 원본·슬롯, Y에는 일치 검사용 유무만 둔다. 문서 회사 로고·프로필과 무관하다 |
| 최초 성공과 이후 편집 | **신규 D**. Y에 생성 키만 두면 먼저 실패한 입력과 여러 번의 PUT 원 결과를 잃는다. K의 연결 시도·선택 순번·외부 상태 제약도 맞지 않는다. 생성·수정의 동일한 교체·복구를 한 원장에 둔다. 명령에 원문 snapshot이나 하위 ID 이력을 쌓지 않는다 |
| PublicEventType, BookingMonth, 링크, 선택 | 읽을 때 Y와 가용 근거를 일치시켜 계산하는 투영. 별도 게시·공유·고객·예약·슬롯 점유·발송·busy·처리권·무제한 편집 이력 테이블 없음. 확정 이력은 DB 공통 필수 이력 port를 사용한다. 5-29에 새 검색 색인이나 대시보드 연결 없음 |

- W 소유. FE ownerId는 useScheduling의 scope.actorId 곧 preview.session.id이며 **생성자 단서**다. 실제 생성 M/A는 검증한 최초 O, 마지막 수정 M/A는 해당 T2의 O. 다른 O도 편집한다. C 최초 승인자·08 변경자·제안 작성자·회사 담당 계정은 각각 독립이다. 작성자 역할 상실·탈퇴·재가입으로 Y나 제안 FK를 재귀속하지 않는다. 원 C 위임 의존성만 [5-23](#calendar-source)에 따라 별도 검사한다.
- **공개 회사명**은 목 session.workspaces에서 W.id로 찾은 name의 최초 복사다. 이 값의 live 원본은 Workspace.name이다. 05가 Workspace의 이름 조회 port로 잠근 W에서 읽어 그대로 고정한다. 앱의 NAV-01 workspaceName으로 표시하고 사용자가 확인한 expectedWorkspaceName을 T1·T2에서 같은 W.name과 정확히 대조한다. 개명 선행은 재확인, 생성 선행은 첫 복사 유지다. [회사](COMPANY.md)의 WorkspaceCompany.name·organizationName·문서 브랜드와 값이 달라도 교체하지 않는다. 회사 설정 미생성·변경은 무관하다. W 삭제·접근 소실은 거절, 공간명이 없거나 공백·유효하지 않거나 확인한 이름과 다르면 409, 읽기 장애 503. 목의 My company 대체 문자열이나 내부 이메일을 공개하지 않는다. W명 및 전화/장소·설명·이미지의 공개 범위를 생성 전에 알린다. 이행 시 해당 이름의 공개 근거가 없으면 노출을 차단한다.
- 현행 Prisma에는 Y/B/D도 C/I도 없다. CalendarConnection과 WorkspaceMemberProject, WorkspaceCompany, ProposalAutomationSettings/Rule, AssetObject/Link는 선행 후보이며 W·User·M·Actor·AuthDevice·AuthSession은 실재 기반과 후속 변경을 구별한다. UserOAuthAccount, 범용 ObjectDefinition·AttributeDefinition·RecordDefinition·RecordAttributeValueDefinition, ViewAttributeSettingDefinition·ViewGroupSettingDefinition에는 이 경계의 권한·복합 키·일괄 확정이 없다. 과거 Schedule·ScheduleDeal·MeetingNote·ExternalCalendarConnection/Source·외부 메일·FollowUp 계열을 되살리거나 표본 데이터를 이관하지 않는다.

<a id="event-schema"></a>
## 10. 물리 사전과 양방향 제약

2절의 타입·기본값·ID·시각·한글 설명·RESTRICT 원칙을 그대로 쓴다. J는 Prisma Json @db.JsonB / PostgreSQL jsonb, ?만 SQL NULL, JSON null은 허용하지 않는다. W는 workspaceId. 세 표 각각 W→Workspace(id), M/A 열이 있는 표는 각 (소속,W)·(사람,W)→2절의 비부분 고유 키. 최초/변경 때 A.type·A.workspaceMemberId·M.userId·현재 계정이 한 사람인지 강제하고 사람을 재배정하지 않는다. ORM nested write의 순서에 기대지 않는다.

### EventType · 작업공간 예약 유형 Y

| 열 | 타입 | 출처·검사와 의미 |
| --- | --- | --- |
| id, workspaceId | ID PK, ID | 서버 발급 불변 공개 대상과 소유 W |
| ordinal, createdAt | 양수, 시 | W별 생성 확정 순번, DB에서 취한 최초 생성 순간 |
| membershipId, actorId | ID, ID | 최초 생성 소속·사람 |
| changedMembershipId, changedActorId, changedAt | ID, ID, 시 | 마지막 저장 소속·사람과 확정 순간. 최초에는 생성자와 생성 시각 |
| revision, formatVersion | 양수, 양수 | 최초 1, 저장마다 +1. 값 해석 규격은 현재 1, 개별 수정으로 바꾸지 않는다 |
| companyName | 문 | W 표시명 최초 snapshot, 비공백. 생성 후 불변 |
| name, slug, description | 문, 문, 문 | 제목·주소 꼬리·설명 원문. 11절 길이와 문법. 이름·slug 중복 허용 |
| meetingType, location, confirmationEmail | EventMeeting, 문, 참 | VIDEO/PHONE/IN_PERSON과 조건부 장소·전화, 메일 설정만 저장 |
| duration, durationUnit, durationMinutes | 문, EventDurationUnit, 양수 | 입력 원문, MINUTES/HOURS, 서버가 같은 원문에서 검산한 1..1440분 |
| connectionId, calendarId, catalogRevision | ID, ID, R | 저장자가 명시한 C와 대상 I, 저장 당시 C의 완전 목록 판. 최신 판을 가리키는 FK가 아니다 |
| includeAll, includedCount, timeZone | 참, R, 문 | all이면 개별 수 0, 개별이면 제출한 ID 개수 1 이상. 기준 IANA zone은 사용자 표시 시간대로 대체 금지 |
| weekly, advanced, branding | J, J, J | 요일과 구간, 고급 설정, 로고를 제외한 테마 원문. 11절 규격 |
| hasLogo | 참 | 서버가 최종 EVENT.LOGO 활성 참조에서 정한 유무. 파일 ID·URL·바이트 중복 저장 없음 |

- 비부분 UNIQUE(id,W), UNIQUE(id,connectionId,W), UNIQUE(W,ordinal). (connectionId,W)→C(id,W), (calendarId,connectionId,W)→I(id,connectionId,W). [제안](PROPOSAL.md)의 (eventTypeId,W)는 Y(id,W)만 참조한다. B와 달리 C 변경에 따라 FK가 움직이지 않는다. INDEX(connectionId,W,id)와 INDEX(calendarId,connectionId,W)는 관찰 변경 영향·FK 확인, W 순번 키는 카드와 proposal 순회용이다. 생성 시각 역행·동률에도 기존 순번 유지. createdAt≤changedAt, OLD.changedAt≤NEW.changedAt, OLD.revision+1=NEW.revision은 더 넓은 정수에서 비교. ID·W·최초 주체·순번·생성 시각·회사명 불변. 동일 값 저장도 판본 증가, 08은 Y UPDATE 없음.
- 05 T2만 W별 EVENT-ORDER 배타 잠금 후 새 문장으로 max(ordinal)+1(최초 1). rollback이면 할당도 소멸한다. sequence의 호출 순서·createdAt/UUID 정렬보다 rows.push의 확정 순서에 가깝다. W 자체를 배타로 잡지 않는다. 삭제 금지, 1부터 빈틈 없는 이행 검산과 백업 대조 실패 시 발급 중단. 순번·revision 최대에서 필요한 증가만 409, 대체·재사용 없이 확장 이행한다.

- 운영 중 순번 연속성과 복원 시 맨 끝 Y의 누락을 구분한다. 양수 UNIQUE에서 count=max(ordinal)로 중간 공백을 확인할 수 있으나 끝 유실은 검출하지 못한다. 정상 경로의 Y 삭제·재번호는 금지한다. 이행/복원·손상 의심 시 W별로 검증한 초기 집합과 이후 실제 생성 적용 기록(파기 후에도 남은 CREATE·appliedAt), 필수 이력과 복구 지점 이후 증분을 대조한다. 같은 복원본의 MAX 하나로 순번을 재개하지 않는다. 근거가 없으면 발급·조회 전환을 차단한다.

### EventTypeCalendar · 개별 가용 확인 달력 B

| 열 | 타입 | 출처·검사와 의미 |
| --- | --- | --- |
| eventTypeId, connectionId, workspaceId | ID, ID, ID | 같은 유형·연결·공간. (eventTypeId,connectionId,W)→Y(id,connectionId,W) |
| calendarId, position | ID, R | (calendarId,connectionId,W)→I(id,connectionId,W), 입력 배열의 0 기반 위치 |

PK(eventTypeId,calendarId), 비부분 UNIQUE(eventTypeId,position), INDEX(calendarId,connectionId,W,eventTypeId)로 참조 역조회. all이면 0행, 아니면 1개 이상이며 min=0, max=count−1. 개별 대상 I 자체 포함은 필수가 아니다. 최초 Y 후 B, 변경 시 Y를 먼저 잠그고 구 B 제거 → Y 조건부 변경 → B 삽입이라 즉시 FK가 순환하지 않는다. 같은 집합·순서·C면 유지한다. B 단독 변경 금지. Y.includedCount는 서버가 유효 입력에서 산출한다. 지연 검사와 상세·가용성 읽기에서 동일 Y의 B 총수와 일치하고 개별이면 position이 연속이어야 한다. 끝 항목 하나가 유실되어도 목록을 줄여 쓰지 않는다. 불일치 시 확정은 rollback, 읽기는 503이다. 수가 같은 잘못된 교체는 개수만으로 검출할 수 없어 쓰기 때 정렬된 position별 ID를 입력과 비교하고 이행·복원 때 확정본과 대조한다. I가 BLOCKED여도 과거 FK 유지, 이행·재확인으로 I 소속을 바꾸지 않는다.

### EventTypeCommand · 유형 변경 의도와 최초 결과 D

| 열 | 타입 | 출처·검사와 의미 |
| --- | --- | --- |
| workspaceId, membershipId, actorId | ID, ID, ID | 요청 W·원 소속·실행 사람 |
| intentHash, draftId, generation | H, ID, 양수 | 제출 키 비교값, 같은 편집기에서 한 확정만 허용하는 문맥 UUID, 제출 세대 |
| operation, state | EventOperation, EventCommandState | CREATE/UPDATE, BOUND/APPLIED/CLOSED/RETIRED |
| targetId, expectedRevision | ID?, 양수? | UPDATE에서만 필수 원 유형과 기대 판. CREATE는 양쪽 NULL |
| bindingVersion, keyVersion, bindingHash, executionHash | 양수?, 양수?, H?, H? | 입력·결과 규격 1, HMAC 키 묶음 판, 최초 입력과 실행 자격 비교값 |
| boundAt, executeUntil, replayUntil | 시, 시, 시 | 최초 결합과 실행·원 결과 확인의 배타 마감. 최초 서버 결정 후 고정 |
| appliedAt, closedAt, retiredAt | 시?, 시?, 시? | 성공·실행 종료·결과 파기 순간 |
| resultId, resultRevision | ID?, 양수? | 최초 적용된 Y와 당시 판본. status는 CREATE 201, UPDATE 200에서 도출 |

- PK(W,membershipId,intentHash). 비부분 UNIQUE(W,membershipId,draftId,generation)로 최대 세대 확인, **각각** WHERE state=BOUND 및 WHERE appliedAt IS NOT NULL인 부분 UNIQUE(W,membershipId,draftId)로 실행 후보 하나·전체 성공 하나. UNIQUE(resultId,resultRevision) WHERE resultId IS NOT NULL. FK(targetId,W), (resultId,W) 각각 → Y(id,W). MATCH SIMPLE의 null 생략은 표의 명시 분기에만 허용한다. INDEX(targetId,W)와 BOUND executeUntil, APPLIED/CLOSED replayUntil 부분 인덱스는 영향·기한 처리용이다. 큰 본문 GIN·비밀 지문 검색·중복 정렬 인덱스는 쓰기 비용 때문에 두지 않는다.
- 같은 문맥의 W/M/A·operation·target 고정, expectation은 새 세대에서 재확인한 판으로 바꿀 수 있다. generation은 FE가 유효 제출을 고칠 때만 증가, 순번이 건너뛸 수 있다. 최초 관찰이 2여도 1을 거절한다. 같은 세대의 다른 키는 STATE_CONFLICT다. 성공 뒤 같은 문맥에 추가 INSERT 불가. 실행 중인 행은 항상 최대 세대이며 성공과 공존 불가. 최대 양수에서는 재순환 금지. **기한 전에 닫은 결과도** 원래 replayUntil까지만 제공한다.

| 전이 | 반드시 존재하는 값 | 금지·불변 조건 |
| --- | --- | --- |
| 최초 → BOUND | 공통 필수 열, 규격·키판·두 지문, operation별 대상 묶음 | 세 전이 시각·두 결과 모두 NULL. boundAt < executeUntil < replayUntil |
| BOUND → APPLIED | executionHash 외 기존 결합 + appliedAt과 결과 두 열, boundAt≤appliedAt<executeUntil | closedAt·retiredAt NULL. CREATE 결과 판 1, UPDATE 결과 ID=targetId·판=expectedRevision+1 |
| BOUND → CLOSED | executionHash 외 기존 결합 + closedAt≥boundAt. 교체·확정 불가·실행 만료 | appliedAt·retiredAt·결과 NULL. transient rollback과 commit 응답 유실을 종료로 단정하지 않는다 |
| APPLIED 또는 CLOSED → RETIRED | 기존 둘 중 정확히 한 전이 시각 및 retiredAt≥replayUntil, 두 선행 시각 중 존재하는 것 이상 | 규격·키판·지문·결과 두 열 NULL로 정리. PK·문맥·세대·operation·요청 대상 묶음·선후·성공 표지는 재실행 금지용으로 남긴다 |

executionHash는 BOUND에서만 필수이고 벗어날 때 NULL로 지운다. 결합 판·키판·bindingHash는 RETIRED 이전에만 필수다. 모든 CHECK는 필수의 IS NOT NULL과 금지의 IS NULL, 분기식 IS TRUE를 결합한다. SQL UNKNOWN 또는 JSON null 통과를 금지한다. UPDATE trigger는 표의 OLD→NEW 때만 열 집합을 허용하고 기한·출처 변경, DELETE·재개방을 막는다. 실행 기한이 지난 BOUND는 먼저 CLOSED로 바꾸고 이후 파기한다. 마감 시각 자체가 적용을 제한하며 정리 지연은 연장이 아니다. 최소 표지의 물리 삭제·익명화는 Q-005의 복원 후 재실행 차단 대책과 함께 결정한다.

<a id="event-values"></a>
## 11. 초안과 DB가 공유하는 값 규격 1

[기본·구간](../../../../FE/user-web/src/features/scheduling/model/event-draft.ts) · [고급·브랜드](../../../../FE/user-web/src/features/scheduling/model/event-settings.ts) · [편집기](../../../../FE/user-web/src/features/scheduling/hooks/use-event-editor.ts). 원시 전송 검사 → 필수 키·타입·문자 → 아래 순수 규칙 → 권한 안의 실제 귀속·판본·파일 → 같은 규격 저장. 읽을 때도 규격과 파생값을 확인한다.

| 입력과 최초값 | FE 확인과 서버·저장 기준 |
| --- | --- |
| name "", slug "" | 이름은 ECMAScript trim 비공백, **원문** 1~160 UTF-16 단위. 이름 변경이 slug를 만들거나 바꾸지 않는다. 사용자가 직접 쓴 slug 전체가 ASCII `[a-z0-9]+(?:-[a-z0-9]+)*`, 1~100. 대문자·비ASCII·앞뒤/연속 하이픈·공백·구분자·% 인코딩을 본문에서 수정해 받지 않는다 |
| meetingType video, location "", description "", confirmationEmail true | video·phone·in-person만 enum으로 일대일 변환. 같은 방식 재선택은 유지, 다른 방식은 chooseMeeting이 위치를 지운다. 전화·대면은 trim 비공백, 원문 ≤500. 전화번호 정규식 추가 없음. 영상은 화면에 위치 입력이 없어 빈 문자열만 받는다. 목 직접 호출의 숨은 값은 공개 유출 방지를 위해 이행 확인 전 격리. 설명 최대 4000, 빈 값·공백 허용. disabled Google Meet와 체크값으로 회의·발송 없음 |
| duration "30", durationUnit minutes | minutes/hours, 1..1440 정수 분. 원문과 단위로만 편집 복원, 카드·공개·계산은 검산한 분 사용 |
| timezone Asia/Kuala_Lumpur | Asia/Kuala_Lumpur, Asia/Seoul, UTC, America/New_York, Europe/London 정확히 다섯 값. wire timezone↔Y.timeZone, 방문자의 timeZone과 분리 |
| weekly | 저장 배열은 정확히 7개의 {day:정수 0..6,enabled:참,ranges:구간[],excluded:구간[]}. 일요일 0부터 토요일 6까지 각 한 번, 신규는 월~금만 활성. **꺼진 주말도** 처음에 09:00~17:00 한 행, 제외 없음. 배열 순서는 보존하고 계산은 day로 찾는다. 구간 저장형은 {start:문,end:문} |
| advanced | {horizonDays:문,lead:문,leadUnit:단위,before:버퍼,after:버퍼,question:참,reminders:알림[]}. horizonDays "30"은 ASCII 숫자 한 개 이상으로 0..365 현지 일. lead "8" hours는 0..525600분. question false는 고정 질문 사용 스위치이며 질문 원문·답변 수신 없음 |
| 버퍼와 알림 | 버퍼 {enabled:참,value:문,unit:단위} 각각 false,"15",minutes, 켜면 0..1440분. 꺼도 빈 값·미완성 원문과 단위 유지, 계산만 0. 알림 {value:문,unit:단위} 0..5행, 최초 **한 행** "1" hours. 추가도 같은 값, 중복 시각 허용, 각 0..525600분. lead·버퍼·알림 단위는 minutes/hours/days. 재활성 시 다시 검사 |
| branding | {theme:문,custom:{background:문,accent:문},bonsai:참}. 최초 Standard와 그 색, false. 사용자 색 편집 중에는 지역 초안, 취소는 원복, 적용 후 테마를 바꿔도 custom을 유지. Custom Theme에서만 각 값이 ASCII #와 6자리 hex 전체 일치, 대소문자 보존·공백 금지. 비활성 원문은 문자열로만 보존하고 CSS에 적용하지 않는다. 목의 in 검사 대신 정확한 일곱 이름만 허용. bonsai는 기존 스위치 저장값으로, true이면 07의 showOneHand를 통해 OneHand 헤더를 표시한다 |
| logo·포함 목록 | wire의 별도 assetId/null과 includedCalendars가 참조를 결정한다. DB JSON에는 File·URL·자격·선택지·I 사본이 없다 |

테마별 배경/강조는 Standard #e6ebec/#d8dfe0, Classic #084c3b/#5c7b61, Sunrise #ffa52f/#ffd235, Sky #c2e6e3/#9dcfd0, Coffee #242b27/#9b735d, Olive #737b72/#90968c, Custom Theme는 저장한 두 색이다. 서버의 공개 투영은 적용 색만 반환한다. eventTextColor의 대비 처리와 키보드 초점 대비를 따로 확인한다.

- **대비 반례**. eventTextColor는 상대 휘도 0.179를 넘으면 #0b1713을 고른다. 이 글자의 휘도는 약 0.0073이라 Olive 배경 #737b72(0.1903)는 약 4.19대1, Coffee 강조 #9b735d(0.2002)는 약 4.37대1이다. [일반 본문 대비 기준](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) 4.5에 미달한다. live는 각 실제 바탕과 현재 글자의 비를 반올림 전에 확인하고 부족할 때 검정/흰색 중 높은 쪽을 쓴다. 저장 색이나 테마를 바꾸지 않는다. 선택·포커스·비활성·겹친 배경의 최종 CSS는 Q-026에서 확인한다.
- **수치 검산**. 001.50 hours는 90분, .5와 1.은 문법 오류다. Number 곱도 0.1 hours→6, 0.55 hours→33이지만 0.575 days→827.9999999999999여서 목의 정수 검사를 실패한다. 정확한 575×1440÷1000=828로 양쪽을 통일한다. 1.00000000000000001 minutes는 Number에서 1로 접혀도 거절한다. 이 두 차이는 정수 분 규칙의 구현 오차다. 원문 손실을 막고 0.1 minutes의 0.1분·활성 버퍼 1.5 days의 2160분을 반올림/절단으로 통과시키지 않는다. 꺼진 입력의 원문은 재활성 전 계산에 넣지 않는다.

- 일반 텍스트는 유효 UTF-8과 Unicode scalar만, 조합형·한/일·이모지·내부 공백·외곽 공백을 정규화·절단하지 않는다. 보조 평면은 두 단위, 결합 문자는 각각 센다. NUL·고립 surrogate·잘못된 인코딩은 거절한다. 단일행의 CR/LF는 브라우저 입력에서 남지 않아 HTTP에서 거절, 설명 textarea는 CRLF와 CR을 LF로 맞춘 뒤 길이·지문·저장에 같은 문자열을 쓴다. 탭은 본문에 보존하되 필수성은 trim으로 확인한다. 그 밖의 C0·DEL 제어문자는 저장 전 오류로 알리고 몰래 제거하지 않는다. SQL btrim·length와 JS trim·length의 차이 때문에 공백 집합과 UTF-16 길이 함수를 이행 규격에 고정한다.
- **십진수**. 활성 값은 ASCII `[0-9]+(?:\.[0-9]+)?` 전체 일치. 0·00·001.50 허용 여부는 이어지는 값 검사에 따른다. +1, −1, -0, .5, 1., 공백, 지수·쉼표·Infinity·NaN은 오류. 단위만 바꿔도 원문은 그대로이며 1 hours→1 minutes는 60→1분이다. 목의 Number×계수 후 isInteger는 0.07시간처럼 4.2분을 거절하나 0.55시간=33분 등 정확한 환산은 십진 기준으로 판정한다. 0.575일은 828분이며 이진 부동소수점 곱이 정수 바로 아래로 내려가는 경우에도 허용한다. 0.1시간=6분, 0.1분 불가, 1.5일=2160분은 lead·알림만 가능, 24시간·365일은 해당 상한 포함. MAX_SAFE_INTEGER와 더 큰 값은 변환 전 범위 밖. 1.00000000000000001분의 Number 반올림 성공은 그대로 채택하지 않는다.
- 부호 없는 자리열 n, 소수 자릿수 s, 계수 f=1/60/1440 중 하나에 대해 n×f가 10^s로 나누어떨어지고 몫이 범위 안이어야 한다. 선행·소수 말단 0은 계산 복사본에서만 제거. 기약 소수 자릿수가 2와 5의 계수로 가능한 한계(각 f의 2·5 인수 개수 중 큰 값)를 넘으면 비정수다. 유효 정수부 길이와 계수를 먼저 검사해 거대한 지수·부동소수점·무제한 Decimal 생성을 피한다. 원문 저장은 Decimal 단독의 01.00 손실과 분 단독의 단위 손실을 막는다. 지문도 원문 기준이라 01과 1은 다르다.
- **구간**. 활성일 ranges 최소 1, excluded 0 이상. HH:mm은 00:00..23:59, end만 24:00=1440 허용. 초·24:01·역전·동일·자정 통과 불가. 두 배열을 각각 분으로 복사 정렬해 이전 end>다음 start이면 부분·포함·동일 모두 거절한다. 인접은 허용하고 계산에서만 연속 합친다. [start,end)에서 제외와 양의 길이로 겹치는 분을 뺀다. 가용 밖·전체·여러 구간에 걸친 제외도 저장 가능, 빈 결과는 정상이다. 전 요일 꺼짐도 가능하다. 비활성은 빈 배열·빈 시각·겹친 수정 중 문자열도 보존, 구조와 문자만 검사하고 다시 켤 때 값 검증. 마지막 range 제거 후 활성 저장은 차단한다.
- AvailabilityRanges의 명시 추가는 빈 두 칸, 제거는 해당 키 한 행이다. EventAvailability의 17칸 창은 시작 540분, 이동 0..930분에서 30분 칸을 표시한다. 양쪽 배열이 유효할 때만 셀을 토글한다. 이미 전부 가능하면 그 칸을 제외에 합치고, 아니면 겹치는 제외를 잘라 양쪽을 보존하며 가용에 합치고 켠다. 이 **편집**이 만든 병합·분할과 계산용 임시 정렬을 구분한다. 화면을 닫거나 비활성화하는 것만으로 영속 삭제하지 않는다.
- DB는 scalar CHECK와 규격별 순수 함수로 jsonb_typeof, 정확한 키 집합·null 부재·배열 길이·각 원소의 타입·정수·일곱 고유 day·단위·active 분기·색·겹침·durationMinutes 일치를 검사한다. 비객체에 키 순회·문자열에 숫자 cast를 먼저 적용하지 않는다. 타입 확인 뒤 분기하고 오류는 거절한다. 원시 중복 키와 숫자 표기는 jsonb 변환 전 검사만 가능하다. 외부 표를 참조하는 함수·시계·현재 tzdb를 CHECK에 넣지 않는다.

### 전체 PUT의 행 대응과 누락 방지

1. 범위·제외·리마인더의 목 id는 UI 조작 키다. 독립 CRUD·제안 FK·과거 응답 해석이 없어 영속 ID와 별도 이력은 생략한다. **04 detail의 완전한 특정 판**에서만 유효한 source를 서버가 `{Y.id}/{revision}/{경로}/{0기반순번}`으로 재구성한다. 경로는 d0r..d6r, d0x..d6x 또는 m(알림). ASCII 정규 십진이다. 이 값은 권한 증명이 아니다. 신규는 FE UUID v4 clientKey만, 기존은 source만 받는다. 양쪽 모두 저장 JSON에서 제거한다.
2. 06은 잠금 뒤 전 판의 모든 source를 재생성한다. 같은 경로에 한 번 유지한 source와 removed에 한 번 열거한 source가 교집합 없이 그 집합을 정확히 덮어야 한다. 타 Y·판·요일·종류, 중복 clientKey(본문 전체), 빈 키, 누락·몰래 이동은 거절한다. 삭제 후 다시 추가·병합·분할은 사라진 키를 제거하고 생성 부분은 새 키, 남은 동일 행은 원 source다. 같은 경로에서만 재정렬 가능. 05에는 기존/제거 키가 없다. 06에 신규만 보내고 제거 목록을 생략할 수 없다.
3. 전체 detail에서 지원하는 규격의 원본과 독립 편집본을 만들고 실제 제거 동작에서만 removed를 누적한다. 페이지 일부·목록·공개 투영·외부 목록 재조회로 편집을 초기화하거나 차집합 전체를 자동 삭제하지 않는다. 숨김 설정도 필수, 끄기 전에 편집한 값이 있어도 보존한다. 구형 필드 누락·모르는 판은 저장 불가. 사용자가 실제로 지운 동작과 완전하지만 잘못 만든 payload를 서버만으로 구별할 수 없어 adapter의 숨김·편집 이력을 후속 시험한다. 성공 후 편집기가 종료되어 영속 키 대응표가 필요 없다. 다음 편집은 최신 detail로 키를 다시 만들며 유실된 저장 응답을 다른 판의 순번에 맞춰 복원하지 않는다.

4. **편집 예**. 일요일 제외 x0=09~11에서 09:30~10을 다시 열면 왼쪽 09~09:30만 x0 유지, 오른쪽 10~11은 신규 키다. 09~09:30을 열어 오른쪽만 남으면 목의 새 ID처럼 오른쪽에 신규 키를 주고 x0는 removed에 둔다. 09~09:30 r0와 10~11 r1 사이를 채우면 시작 순 안정 정렬의 첫 행 r0만 남겨 09~11로 바꾸고 r1 제거다. 신규 구간이 앞서 병합되면 신규만 남을 수도 있다. 사라진 신규 키는 removed에 넣지 않는다. 순서만 바꾸면 source는 유지하고 새 배열 순서로 저장한다. detail 재조회 전에는 다음 판 source를 만들어 쓰지 않는다.
5. **참조 삭제**. B의 이전 순서 [I2,I1]에서 [I1,I3]이면 제거 [I2], all 또는 다른 C면 [I2,I1] 전부다. 같은 집합의 재배열은 제거 []다. 이전 ACTIVE의 유지/교체/제거에는 06의 removedLogoRefId와 assetId 조합을 잠근 W/Y의 한 참조에 대조한다. 새 ID는 원 편집에 허용된 stage만 받는다. 같은 개수로 바꿔도 제거·유지와 최종 순서를 각각 확인한다. Y의 판·제거 증표·B·활성 로고가 모두 맞기 전에 하나도 바꾸지 않는다. 두 제거 필드는 명령 결합에만 남고 별도 참조 이력으로 저장하지 않는다.

<a id="event-transaction"></a>
## 12. 변경의 순서·재시도·원 결과

### 입력을 바꿀 때의 경쟁

- 편집기마다 UUID v4 draftId를 한 번 생성, 처음 유효한 제출은 generation=1과 임의 UUID v4 Idempotency-Key를 가진다. 같은 입력 Retry는 세 값·대상·판본·로고·행 키·배열 순서를 고정한다. 실패 후 Edit inputs는 원 시도를 보관하고 같은 draftId에서 세대와 명령 키를 새로 준비한다. 새 유효 입력이 **서버 T1에 결합될 때** 이전 실행을 막는다. 사용자가 편집 버튼을 누른 순간이나 abort로 실행이 취소되는 보장은 없다.
- 단일 T도 성공 중복은 막지만 미확정 중 수정 전후 입력을 묶지 못한다. 수정의 기대 판만으로도 옛 요청이 먼저 확정될 수 있다. 두 명령에 D의 T1/T2를 공용으로 쓰며 교체 체인·외부 lease를 추가하지 않는다. 독립 초안/탭은 이름·slug가 같아도 합치지 않는다. 동일 키를 다른 초안·operation·유형에 사용하면 409다.
- 4절의 규격 1과 같은 바이트 규칙. intentHash는 ASCII EVENT-INTENT, 0바이트 한 개, 원 UUID 네트워크순 16바이트의 SHA-256. HMAC-SHA-256의 용도 분리 키로 bindingHash는 [EVENT-BIND,1,W,M,A,intentHash,operation,targetId 또는 null,X-Asset-Draft 또는 null,정규 DTO], executionHash는 [EVENT-EXEC,1,W,M,A,intentHash,userId,M.revision,sessionId,loginVersion]을 계산한다. DTO 객체는 **키 ASCII 오름차순의 [키,값] 배열로 재귀 변환**, 배열은 원 순서, 정수·bool·null은 JSON 값, 문자열은 UTF-8 JSON.stringify 규칙. 빈칸·정밀도·clientKey·removed·removedCalendarIds·removedLogoRefId·assetId와 05의 expectedWorkspaceName도 해당 DTO에 포함, 서버의 현재 이름·시각·요청 ID 제외. 다이제스트 일정 시간 비교. 원 입력·키·파일은 D에 넣지 않는다. 구 규격과 검증 키를 기한까지 격리 보존하며 회전 후에도 기존 입력으로 재검증한다.
- **T1**. 공통 전송·원시 구조와 경로·키 형식, 현재 O와 원 M/A·W를 검사한다. 이 단계에서 최신 규격으로 DTO를 변환하거나 현재 부모를 필수로 읽지 않는다. 기존 키는 현재 M/A의 결과 기한과 RETIRED 여부를 먼저 확인하고 기한 안에서 원 규격으로 입력 비교 후 APPLIED이면 현재 O에게 최초 ID·판만 재생한다. 현재 달력·로고·옛 expectedRevision 검사는 새 실행에만 적용한다. CLOSED 또는 만료는 재실행 불가. BOUND는 같은 실행 세대·입력·실행 기한만 T2로 간다. 첫 키면 현행 규격으로 유효 구조·문자·값 확인 후 같은 문맥의 성공(파기 후 표지 포함), 기존 대상 불일치, 같거나 낮은 세대를 먼저 거절한다. 유효한 대상·새 기대 판·공개 이름 비교(05)·source 분할·참조 제거(06)·달력·파일을 검사하고 이전 BOUND 종료와 새 BOUND 삽입을 함께 확정한다. 교체는 같은 로그인·소속 판의 미마감 BOUND만 가능하다. 실행 자격이 달라졌다면 원 요청을 진행하거나 그 권한으로 종료시키지 않고 원 세대의 무효·마감을 서버가 확정한 뒤 새 입력을 받는다. 새 요청의 검증 실패·T1 rollback은 이전 요청을 닫지 않는다. 아직 적용 가능함을 알려 기존 결과부터 조회한다.
- **T2**. 같은 키와 문맥을 다시 잠그고 현재 최대 BOUND·원 실행자·기한·입력과 모든 확정 조건을 재확인한다. CREATE는 W 이름·순번·Y v1, UPDATE는 `WHERE id=? AND workspaceId=? AND revision=?`로 정확히 한 행과 v+1을 얻는다. B·로고·최종 hasLogo·D APPLIED·필수 이력을 같이 commit한다. UPDATE에서 Y와 리비전 필드는 한 번만 쓴다. 유효하지 않은 세대/기한은 무효화하고, 영구 충돌은 업무 변경 없이 확인된 BOUND만 CLOSED로 끝낸다. 부분 실패 시 전체 T2 rollback, T1 결합만 남는다. commit 불명은 실패로 닫지 않는다. 적용 뒤 더 큰 판이 있어도 동일 키는 최초 판을 돌려준다. D.appliedAt은 생성이면 Y.createdAt, 생성·수정 모두 Y.changedAt과 같은 DB 표본이다.
- 새 세대가 먼저 결합하면 지연된 T1은 최대 세대, 옛 T2는 CLOSED에서 막힌다. 원 T2 먼저면 새 세대는 409 DRAFT_APPLIED, 원 키로 결과를 읽고 아직 저장하지 않은 내용을 분리해 현재 detail과 대조한다. 같은 세대 다른 키는 409, 서로 다른 독립 초안은 별도 생성, 독립 06은 같은 판 중 하나만 성공한다. unobserved는 조회 시점의 부재다. 원 키·초안 유실 시 목록으로 돌아가 현재 결과를 확인하고 자동 새 생성 금지. 별개 문서에서 같은 이름으로 다시 시작한 독립 요청까지 중복 방지하지 않는다.
- **기한**. 최초 결합부터 고정된 두 마감(Q-005·026의 정책값), 실행 시점에는 01의 usableUntil(C.validUntil)·임시 파일 expiresAt도 별개로 검사한다. 대기 후 DB 현재 시각이 각 경계 이상이면 그 경계가 보호하는 동작만 중단한다. 임시 기한은 STAGED의 최초 연결에만 적용하며 이미 LINKED인 로고 유지·원 결과 확인에 적용하지 않는다. 시계 역행·키 유실·복원 정합성 불명은 503 RESULT_UNKNOWN, 마감·종료·회수 상태를 되돌리지 않는다. result는 최신 소속 헤더의 동일 M/A·현재 O에게만 허용한다. refresh로 유지한 원 세션과 달리 재로그인/역할 판 변경은 과거 BOUND 재개 불가, 재가입은 다른 M이다. 민감한 원 실행 정보 없이 결과의 확인과 처리 재개를 구분한다.

**D의 결정 순서와 한계**

| 같은 W/M 문맥에서 관찰한 순서 | 변경 가능 범위와 복구 |
| --- | --- |
| 05 원 키 k1 미도착 또는 T1 rollback → 보정 k2/g2 T1 먼저 commit | 최대 세대 2. 늦은 g1은 409 STATE_CONFLICT, 세대 건너뜀도 같은 비교다. 최대 세대는 성공뿐 아니라 CLOSED·RETIRED를 포함해 구한다. 과거 요청이 새 키만 써도 동일하다 |
| g1 BOUND → 새 g2가 무효·T1 실패 → g1 T2 | g1이 여전히 적용될 수 있다. g2를 실패로 알리고 두 입력을 분리해 k1부터 확인한다. g2가 유효하면 원 **k1 행의 intentHash·keyVersion**과 현재 실행 문맥으로 g1.executionHash를 검사하고 g1 종료와 g2 결합을 같은 T에서 처리한다. g3가 먼저 결합하면 g2도 낮은 세대다 |
| 06 g1 예상 7 → g2 예상 7 | g2 T1이 이기면 g1 실행 불가. g1 T2가 이기면 Y=8, g2는 DRAFT_APPLIED. 다른 draft의 예상 7은 REVISION_CONFLICT다. 새 로그인에서 같은 소속이어도 원 실행이 불가능하면 기존 결합을 새 자격으로 갈아 끼우지 않는다 |
| 같은 키 재전송·기한 경계 | 재생은 키에서 찾은 D의 규격으로 요청 전체를 재구성한다. 같은 키로 대상·세대·기대 판·한 글자·제거 순서라도 바꾸면 409 IDEMPOTENCY_MISMATCH. 정확히 executeUntil부터는 BOUND도 실행 불가, APPLIED는 replayUntil 미만까지 확인 가능하다. 동일 문맥의 성공 표지는 결과 폐기 뒤에도 **새 키**를 막는다 |
| 원 키/입력·파일·문맥 유실 | 원 키만 있으면 04 result로 확인만 가능하다. 입력 없이 재개하지 않는다. 키를 잃어도 draftId와 최대 발급 세대·원 실행 문맥이 확실하면 사용자가 확인한 더 높은 세대로만 보정할 수 있다. 이미 적용됐으면 새 적용은 거절하고 현재 목록에서 확인한다. 원 ID가 없고 이름도 중복이면 어느 건인지는 보증할 수 없다. 문맥·세대마저 없으면 자동 제출 금지다 |
| D 마감 처리 | 인증된 내부 마감 처리자가 기한 인덱스에서 후보만 찾고 건별 동일 선두 키와 D 잠금 뒤 조건부 전이한다. 만료 또는 로그인·소속 판의 불가역 무효를 입증할 때만 CLOSED, 조회 만료 뒤 RETIRED. 단순 장애는 대기로 두며 BOUND를 스스로 실행하지 않는다. 기한이 지났다면 다음 명령 T1도 마감 조건을 다시 확인해 먼저 종료할 수 있다 |

draftId·generation은 기기나 사용자를 인증하지 않는다. 전혀 도착하지 않은 키와 입력의 최초 결합을 서버가 증명할 수 없고, 유실된 문맥을 복구하거나 별도 탭의 독립 생성을 합치지 않는다. 같은 draft의 중복 적용을 막는 05도 단일 성공 행으로는 **적용 전** 다른 키의 보정이 먼저 수락된 사실을 지킬 수 없다. 06의 판 비교는 첫 확정 뒤의 갱신만 막는다. 둘 다 보정과 원 키 재생을 위해 T1을 유지한다. 사전 발급 API·별도 replaceIntent는 이 범위에서 원문 유실을 해결하지 못한다. 최대 generation에 이르면 이전 실행이 종결되었다는 서버 근거 없이 새 문맥을 자동 발급하지 않는다. 다른 문맥을 사용자가 명시적으로 여는 경우에도 미확정 건을 별도로 표시한다.

### 잠금 계획과 최종 제약

1. Scheduling application이 소유하는 **각각의 짧은 READ COMMITTED**에 같은 TransactionContext를 전달한다. 먼저 신뢰 가능한 식별자를 검증하고 현재 Y의 C/I, 변경 후 후보, 승인 출처·원 사용자, 기존 B·로고, 현재 D의 문맥을 비잠금으로 조사한다. 신규 키와 교체되는 이전 키, [EVENT-KEY,W,M,intentHash], [EVENT-DRAFT,W,M,draftId], 05 T2의 [EVENT-ORDER,W]를 5절처럼 UTF-8 정규 배열의 SHA-256 앞 8바이트 signed big-endian으로 계산한다. 실제 bigint를 강한 모드로 중복 제거·오름차순 정렬하여 pg_advisory_xact_lock, 결과 조회는 공유형. 04에서 키만 있고 행이 없으면 키 보호 후 다시 읽고 문맥이 나타나면 재계획한다. 최초 행 부재는 이 잠금과 UNIQUE가 보호한다.
2. 각 종류 내 UUID 오름차순으로 **현재와 의존 승인자의 User·자격 → W → M·A → 필요한 프로젝트·참여·제안 측 선행 부모 → T → C → I → 필요한 E → Y → B → AssetObject → AssetLink → 기기·세션 → 명령 → 필수 이력**. D끼리는 PK 바이트순. 제안 전체 순서 안에서 Scheduling이 필요한 구간만 끼워 넣는다. 05의 이름은 W 공유 보호, WorkspaceCompany 잠금 없음. P는 요청자의 계정·M·세션을 얻지 않고 위임이 의존하는 주체만 내부에서 확인한다. 적용 결과만 읽을 때는 C·I·파일과 원 승인자를 요구하지 않는다.
3. 검증은 FOR SHARE, 변경은 처음부터 FOR UPDATE, 새 행은 부모·의도 선점 후 삽입. 06 T2는 Y와 수정할 B·참조·참조 쓰기 대상 Object를 배타로 시작하며 T1은 업무 행을 검증만 한다. 부분 목록을 전체로 간주하지 않는다. 각 대기 후 **새 SQL**로 권한·승인 출처·참조 집합·판본·명령을 다시 읽는다. 계획이 다르면 역순 보강·승격 없이 rollback하고 처음부터 한 번 재계획한다. RR 고정 snapshot은 기다린 뒤 변경을 놓치거나 직렬화 실패할 수 있어 최종 인가에 쓰지 않는다. 같은 명령의 확실한 rollback(40P01/40001 포함)에만 내부 재시도 총 1회, lock_timeout < transaction timeout < HTTP 잔여 시간, 수치는 Q-026. 경합 지속 409, 자원 한계 503, commit 불명은 result로만 확인한다.
4. 지연 constraint trigger는 **Y/B 양쪽**, D 및 5-5의 해당 참조 변경 경로에서 OLD·NEW가 가리키는 부모를 대상으로 최종 B 집합, 로고 유무와 귀속, 최초/수정 D와 판본을 검산한다. Y INSERT/판 증가마다 같은 W·Y·판·M/A·시각에 새 APPLIED 하나, D 적용마다 같은 T에 해당 생성 또는 직전 판에서의 갱신 하나를 요구한다. UPDATE에서 대상 판+1이고 이전 성공 판과 충돌하지 않는다. Y는 단일 T에 한 번만 적용, B·활성 로고 변경에는 같은 Y 생성/증가가 필요하다. 구현은 쓰기 port에 묶인 T 전용 변경 집합(OLD/NEW, PK·판·행 수, 동일 tx)을 수집해 양방향으로 검사하며 기존 APPLIED 파기·참조만의 보존 종료는 새 변경으로 세지 않는다. 일반 role의 직접 DML은 막는다. 즉시 FK 부모와 최종 검사 대상은 순서 안에서 이미 보호하고 지연 검사에서 다른 모듈 행을 새로 잠그지 않는다. 제약을 commit 전에 강제 평가하고 실제 시계·접근·임시 마감과 변경 행 수를 최종 확인한다. 하나라도 실패하면 전체 rollback한다.
5. 필수 생성/저장 이력은 대상·W·행위 M/A·작업·이전/새 판·시간·안전한 상관 ID만, 필수 보안 이력과 함께 확정한다. P 조회·브라우저 취소/복사·명령 재생으로 업무 이력 추가 없음. 진단 로그는 commit 증명이 아니다. 외부 저장소 읽기·쓰기와 공급자 호출을 업무 T에 넣지 않는다.

**잠금과 PostgreSQL 구현 경계**

- EVENT-KEY는 소문자 hex 지문, EVENT-DRAFT는 소문자 UUID를 사용한다. 04 result는 대상 키에서 고정한 원 D만 읽고 없으면 해당 키의 부재를 재검사한다. 문맥 경합에 필요한 D·이전 키가 더 발견되면 최초 계획부터 다시 시작한다. 05/06은 ASSET-01의 별도 수신 명령이 끝난 뒤 assetId로만 결합한다. 수신 의도 키나 CAL-K/START/ORDER/EVENT/GRANT를 다시 잡지 않는다. 달력 재확인·08과는 C/I 공유·배타, 파일 정리와는 Object에서 만난다. Y의 B를 바꾸기 전 C/I·Y를 선점하며 기존 B는 Y,position 순이다. 같은 W의 별개 생성만 순번 할당 때문에 짧게 직렬화한다.
- 같은 transaction임을 **현재 행의 시각 일치**만으로 판정할 수 없다. 구현 후보는 쓰기 전용 DB 루틴과 transaction별 임시 변경표다. 고정된 신뢰 스키마의 제한된 소유자로만 실행한다. 일반 호출자에게 원본 DML·TRUNCATE·임시 객체 생성 권한을 주지 않는다. T2 진입 때 그 연결의 전용 임시 표를 새로 만들고 ON COMMIT DROP, 선재하면 중단한다. 같은 물리 연결과 TransactionContext를 끝까지 유지한다. 영속 업무 테이블이나 전 세션 공용 변수로 만들지 않는다.
- 루틴이 검증한 명령·Y·기대/결과 판·예상 B의 순서와 ID·유지/제거/신규 참조를 기록한다. 일반 AFTER ROW trigger가 실제 Y INSERT/UPDATE, B 추가·제거, EVENT.LOGO의 ACTIVE 진입/이탈, D의 BOUND→APPLIED에서 OLD/NEW의 양쪽 키·판·M/A·전이·시각을 해당되는 만큼 별도로 쌓는다. B UPDATE·부모 바꿔치기는 금지한다. 수신만 한 Object·다른 목적의 링크·이전 참조 보존 종료·T1과 마감은 이 경로를 요구하지 않는다. 실제 해당 전이에 표가 없으면 실패한다.
- [PostgreSQL 제약 트리거](https://www.postgresql.org/docs/current/sql-createtrigger.html)는 AFTER ROW, DEFERRABLE INITIALLY DEFERRED로 둔다. 문장별 transition table을 지연 검사에 직접 붙이지 않는다. 부모별 한 번 최종 집합을 검사하고 이후 행 호출은 이미 검사한 변경 건수가 같은지 본다. D 적용 한 건과 Y 전이 한 건을 양방향으로 맞추고 B의 전체 position/ID, ACTIVE 한 건 또는 0건과 hasLogo·Object·목적·boundRevision을 **예정값과 실제 최종값** 모두로 확인한다. 단독 B·링크 변경, 과거 D 재사용, 개수만 맞는 바꿔치기는 실패다. 필수 이력까지 쓴 뒤 [관련 제약 즉시 평가](https://www.postgresql.org/docs/current/sql-set-constraints.html), 최종 검사 이후 DML 없이 commit한다. 구현 시 pool 재사용·권한 분리·각 문장 실패·rollback 뒤 잔존 여부를 확인하기 전 쓰기를 열지 않는다.
- 이전 C가 막혔다면 04 detail은 달력에 관해 저장한 ID만 복원하고 나머지 유형 설정은 그대로 돌려준다. 06으로 사용자가 유효한 다른 C를 고칠 때 이전 C/I·B의 **무결성과 기존 귀속**은 보호하되 만료된 위임을 다시 요구하지 않는다. 새로 제출한 전체 참조에만 현재 사용 자격을 요구한다. 과거 승인자로 재인증하지 않는다. 원본 손상으로 이전 집합 자체를 확인할 수 없으면 503이다.

<a id="event-dependencies"></a>
## 13. 달력·제안·파일 협력과 경합

| 소비자 | 입력과 처리 결과 |
| --- | --- |
| 01 choices, 신규 편집기 | [7절](#calendar-port)의 ListCalendarChoices. W 안 ordinal 1인 A/A1을 D1에 한 번 복사. B 연결 추가·B2 선택 뒤 D2=A/A1, A2 선택 후 D3=A/A2. D1·D2와 저장 유형 A1·개별 포함값은 그대로다. 정상 미연결·첫 연결 비가용·첫 선택 불능은 first=null, 페이지 밖은 별도 first. 연결이 있는데 순번 1 유실·개수 불일치면 503 READ_FAILED, 두 번째를 첫 연결로 보지 않는다. 후순위 자동 대입 없음 |
| 05·06 | Scheduling.RequireCalendars(ctx,W,M,connectionId,calendarId,includedCalendars,catalogRevision) → 잠금 검증한 C·대상·포함 방식과 ID·관찰 판·usableUntil. 01이 돌려준 **선택한 C의 현재 관찰 판**을 보낸다. 전 판으로 저장된 Y는 최신 01에서 목록 변경을 명시 확인한 후 새 판으로 저장한다. catalogRevision 불일치 409, 타 W/C·미확인 ID 404, 조회 장애 503. 거절된 명령의 Y·B·참조는 유지한다 |
| 04·07·제안 | 내부에서 Y의 **명시한** C와 I·B를 현재의 완전한 관찰로 재판정한다. 이전 저장 관찰 판만 달라졌다고 현재 유효한 참조를 끊지 않는다. 04 proposal은 브라우저 GET, DOCUMENT-09는 Scheduling.RequireProposalEvent(ctx,W,M,eventTypeId) → 확인된 같은 ID만, 07은 공개 projection port다. 명령 결과·기존 규칙 조회는 현재 available을 과거 성공 조건으로 쓰지 않는다 |

- C.grantAttemptId와 완료 T·승인 E·불변 scope, C.itemCount와 차단 항목까지 포함한 같은 C의 I 총수 일치를 확인한다. 선택·포함 대상이 남아 있어도 개수 손상은 확인 장애로 차단한다. 의존 위임은 최초 승인자 현재 활성 O·A와 grantMembershipRevision/grantCutoffOrder를 비교하고, 독립 위임의 입증 없는 예외는 금지한다. **hold·revoked·expired·empty**는 사용 불가, **unavailable**의 확인 장애는 503. ready도 대상 TARGET/BOTH와 개별 BUSY/BOTH를 다시 검사한다. selectionRequired는 기본값만 없을 수 있어 명시값을 따로 검사한다. BLOCKED·관찰 기한 도달은 유효 처리 금지. access/완전한 catalog와 validUntil이 가리키는 것은 서버가 채택한 관찰의 한계다. 사용 시점의 원격 권한이나 실제 일정 비어 있음을 증명하지 않는다.
- **all**은 같은 C의 현재 완전한 BUSY/BOTH 집합이라는 토큰으로 저장한다. 이후 확인된 추가 달력도 포함하고 타 C의 공유 달력은 별개다. 후보 0·일부 누락·확인 불가를 한가함으로 바꾸지 않는다. 개별은 입력 순서대로 비어 있지 않은 고유 ID들이다. 개별 중 하나가 막혀도 자동 축소·all 변경을 하지 않는다. 같은 대상 재선택은 초안 유지, 같은 C의 다른 대상은 포함 유지, 다른 C를 명시 선택하면 all로 초기화한다. all에서 개별 첫 선택은 한 항목, 마지막 개별 제거는 all로 복귀한다. 목 직접 호출의 중복 ID는 저장 전 거절한다.

- 01의 ready·first는 기본 **대상**을 읽을 수 있다는 뜻이다. TARGET만 있고 BUSY/BOTH가 0이면 01의 정상 선택도 유형 저장을 보장하지 않는다. 신규 초기 복사와 실제 저장 가능 상태를 나누고 05·06은 완전한 관찰에서 후보 0이면 409, proposal은 false, 07은 404다. 일부 관찰·연결 근거 손상은 503이다. grantAttemptId와 현재 승인 E를 묶고 08의 선택만 바뀌면 현재 명시 대상의 사용 가능성은 유지한다. 유형 작성자가 이탈해도 원 승인자의 위임 조건만 따로 확인한다.
- **파일**. [AssetLink](ASSET.md) 및 [01·02](../API-SPEC/ASSET_API.md)의 EVENT_LOGO. 최초 브라우저 선택은 로컬 검증·decode, live 최초 확정 전에 새 파일만 01로 받는다. W·M·사용자·목적·신규 draftId 또는 편집 targetId를 보호한다. T1의 확인은 연결이 아니다. T2에서 같은 유효 STAGED만 LINKED로, ownerKind=EVENT, ownerId=slotId=Y.id, slot=LOGO, CURRENT·ACTIVE, boundRevision=확정 판으로 생성한다. 신규 유형 생성 실패는 원자적으로 되돌려 stage만 남는다. 같은 Y의 변경 없는 ACTIVE는 재발급 없이 원 boundRevision을 유지한다. 교체·명시 제거 시 기존 ACTIVE부터 RETAINED로 전환해 새 조회 차단, 새 파일은 다른 refId. 보존 종료 근거가 생겨야 RELEASED, 다른 참조도 없어야 5-5 정리 대상이다.
- **조회**. ASSET-02는 공개 가능 Y의 현재 참조 하나만 P로 역확인한다. 내부는 동일 W의 현재 O에게 허용된 편집 유형, 임시는 원 수신 문맥만 허용한다. 02가 최초 판정 → 외부 실물 읽기 → 같은 순서로 최신 부모·기한·참조·권한·버전 재검사 후 바이트 반환을 허가한다. 바뀌었으면 읽은 바이트를 버리고 새 조회. 이미 허가해 보낸 바이트 회수는 보장하지 않는다. 정리와 경합하면 Object 선점 뒤 활성·보존 참조 및 기한 재확인, 정리 선행 시 신규 부착 금지. 숨기거나 실패한 이미지를 null 제거로 해석하지 않는다.

| 경합·시작 | 순서·최종 결과 |
| --- | --- |
| 05/05, 06/06 | 동일 키는 한 결합, 다른 draft의 같은 이름은 W 순번순으로 각 201. Y 1→2 명시 저장, 동일값 새 저장도 2→3. 다른 탭 기대 2는 같은 값도 409. 최신 재확인 뒤 3→4. 최대 판은 추가 저장 거절. 예전 적용 키는 당시 판만 재생 |
| 05·06/08·재확인·권한 회수 | C 공유와 08·관찰 변경 배타로 순서 결정. 08 먼저라도 선택 판만 변경이면 원 I로 저장 가능하다. 목록 변경·원 승인자 차단이 먼저면 저장 중지, Y 먼저면 기존 ID 유지 후 사용 재판정. 다른 유형 편집끼리는 C 공유, W 전체 배타 없음 |
| 05/회사 변경, 06/로고·07 | W 개명과 최초 복사는 잠금 선후로 결정, 독립 회사 변경은 영향 없음. Y 배타가 먼저면 새 판으로 다시 읽고, 조회가 먼저면 그 시점의 한 판만 허용. 동시 교체 중 패자는 409와 미연결 파일만 남음 |
| 06/제안 추가 | 5-15의 09 T1·T2 및 DOCUMENT-07 result 재개 판단은 의존 User·M/A를 먼저 계획하고 C/I→Y 공유. 06은 이전/새 연결 집합을 정렬해 확보한 후 Y 배타. 06 선행이면 동일 ID 개명 허용, 비가용 409, 타 W 404, 조회 장애 503. 규칙 선행이면 기존 ID 유지, 최신 명칭과 경로만 다시 읽는다. Scheduling이 제안 규칙을 쓰거나 역으로 잠그지 않는다 |
| D 마감·파기/늦은 T2·결과 | 동일 문맥·키에서 먼저 잠근 작업 뒤 재판정. 마감 먼저면 실행 없음, 적용 먼저면 종료로 바꿀 수 없다. 기한 뒤 원 결과는 410, 파기 후에도 미관찰로 돌아가지 않는다. 읽기 권한 회수 먼저면 상세/결과를 내주지 않는다 |

### 이행·검증 인계

- Workspace·Actor와 5-23의 비부분 키 및 Assets 공통 타입 확인 → enum·Y → B·D → 제안 복합 FK·부분 인덱스·검사 함수·지연 trigger·한글 COMMENT. 공용 AssetOwner/Slot의 EVENT·LOGO 적용을 확인한다. 순환 FK 없음. 실제 생성 전 W/M/A와 User·세션의 기존 CASCADE 경로를 조사한다. 신규 RESTRICT가 선행 제거를 막으면 계정·소속 종료와 물리 삭제를 분리하고 Q-005 대체 보존·익명화 근거 전에는 물리 제거를 차단한다.
- Prisma는 동명 스칼라·enum·물리 키와 가능한 relation, SQL migration은 CHECK·부분/지연·복합 FK 누락·역방향 검사·한글 테이블/열 COMMENT를 담당한다. 공유 열이나 introspection이 손실한 제약은 SQL과 카탈로그 비교로 유지한다. 규격과 단위·null·보존 주석을 Prisma `/// 기능 :`와 맞춘다. 공통 의무 이력 구현과 동일 T 보장이 없으면 쓰기 전환 차단.
- 자료가 발견되면 최초 순번·W 공개명·생성자·초기/현재 판·이전 명령의 적용 근거·관찰·일곱 요일·숨김 값·중복 문맥·참조 실물을 검산한다. 과거 적용 키를 합성하지 않는다. 불명은 격리, 새 데이터만 빈 상태로 시작 가능하다. 구 판 독자부터 갱신하고 누락 PUT 차단, 권한·키·시계·규격·인덱스·복원 대조 후 W 단위 단일 writer로 전환한다. 부분 실패 시 쓰기·공개를 중단하고 복구 가능한 새 자료를 보존한다. 반대 순서 제거는 사용 참조와 새 쓰기가 없는 검증 환경에 한한다.
- 백업 복원 후에는 D의 최대 세대·종료/성공 표지, Y 순번·판본, 제안 FK, C의 위임·접근, 파일 버전과 외부 정리, 필수 이력을 복구 지점 이후의 commit 기록과 대조한다. 공백이 있으면 예전 명령 재개와 새 발급·공개를 막는다. 보존 종료·암호화 키 교체·복구 목표·최대 규모는 Q-005·026, 외부 접근은 Q-027. 실 DB 실행·부하·공급자 확인을 한 결과가 아니다.

## 14. 3차 재검토 · 선택 순번·가용성의 관찰 시점 (draft)

- 08은 C별 현재 선택 판과 **해당 M·C**의 마지막 선택 순번을 동시에 확인한다. A가 같은 값으로 0/0→0/1, B가 자신의 0/0에서 다른 값으로 1/1을 확정할 수 있다. A의 이전 0/0은 순번도 낡았고 첫 성공 재생은 여전히 0/1이다. 이후 A의 유효한 변경은 1/1→2/2다. 순번을 공유 카운터로 간주하지 않는다. 무변경의 결과도 순번 근거가 필요하고 실제 C 변경은 판 증가 시에만 있다. [제한 함수](COMMON.md)에서 이를 분리해 K 적용·C 전후·선택 I·최초 결과·이력을 대조한다. 과거 명령 정리 뒤 마지막 순번을 잃으면 0으로 재시작하지 않는다.
- C의 선택이 달라져도 Y의 명시 참조 B는 움직이지 않는다. 연결 위임·I 사용 가능성·기한은 Y 판이 같아도 달라진다. 04·07과 제안 규칙은 잠근 현재 명시 집합과 위임 근거를 다시 본다. 신규 기본값은 첫 연결을 관찰해 복사한 뒤에는 명시 초안이다. 기존 B가 만료됐을 때 무결성 검사를 생략하지도, 06의 유효한 교체에 옛 위임의 새 사용권을 요구하지도 않는다. 공개 반환·저장 판정에서 시간 경계가 지난 후보를 과거 캐시로 통과시키지 않는다.
- 최초 허가와 교환 결과 대사에서 같은 T·승인·사건에 대한 증거 출처를 비교한다. 재수신 사건이 달라도 같은 승인을 두 C로 만들지 않는다. 오래된 폐기 통지를 같은 주소의 새 승인에 대입하지 않는다. 공급자 원문·토큰은 조회·로그에 주지 않는다. 위임·실제 폐기·동기화의 증거 부족은 Q-027로 유지한다. 연결 사용 가능은 실제 외부 busy 조회 성공이나 예약 확정의 증명이 아니다.
