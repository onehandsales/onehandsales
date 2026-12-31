# 작업공간·소속·초대·접근 문맥

2026-12-18 KST · **5-4 별도 검토·보완 완료** · draft. [작업 단위와 대응](../../DETAILED_DESIGN_PLAN.md#unit-5-4) · [공통 DB 기준](COMMON.md) · [인증 소유 데이터](AUTH.md) · [팀 01~05](../API-SPEC/TEAM_API.md) · [접근 문맥 01](../API-SPEC/NAV_API.md#api-nav-01). [5단계 재검토 1차](../../EXECUTION_PLAN.md#stage5-recheck-1) 반영 · draft.

## 1. 현행과 변경 범위

[현행 Prisma](../../../../BE/prisma/schema.prisma)에서 Workspace는 업무 경계, WorkspaceMember는 User가 필수인 가입 관계다. [공간 기반 SQL](../../../../BE/prisma/migrations/20260913010000_add_workspace_team_foundation/migration.sql)은 공간·계정 쌍 전체를 유일하게 한다. [Actor 생성](../../../../BE/prisma/migrations/20260918010000_add_actor_table/migration.sql) 뒤 [소속 FK](../../../../BE/prisma/migrations/20260921010000_add_actor_workspace_member_fk/migration.sql)로 workspaceMemberId가 필수가 됐다. 현재 [초대 수락](../../../../FE/user-web/src/features/team/data/create-team-store.ts)은 계정 없는 행을 같은 ID로 가입 처리하고 [목 인증](../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts)은 그 ID만 특정 공간에서 회수한다.

| 소유·물리명 | 판단과 수량 | 소비·책임 |
| --- | --- | --- |
| Workspace 모듈의 Workspace / WorkspaceMember | 공간 재사용, 소속 확장. 공간 1→팀 행 0..N, 계정 1→여러 공간·여러 시기 0..N. 활성 쌍만 최대 1 | NAV-01, TEAM-01~05, 일반 가입 완료. 팀 행 ID를 발급 때부터 사용해 별도 pending 사용자나 팀원 복제본을 만들지 않는다 |
| Workspace의 Actor / Team / TeamMember | 기존 행과 조직용 관계 보존. Actor는 이력 주체, Team은 조직 구분, TeamMember는 그 그룹의 구성원 | 작성자 참조만 Actor. Team의 DEFAULT/DEPARTMENT/PROJECT와 MANAGER/MEMBER를 접근 권한으로 쓰지 않는다 |
| WorkspaceInvitation / WorkspaceMemberProject | Workspace 신규. 한 팀 행의 수신·사용 증거 0..1과 선택 또는 직접 참여 프로젝트 0..N | 초대 ID를 팀 행 ID와 분리. 제안과 수락 후 접근을 같은 관계에서 판정. 프로젝트 원본은 5-9 |
| WorkspaceMembershipEvent | Workspace 신규. 소속 1→확정 이력 1..N(이행 행은 0 가능) | 행 생성·수락·회수 근거와 최소 재시도 결과. 일반 HTTP 응답 저장소로 쓰지 않는다 |
| AuthInvitationAttempt | Auth 소유 신규, 5-4 신규 초대 가입 전용. 초대 1→시도 0..N | 외부 자격 생성 전 점유와 결과 대사만. 초기 Owner 공간이 필수인 AuthRegistrationAttempt를 억지로 채우지 않는다 |

별도 Owner 테이블, 권한 편집기, 화면별 명단, 현재 공간 선택 설정, 발송용 계정, 자동 재초대, 세션별 권한 복사본은 두지 않는다. D02 접근 판단은 현재 원본의 조합이다. 아래는 전환 제안이며 실제 DB 반영·검증 전이다.

<a id="dictionary"></a>
## 2. 물리 사전과 무결성

모델명·필드명이 그대로 대소문자를 구분하는 PostgreSQL 테이블·컬럼명이다. ID = Prisma String @db.Uuid / uuid, 문 = String / text, 수 = Int / integer, 순 = BigInt / bigint, 시 = DateTime @db.Timestamptz(3) / timestamptz(3), enum은 같은 이름의 Prisma·PG enum. ?만 NULL 가능(기본 NULL), 명시 없는 항목은 필수·기본 없음. 각 단일 id는 ID PK, DB gen_random_uuid() 기본. 생성·갱신 쌍은 createdAt 시 now()와 updatedAt 시 @updatedAt(최초 저장 포함, 직접 SQL 경로도 명시 갱신). 모든 시각은 UTC instant, 일자·표시 가입일은 사용자 IANA로 변환한다. 잠금 대기 후 DB의 실제 현재 시각을 다시 읽어 밀리초로 판정한다. expiresAt과 같은 순간부터 만료다. 같은 전이의 업무 시각은 잠금 후 조건부 쓰기 시점 하나로 통일한다. transaction 시작 시각을 반환하는 now() 기본값이 앞선 확정 시각보다 이를 수 있으면 createdAt도 명시한다. 금액은 소유하지 않는다.

새 FK는 명시한 대상의 PK 또는 명시한 복합 UNIQUE를 참조하고 ON UPDATE RESTRICT / ON DELETE RESTRICT로 불변 ID와 보존 중인 원본을 보호한다. 보존 만료 시 종속 기록부터 정리·가명화하는 정책은 Q-005 전 결정해야 한다. 기존 FK와 전환 차이는 아래에 적었다. 표의 설명이 후속 한글 주석 기준이다.

### Workspace · 작업공간

| 컬럼 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| id, name | ID PK, 문 | 공간 식별자, 공간 소유 모듈의 표시명. 일반 가입 초기 이름은 표시명 기반 서버 기본 이름을 쓰고 회사명과 별도 관리 |
| kind | WorkspaceKind | PERSONAL 개인 기반 / ORGANIZATION 조직 기반. 기존 생성 종류 유지, 역할·사업 형태를 추론하지 않음 |
| organizationName, organizationDomain | 문?, 문? | 기존 조직명·도메인, 미등록이면 없음. 초대 승인이나 이메일 일치 증거가 아님 |
| createdAt, updatedAt | 생성·갱신 쌍 | 공간 생성과 마지막 변경. 기존 kind 인덱스 유지 |
| accessRevision | 수 0 추가, CHECK ≥0 | 공간 내 명단·권한 관계 변경마다 같은 T에서 1 증가. NAV/목록 재조회와 TEAM-02 신규 실행의 기대판 비교용. 일반 가입의 최초 소속까지 반영하면 1이다. 정수 상한 도달 전 확장·이행하고 순환·0 재설정을 금지한다. 세션 세대나 소속 revision과 독립 |

### WorkspaceMember · 초대 시점부터 보존하는 소속 한 건

| 컬럼 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| id, workspaceId | ID PK, ID FK Workspace | 팀 행/업무 담당 소속 키와 소유 공간. UNIQUE(id,workspaceId)는 하위 복합 FK 기준 |
| userId | ID? FK User, 기존 필수에서 변경 | Owner 생성 또는 수락 때만 연결. 회수 후 가입 이력의 계정을 바꾸지 않음 |
| role | WorkspaceMemberRole, 기존 MEMBER 기본 제거 제안 | OWNER 소유자, COLLABORATOR 지정 프로젝트, PARTNER 전체 프로젝트(뒤 둘 추가). 기존 ADMIN·MEMBER는 별도 일반 소속 값으로 유지하고 매핑 검증 없이 승격하지 않음 |
| state | MembershipState 추가 | PENDING 미수락, JOINED 가입, REVOKED 접근 종료. expired는 초대 기한으로 계산 |
| addressKey | 문? 추가 | Auth에서 확인한 정규 주소의 전용 HMAC-SHA256 비교값. 초대 시 원래 수신 주소, 일반 가입은 등록 주체의 정규 주소를 중복 검사에만 사용. 메일 소유 입증과 독립이다. 주소 불명 이행 행만 NULL 후보. 표시 이메일 수정으로 바꾸지 않음 |
| joinedAt, revokedAt | 시? 기존 now() 기본 제거, 시? 추가 | 실제 가입·접근 종료 시각. 가입 전 또는 미회수면 각각 없음 |
| revision | 수 0 추가 | 소속의 상태·역할·선택 범위 변경 때마다 1 증가. 단순 조회/자연 만료는 변경 없음 |
| createdAt, updatedAt | 생성·갱신 쌍 | 최초 팀 행 생성과 최근 변경 |

- CHECK revision ≥0, addressKey가 있으면 소문자 hex 64자. 새 발급은 역할과 무관하게 주소가 필요하다. 이행 보류 행과 구별해 COLLABORATOR·PARTNER는 CHECK로 non-null, 신규 OWNER는 생성 port에서도 검사한다. PENDING은 초대 역할 필수, userId/joinedAt/revokedAt 모두 NULL. JOINED는 userId·joinedAt 필수, revokedAt NULL. REVOKED는 revokedAt 필수, userId·joinedAt은 둘 다 있거나 둘 다 없다. 미가입 회수는 초대 역할에만 허용한다. 구 ADMIN/MEMBER의 역할 매핑만으로 초대 이력을 만들지 않는다. 생성 ≤ 가입(있을 때) ≤ 회수(있을 때), 미가입 회수도 생성 이후다. 과거 가입 시각이 생성보다 앞선 이관 행은 보정 근거 없으면 이 제약 도입을 보류한다.
- Owner는 일반 가입 T에서 JOINED로 직접 생성. 초대 역할은 PENDING → JOINED 또는 REVOKED, JOINED → REVOKED. 만료된 PENDING은 05만 가능하다. 가입 근거와 전환 범위가 확인된 구 비초대 일반 소속도 05의 비Owner 회수 대상이다. 이때 취소할 초대 원본은 없다. REVOKED 재활성화·기존 행 사용자 변경·Owner 제거/이전 명령은 없다. 여러 공간의 Owner를 금지하는 키나 공간당 Owner 수에 관한 새 사업 제약을 두지 않는다.
- 기존 UNIQUE(workspaceId,userId)를 **JOINED인 행만** 같은 쌍의 부분 UNIQUE로 교체한다. (workspaceId,addressKey)는 NULL 제외 PENDING·JOINED 부분 UNIQUE로, 만료 행도 명시 제거 전까지 점유한다. 시간 함수가 들어간 인덱스를 쓰지 않는다. 같은 주소의 다른 공간은 독립이다. 주소 키와 다른 로그인 별칭·기존 소속 충돌은 검증된 User.id로 한 번 더 대조하고 미해결 충돌은 연결을 막는다. 정규화 주소와 검증된 계정이 서로 다른 원본을 가리키면 거절한다. 주소 없는 이행 행의 중복 검사를 보장할 수 없는 공간은 보정 전 초대 전환을 막는다.
- 주소는 FE와 같이 trim 후 전체 소문자화한다. 초대는 입력창과 정리 후 각각 254, 일반 가입은 [인증 02](../API-SPEC/AUTH_API.md#email-input)의 256 기준이다. 별칭·점·+부분을 임의로 접지 않는다. 비교키는 환경·공간 UUID·정규 주소를 길이 구분해 계산한다. 가입 경합용 addressHash는 **공간과 무관**하다. 같은 주소의 다른 공간 참여는 허용한다. 표시 수정은 두 키에 영향이 없다. 로그인 주소나 소셜 주체가 바뀌면 원 수신 주소를 새 사람에게 넘기지 않는다. 과거 키 점유와 현재 검증 주체가 어긋나면 자동 해제·재귀속 없이 Q-004/005에서 주소 재사용·보존을 정할 때까지 그 주소만 보류한다.
- 주소 비교키를 부분 유일 인덱스와 서명 입력에 함께 사용한다. 판본을 섞어 같은 주소가 서로 다른 키를 갖지 않게 한다. 소속·가입·명령용 키 교체 시 해당 발급/쓰기 중지, 미사용 서명과 진행·재시도 기한 정리, 원본 재계산 가능성·중복 대조 및 원자 전환이 선행돼야 한다. 원문 의도 키를 재계산할 수 없는 유효 이력은 이전 키로 계속 조회할 수 있을 때까지 구 키를 유지한다. 복구 불가 시 읽을 수 없는 해시를 미접수로 간주하지 않는다.
- 공간/사용자 단일 인덱스와 복합 참조키 유지. (userId,state,joinedAt,id)는 NAV와 재진입, (workspaceId,createdAt,id)는 팀 전체 정렬 후보. (workspaceId,id)로만 조회해 회수 행을 승인하지 않는다. 기존 User·Workspace FK의 DELETE/UPDATE CASCADE는 회수에 호출하지 않고 물리 삭제 전 보존 검토 후 RESTRICT 이행 후보로 분리한다.

### Actor · 행위자와 기존 그룹

- Actor.id ID PK, workspaceId ID, workspaceMemberId ID 필수, type ActorType 필수(WORKSPACE_MEMBER 사람, SYSTEM 시스템, API_TOKEN 토큰, AUTOMATION 자동화), systemKey 문? 시스템 구분값, displayNameSnapshot·emailSnapshot 문? 생성 당시 표시·이메일, 생성·갱신 쌍 유지. UNIQUE(id,workspaceId), 기존 공간 FK와 (workspaceMemberId,workspaceId) → WorkspaceMember(id,workspaceId)는 양쪽 CASCADE다. [기존 조회](../../../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts)의 첫 사람 Actor 선택은 유일성 보장이 없다. 기존 SYSTEM/API_TOKEN/AUTOMATION도 필수 소속 FK를 갖는다. 이 FK나 과거 snapshot은 현재 사람의 대리 권한이 아니다.
- 신규 가입 소속마다 같은 T에서 WORKSPACE_MEMBER 하나 생성. 기존 가입 소속별 사람 Actor 누락/중복 대응을 조사하고 참조 보존 후 (workspaceId,workspaceMemberId) WHERE type=WORKSPACE_MEMBER 부분 UNIQUE 후보를 적용한다. 다른 type에는 적용하지 않는다. 활성 소속에 대응이 없거나 모호하면 작성자 필요 명령을 거절한다. [10·11](#b07-access)의 이행·접근은 그 관계 확정부터 보류한다. 미수락 행에는 Actor를 만들지 않는다. 저장된 활동 이름·과거 Actor는 Profile 변경으로 덮지 않는다. 가입 확정한 M의 userId 및 업무가 참조한 사람 Actor의 type·소속·공간을 다른 주체로 바꾸지 않는다. 회수 후 새 가입은 새 M과 사람을 사용한다. [계약 작성·본인 서명](CONTRACT.md#contract-row)처럼 원 계정까지 대조하는 소비자는 FK 두 개 외에 잠근 A.workspaceMemberId=M.id와 M.userId=현재 계정을 같이 확인한다.
- Team(id,workspaceId)와 WorkspaceMember(id,workspaceId)를 참조하는 TeamMember의 복합 FK 둘과 공간 FK, Team의 공간 FK는 현재 삭제·갱신 CASCADE다. (teamId,workspaceMemberId) 유일, Team의 (workspaceId,name) 유일과 공간별 isDefault=true 부분 유일을 유지한다. 변경 없는 조직 필드는 현행 Prisma를 따른다. ViewFavoriteDefinition도 소속 삭제에 CASCADE, 업무별 Actor 참조에는 별도 제약이 있다. 물리 삭제 없이 회수하고 기존 그룹 조회도 활성 소속을 검사한다. 새 업무 FK는 소속/Actor와 공간을 함께 묶고 과거 데이터의 연쇄 삭제를 허용하지 않는다.

**현행 참조 대조.** [Prisma](../../../../BE/prisma/schema.prisma)에서 Team은 id·workspaceId ID, name 문, description 문?, teamType TeamType 기본 DEPARTMENT, isDefault boolean 기본 false, 생성·갱신 쌍이다. TeamMember는 id·workspaceId·teamId·workspaceMemberId ID, role TeamMemberRole 기본 MEMBER, joinedAt 시 now(), 생성·갱신 쌍이다. 기존 조직·그룹 PK와 공간/구성원 탐색 인덱스를 유지한다. [즐겨찾기 SQL](../../../../BE/prisma/migrations/20261017050000_rebuild_view_tables_from_current_schema/migration.sql)의 ViewFavoriteDefinition은 workspaceId, workspaceMemberId, viewDefinitionId를 **각각** 참조한다. 셋 모두 ID이며 삭제·갱신은 CASCADE다. id ID PK, createdByActorId ID, updatedByActorId ID?, 생성·갱신 쌍, 표시 순서 sortOrder 수 기본 0을 유지한다. 현행 부모별 단일 FK만으로 같은 공간이나 소속·뷰 쌍 유일성을 보장하지 않는다. 현재 소속으로만 읽고 새 M에 옛 즐겨찾기를 인계하지 않는다.

- ObjectDefinition, ListDefinition, ListEntryDefinition, ListEntryValueDefinition, AttributeDefinition, RecordDefinition, RecordAttributeValueDefinition, SelectOption, StatusOption, RelationshipDefinition, ViewDefinition, ViewAttributeSettingDefinition, ViewFilterGroupDefinition, ViewFilterConditionDefinition, ViewSortDefinition, ViewGroupDefinition, ViewGroupSettingDefinition, ViewWidgetDefinition, ViewWorkDependencyDefinition, ViewFavoriteDefinition의 생성자·수정자 참조는 Actor.id 단독이다. 삭제는 각각 RESTRICT와 SET NULL, 갱신은 CASCADE다. 행마다 소유 공간 일치를 별도 검증한다.
- [RecordAttributeValueDefinition](../../../../BE/prisma/migrations/20260921020000_add_crm_core_definition_tables/migration.sql)의 targetActorId는 단일 참조, [ListEntryValueDefinition](../../../../BE/prisma/migrations/20261008030000_create_list_definition_entry_and_values/migration.sql)은 (targetActorId,workspaceId) 복합 참조다. 삭제 시 두 경우 모두 대상 ID만 NULL, 후자의 SQL은 SET NULL 대상 열을 한정한다. Prisma 표기만 보고 workspaceId까지 비우지 않는다. 기존 소속의 물리 삭제는 그룹·즐겨찾기·Actor 연쇄 삭제, 업무 생성자에 의한 삭제 거절 또는 수정자·대상 표시 소실 가능성이 있다. User/Workspace 물리 삭제와 복원도 이 그래프와 신규 RESTRICT를 통과해야 하므로 Q-005 전 차단한다.

### WorkspaceInvitation · 수신 대상·초대 사용 증거

| 컬럼 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| id, workspaceId, membershipId | ID PK, ID, ID | 서버 초대 키, 공간, 생성과 동시에 연결하는 불변 팀 행 |
| recipientEmail | 문 | 초대 당시 검증·정규화한 수신 주소. 접근 제한 개인정보, 회원 검색 디렉터리로 사용 금지 |
| proofKeyVersion, proofNonce | 수, 문 | 서명 키 판본(양수), 서버 난수 32바이트의 base64url 43자. 어느 값도 수락 증명이 아님 |
| expiresAt, usedAt, cancelledAt | 시, 시?, 시? | 정책에서 계산한 사용 기한, 최초 수락, 미수락 제거 시각. 사용/취소 전 NULL |
| deliveryState | InviteDeliveryState OFF | OFF 발송 안 함, QUEUED 인계 대기, RUNNING 처리권 보유, ACCEPTED 공급자 접수, FAILED 확정 실패, UNKNOWN 결과 불명, STOPPED 호출 전 중단 |
| deliveryRef, leaseUntil, deliveryRevision | 문?, 시?, 수 0 | 비밀 아닌 공급자 작업 ID(없으면 NULL), 실행 중 처리권 만료, 발송 전이마다 증가하는 버전. 소속 revision과 별개 |
| createdAt, updatedAt | 생성·갱신 쌍 | 발급과 마지막 사용·취소·전달 상태 기록 시각 |

- FK (membershipId,workspaceId) → WorkspaceMember(id,workspaceId), UNIQUE(membershipId), UNIQUE(id,workspaceId). (workspaceId,expiresAt) 미사용·미취소 부분 인덱스는 만료 후보 조회, (deliveryState,leaseUntil) 진행 중 부분 인덱스는 조건부 발송 복구용이다. CHECK 주소 비공백·최대 254, proofKeyVersion > 0, nonce는 정규 base64url 43자, deliveryRevision ≥0, leaseUntil은 RUNNING에서만 존재하고 다른 상태는 NULL, deliveryRef가 있으면 비공백. expiresAt > createdAt, createdAt ≤ usedAt < expiresAt, cancelledAt ≥ createdAt(각 값 있을 때), 사용·취소 동시 기록 금지.
- 초대 역할만 정확히 한 초대가 필요하다. 발급 T에서 수신 주소와 소속 addressKey의 일치, 두 행의 상태, 프로젝트 범위를 함께 검사한다. GET은 저장 없이 미사용·미취소·기한 전 pending, 기한 이후 expired로 계산한다. 수락은 usedAt과 joinedAt을 같은 시각으로 기록한다. 수락 전 05는 cancelledAt과 revokedAt, 수락 이후 05는 usedAt을 보존하고 revokedAt만 기록한다. 도중에 역할·주소·기한을 바꾸거나 과거 토큰을 재발급하는 동작은 없다. 이 교차 테이블 판정은 단일 행 CHECK로 표현하지 않는다. 소속 소유 application에서 동일 T로 저장하고 상태 불일치 자료는 접근·수락을 막는다.
- **증명 후보**. 서버 전용 키로 환경·목적 invite·공간·초대·소속 ID·주소 비교값·발급 기한·nonce·proofKeyVersion을 길이 구분해 HMAC-SHA256, 고정 길이로 비교한다. 출력은 패딩 없는 정규 base64url 43자다. 원문을 저장하지 않고 전달 직전에만 만든다. 전용 키와 주소 키를 분리하고 유효 건의 키 판본·회수·파기와 제한된 전달 통로가 준비되기 전에는 실발급을 막는다. 새 수락은 서명 외에 미사용·미회수·기한과 현재 수신자 귀속을 반드시 검사한다. 03은 서명·초대 귀속을 확인해 제한된 안내만 보낸다. 사용·만료 안내나 04의 기존 본인 결과 확인에는 [해당 분기](../API-SPEC/TEAM_API.md#api-team-03)만 적용하며 재수락하지 않는다.
- 현행 목은 미발송이며 신규 전달 기본은 OFF. 실제 발송 결정 시 최초 T의 QUEUED가 한 초대 한 통의 내구성 있는 후속 기록이다. 별도 중복 outbox는 두지 않는다. 실행자가 행·기한·취소를 재확인하고 RUNNING을 조건부 선점한 후 T 밖에서 초대 ID 기반 동일 전달 키로 호출한다. (id,deliveryRevision,RUNNING,유효 lease) 일치 때만 결과를 쓴다. 호출 전 취소·만료면 STOPPED, 호출 가능성 뒤 장애·처리권 만료면 UNKNOWN, 늦은 실행자는 확정하지 못한다. 공급자 조회로 ACCEPTED/FAILED를 확인하고 미접수 확증과 동일 키 보장 시에만 재진행한다. 접수는 열람·가입이 아니다. 발송 도중 회수해도 수락이 막히며 이미 전송된 메일을 취소했다고 표시하지 않는다. 발송 다중화·재전송 기능은 범위 밖이다. 최초 응답의 off/queued는 각각 OFF/그 외의 최초 예약으로 복원한다. 기존 OFF 건을 나중에 자동 발송하지 않는다.

| 전달 전이 | 조건과 기록 |
| --- | --- |
| 생성 → OFF 또는 QUEUED | 02의 같은 T에서 결정한다. 예약 실패는 전체 rollback. OFF는 종결이며 발송 약속이나 proof 전달 경로가 없다 |
| QUEUED → RUNNING / STOPPED | 아래 최초 허가 조건 및 기한 전 미사용 PENDING의 서명 재구성·전달 가능 시 한 실행자만 선점하고 leaseUntil 설정. 미호출이 확실한 폐기·만료·사용 건은 STOPPED |
| RUNNING → ACCEPTED / FAILED / UNKNOWN / STOPPED | 원 키의 접수 / 확정 거절 / 호출 가능성 이후 유실·만료 / 실행자가 미호출을 입증한 중단. 회수 T가 실행자의 미호출을 추측하지 않는다 |
| UNKNOWN → ACCEPTED / FAILED / QUEUED / STOPPED | 원 작업 조회로만 접수·거절을 확정한다. 공급자가 미접수와 옛 호출 차단·동일 키 중복 방지를 보장할 때만 유효 건은 재예약, 폐기 건은 중단한다. 증거 없으면 UNKNOWN 유지 |

전이마다 이전 상태·deliveryRevision과 처리권 조건을 비교해 한 행만 갱신한다. 만료 수습자는 leaseUntil ≤ 현재 시각, 실행자는 그 반대다. RUNNING 이탈 시 leaseUntil을 비우고 비밀 아닌 확인된 deliveryRef만 기록한다. OFF·STOPPED·ACCEPTED·FAILED에서 재실행하지 않는다. 경쟁에서 진 실행자는 새 호출이나 상태 변경을 하지 않는다. 발송 전 최종 확인과 실제 외부 접수 사이의 회수는 04의 사용 거절로 보호한다.

### WorkspaceMemberProject · 프로젝트 선택과 직접 참여

| 컬럼 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| workspaceId, membershipId, projectId | ID, ID, ID | 제안/소속과 프로젝트의 공통 공간, 팀 행, 5-9 원본 ID |
| source | MembershipProjectSource | SELECTED 초대 선택, DIRECT 프로젝트 생성 당시 초기 참여 등 근거 있는 직접 참여. 생성자가 서버에서 결정하며 불변 |
| position | 수? | SELECTED만 필수. 처음 선택한 순서 0부터 중복 제거 후 서버 부여. DIRECT는 NULL |
| createdAt, revokedAt | 시 now(), 시? | 연결 제안·직접 참여 생성 시각, 개별 종료 시각(없으면 자체 종료 전) |

PK(membershipId,projectId), UNIQUE(membershipId,position), FK(membershipId,workspaceId) → WorkspaceMember(id,workspaceId), FK(projectId,workspaceId) → [5-9 Project(id,workspaceId)](PROJECT.md#dictionary)의 비부분 UNIQUE를 참조하는 uuid 쌍이다. 양쪽 RESTRICT. 현재 DB 소스에 프로젝트 FK는 없다. 신규 P → DIRECT 순서와 기존 W·M·P 고아/중복 검증을 마치기 전 실제 제약/쓰기 전환을 막는다. (workspaceId,projectId,membershipId) WHERE revokedAt IS NULL로 후보를 역조회한다. CHECK SELECTED는 position IS NOT NULL 및 ≥0, DIRECT는 NULL. 종료 시각은 NULL 또는 생성 이상, 재활성화 없음. 초대 중 행은 제안일 뿐이며 JOINED가 되기 전에는 접근을 주지 않는다.

- SELECTED는 Collaborator만 0..N개다. Partner는 개별 행 없이 미래 프로젝트까지 전체 범위다. DIRECT는 초기 Owner 등 확인된 비초대 참여만 둔다. 기존 [memberIds](../../../../FE/user-web/src/features/projects/data/create-project-store.ts)는 DIRECT의 투영이다. 초대 소속에 별도 직접 행을 추가해 선택 제한을 우회하지 않는다. 이관 시 같은 쌍의 두 근거가 겹치면 초대 원본과 대조해 하나로 정리하고 불명확하면 해당 관계를 보류한다. PK는 현행 관계를 한 번만 부여하는 범위다. 개별 종료 후 동일 M 재부여 정책은 신설하지 않는다.
- 현재 후보는 JOINED·활성 계정·같은 공간의 유효 프로젝트에 한해 [직접 참여 또는 전체 또는 선택](../../../../FE/user-web/src/features/projects/hooks/use-project-members.ts)을 중복 없이 투영한다. SELECTED는 사용 완료 초대와 살아 있는 관계, DIRECT는 검증된 참여만 해당한다. 개별 종료 시 해당 참여 근거만 제거한다. Owner·Partner 전체 권한 자체의 철회나 프로젝트 단위 예외 권한을 뜻하지 않는다. 05는 모든 하위 접근을 같은 T에서 차단하고 이력을 남긴다. 종료 전 관계의 revokedAt은 종료 시각으로 채운다. 과거 담당·작성자 참조로 접근을 복원하지 않는다.
- 5-9는 동일 T에서 프로젝트를 만든 뒤 초기 Owner DIRECT를 기록한다. 권한이나 배정 관계가 바뀌는 명령은 영향받은 기존 M의 revision과 W의 accessRevision을 한 번씩 증가시킨다. 프로젝트 생성 후에는 작성자와 참여자가 달라도 W의 접근 판본이 바뀌므로 동일 공간의 NAV-01을 다시 읽는다. 참여한 Owner의 M만 증가한다. 작성자 M이 같은 행이면 한 번만 올린다. 이 조회만 실패하면 확정된 프로젝트를 재생성하지 않는다. 02 최초 제안은 M=0, 04/05는 자식 수와 관계없이 각각 +1이다. 수락 전에는 원 선택 순서·집합이 불변이다. 종료·누락·다른 공간·참여 불가 프로젝트가 하나라도 있으면 일부를 제외해 수락하지 않는다. 5-9의 [생성 T2와 판본 검사](PROJECT.md#atomic)에서 D02가 DIRECT와 M/W 변경을 담당한다. 일반 가입의 INITIAL_OWNER 사건을 다시 만들지 않는다. 참여 추가 증거는 새 DIRECT·DIRECT_ADDED 사건과 프로젝트 생성 명령 결과로 보존한다. 참여자의 role을 바꾸거나 프로젝트 생성자가 Owner라는 가정을 하지 않는다.

### WorkspaceMembershipEvent · 확정 이력과 재시도 결과

| 컬럼 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| id, workspaceId, membershipId | ID PK, ID, ID | 생성된 이력과 변경 대상 소속 |
| actorMembershipId | ID | 서버가 확인한 처리자. 생성자 Owner, 수락 본인이나 제거한 Owner의 그 시점 소속 |
| kind | MembershipEventKind | INITIAL_OWNER 일반 최초 생성, INVITED 초대 생성, ACCEPTED 수락, CANCELLED 초대 제거, REVOKED 가입 접근 종료, DIRECT_ADDED 프로젝트 최초 참여 |
| roleAtEvent | WorkspaceMemberRole | 대상의 당시 역할. 공간 내 처리자의 신원은 actorMembershipId에서, 02·05의 Owner 인가는 명령과 함께 확정 |
| intentHash, inputHash | 문?, 문? | INITIAL_OWNER는 가입 시도, DIRECT_ADDED는 프로젝트 생성 결과를 따라가므로 둘 다 NULL. 나머지는 아래 범위와 정규 입력의 서로 다른 목적 HMAC(소문자 hex 64자) |
| resultRevision, occurredAt | 수, 시 | 확정 직후 대상 revision ≥0, 서버 확정 시각. append-only라 updatedAt 없음 |
| resultAccessRevision | 수 | 해당 W 변경 **직후** accessRevision. 양수 필수, 최초 가입 1. 클라이언트의 기대판과 구분 |
| directProjectId | ID? | DIRECT_ADDED만 필수인 새 프로젝트. 별도 사용자 입력 없음 |

같은 공간의 대상 및 처리자 각각 (소속 ID,workspaceId) 복합 FK, UNIQUE(membershipId,resultRevision), UNIQUE(intentHash) WHERE NOT NULL, (workspaceId,occurredAt,id) 순으로 감사 조회. CHECK kind별 해시 쌍·형식과 revision. 생성·수락 1회 및 종료 1회는 소속 상태 조건부 갱신과 같은 T에서 저장한다. append-only 업무·보안 근거를 일반 로그로 대체하지 않는다. 초대/수락 ID는 불변 소속으로 역조회하고 승인 당시 상태는 kind에서 판정한다. 최초 예약은 02의 전달 규칙에서 얻는다. 현재 권한과 민감한 응답 본문은 이력으로 복원하지 않는다. 권한 변경은 현행 생성·가입·회수 사건으로 남긴다. 역할·범위를 나중에 직접 편집하는 기능이 승인되면 변경 전후 기록과 이력 종류를 추가 검토한다. WorkspaceMember가 단일 id일 때도 같은 공간 FK를 유지한다. INITIAL_OWNER와 ACCEPTED의 처리 소속은 대상과 같고 초대 발급·취소·회수는 인가된 Owner가 처리한다. DIRECT_ADDED의 처리자는 PROJECT-03의 실제 생성 소속이다. INITIAL_OWNER·INVITED의 resultRevision은 0이다. ACCEPTED·CANCELLED·REVOKED·DIRECT_ADDED는 조건부 전이 직후 값이다. 사건의 roleAtEvent와 역할별 허용 전이, 발생 시각은 소속 쓰기 port가 대조한다. 초대 당시 선택 집합은 불변 SELECTED 행의 최초 순서로 남긴다. 5-9에서 새 프로젝트 DIRECT를 기록할 때는 해당 프로젝트 생성 이력과 같은 T에 맡기며 별도 초대를 만들지 않는다.

- 02/05는 환경·API·공간·인증 사용자·처리 소속·대상(02는 초대 컬렉션, 05는 대상 소속)·의도 키. 04는 환경·API·공간·초대·의도 키를 범위로 하고 검증된 수락자가 일치할 때만 결과를 확인한다. 입력은 02 expectedAccessRevision·정규 주소·역할·제출한 ID의 첫 선택 순서(Partner 숨은 선택 포함), 05 대상·expectedRevision·removalTarget, 04 모드·초대에 연결된 M의 revision·기존 계정 ID 또는 신규 정리한 이름과 가입 기기 문맥(deviceSlot·deviceId의 전용 해시·교체 의도, 표시 라벨·언어·시간대는 제외)을 결합한다. 버전·범위·필드를 길이 구분해 UTF-8, UUID는 파싱 후 소문자 표준형, 근거 없는 배열 재정렬 금지, 교체 의도 누락은 false다. 전달받은 확인값을 포함해 키와 비밀·원문은 이벤트에 보존하지 않는다. 신규 04는 같은 intentHash·inputHash를 시도와 수락 이력에 기록한다. 주소·HMAC 키 교체는 [일반 시도](AUTH.md#commit)와 동시 이행한다.
- 재시도는 원 로그인 계정·현재 권한과 원 처리 소속을 확인한다. 02/05는 이전 요청자 판본이 달라도 같은 활성 소속·현재 Owner일 때만 완료 이력을 먼저 확인한다. 02의 최초 접수와 05의 완료 사실, 04의 제한된 복구는 [API별 허용 범위](../API-SPEC/TEAM_API.md#team-wire)를 따른다. 같은 범위의 다른 입력은 409다. 회수·재가입한 새 소속은 옛 처리자가 아니다. 감사 보존과 키 재시도 기한은 Q-005에서 각각 정한다. UUID만으로는 과거 명령의 발행 시점을 알 수 없다. 보존 중 키 재사용은 신규 실행을 막고, 중요 식별값을 제거하기 전 구 요청 차단 수단과 이관·복구 검증이 없으면 정리를 보류한다.

### AuthInvitationAttempt · 신규 초대 가입의 외부 처리

| 컬럼 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| id, workspaceId, invitationId | ID PK, ID, ID | Auth의 작업 식별자와 귀속 초대. 초대 발급 뒤 생성 |
| addressHash, intentHash, inputHash | 문 | AuthRegistrationAttempt와 공유하는 주소 점유 비교값, 04의 명령·입력 결합값. 업무 소속 주소 키와 용도를 구분 |
| authority, subject, providerRef | 문, 문?, 문? | 공급자 신뢰 영역, 검증된 외부 주체, 비밀 아닌 작업 참조. subject·providerRef는 미확정·미제공 때 NULL 가능 |
| issueOrder, expectedRevision | 순, 수 | 외부 처리 전 AuthIssueOrderSeq에서 받은 원래 순번 >0, 제출한 팀 행 버전 ≥0 |
| state, revision, leaseUntil | InvitationAttemptState RESERVED, 수 0, 시? | 아래 처리 상태, 처리권·상태 변경마다 증가하는 판본, RUNNING에서만 유효한 처리권 기한 |
| phase, attemptNo | InvitationPhase CREATE, 수 0 | CREATE 공급자 계정 생성, VERIFY 별도 소유 확인. attemptNo는 VERIFY의 해당 시도에 대해 공급자가 검증한 비밀 아닌 단조 증가 발급 번호(양의 Int), CREATE는 0. 조회·재대사로 증가시키지 않음 |
| userId, completedAt | ID? FK User, 시? | COMPLETED에서만 둘 다 필수. 공동 확정한 계정·시각 |
| createdAt, updatedAt | 생성·갱신 쌍 | 최초 접수와 대사 포함 마지막 변경 |

FK(invitationId,workspaceId) → WorkspaceInvitation(id,workspaceId), UNIQUE(intentHash), 진행 상태별 합집합(RESERVED/RUNNING/WAITING/UNKNOWN/READY/HOLD)에 addressHash, invitationId 각각 부분 UNIQUE. COMPLETED 초대 ID 부분 유일. (state,leaseUntil), (authority,providerRef)로 점유와 대사 대상을 찾는다. CHECK 세 해시 형식, 순번·버전, 비공백 authority와 존재하는 외부 식별자, READY·COMPLETED의 subject 필수, 처리권·완료 컬럼과 상태 일치. 수행자 입력 원문 없이 **검증된 재제출**과 공급자 결과 조회가 필요하다. 공급자가 소유하는 비밀번호·증명은 복제하지 않는다. CREATE는 id, VERIFY는 (id,phase,attemptNo)에서 유도한 고정 비밀 아닌 작업 키로 호출한다. 조회는 원 키로만 한다. providerRef는 현 단계의 참고값이며 앞선 생성은 id로 대사한다. providerRef 자체만으로 유일성·본인임을 추론하지 않는다. 외부 응답에 식별자가 없고 원 키 대사도 불가능하면 연동을 차단한다.
- CHECK phase=CREATE이면 attemptNo=0, VERIFY이면 양수, revision ≥0, issueOrder >0, expectedRevision ≥0. leaseUntil은 RUNNING일 때에만 존재하고 COMPLETED만 userId와 completedAt이 모두 존재한다. 완료 이외에는 둘 다 NULL이다. userId는 같은 초대 소속의 검증된 사용자여야 한다. 시도 생성 ≤ 완료 = 초대 사용 시각을 같은 T에서 대조한다. subject·providerRef는 아직 확인되지 않으면 NULL이며 값이 있으면 공백을 금지한다. WAITING에서 주체를 아직 모를 때는 원 생성 작업과 시도를 공급자가 분리 불가능하게 결합했다는 검증이 필요하다. subject는 한 번 확인되면 다른 주체로 변경하지 않는다.
- 발급자·주소·원 가입 시도·현재 기기에 결합된 별도 소유 확인만 VERIFY로 받는다. WAITING 재개 전 외부의 비소모 본인 확인을 거치고, 같은 확인의 중복 요청은 원 작업 조회로만 처리한다. 발급자에게 확인한 번호가 현재 attemptNo와 같으면 원 작업 조회만, 작으면 폐기한다. 이전 호출이 없거나 미성립이 확정되고 더 큰 번호일 때만 WAITING에서 그 값과 VERIFY를 함께 기록한다. FE가 번호를 지정할 수 없다. 동일 번호의 자격 교체 금지와 순서·범위 보장이 없으면 이 VERIFY 방식은 Q-004/027에서 차단한다. 증명 원문·암호·메일 링크는 저장하지 않는다.

| 전이 | 허용 조건과 복구 |
| --- | --- |
| RESERVED → RUNNING / CLOSED | 예약 T에 주소·초대 점유. CREATE 전 원 시도·입력 재확인 후 선점. 선점 전 장애는 같은 키와 본인 입력으로만 재개. 취소·만료·장기 방치 시 미호출 확증과 원 실행자 차단 후 조건부 종료 |
| RUNNING → WAITING / READY / UNKNOWN / CLOSED / HOLD | CREATE의 별도 확인 필요 또는 VERIFY의 확인 미성립 확증은 WAITING, 검증된 주체·수신 주소 소유 확인은 READY. 호출 가능성 후 유실·lease 만료는 UNKNOWN. 전체 외부 효과 없음이 입증돼야 CLOSED. 기존 생성 효과가 남고 초대 폐기·귀속 충돌이면 HOLD |
| WAITING → RUNNING / HOLD | 같은 시도의 유효한 별도 증명을 새 VERIFY로 선점, 초대 폐기·증명 사용 불가·연결 모호 시 대사 보류. 새 CREATE/발급 순번 갱신 금지 |
| UNKNOWN → READY / WAITING / CLOSED / HOLD | 원 phase·작업의 조회로만 판정. VERIFY 미성립이어도 CREATE가 남으면 CLOSED 불가. 늦은 접수가 가능한 동안 UNKNOWN 유지. 확인된 고립 효과는 HOLD |
| READY → COMPLETED / HOLD | 본인 재검증과 현재 초대·권한 검사를 통과한 최종 T 또는 공급자 성공 뒤 수락 불가. 일시적인 최종 T 실패는 READY 유지 |
| HOLD → CLOSED 또는 READY | 고립 자격·주체 충돌은 대사로 무효과/안전한 정리를 입증한 후만 점유 해제. 여전히 유효한 원 초대와 동일 주체를 입증한 경우에만 READY. 철회·만료 초대 부활 금지 |

COMPLETED·CLOSED는 종결이다. 초대 회수 시 진행 중인 외부 처리 결과는 위 상태로 별도 수습한다. 이미 사용자나 다른 소속이 있는 자격을 보상 삭제하지 않는다. 승인된 대사 방법이 없으면 HOLD/UNKNOWN을 유지하고 해당 주소의 신규 확정을 차단한다. 발송·인증의 지연 결과로 접근 권한을 부여하지 않는다. 기존 계정 수락은 주소/초대 점유도 대조해 다른 미종결 신규 시도와 충돌하면 최종 확정을 보류한다. 05는 대사를 기다리지 않고 해당 초대 접근을 먼저 차단한다. 이전 단계 잠금이 필요한 점유 정리는 별도 T에서 순서대로 진행한다. WAITING이 원래 증명의 유효기간을 늘리지는 않는다. 기한·소유 검증·원래 순번을 확인할 수 없으면 수락 보류 후 대사한다.

매 전이는 (id, state, revision, phase, attemptNo) 조건부 1행과 revision+1·updatedAt 갱신이다. RUNNING 진입 때만 새 leaseUntil, 결과 채택은 유효 처리권에서만, 이탈 시 기한 제거, 만료 수습은 반대 시각 조건을 쓴다. 처리권을 잃은 호출의 뒤늦은 성공은 원 작업 대사 자료로만 쓴다. UNKNOWN·HOLD 장기 점유는 비밀 없는 작업 참조로 추적하고 기한 경과만으로 해제하지 않는다. WAITING·READY의 사용자 재진입은 같은 원 키·입력·기기와 별도 최신 본인 확인이 필요하다. 키나 입력이 유실되면 새 키로 이어 붙이지 않는다. 이미 COMPLETED면 로그인과 NAV로 확인한다. 미완료면 원 작업 대사로 안전한 종료가 증명될 때까지 해당 신규 가입을 제한한다. 임의 계정 삭제·세션 발급이나 새 복구 API를 추가하지 않는다. 대사자는 주체 확인과 처리 상태까지만 갱신한다. 원 요청이 사라졌으면 READY에서 멈추고 기기·세션·소속은 현재 수신자가 재검증된 04에서만 함께 확정한다.

<a id="access"></a>
## 3. 공개 port와 판정 순서

단일 NestJS modular monolith 안의 제안이다. presentation은 경로·DTO·헤더·인증 guard·안전한 오류 변환을 맡는다. domain은 전이와 유효 범위, application은 요청자·권한·공동 확정, infrastructure는 Prisma·SQL 잠금·공급자 adapter를 맡는다. application 간에는 아래 값과 추상 TransactionContext만 전달한다. 다른 모듈의 repository·Prisma client·Supabase 응답·HTTP 객체를 노출하지 않는다.

04의 조정자는 Workspace의 초대 수락 use case다. Auth의 일반 가입은 Workspace의 InitializeOwner를 쓰되, 두 명령을 서로 호출하지 않는다. DI는 상위 조립부에서 하위의 독립된 Auth 자격·세션 port, Workspace 관계 port, Projects 원본 조회 port를 주입한다. Project 생성도 Workspace 참여 기록 port로 검증된 같은 T의 신규 프로젝트를 전달한다. 원본 조회는 호출한 업무로 되돌아가 권한을 다시 요청하지 않는다. 읽기에도 동일한 읽기 context를 전파한다. 세 모듈의 상위 명령을 서로 import하거나 guard에서 먼저 읽은 값으로 확정을 생략하지 않는다.

| 소유 application / 공개 port 후보 | 입력 → 반환·참여 조건 |
| --- | --- |
| Auth / CurrentSession, VerifiedRecipient, InvitationRegistration | App 세션 및 발급 세대 → 활성 User.id·사용 가능 여부와 필요한 경우 [검증한 내부 세션 세대](AUTH.md#payment-session)만 전달한다. 원격 처리 전 재검사는 원 세대의 현재 유효 여부로 제한한다. VerifiedRecipient는 특정 수신 주소의 본인 검증 결과만 준다. 초대 전용 등록은 외부 E와 내부 자격 확정 T 분리. User 생성·조회는 User 소유 port |
| Workspace / InitializeOwner | 일반 가입의 검증된 시도·User.id·신규 계정의 정규 주소 비교 근거·허용된 표시값·공동 T → PERSONAL 공간, OWNER JOINED 소속, 사람 Actor와 최초 이력과 accessRevision을 확정해 W·M·Actor ID 반환. [5-8 초기 사전](CLIENT.md#ports)을 적용할 때는 일반 가입 조정자가 반환받은 새 공간 ID로 동일 T에서만 초기화한다. [5-18 최초 공급](INVOICE_SETTINGS.md#initialization)도 반환한 W·M·사람 A와 같은 T로 일반 가입 조정자가 Clients 단계 다음에 요청한다. Workspace가 Invoices를 역호출하지 않는다. 둘 중 어느 단계가 실패해도 전체 로컬 가입 완료를 되돌린다. 초대 수락·재로그인은 제외한다. [현재 onboarding](../../../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-onboarding.repository.ts)의 표시명 기반 기본 이름/Untitled Workspace 사용 후보. 전체 Owner 중 첫 행을 재사용하는 로직은 시도별 중복 방지로 부족 |
| Workspace / RequireAccess, EligibleMembers | 검증한 계정·대상 공간·동작·기대 소속과 revision·프로젝트 및 하위 ID·T → 현재 membershipId, role, scope, accessRevision, 필요 시 actorId·허용된 후보. 거절은 부분 집합 쓰기 없이 전체 실패 |
| Projects / ProjectScope | 동일 공간·projectIds 전체·목적·T → 실재·소유 공간·참여 가능 상태와 표시명. Workspace의 범위와 교차한다. 다시 Workspace를 재귀 호출하지 않는다 |
| Workspace / WorkContext, Company / SetupSummary, Profile / Display | 활성 소속·공간·조회 문맥 → 해당 공간의 최소 이름·설정 판정과 허용되는 표시값. 05의 대상 표시는 같은 T에서 현재 표시 근거를 보호해 재판정한다. 원본 변경과 경합을 제어하지 못하면 확인값 기반 회수 이행을 보류한다. 회사/개인 설정은 각각 5-6/7이 소유 |

**호출자 검증**은 매번 활성 사용자·세션 → 현재 JOINED와 공간 → 역할/기능 → 프로젝트와 대상 부모 → 업무 상태 → 하위 ID 전체 순이다. 일반 가입의 활성 Owner는 해당 공간의 팀 관리 가능, 비초대 일반 소속은 팀 명단만 읽을 수 있고 팀 관리는 할 수 없다. 그 밖의 N/J 업무는 각 소유 계약의 읽기·쓰기 조건을 적용한다. 구 ADMIN/MEMBER가 비초대 일반 소속인지 근거가 없으면 새 업무 접근을 보류한다. 초대 역할은 [NAV 권한표](../API-SPEC/NAV_API.md#work-rights)를 적용한다. 업무 도메인이 평가할 상태·금액·쓰기 가능 조건을 공통 port가 대신 승인하지 않는다. 소속·권한의 기대 판본은 [업무 문맥](../API-SPEC/COMMON.md#access)을 적용한다.

- 후속 5-5는 파일의 현 부모·공간·프로젝트 접근을 발급과 실제 제공 때 검사한다. 5-6은 일반 초기 설정과 초대 입장을 구분하고 팀 이메일 제안을 02로 자동 실행하지 않는다. 5-7은 표시 이름·이메일만 제공한다. 고객·프로젝트 생성은 초대 제한을 검사하고 5-9는 생성 시 초기 Owner 관계도 같은 T에 넣는다. 5-10 담당·하위 작업·댓글, 5-12 수동 시간과 타이머는 팀 행을 재검증한다. 문서·계약·청구·입금·검색·집계도 원본과 대상별 권한을 다시 확인한다.
- 신규 배정과 현재 표시는 분리한다. 저장된 assigneeId·memberId와 작성 Actor·활동의 당시 이름은 보존한다. 회수 시 현재 담당자 조회는 null, 전역 시간 목록은 Former member, 프로젝트·작업 상세는 각 화면의 대체 표시, 이미 보존한 활동명·청구 시점값은 그대로다. 미변경 참조의 유지와 새로운 배정/명시 해제를 구분한다. 과거 참조의 열람자 본인도 현재 업무 권한이 있어야 한다. 현 task edit는 전체 draft의 assigneeId를 다시 검증하므로 회수된 ID를 그대로 제출하면 재선택/명시 해제가 필요하다. 기존 업무 조회 자체에서 일괄 해제하지 않는다. [5-10 실제 전환안](../API-SPEC/TASK_API.md#api-task-04)은 목의 전체 재전송을 중단한다. 미제출이면 이전 M을 유지하며 해제는 null, 명시한 ID는 같은 값이어도 최신 후보를 검증한다. 하위도 같은 원칙이다. 5-10 상세에서 현재 표시 불가 시 이전 M 식별자를 노출하지 않고 assigned로 지정 유무만 구분한다. 새 후보와 현재 노출은 같은 P와 표시 허용 범위에서 다시 검사한다. [시간](TIME.md#time-ports)의 수행 M은 입력 Actor와 다를 수 있다. 기존 시간에 남는 수행 ID는 표시·집계용이며 같은 사람의 새 M을 연결하지 않는다.

[5-23 연결의 이전 승인자](SCHEDULING.md#calendar-schema)를 보호할 때 Scheduling은 요청자의 RequireAccess와 구분해 Workspace 공개 조회 RequireGrantMember(ctx,W,원 M,원 A,기대 소속 판)를 사용한다. 이 port는 미리 보호할 User.id를 내부 계획에만 제공하며, 잠금 뒤 원 M의 W·User·JOINED·원 역할 O·판본과 유일 사람 A 일치 여부만 판정한다. 다른 사용자의 로그인 자격을 대신 제출하지 않는다. Auth/User의 활성·차단 순번 비교와 동일 transaction에서 필요한 사람만 잠근다. 비교 결과만 내부에서 소비하고 계정·팀 명단 조회권을 부여하지 않는다. 연결자와 요청자가 다르면 두 사람을 먼저 정렬한다. 회수는 기존 업무 자료나 연결을 삭제하지 않는다.

해당 검사로 현재 O의 쓰기 권한을 대신할 수 없다. 원 승인자와 독립된 공간 위임이 입증되면 원 사람의 계속 로그인·역할을 사용 조건에 넣지 않는다. 회수·재가입은 새 M이며 구 승인 시도의 실행이나 결과를 인수하지 못한다. 현재 Owner 이전·제거 명령은 없고 역할 상실 후 복구는 이행·향후 변경에 대한 방어 조건이다. 원 판본과 차단 순번은 회수 후 역행·재사용할 수 없다.

<a id="atomic"></a>
## 4. 확정·장애·경합 대조

기존 [TransactionManager](../../../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)는 context 전달 기반이다. 신규 경로에서 T 필수 port는 context 없이 독립 client로 대체하지 않는다. [인증 확정 순서](AUTH.md#commit)를 확장한다.

1. 선조회한 값으로 필요 키 집합을 구해 정렬된 주소·주체·scope·명령 잠금 → 일반/초대 가입 시도 → 해당 challenge·operation → User·자격·대상자 표시 원본 → Workspace → WorkspaceMember → 초대 → [5-9 순서](PROJECT.md#atomic)의 보드·프로젝트 원본·접근 관계·태그·연결 → 업무 대상 → 기기·세션 → 확인 영수증·이력 순으로 필요한 것만 획득한다. 그룹 안은 고정 종류·UUID 순, 다중 사용자 포함. 초기 팀을 함께 만드는 프로젝트 생성 등 동일 공간의 권한 변경은 Workspace 행 배타, 해당 업무 쓰기는 같은 공간의 공유 잠금 후 현재 자격과 대상 소속·관계를 재검사한다. **기기·세션까지 확인하기 전에는 확정하지 않는다.** 선행 키가 달라지면 중단 후 처음부터 다시 얻는다. 신규 자식 생성은 부모 확정 T 안에서만 수행한다.
   - 아직 없는 주소·명령 행은 SELECT만으로 잠글 수 없다. [Auth와 동일한](AUTH.md#commit) 정렬된 transaction advisory lock 후보로 점유한 뒤 READ COMMITTED의 새 조회로 두 가입 테이블과 폐쇄 주체·미결 작업을 함께 확인한다. 자기 시도는 동일 키·입력·대상 결합일 때만 재개한다. subject가 뒤늦게 확인되면 결과 T에서 전체 키 집합을 다시 얻는다. 첫 생성은 유일 인덱스와 함께 보호한다. Auth 기존 저장소가 단독으로 여는 transaction은 이 T를 대신할 수 없다.
   - 계정·자격 및 대상 M을 변경하지 않는 업무는 관련 행을 공유 잠금으로 검증한다. 변경·회수는 처음부터 필요한 대상만 배타로 잡고 승격을 피한다. 동일 사용자 세션은 쓰기 확정 시점까지 공유, 회전·로그아웃·정지 쪽은 변경 잠금이다. 활성 기기·세션·세대·만료 경계와 대상 판본 검사 실패 시 이 T의 선행 쓰기도 전부 rollback한다. 공간 잠금은 W별로만 잡고 타 공간을 함께 잠그지 않는다. 02/04/05와 직접 참여 추가·범위 변경은 그 W 안에서만 직렬화된다. 일반 업무끼리는 부모·대상 변경이 겹치지 않으면 공간 공유 잠금으로 병행한다.
2. 잠금 후 최신 상태와 실제 시각·기대 판본으로 조건부 저장한다. 변경 0건·UNIQUE 충돌은 rollback 후 동일 의도와 타인 충돌을 재판정한다. 교착·직렬화 실패는 외부 효과 없는 T만 제한 재시도, commit 여부가 불명이면 원 키로 결과부터 확인한다. GET은 일관된 읽기 snapshot에서 권한·명단·집계를 조합하고 취소/실패 시 쓰기·outbox가 없다. 응답 직전/이후 회수는 이미 전달한 바이트를 되돌리지 못한다. 권한 변경의 쓰기 T는 잠금 후 최신 행을 읽을 수 있는 READ COMMITTED와 명시 잠금 후보를 사용한다. 목록/권한의 다중 조회는 동일 읽기 문맥의 REPEATABLE READ 후보다. 같은 스냅샷의 재조회로는 이후 회수를 감지할 수 없다. 응답 직전 별도 최신 읽기에서 각 경로가 요구한 자격·상태를 재검사한다. 인증된 공간 조회는 계정·세션·세대·활성 소속·권한 판본과 유효시각을 검사한다. 공개 초대 조회와 무소속 진입에 활성 소속을 요구하지 않는다. 01은 필터·setup의 만료 경계와 허용 표시값까지, 03은 초대 귀속·상태·기한도, NAV는 선택 후보와 무소속도 다시 확인한다. 일치하지 않으면 결과를 버리고 새 R로 제한 재조회하거나 거절한다. 이후에 일어난 변경은 다음 요청에서 판정한다.
3. 동일한 T에 속한 소속, 초대 사용/제안, Actor, 필수 이력, 선택적 전달 예약, 필요한 신규 User·자격·기기·세션 전부가 성공해야 확정한다. JWT 준비 실패도 미확정이면 rollback, 쿠키·응답은 commit 이후에만 전달한다. 이전에 독립 확정한 계정·초대·로그인과 외부 E는 rollback 대상에서 제외한다.

| 순서·경합 | 선행 확정과 뒤 요청의 판정 |
| --- | --- |
| 02 두 건 / 02와 05 | 공간 잠금과 주소 부분 유일로 첫 신규만 pending. 기존 만료도 제거 전 중복. 05가 먼저 회수한 뒤 최신 명단을 다시 확인하여 새 공간 판본으로 명시한 의도면 새 소속·초대 ID, 지연 05는 이전 대상 한정. 메일은 위 전달 규칙 적용 |
| 일반 02·소셜 교환과 초대 가입, 여러 공간 동시 수락 | 동일 주소 잠금 아래 **두 시도 테이블 모두** 진행 점유·현재/폐쇄 주체를 검사한다. 서로 다른 테이블의 부분 키만으로 보장되지 않는다. 먼저 진행 중이면 대기, 완료 후에는 검증된 기존 로그인으로 각 초대를 다시 판단한다. 일반 가입이 먼저면 그 초기 공간만, 초대 가입이 먼저면 Owner 생성 없음. 서로 다른 초대와 동일 계정의 서로 다른 공간 수락은 각각 유효한 경우만 가능 |
| 04와 05·만료·두 탭 | 잠금 후 기한 전 하나만 usedAt과 JOINED를 확정. 먼저 제거/만료면 수락 불가. 수락 뒤 도착한 미수락 취소는 예상 revision 불일치로 거절하고 최신 소속의 회수는 별도 확인. 늦은 수락은 새 계정·쿠키를 만들지 않는다 |
| 04와 로그인·정지·탈퇴 요청 | 기존 수락은 해당 App 세션을 잠금 후 현재 세대와 활성 User까지 재검사. 정지/삭제·세대 회수가 먼저면 거절, 수락이 먼저여도 이후 차단은 매 접근에서 유효. SETTINGS-12는 해당 세션만 종료한다. SETTINGS-12의 원 세대 회수가 먼저면 그 세대로 04를 완료하지 못한다. 04가 먼저라면 확정 소속은 남긴다. 다른 기기·소속은 별도, 확인 기록 자체로 소속을 삭제하지 않음 |
| 신규 등록과 로그인·비밀번호 변경 | 최초 외부 호출 전에 받은 issueOrder를 유지한다. 동일 주체에 적용되는 Auth의 authCutoffOrder·passwordFenceOrder·미결 변경·해당 슬롯 lastAuthOrder와 비교해 오래된 발급을 거절한다. 진짜 최초 신규는 기존 슬롯·자격이 없어 초기값에서 시작한다. 다른 내부 계정의 자격·변경 이력이 발견되면 그 계정으로 발급하거나 병합하지 않는다. 새 세션은 최초 세대로 시작하고 유효 세션 행을 재사용하는 새 로그인만 loginVersion을 증가시킨다. 기존 수락은 세대를 바꾸지 않으며 로그아웃·기기 종료·같은 슬롯 재로그인으로 앞선 세대가 무효면 거절한다. 계정 재활성화도 이전 cutoff·회수된 세션을 되살리지 않는다. 기존 계정의 추가 인증/메일 제한 문맥으로 04를 승인하지 않음 |
| 소속/프로젝트 회수와 업무 저장 | 업무가 먼저면 그 이력과 참조 보존. 회수가 먼저면 이전 권한·재가입 전 소속·종료 관계를 새 담당자·타이머·시간 저장에 사용 불가. 다른 공간·세션은 유지. refresh로 원래 권한을 복구하지 않음 |
| 외부 성공 뒤 DB 실패·결과 소실 | 전용 작업 키로 공급자 대사 후 동일 주체·새 본인 검증과 현재 초대 조건 하에서만 READY를 재개한다. 이미 확정됐으면 로그인 후 현재 소속 확인만 한다. 재시도로 비밀 응답 재생·만료 회피·중복 사용자 생성을 하지 않는다 |

<a id="migration"></a>
## 5. 전환·확정 조건

1. 실제 데이터의 공간별 사용자 중복·누락, 이메일 비교 충돌/별칭·기한, OWNER와 ADMIN/MEMBER의 출처, 가입 시각, 사용자-소속-Actor·조직·즐겨찾기·업무 참조를 읽기 전용으로 **향후** 조사한다. 이행 불명은 격리한다. 기존 FE fixture 문자열·고정 날짜·비밀번호를 실데이터로 이관하지 않는다.
2. 먼저 enum과 nullable 보조 컬럼·새 테이블을 단계 도입하고 실제 가입 근거가 있는 행만 JOINED로 보정한다. 기존 findFirst/findMany 및 `workspaceId_userId` 고유키 의존 가능 경로와 null 불가 타입을 사용하는 모든 생성·sidebar·snapshot·Actor 옵션·일반 업무·관리 경로를 전환한다. 기존 소속 존재 검사나 구형 앱의 쓰기가 남을 때는 pending·회수·재가입을 활성화하지 않는다. 조직과 generic Object/List 경로로 우회할 수 없어야 한다.
3. 기존 (workspaceId,userId) 전체 UNIQUE를 내리기 전에 새 부분 UNIQUE와 CHECK 검증, JOINED 조회·동시 쓰기 보호, ID·FK·역참조 대조를 마친다. 선택 프로젝트는 실제 5-9 원본과 복합 FK 연결 후만 활성화한다. 일반/초대 주소 점유, 정상/제한 세션, 메일 인계 등은 대응하는 양쪽 소비자가 전환된 뒤 열어야 한다. 새 인덱스는 쓰기 비용과 실행계획·중복 인덱스 확인 후 채택한다.
   - enum 추가와 해당 값 사용을 분리한다. 보조 열을 nullable로 도입한 뒤 구형 쓰기를 중지하고 남은 행을 재검사한다. state·revision·accessRevision을 채워 필수화하고 수동 SQL의 updatedAt도 맞춘다. role·joinedAt 기본 제거와 userId·joinedAt 및 Prisma의 User 관계 optional 전환을 함께 준비한다. Prisma client 재생성·기존 null 불가 DTO 매핑·새 읽기 배포 뒤에만 이전 제약을 해제한다. 부분 유일 인덱스·CHECK·열 지정 SET NULL은 실제 사용 버전의 표현 가능 범위를 대조하고 누락분을 별도 SQL·카탈로그로 관리한다. 전체 쌍 findUnique/upsert를 부분 유일 조회로 간주하지 않는다.
   - FK 순서는 기존 User/W/M/Actor 검사 → M의 공간 복합키 확인 → 초대·이력 → 초대 가입 시도다. 5-9가 제공하는 프로젝트 복합키 이전에 관계 FK 없는 쓰기를 열지 않는다. 기존 사용자 공간 생성·직무 선택·기본 sidebar·generic snapshot/옵션·즐겨찾기 경로는 새 port로 이행하거나 전환 대상에서 격리한다. 구형 생성이 이력·주소·세대를 누락하거나 첫 Owner를 신규 가입 완료로 오인할 수 있으면 병행 쓰기를 중지한다. [07의 이행 기준](AUTH.md#b05-migration)에서 누락 세대·세대 0은 사용 금지다. 기간만 정해 구형 자격을 받지 않는다. 구 발급별 입증과 별도 승인·소비 계약이 필요한 예외는 [10·11](#b07-access) 범위에서 닫는다. 이행 중에도 소속 헤더가 잘못된 세대를 보완할 수 없고, 구 JWT가 기대 소속·판본 검사를 생략할 근거도 없다.
4. 이행 실패 시 신규 발급·수락·권한 쓰기를 중지하고 이력/점유·외부 성공을 보존해 대사한다. 재가입 이력이나 NULL이 생긴 뒤 구 UNIQUE·NOT NULL·구 권한 판정을 단순 복구하지 않는다. 복원본 검증·안전한 재이행 전까지 구 조회 우회를 차단한다.
5. 구현 전 [DB07](COMMON.md)과 [C10](../API-SPEC/COMMON.md#comments)을 적용한다. 위 업무 설명·컬럼 단위/NULL/기본/참조, enum별 전이, 제약·인덱스의 이유와 삭제 의도를 Prisma 한글 설명과 일치시킨다. migration의 COMMENT ON TABLE/COLUMN과 실제 카탈로그의 obj_description/col_description, FK 동작·부분 조건·타입·기본값을 비교한다. 이번 작업은 정적 설계다. Q-003/004/005/027의 [잔여](../../OPEN_QUESTIONS.md)와 실제 경합·복구·성능 검증 전에는 계약을 확정하지 않는다.

### 5-11 협력 경계 · 템플릿 적용 중 원본 변경

Workspace 소유 [WorkspaceTaskSourceRevision과 참여 순서](TASK.md#apply-generation)는 5-11에서 정의한다. 도입 뒤 공간 생성 T에서만 초기화하고 기존 공간 초대·재가입으로 초기화하지 않는다. 소속·프로젝트 접근 변경을 검증하는 accessRevision과 수명·증가 주체가 다르다. Tasks·Projects·시간 저장 조정자는 공개 port로 자기 transaction을 전달한다. Workspace가 이들 모듈의 저장소를 조회하지 않는다. [시간 최초 확정](TIME.md#time-atomic)은 수동·타이머 모두 참여하고 재생·조회·실패에는 증가하지 않는다.

<a id="work-read"></a>
### 5-4 재검토 보충 · 접근·결과 경계

- TEAM-01·03, NAV-01은 단일 조회가 가능하면 최종 권한까지 같은 SQL에 결합한다. 다중 관찰이면 RR READ ONLY 종료 후 별도 RC READ ONLY 한 SQL로 권한과 실제 반환 투영을 재검사한다. 각 공개 query port가 동일 TransactionContext에서 소유 투영을 제공하고 최종 조합은 소유 모듈이 공개한 SQL 함수/뷰를 한 문장 안에서 읽는다. 내부에서 새 snapshot을 읽는 volatile 함수나 여러 RC SELECT의 마지막 값 합성 금지. 공통 조합이 불가능하면 해당 다중 조회를 열지 않는다. 마지막 문장 이후 회수까지 보장하지 않는다.
- TEAM-01은 view별 가시 행·정렬·선택 가능·마스킹·표시 원본·제거 확인값·만료와 total 또는 setup의 존재 판정을 비교한다. setup은 권한 범위의 비Owner pending(미만료) 또는 joined 존재만 검사한다. TEAM-03은 서명 귀속·상태·기한·허용 표시 정보만, NAV-01은 지정 여부·현재 후보 순서와 선택 결과·회사 설정·프로젝트 범위·무소속까지 확인한다. accessRevision 하나로 표시명·계정 정지·시각 경과를 검출할 수 없다. 변동 시 원 응답을 버리고 한 번 새 조회, 계속 변하면 503으로 실패한다. 자격 상실·대상 은닉은 개별 오류를 우선한다.
- [공통 제한 진입점](COMMON.md#identity-commit)에서 02·05의 [apply/result](../API-SPEC/TEAM_API.md#team-outcomes)는 같은 키를 각각 배타/공유 선점한다. 결과 전용 경로는 현재 인가와 확정 사건 일치만 검사한다. apply는 완료 판정 후 새 실행에 한해 02의 기대 W 판본 또는 05의 대상 기대판·표시값을 비교한다. 입력은 원격 실행 전에 묶어야 하는 04 new와 달리 내부 한 T에서 사건과 함께 최초 확정된다. T 이전 지연·rollback 때 키가 선점된 것으로 보지 않는다. 02·05 별도 BOUND 원장을 늘리지 않는 비용으로 불명 중 입력 교체를 제한한다.
- 새 일반 가입은 INITIAL_OWNER(판 0)·동일인 M/A, 02는 INVITED(0)·PENDING 1·초대 1·신규 사람 Actor 0·정확한 선택 순서와 예약, 04는 같은 M의 ACCEPTED(+1)·초대 사용·JOINED·현재 사람 Actor 정확히 1, 05는 이전 상태별 CANCELLED/REVOKED(+1) 한 사건·소속 종료·관련 활성 관계 전체 종료를 양쪽에서 검사한다. 04 new만 자격·표시 초기값·발급과 원시도 완료까지 묶는다. 각 T의 W 판본은 정확히 +1, DIRECT 추가는 5-9의 판 증가·DIRECT_ADDED·프로젝트 결과로 증명한다. 이력 재구성 시 소속 사건만 세어 현재 판본과 비교하지 않는다. 예상한 소속·선택·관계와 같은 수의 다른 대상도 거절한다. 기존 가입자 회수 시 사람 Actor와 과거 기여는 보존한다. 미가입 회수에 가입시각·사람 Actor를 만들지 않는다. [외부 처리권과 복원](AUTH.md#identity-final)은 초대 가입 및 전달에도 적용한다.

**실제 SQL과 적용 비용.** 최종 인가에서는 한 문장의 statement_timestamp()를 공유하고 이미 기한이 지난 초대·세션은 배제한다. 최종 한 문장 자체가 끝나기까지의 시간도 노출 창에 포함된다. 쓰기는 잠금 후 조건부 변경 직전과 commit 전 실제 시각·권한·기대 결과를 다시 확인한다. 새 키 선점 전에 02·05의 최신 O를 확인하고, result도 키 대기 후 현재 U·세션·M을 다시 검사한다. 결과 전용은 읽기와 키 보호뿐이며 뒤늦은 원 실행을 막는 취소 표지가 아니다. 정상 이력에서 원 결과가 없고 같은 활성 처리자 또는 허용 대상의 기대판이 이미 지났으면 TEAM의 미관찰 후 재개 조건을 따른다. 명단 기준 판 충돌을 해소한 새 명시 제출은 새 키를 쓴다.

예를 들어 W 하나에 M 1,000행, 활성 관계 5,000행, 표시 후보 1,000행이라면 한 번의 전체 투영에 원천 약 7천 행, 다중 관찰과 최종 재투영 두 번에 약 1.4만 행, 동시 20개면 약 28만 행이다. M별 관계를 먼저 모으고 계정/표시를 한 번만 결합한다. setup은 EXISTS, 03·05는 식별자, assignee/time은 허용 P 역색인, NAV는 U의 활성 후보로 좁힌다. 전체 표에 화면 한 페이지 한도를 적용하지 않는다. 1,000명을 정렬하면 n log₂n 약 9,966 비교, 1행 300바이트 가정 시 목록 0.3MB다. 실제 선택 ID 배열·UTF-8·Prisma 객체·직렬화·FE 메모리와 재검사 비용은 별도다. 인증은 해시·PK 단건과 슬롯 최댓값, 반복 시도 범위·처리권 만료 인덱스를 사용한다. 05가 하루 10만 건 확정되면 사건도 하루 10만 행과 PK·WAL·백업 비용이 든다. RR 연결을 반환한 뒤 RC를 얻어 풀 이중 점유를 피한다. 임의 캐시로 현재 판정을 생략하지 않는다. Q-026에서 실제 분포·동시성·대기/쿼리 제한·교착·정리량·풀 크기와 실패 복구를 검증한다.

### 5차 · 초대 전달의 최초 허가와 원 결과

1. **전환 조건**. 현재 02는 OFF다. 5-4의 실제 전달 후보를 열려면 Q-003·004·005·027의 발신 위임·자격·보존·공급자 근거를 먼저 확보한다. 그 경우에만 초대 접수 T에서 INVITED의 처리 M으로부터 원 User·사람 Actor와 O, 필요한 프로젝트와 역할 범위, 계정 authCutoffOrder·처리 M 판·변경 직후 W 접근 판을 [보호 이력](COMMON.md)에 초대 ID와 함께 고정한다. 해당 원본과 같은 타입, 동일 W, 한 접수에 한 근거다. 초대 대상의 판 0과 발신자의 판은 다르다. 주소·proof·기기 비밀은 추가 복제하지 않는다. 근거 누락 시 예약도 초대도 함께 rollback한다. 기존 OFF·이행 이력으로 새 위임을 만들지 않는다.
2. **최초 허가**. 선조회로 원 처리자·대상·접근 집합을 계획하고 4절의 계정·W·소속·초대·프로젝트 순서로 잠근다. PENDING·미사용·미취소·실시각 기한, 원 M/A·O·주소 귀속·필요한 J와 위임 연속성을 새 문장에서 검증한다. 계정 정지 후 해제·요구 권한 상실 후 복귀·새 M은 단절이다. 무관한 DIRECT 추가는 해당 판 구간이 보존된 경우에만 허용한다. 명시 위임을 허용해도 단순 refresh나 로그아웃을 다른 사람의 발신권으로 쓰지 않는다. 입증 불가는 허가·재예약 보류와 대사, 확인된 단절과 미호출은 STOPPED다. 수락·철회 상태는 이 처리자가 쓰지 않는다.
3. **경합**. 허가한 전이와 실행 근거는 같은 T에서 확정한다. [AUTH 7절](AUTH.md)의 commit 불명 제한과 위 상태표를 함께 적용한다. 호출 가능성이 생긴 후에는 소속·세션 상실이나 05 성공으로 미발송을 추정하지 않는다. 원 권한으로 새 발신하지 않고 시스템 대사가 동일 원작업의 결과만 반영한다. UNKNOWN에서 QUEUED로 가려면 이전 실행자·지연 제출까지 배제하고 같은 키 보장과 위임의 계속 유효함을 다시 확인한다. 다음 RUNNING에서도 2항을 반복한다. 보존·복원 때 근거가 끊기면 재개를 막는다. 02 result는 전달 상태를 바꾸지 않는다.

<a id="access-events"></a>
### 6단계 2차 · 공간 접근 판과 소속 사건의 대응

- 적용 중인 생성·초대·수락·종료·PROJECT-03은 각각 한 공간에서 한 대상 M의 판과 W의 판을 결정한다. 만료 시각 통과나 읽기만으로 사건을 만들지 않는다. 수락·종료 시 선택 관계 수만큼 증가시키지 않는다. 각 T에서 W를 먼저 잠근 뒤 대상 M과 처리자 M을 정해진 순으로 잠그고, 원래 판·기존 사건 끝·승인된 이행 기준을 확인한다. W 결과 판은 잠근 값+1, 새 소속은 0, 기존 대상은 +1이다. 둘 중 하나라도 상한 초과이면 업무 전체를 취소한다.
- 비부분 UNIQUE(workspaceId,resultAccessRevision)는 W별 역순 대사와 위임 이후의 구간 조회, 기존 UNIQUE(membershipId,resultRevision)는 대상별 순서를 담당한다. 시각 동률·서로 다른 M의 같은 판을 구분한다. 종전 광역 시각 색인은 기간 조사에만 쓴다. CHECK resultAccessRevision>0, DIRECT_ADDED이면 directProjectId IS NOT NULL, roleAtEvent=OWNER, resultRevision>0, 두 지문 NULL, 다른 종류는 directProjectId IS NULL과 기존 해시 규칙을 강제한다. CHECK 전체는 IS TRUE로 검사한다.
- (membershipId,directProjectId) → WorkspaceMemberProject(membershipId,projectId), 양쪽 RESTRICT. 별도 (membershipId,W) FK와 참여의 공간 FK가 같은 W를 보장한다. MATCH SIMPLE 생략은 다른 사건에만 허용한다. UNIQUE(directProjectId) WHERE directProjectId IS NOT NULL은 최초 참여 사건 중복을 막는다. 이 부분 키를 FK가 가리키지 않는다. 도입 전에는 해당 열을 비워 두고 5-9의 부모·참여 PK 준비 후 FK와 사건 경로를 함께 연다.
- P → DIRECT → 판 변경 → 사건과 생성 결과 순으로 같은 T에서 대조한다. 처리자가 다른 M이면 대상만 증가하고, 처리자의 허가는 자신의 변경 전 문맥으로 검증한다. 참여 source·프로젝트 생성 사람·발급 당시 OWNER·각 이전/결과 판·원 명령·필수 이력을 제한 함수에서 양방향 대조한다. 나중에 접근이 끝나도 사건은 현재 권한을 부여하지 않는다. 지연 검사는 원·새 키의 최종 관계만 본다. 원 결과 재생·취소된 T는 새 판과 사건 모두 0건이다.
- 이행 시 쓰기를 동결하고 기존 이력과 프로젝트 명령으로 입증되는 순서만 채운다. 과거 순서를 확인할 수 없는 공간은 검증한 현재 W/M·직접 참여 집합을 보호된 **시작 기준**으로 별도 식별한다. 과거 시각 정렬로 사건을 만들어 채우지 않는다. 기준 이전 위임의 연속성은 인정하지 않으며, 남은 미확정 효과의 대사 전 신규 허가는 중지한다. 기준 이후 W와 각 M의 구간·증감·종류·대상·최종값과 부모/사건의 양방향 일치를 확인한다. 공백·대체·기준 유실 시 재허가와 쓰기를 닫는다. 현행 외 여러 M을 한 번에 편집하는 동작은 도입하지 않는다. 도입하려면 이 유일성부터 다시 검토한다.
- 기존 사건의 불변성·권한·정리 규칙과 DB07 한글 설명을 적용한다. 원본·미종결 위임에 필요한 기간 및 복구 기준(Q-005) 전에는 삭제하지 않는다. 소속 이력의 새 종류를 TEAM-02·04·05의 재시도 결과나 초대 명단에 섞지 않는다.

<a id="b07-access"></a>
## 7-B07 · 기존 소속의 이행과 현재 접근 판정 · 2026-12-31 KST · 격리 범위 확정

[배정 10·11](../GOAL-WORK-ORDER.md#b07-contract) · [이행과 복구](../../BE-TODO/DB-SCHEMA.md#b07-runbook) · [수용 사례](../PLANNING-REVIEW.md#b07-gate) · [결정 범위](../../OPEN_QUESTIONS.md#b07-decisions). 사용자가 승인한 [B07-D1 A안](../../EXECUTION_PLAN.md#stage7-b07-confirmation)에 따라 이 절과 이 절에서 사용하는 사전·제약의 10·11 합성 자료 기반 내부 계약만 확정했다. 실제 귀속·정책·개방과 이 문서의 나머지 설계, 개별 HTTP 계약의 상태는 그대로다.

### 10 · 옛 행을 보존하는 기준

W는 Workspace, M은 WorkspaceMember, A는 사람 Actor, U는 User, P는 Project다. 한 U는 여러 공간·여러 가입 시기에 걸쳐 0..N개의 M을 가질 수 있고, 미가입 M에는 아직 U가 없다. M이 같은 사람인지 판단할 때 W와 U를 함께 대조한다. 같은 U와 W로 다시 가입해도 이전 M을 재사용하지 않는다.

| 대상 | 격리 확장과 최종 조건 |
| --- | --- |
| W 7→8열, M 7→11열 | [물리 사전](#dictionary)의 W.accessRevision과 M.state·addressKey·revokedAt·revision만 추가한다. 이행 중 모두 nullable·기본값 없음. 원래 M.userId·joinedAt·role과 원래 ID·시간·부모를 유지한다. 판정 후 W/M 판과 state는 필수이고 판만 신규 기본 0이다. M.userId·joinedAt과 Prisma의 M 쪽 User 관계는 선택으로 바꾸고 User 쪽 목록은 유지한다. role·joinedAt 기본은 제거한다. 기존 미판정 NULL을 0·가입으로 읽지 않는다. 원행의 updatedAt 변경만 허용하고 원값·변경 시각을 대조한다. |
| M의 세대와 주소 | 일반 구행은 가입·W/U 귀속·역할 근거가 모두 맞을 때만 JOINED다. 표시 이메일로 addressKey를 만들지 않는다. 미상 주소는 입증한 이행 행에만 NULL로 남기고 그 W의 초대 쓰기는 닫는다. 신규 주소·초대 역할은 기존 사전의 조건을 적용한다. 기존 전역 쌍 키는 같은 W/U의 JOINED 한 건과 W/주소의 점유 부분 키를 검증한 뒤에만 교체한다. FK는 비부분 (id,workspaceId)를 유지한다. |
| Actor 9열 | 가입한 현·전 M마다 같은 W의 WORKSPACE_MEMBER가 정확히 하나여야 한다. 사람 부분 UNIQUE는 최대 한 건만 보장한다. 가입 전과 미가입 취소는 사람 0, 가입 후 회수는 기존 사람 1을 보존한다. M과 A 양쪽 생성·변경을 묶어 T 종료 시 양방향 검사한다. SYSTEM·API_TOKEN·AUTOMATION의 필수 M 참조는 보존하며 사람 수·대행권에 넣지 않는다. 누락·중복·다른 W·다른 U·다른 M의 사람은 첫 행 선택·새 사람 합성 없이 보류한다. |
| Team 8열·TeamMember 8열 | 조직 그룹 원행과 팀별 직위를 그대로 둔다. 연결은 id·workspaceId·teamId·workspaceMemberId·role·joinedAt·createdAt·updatedAt 전부를 대조한다. 한 M이 그룹 0..N개에 있을 수 있다. 양쪽 (id,W) 복합 부모와 (teamId,workspaceMemberId) 중복을 검사한다. 행 수만큼 M을 만들지 않는다. 기본 그룹 부분 유일·PROJECT 팀·MANAGER로 Owner·일반 자격·프로젝트 참여를 정하지 않는다. |
| 기존 자식 | 즐겨찾기의 W·M·View 및 생성자/수정자, [기존 단일·복합 참조](#dictionary)와 업무 소유 W를 역추적한다. 서로 다른 W의 독립 FK가 각각 유효해도 실패다. 보존된 과거 이름·기여 이력·배정·시간을 덮어쓰지 않는다. 재가입 시 이전 그룹·즐겨찾기·담당·승인·명령 결과 권한을 복사하지 않는다. |

구 OWNER는 원 소유 관계의 출처, ADMIN·MEMBER는 비초대 일반 소속이라는 **독립 근거**와 허용 범위가 필요하다. 물리 role은 유지하고 유효한 매핑만 내부 판정에 쓴다. 근거의 최소 단위는 원자료 판·W·M·U·구 역할·승인한 업무와 프로젝트 범위·근거 식별자다. 한정한 시험에서는 동결 시 독립 작성한 합성 근거만 사용한다. 행별 예외를 담을 실제 원본·책임자·변경/폐기 기준이 없으면 실전환 불가다. 플랫폼 ADMIN, 초대 이메일, 표시 이름, 목 role, 첫 가입 시각은 대체 근거가 아니다. 공간당 Owner 한 명이나 사용자당 공간 한 개를 강제하지 않는다. 초기 참여자가 불명확하면 해당 생성을 보류한다.

이행한 W/M의 **시작 기준**은 실행·공간별 승인 명세로 구분한다. 현행 원본에는 접근판·사건 열이 없다. 이력이 전혀 없는 검증된 구 표본은 W=0, 각 M=0, 사건 0으로 한 번만 시작한다. 새 일반 가입은 별도 INITIAL_OWNER로 W=1, M=0이다. 양수 판이 있는 재실행·복원본은 독립 시작값과 이후 연속 사건을 검사하며 0으로 초기화하지 않는다. 기준을 잃은 0도 자동 승인하지 않는다. 과거 초대·수락·발급·회수를 소급 기록하지 않는다. 10에서 재가입·pending·회수 형태를 검사할 때는 독립 사본의 제약 표본만 쓴다. 실제 전이와 판 증가의 검증은 11이다.

**제약을 적용하는 순서**. 10의 미판정 W/M은 업무 조회에 들어갈 수 없다. 확장기에는 기존 쌍 UNIQUE를 유지한다. F에서는 판·상태를 필수화하고 [상태 조합](#dictionary)을 행 전체가 참일 때만 허용한다. nullable 비교 결과가 UNKNOWN인 채 통과하지 않게 한다. 사람 부분 키와 활성 쌍·주소의 세 부분 UNIQUE는 각각 최대 개수만 보장한다. 기존 전체 쌍을 내리기 전에 모두 검사한다. 승인된 원본이 없으면 주소 NULL 예외를 신규 생성에 적용하지 않는다.

- M의 사용자 연결은 새 Owner 생성 또는 미가입 초대 수락 때만 정한다. 확정한 W·U·M·사람 A의 연결, 사람 유형과 기존 표시 snapshot은 바꾸지 않는다. M과 A의 변경 전후 두 부모를 지연 검사하고 W·M을 정해진 순서로 보호한다. 스냅샷 이름이 같아도 부모 치환은 실패다. 독립 원자료와 현재 한 건의 일치는 별개다.
- 10에서는 합성 제약 사본에서만 미가입·종료와 재가입 모양을 확인한다. 11의 사건이나 후행 초대 부모를 선행 구현하지 않는다. 본체의 가입·변경 진입은 필수 부모와 검증이 함께 준비된 경우에만 해당 종류를 열 수 있다. D1은 제품 진입을 열지 않는다.

### 11 · 공개 application/query port

[공개 경계](#access)와 [Projects의 원본 확인](PROJECT.md#ports)을 적용한다. Workspace가 소속·범위·사건을 소유한다. 변경 조정자는 최상위 application이다. Auth/User의 활성 계정과 세션·기기·양수 로그인 세대·기한, Projects의 P 실재·공간·상태, 각 업무의 부모·표시 허용 조건은 소유 모듈의 공개 계약을 통해 확인한다. 내부에서도 미확인 값을 성공이나 빈 집합으로 바꾸지 않는다.

| 호출 목적 | 필요한 입력과 허용 결과 |
| --- | --- |
| WorkContext · 최초 문맥 | 신뢰된 App 주체와 선택 W, 살아 있는 조회 문맥을 받는다. 명시 W가 없을 때의 무소속과 지정 W의 거절, 자료 충돌, 조회 장애를 구분한다. ID만 바꿔 다른 W로 복귀하지 않는다. [NAV-01](../API-SPEC/NAV_API.md#api-nav-01)의 후보만 반환하며 복수 기본값·초기 설정 원본 미확정은 보류한다. |
| RequireAccess | 같은 주체·문맥과 서버가 고른 동작, W·기대 M과 그 판·필요한 P 및 자식 집합을 받는다. 확인된 W·M·역할·두 현재 판·범위와 필요한 경우만 A를 내부에 반환한다. 원본 U=M.userId, M.workspaceId=W, A.workspaceMemberId=M.id 및 A.workspaceId=W를 확인한다. 사람 ID를 반환하지 않는 호출도 모호한 사람 귀속으로 허용하지 않는다. 요청자의 role·A·계정 입력으로 대체하지 않는다. |
| EligibleMembers | W와 해당 목적의 접근 허가, P가 필요한 경우 실재하는 동일 W의 P를 받는다. [TEAM-01](../API-SPEC/TEAM_API.md#api-team-01)의 목적별 후보 ID만 산출한다. 역할·표시·주소·제거 확인값은 후행 소비자의 별도 조건이다. 후보가 비었을 때와 판정 실패를 구분한다. 쓰기 대상 집합은 한 건만 실패해도 전부 거절한다. |
| 변경 참여 | 원 처리자와 대상 M, 종류·원 의도/입력 근거, 필요한 기대판·전이 전 조건·타 모듈의 동일 T 근거를 구분한다. 호출마다 하나의 승인된 전이만 허용한다. 현재 접근 조회에 쓰기·자동 가입·재시도를 붙이지 않는다. 결과 확인은 원 처리자와 현재 자격을 확인하고 해당 명령이 허용한 최초 결과만 준다. |

위 표의 W·A·P는 공간·사람·프로젝트를 가리킨다. [공통 C02](../API-SPEC/COMMON.md#access)의 접근 등급 W는 현재 유효한 가입이다. N은 Owner와 입증된 일반 소속에 허용한 비초대 영역, O는 그 W의 현재 Owner, J는 **실재하는 특정 P**에 대한 접근이다. W·N·O·J는 서로 대체할 수 없다. 제한 자격·Admin 경로의 판정·이행 기준 세대 0은 업무 세션으로 쓰지 않는다.

| 가입 근거 | J 판정 | 참여·배정과 금지 조건 |
| --- | --- | --- |
| Owner | 해당 W의 모든 유효 P | FE의 전체 참여와 초기 DIRECT가 겹쳐도 M 하나다. 최초 DIRECT의 근거·판 증가는 생략하지 않는다. O가 필요한 관리도 다른 W에는 적용하지 않는다. |
| 입증한 비초대 일반 | 승인한 전체 또는 해당 P의 검증된 DIRECT 범위만. 전체를 입증하지 못하면 추정하지 않는다 | N이 O를 주지 않는다. 새 프로젝트의 생성 가능성과 생성 뒤 조회·배정은 별도다. 생성자와 최초 참여자가 다르면 [생성 전 검사](PROJECT.md#atomic)에서 새 P까지 조회 가능한 별도 근거가 필요하다. 기존 P의 DIRECT만으로는 부족하다. 자동 DIRECT를 추가하지 않는다. |
| Partner | 같은 W의 현재·향후 유효 P 전체 | 사용 완료된 초대와 현재 M이 필요하다. 숨긴 선택은 입력 유효성만 검사하고 개별 참여 행은 0이다. |
| Collaborator | 같은 W의 수락한 유효 SELECTED만, 0개 허용 | 원 선택 순서·종료를 검사한다. 다른 DIRECT나 과거 배정이 선택을 넓힐 수 없다. 잘못된 혼합 근거는 정상 자료로 사용하지 않는다. |

- PENDING·만료·미사용·취소·REVOKED는 J가 없다. 수락된 초대의 원 기한이 지나도 그 이유만으로 가입이 끝나지 않는다. 정지 계정은 관리 표시와 신규 선택을 구분한다. 신규 담당자·시간 후보는 해당 목적의 활성 참여자만, 수동 대리는 O만, 타이머는 본인만이다. J나 전체 P가 고객 상세·재무·이메일·파일·전체 명단 권한을 만들지 않는다. 검색·건수·선택지·결과·바이트도 각 부모와 현재 접근을 재검사한다.
- 참여·프로젝트 원본이 없는 시점의 11은 격리 시험 전용 동일 W 부모와 관계를 둔 경우에만 J를 긍정 검증한다. 빈 저장소·임의 P·호출자 제공 목록·Team.teamType=PROJECT로 접근을 열지 않는다. 유효한 원본에서 실제 0건일 때만 빈 결과다. 제품 Project·관계의 FK는 41, 선택지·생성은 42·43, 초대·수락·회수의 실제 명령·화면은 44~46의 책임이다.

**호출 결과의 구분**. W/M/A의 ID와 판, 역할, 업무 목적은 각각 검증한다. M의 가입 시기는 M.id로 구분하며 별도 로그인 세대 열을 M에 추가하지 않는다. 서버가 선택한 목적과 실제 P·업무 부모를 같은 문맥에서 확인한다. 세대·시간 예산·주체가 일치해도 호출자가 임의로 바꾼 목적을 허용하지 않는다.

- 최초 문맥은 명시한 W의 부재·타인·회수를 같은 은닉으로, 지정하지 않은 정상 무소속은 별도 결과로 준다. 유효한 후보 중 입증한 INITIAL_OWNER와 미완료 설정이 하나인 경우에만 그 우선순위를 적용한다. 기본 근거 불명·귀속 충돌과 원본 조회 장애를 구별한다. 승인한 전체와 확인한 DIRECT 집합은 서로 다른 내부 결과다. 집합은 ID 단위로 중복을 제거하고 SELECTED만 선택 순서를 갖는다.
- [후행 일곱 목적](../API-SPEC/TEAM_API.md#api-team-01)의 입력은 서버에서 제한한다. team·setup·initial-owner는 N이고 P를 받지 않는다. setup은 비Owner의 미만료 대기 또는 가입 존재만, initial-owner는 생성 가능할 때 한 명을 입증할 근거만 준다. 나머지는 실재 P와 J를 요구한다. project-team은 N도 필요하며 assignee·time은 업무별 조건을 추가한다. project 참여 표시가 관리 권한을 주지 않는다. 전체 명단의 표시 제약을 setup의 빈 결과나 모든 내부 접근의 거절로 바꾸지 않는다.
- 조회마다 인증 불성립, 현재 권한 없음/대상 은닉, 같은 M의 판 충돌, 근거 손상·조회 실패를 분리한다. 부재를 입증한 빈 후보만 정상이다. 작업공간 port는 HTTP status·오류 DTO·연락처·실제 제거 확인값을 생성하지 않는다. [결과 확인](../API-SPEC/TEAM_API.md#team-outcomes)은 원 소속의 현재 O를 먼저 검사한다. 다른 M은 원 결과를 상속하지 않는다. 확정된 같은 키·입력을 확인한 05는 종료된 대상의 원 완료를 복구한다. 새 실행이거나 미관찰이고 대상이 이미 회수된 경우와 구별한다.

### 판본·사건·회수의 일치

1. 주소·사용자 동일성, 현재 세션과 M의 세대, 요청자 M 판, 대상 M 판, 필요할 때만 기대 W 판을 각각 확인한다. 최초 문맥·수락 전 수신자에게 기존 M을 요구하지 않는다. W 변경은 문맥을 다시 읽을 이유다. 같은 M이 유효하면 무관한 W 변화만으로 모든 요청을 일괄 거절하지 않는다. TEAM-02 신규는 기대 W까지, 05 신규는 대상 판과 확인값까지 검사한다. 처리 M 판 불일치의 원 결과 예외는 [02·05의 원 키 계약](../API-SPEC/TEAM_API.md#team-outcomes)에만 적용한다. [04의 수락](../API-SPEC/TEAM_API.md#api-team-04)은 별개다. Auth가 입증한 현재 수신자·해당 초대·대기 M과 판·주소 점유·선택 전부를 확인한다. 서명이나 주소만으로 계정을 연결하지 않는다. 새 계정의 원격 시도·발급은 범위 밖이며 사용 완료 뒤 수락 결과로 업무 접근이나 자격을 재발급하지 않는다.
2. [소속 사건](#access-events) 12열의 처리 소속과 대상은 같은 공간이어야 한다. 새로 만든 M은 최초 Owner와 초대 모두 판 0이다. 기존 대상 M과 W는 전이당 각각 +1이다. 기존 가입 근거가 입증된 구 비초대 일반 M의 상태 변경은 비Owner의 JOINED→REVOKED만 가능하다. 초대 없이 그 M의 수락·취소를 만들지 않는다. Owner의 자기 제거·이전은 없다. 가입 전 회수는 CANCELLED, 가입 후는 REVOKED다. 활성 하위 관계 전체를 종료하고 기존 종료 시각·사용 기록·기여자는 보존한다. 새 가입은 새 M·새 A다.
3. W별로 시작값 다음부터 현재까지 매 판 한 사건, M별로 이행 기준 다음 또는 새 생성 0부터 현재까지 매 판 한 사건을 대조한다. 종류·역할·처리자·대상·확정 시각·이전/결과 판·실제 하위 집합과 원 업무 결과까지 양방향 확인한다. INVITED·ACCEPTED·CANCELLED·REVOKED의 두 지문은 각각 필수다. INITIAL_OWNER·DIRECT_ADDED만 둘 다 없다. 역할·주소·소유자·부모·과거 ID를 임의 갱신하지 않는다. 시각 정렬·최종 건수·부분 FK만으로 누락을 판정하지 않는다.
4. 계정 정지는 Auth/User의 차단선·세션 종료와 전용 사건으로 판정한다. 소속 제거와 다르며 해제해도 이전 세대는 살아나지 않는다. 계정 삭제 요청 확인은 해당 세대 종료이고, 실제 탈퇴·소유자 이탈·물리 삭제는 별도 결정 전 중단한다. 자연 만료·표시 변경·읽기·기존 성공 확인에는 W/M 증가나 가상 정지 사건이 없다. 현재 권한과 별개로 위임의 연속성을 증명하지 못하면 재허가를 막는다. 위임 이후 무관한 DIRECT로 판만 증가한 경우와 권한 상실 뒤 재가입·정지 뒤 해제를 구분한다. 이미 외부 호출 가능성이 생겼으면 회수로 미실행을 추정하지 않는다.
5. 11은 소속 사건·현재 접근 판정과 보호된 변경 참여를 검증한다. 사건의 directProjectId는 P 부모가 없는 구조에서 항상 NULL로 제한하고 DIRECT_ADDED를 막는다. 해당 전이의 긍정 시험은 독립 사본에서만 복합 부모와 FK를 먼저 연결한다. 12의 초기 공급, 13 이후 실제 인증, 15의 문맥 HTTP, 41~46의 실제 프로젝트·초대 원본을 조기 개방하지 않는다. 선행 부모가 필요한 사건은 시험 전용 원본과 함께 검사한다. 실제 부모가 없는 경로는 해당 종류·관계의 쓰기를 금지한다. 11은 공개 port의 합성 조립과 실제 소속 판정·저장 책임을 구분한다. D02가 다른 모듈의 저장소를 직접 읽거나, Projects의 원본 조회가 다시 Workspace 인가를 부르는 순환을 두지 않는다. 전용 사건으로 충분한 전이에 TransitionEvidence 복제·범용 이력 쓰기·별도 권한 캐시를 추가하지 않는다.

### 11 · 한 전이의 검산 단위

[물리 사건](#access-events)의 actorMembershipId는 처리한 **소속**이다. Actor.id를 쓰지 않는다. 아래의 이전 상태·이전 판은 잠근 원본과 독립 명세의 검사항목이다. 이벤트 열을 늘려 원본을 복제하지 않는다. 모든 성공은 같은 W에서 한 대상 M의 결과 판 및 W의 다음 판을 각각 한 사건으로 점유한다.

| 사건 | 처리 소속 → 대상 소속과 허용 전이 | 같은 변경에 반드시 대응할 근거 |
| --- | --- | --- |
| INITIAL_OWNER | 새 Owner 본인 → 본인. 새 W에서 JOINED 생성, W 1·M 0 | 최초 가입의 합성 확인과 사람 1. 이행 W 0 또는 재가입에서 생성 금지 |
| INVITED | 현재 O → 새 초대 M. PENDING 생성, M 0 | 유일한 미사용 초대·주소 점유·선택 원집합, 사람 0. Partner의 제출값 검증과 개별 저장 0을 구분 |
| ACCEPTED | 검증된 수락자 → 수락한 그 M 본인. PENDING에서 JOINED | 기한 전 동일 수신자·판·선택 전부, usedAt=joinedAt, 같은 W·M의 새 사람 1. 미가입 시점의 O 권한 불필요 |
| CANCELLED | 현재 O → 미가입 초대 M. PENDING에서 REVOKED | 미사용 초대의 cancelledAt=revokedAt. 만료 뒤도 허용. U·가입 시각·사람 없음 |
| REVOKED | 현재 O → 다른 비Owner M. JOINED에서 REVOKED | 가입 U·시각·사람 보존. 초대 가입은 기존 usedAt 유지, 일반 이행은 초대 0. 미가입 취소와 구분 |
| DIRECT_ADDED | 생성 권한과 신규 P 접근이 입증된 처리 M → 초기 Owner M. JOINED 유지 | 새 P·같은 W의 최초 DIRECT 하나·생성 결과 일치. 두 M이 달라도 대상만 증가하며 새 사람은 만들지 않는다 |

공통으로 roleAtEvent는 대상의 당시 역할이다. 처리자·대상 복합 FK로 소속의 공간을 확인하고 대상 종류·당시 권한은 제한 함수에서 따로 검사한다. CANCELLED와 REVOKED는 미종료 참여 전부에 같은 종료 시각을 적용한다. 원래 종료된 관계는 변경하지 않는다. ACCEPTED는 선택 행을 다시 삽입하지 않는다. 처리자 판·키·확인값을 사건의 현재 대상에서 역산하지 않는다. 두 지문·P의 필수/금지와 원 명령 결합은 [기존 사전](#dictionary)을 적용한다. 결과 확인·실패·중간 rollback은 성공 사건 0건이다.

검산은 잠근 W/M의 직전 판·기준과 새 사건의 인접성, 변경할 자식 집합을 중심으로 한다. 이행·복원·근거 손상 및 위임 재허가에서는 해당 구간의 연속성과 실제 원본까지 대사한다. 기준과 불변성이 검증된 정상 호출마다 전체 공간의 과거 사건을 처음부터 다시 읽지는 않는다. 공백·동수 치환·동시 유실이 의심되면 마지막 판 일치만으로 접근을 복구하지 않는다.
