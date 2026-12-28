# 캘린더 연결과 선택 · D11

2026-12-28 KST · **5-23 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · draft. [소유 단위](../../DETAILED_DESIGN_PLAN.md#unit-5-23) · [API 01~03·08](../API-SPEC/SCHEDULING_API.md#calendar-wire) · [근거·점검](../../EXECUTION_PLAN.md#stage5-23-draft-20261228) · [미결](../../OPEN_QUESTIONS.md#calendar-open). 이 파일에서 5-24의 예약 유형·가용 시간·공개 슬롯은 **연결 확인 대기**다. [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-23-review-20261228)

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

**필수 기록**. 시작·허가·승인·보류·중단·종결은 T.id+신규 version, C 신규·재확인·격리는 C.id+catalogRevision, 실제 선택 변경은 C.id+revision, 상충·늦은 증거는 E.id별로 종류를 포함해 한 번만 기록한다. 동일 T의 이력 port에 W·업무 키·주체(M/A 또는 서비스 구분)·행동·이전/새 상태나 내부 선택 ID·판본·서버 시각·안전 사유만 넘긴다. 사용자 적용에는 K 귀속을 내부 참조한다. 동일 전이 중 여러 사실을 각각 적을 때도 중복 전달하지 않는다. no-op·결과 재생·메뉴 방문은 업무 이력이 없다. E는 진위가 확인된 사건 근거, K는 재시도 판단 원본이다. 해당 이력과 진단 로그를 서로 대신할 수 없다. 공통 이력의 실제 동일 DB 참여·유일성·접근 분리·보존 검증 전에는 전환을 막는다. rollback과 독립해 필요한 인증 거절 기록은 보안 경계에서 남기며 업무 성공으로 기록하지 않는다. 외부 요청을 재구성할 비밀/표시명은 이력에도 넣지 않는다.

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

04의 EventTypeDetail 후보 중 연결·달력·포함 ID는 편집 전용이다. N 목록·제안용 available 계산에는 01의 계정 정보를 우회 반환하지 않는다. 5-24는 실제 권한·최소 투영과 관찰 판 전달, 07의 비가용 시 안전한 반환을 다시 확인한다.

01 목록과 항목은 같은 W/M·허용된 C별로 나눠 01의 Group/Default 또는 Option과 전체 수·사용 관찰 상한을 반환한다. 05/06은 명시한 대상과 포함 목록에 대해 동일 context의 사용 가능한 C·catalogRevision과 실제 I를 확인한다. 달력 조회 장애·관찰 소실은 503, 타 W/C·확인할 수 없는 ID는 404, 노출된 목록의 잘못된 형식·빈 배열·중복은 400, 관찰 판 충돌·사용 불가는 409다. 대상은 TARGET/BOTH, 개별 포함은 BUSY/BOTH만 가능하다. 관리 기본값이 selectionRequired여도 유형의 명시 대상·포함값이 유효하면 해당 참조를 따로 검사한다. 전체 집합이 확인되지 않거나 가용 검사 후보가 없으면 임의로 ‘항상 가능’으로 판단하지 않는다. "all"의 실시간 조회가 필요한 경로는 Q-027 근거까지 차단한다. 실제 일정 조회를 현행 목 슬롯의 전제로 추가하지 않는다. 5-24가 저장 때의 구체 오류·가용성 적용 범위를 재검사한다.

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
