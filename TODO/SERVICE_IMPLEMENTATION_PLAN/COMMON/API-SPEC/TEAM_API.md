# 팀 소속·초대 API

2026-12-18 KST · **계약 상태: draft · 5-4 별도 검토·보완 완료**. 4단계 윤곽 검토 이력은 [실행 기록](../../EXECUTION_PLAN.md)에 보존한다. [5단계 재검토 1차](../../EXECUTION_PLAN.md#stage5-recheck-1) 반영 · draft.

책임 후보: WorkspaceMembership application과 Auth/Projects 공개 port. 데이터 객체: [D02](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: WorkspaceMember/Actor 기반 재사용 후보지만 FE 초대 역할/프로젝트 scope/회수 계약은 신규 HTTP. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-TEAM-01](#api-team-01) | 팀 소속·초대·프로젝트 팀원 선택지 | `GET /api/workspaces/:workspaceId/memberships` | 신규 |
| [API-TEAM-02](#api-team-02) | 팀 초대 생성 | `POST /api/workspaces/:workspaceId/invitations` | 신규 |
| [API-TEAM-03](#api-team-03) | 초대 수락용 제한 정보 | `GET /api/public/workspaces/:workspaceId/invitations/:invitationId` | 신규 |
| [API-TEAM-04](#api-team-04) | 초대 수락과 기존·신규 계정 연결 | `POST /api/public/workspaces/:workspaceId/invitations/:invitationId/acceptance` | 신규 |
| [API-TEAM-05](#api-team-05) | 초대·가입 소속 접근 회수 | `DELETE /api/workspaces/:workspaceId/memberships/:membershipId` | 신규 |

<a id="team-wire"></a>
## 다섯 계약 공통부

[DB 정본](../DB-SCHEMA/WORKSPACE_TEAM.md) · [현재 문맥 판정](NAV_API.md#work-rights) · [공통 계약](COMMON.md#wire). 모두 **신규** User Web용이다. Workspace application이 조정하며 Auth·User·Projects·Profile 소유 port로 검증·확정한다. 04에서 신규 자격·기기 발급은 Auth만 수행한다. [현행 소속 조회](../../../../BE/src/modules/workspace/application/ports/workspace-access-query.port.ts)와 sidebar의 존재 검사로 대체할 수 없다.

- ID는 UUID 문자열(예시 W 공간, M 팀 행, I 초대, U 계정, P 프로젝트로 축약), T는 ISO UTC 문자열, revision은 0~2147483647 JSON 정수, query/header 판본은 같은 범위의 10진 문자열. path 전부 필수다. 별도 표시 외 DTO 키 필수, ?는 누락 가능, nullable만 null. 미정의 DTO 필드와 중복 키·계약상 단일 헤더 중복, 다른 분기 필드, 타입 강제 변환, 빈 값/공백뿐인 값, 배열의 null·비문자·빈 ID는 400이다. GET·DELETE body 없음, 명시 없는 query 없음. POST는 JSON 객체다. 저장 ID·주소 귀속·대상 상태·권한·범위 판정·시각·발송 결과는 서버가 결정한다. 인증·초대 자격 누락 시에는 일반 필드 오류보다 해당 401/404 은닉 규칙을 우선한다. 공개 03/04의 대상 경로 형식 오류는 같은 404다. 02~05에는 목록 정렬·필터·페이지를 적용하지 않는다.
- 01·02·05는 App Authorization Bearer 및 [현재 소속 헤더](COMMON.md#access), 03·04는 아래 초대 전용 자격을 쓴다. 04 existing만 App bearer를 추가한다. 이 분기는 정상 자격과 현재 수신자 검증을 요구하고 별도 암호 재입력은 강제하지 않는다. 제한 인증 cookie·refresh·플랫폼 ADMIN·제출 이메일·클라이언트 actorId로 대체하지 않는다. 02·04·05는 Idempotency-Key(UUID v4, 명령마다 생성)를 요구한다. GET에는 의도 키가 없다.
- 브라우저 쓰기는 허용 User Origin 정확 일치, 교차 출처 읽기도 Origin 검사, Origin 없는 읽기는 동일 출처 검증 때만 허용한다. CORS는 허용 origin 반사와 Vary: Origin, credentials 허용, 경로별 OPTIONS에 실제 method와 필요한 Authorization·Content-Type·X-Request-Id·Idempotency-Key·X-Workspace-Membership·X-Membership-Revision·X-Invitation-Proof·X-Removal-Target(05만)·X-Team-Mode(02·05만) 중 해당 경로에 선언된 값만 허용하고 인증/저장하지 않는다. CSRF 방어로 Origin·명시 자격·JSON 검증을 함께 적용한다. 04 new 호출만 credentials include, 나머지는 omit이고 App 자격은 명시 헤더로 보낸다. include로 붙은 다른 쿠키는 초대 승인에 쓰지 않는다. 04 new는 로그인하지 않은 수신자용으로 FE가 활성 세션 중 호출하지 않는다. 서버는 bearer 부재를 브라우저 전체 로그아웃의 증거로 해석하지 않는다. 04 신규 성공 외에는 Set-Cookie가 없다.
- 모든 응답과 오류에 Cache-Control: no-store, 추적용 X-Request-Id를 반환한다. [C09](COMMON.md#observability)의 현행 길이 검사와 구분해 [인증 전환안](AUTH_API.md#transport)처럼 신뢰 경계의 UUID만 이어 받고 나머지는 재발급한다. 교차 출처에서는 Access-Control-Expose-Headers: X-Request-Id 필요. 읽지 못해도 저장 성공은 유지한다. proof·제거 확인값·본문·주소·이름·키·검색어·Cookie·Authorization·외부 오류를 로그·일반 캐시·URL·분석에서 제외한다.
- 아래 event에 .succeeded(info, 반복 조회 debug), .failed(입력/권한 warn, 은닉 info, 외부/내부 장애 error), .replayed(변경 결과 확인 info)를 붙인다. requestId, 안전한 내부 ID, 결과 분류·소요시간·확정 여부만 남긴다. 사용한 초대 증명이나 소속 ID를 request ID로 대체하지 않는다.
- 현행 [main.ts](../../../../BE/src/main.ts)의 User/Admin CORS와 whitelist·transform 및 [오류 필터](../../../../BE/src/shared/presentation/filters/http-exception.filter.ts)만으로 경로별 헤더 허용·중복·은닉을 보장하지 못한다. OPTIONS에는 호출 자격을 요구하지 않고 User 출처·요청 method·헤더 집합을 검사한다. 05의 DELETE도 포함한다. 실제 처리에서 Origin과 자격을 다시 검사한다. 원시 중복 키·헤더는 합치기 전, query는 단일 값 변환 전, body는 class-validator 변환 전 타입을 확인한다. 기본 POST 201과 다른 existing 200, DELETE 204와 오류 enum을 presentation에 명시한다. 현행 500 InternalServerError를 읽는 소비자는 C05 전환 중 두 형식을 구분한다.

| 적용 | HTTP와 error | 화면·복구 |
| --- | --- | --- |
| 공통 | 400 VALIDATION_FAILED / INVALID_RELATION, 403 AUTH_ORIGIN_DENIED, 415 UNSUPPORTED_MEDIA_TYPE(POST), 429 RATE_LIMITED | 첫 오류에 초점, 유효 범위 내 일반 입력 보존. 출처 거절 시 중단, 제한 시 대기 |
| App 요구 경로 | 401 AUTH_REQUIRED / SESSION_EXPIRED, 403 InactiveUser / FORBIDDEN, 404 NOT_FOUND | 현 세대만 인증 복귀, 거절 시 해당 공간 데이터 폐기. 다른 공간·숨긴 대상은 없음으로 처리 |
| 문맥·수정 | 409 REVISION_CONFLICT / STATE_CONFLICT, 403 FORBIDDEN | 최신 소속·대상 재확인. 소속 교체는 새 권한으로 원 요청을 자동 반복하지 않는다 |
| 변경 | 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING, 503 WRITE_FAILED / RESULT_UNKNOWN | 기존 결과를 확인한 뒤 다른 입력만 새 의도, 처리 중·응답 불명은 기존 결과 절차만. 미확정 실패와 결과 불명을 구분 |
| 조회·예상 밖 실패 | 503 READ_FAILED, 500 INTERNAL_ERROR | 재조회. 빈 명단이나 저장 실패로 표시하지 않는다 |

오류 DTO는 [C05](COMMON.md#errors), 예 `{"statusCode":409,"error":"REVISION_CONFLICT","retryable":false}`. 도메인 code와 status를 공통 필터에 명시 매핑하고 알려진 코드만 한·영·일 안내로 변환한다. 03·04의 제한 자격 오류는 아래 특칙이 우선한다. [트랜잭션·경합과 복구](../DB-SCHEMA/WORKSPACE_TEAM.md#atomic), [FE 취소](COMMON.md#frontend), 마지막 검증표를 각 API에 적용한다.

<a id="api-team-01"></a>
## API-TEAM-01 — 팀 소속·초대·프로젝트 팀원 선택지

- **연결 요구·관계:** [REQ-TEAM-001](../../FUNCTIONAL_SPEC.md#fn-req-team-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-001) · [REQ-TSK-001](../../FUNCTIONAL_SPEC.md#fn-req-tsk-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-001) · [REQ-TSK-003](../../FUNCTIONAL_SPEC.md#fn-req-tsk-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-003) · [REQ-TSK-004](../../FUNCTIONAL_SPEC.md#fn-req-tsk-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-004) · [REQ-TIM-001](../../FUNCTIONAL_SPEC.md#fn-req-tim-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-001) · [REQ-PRJ-001](../../FUNCTIONAL_SPEC.md#fn-req-prj-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-001) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003) · [REQ-TEAM-004](../../FUNCTIONAL_SPEC.md#fn-req-team-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-004) · [REQ-TEAM-002](../../FUNCTIONAL_SPEC.md#fn-req-team-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-002)

- **호출·책임** [팀 표](../../../../FE/user-web/src/features/team/components/team-table.tsx)와 초대 제출의 기대 판본, [프로젝트 생성 초기 팀](../../../../FE/user-web/src/features/projects/components/new-project-dialog.tsx), [제거 대상 선택](../../../../FE/user-web/src/pages/team-settings/index.tsx), 프로젝트 팀 탭·아바타, 할 일과 하위 작업 담당자, 수동 시간 팀원. Workspace query가 참여 가능 여부와 응답 필드를 분리한다. **신규** `GET /api/workspaces/:workspaceId/memberships` · `onehand.team.list`.
- **요청 DTO** TeamListRequest. query `status?:joined/pending/expired`, `projectId?:ID`, `view?:team/initial-owner/project/assignee/time/project-team/setup`. 생략 시 projectId가 없으면 team, 있으면 project. team과 setup은 N, projectId 금지. setup은 status도 금지. initial-owner는 N과 생성 권한, projectId 없이 활성 Owner 한 명의 이름과 소속만 조회한다. Owner 부재·복수 중 선택 근거가 없는 경우 409 STATE_CONFLICT로 중단한다. 이외 네 view는 J와 프로젝트 ID가 필수다. team·setup 외에는 status 생략 또는 joined만 허용한다. project-team은 N도 필요하다. assignee/time은 해당 업무 허용 범위로 더 좁힌다. 예 `GET /api/workspaces/W/memberships?status=pending`, `GET /api/workspaces/W/memberships?projectId=P&view=assignee`.
- **검색·정렬** 현재 팀 표는 전체 배열을 표시하고 독립 검색·임의 정렬·페이지 UI가 없다. status는 4단계 소비자용 선택 조건이다. q·sort·page를 새로 받지 않는다. [담당자 선택기](../../../../FE/user-web/src/features/tasks/components/task-assignee-picker.tsx)의 검색은 목록 UI와 다르다. assignee로 받은 허용 후보에서 이름과 검색 가능한 표시 이메일을 이어 trim·소문자 부분 일치로 로컬 필터링한다. 검색어는 전송하지 않는다. 서버는 허용된 전체 조건을 createdAt, membershipId 오름차순으로 한 번씩 반환한다. 협업 아바타의 Owner 뒤 배치는 FE에서 수행한다. 초대 창의 실제 프로젝트 선택지는 [프로젝트 목록](PROJECT_API.md#api-project-01) 원본의 허용 id/name 전체로 읽는다. 협업 프로젝트명 검색은 프로젝트 화면 책임이다.
- **성공** 200 TeamListResponse의 setup 이외 분기 = view, status(요청값 또는 null), projectId(ID 또는 null), accessRevision:int, items:배열, total:int(필터·권한 적용 후 전체 길이). 조회 시점 만료를 계산한다. 팀 행은 membershipId:ID, name:string, email:string 또는 null(표시 불가), role:Owner/Partner/Collaborator(구 일반 소속은 아래 이행 조건 및 [표시 결정](../../OPEN_QUESTIONS.md#b07-decisions)), status:joined/pending/expired, invitationId:ID 또는 null, removalTarget:string 또는 null, projectIds:ID[], allProjects:boolean, joinedAt:T 또는 null, revision:int. 미수락의 O용 이름·email은 수신 이메일, 가입은 허용된 현재 표시명이며 미설정은 안전한 대체 표시다. 현재 O가 보는 pending만 invitationId=I다. 그 외의 invitationId는 null이다. removalTarget은 O에게만 본인·Owner 외 제거 가능 행마다 [05](#api-team-05)의 확인값을 보내고 나머지는 null이다. 관리 권한이 없는 경우 대기/만료의 name은 가린 주소, email은 null이며 가입자의 이메일도 아래 허용 범위로 제한한다. initial-owner는 membershipId·name만, project·time은 membershipId·name·role만, project-team과 assignee는 여기에 email:string 또는 null을 추가한다. 기존 윤곽의 userId는 소비처가 없어 제외한다. Owner와 Partner의 전체 접근은 true와 빈 배열, Collaborator는 false와 선택 순서의 배열이다. 가입 전 joinedAt은 null이다. 가입 후 표시용 이메일과 불변 초대 주소·로그인 자격은 별개다.
- **예시** `{"view":"team","status":"pending","projectId":null,"accessRevision":3,"total":1,"items":[{"membershipId":"M","invitationId":"I","removalTarget":"<제거 대상 확인값>","name":"collab@example.test","email":"collab@example.test","role":"Collaborator","status":"pending","projectIds":["P"],"allProjects":false,"joinedAt":null,"revision":0}]}`. 선택 예 `{"view":"assignee","projectId":"P","status":null,"accessRevision":4,"items":[{"membershipId":"M","name":"한결","email":null,"role":"Collaborator"}],"total":1}`.
- **읽기 R** [실제 팀 합성](../../../../FE/user-web/src/features/projects/hooks/use-project-members.ts)처럼 현재 공간의 가입 행과 프로젝트 참여·전체·선택 관계를 교차한다. 활성 계정 없는 가입 행은 신규 후보에서 제외하고 데이터 오류는 분리한다. time은 해당 프로젝트의 현재 본인 M만, O만 다른 가입 후보까지 본다. 타이머는 본인 도출이다. FE의 초대 teamRowId 또는 첫 Owner 탐색을 live의 본인 판정으로 쓰지 않는다. 확인된 본인 근거가 없는 구형 일반 멤버에게 시간을 대신 생성하지 않는다. 초대/회수 이력·연락처로 현재 후보를 채우지 않는다. 권한 변경 시 조건을 다시 적용한다. 게스트나 미배정 프로젝트는 403/은닉 404, 허용 후보 없음은 200 빈 배열. 외부 호출·쓰기·중복 기록 없음. 관리 표와 선택지·이전 저장 표시를 서로 다른 조회 키로 관리한다. 구 ADMIN/MEMBER를 현재 FE의 3가지 팀 역할 중 하나로 임의 표시하지 않는다. 검증된 매핑이나 소비자 변경 없이 해당 명단을 완전한 결과로 제공할 수 없으면 409 STATE_CONFLICT로 이행을 막는다. [내부 접근](../DB-SCHEMA/WORKSPACE_TEAM.md#b07-access)의 일반 소속 판정이나 NAV의 Member만으로 이 DTO에 역할을 추가하지 않는다. 해당 행을 빼고 total을 줄일 수도 없다.
- **표시 범위**. 가입자 이메일은 [일반 팀 탭](../../../../FE/user-web/src/features/projects/components/project-team-panel.tsx)의 경우 N+J, 팀 표는 N, 담당자 검색은 J+해당 작업 배정 권한을 우선 검사한다. 그 안에서도 해당 목적에 허용된 현재 업무 표시 주소만 전달한다. 표시 이메일을 조회할 권한이 없으면 null이며 검색에서 빈 문자열로 취급한다. 로그인 주소·초대 원본·Actor snapshot으로 보충하지 않는다. [5-7 표시권](../DB-SCHEMA/USER_SETTINGS.md#display) 대조 결과 본인 주소 저장만으로 초대 협업자에게 주소 검색을 허용할 근거는 없어 Q-003에 유지한다. 미확정이면 주소는 닫고 이름 검색을 유지하되 목의 전체 주소 검색과 동등하다고 판정하지 않는다. 이름 대체값으로 주소를 다시 노출하지 않는다. [5-7 표시권](../DB-SCHEMA/USER_SETTINGS.md#display)에 따라 가입자의 표시 판본·주소 변경만으로 공유 가능 여부를 판별하지 않는다. 검색 adapter는 null을 문자열로 붙이지 않고 이메일 칸을 비운다. 05 확인값에는 빈 문자열과 구별한 null을 쓴다.
- **목록과 예외**. 역할에 따른 전체/선택은 team 행의 프로젝트 참여 표시다. 프로젝트 식별자는 현재 조회가 허용된 것만 내보낸다. project는 헤더 아바타와 프로젝트 시간 패널의 현재 참여자 표시, project-team은 일반 상세, assignee는 작업/하위 작업 선택, time은 수동 기록용이다. 미수락·만료는 team 전용, REVOKED는 모든 조회에서 제외한다. 정지된 가입자는 관리 행과 배정 가능 후보를 구분한다. current M·projectId 검증 뒤 후보가 없을 때만 빈 배열을 쓴다. initial-owner는 서버가 한 명을 결정할 수 있어야 한다. 생성 시 5-9가 같은 T에서 재도출하며 최초 표시가 불명확하거나 달라졌으면 조용히 교체하지 않는다. [PROJECT-03](PROJECT_API.md#api-project-03) dialog는 initial-owner의 membershipId·name을 표시 기대값으로 전달한다. 제안 안에서 Owner를 표시하지 않는 경로도 동일 T에서 재도출하되 화면 기대값은 받지 않는다. 새 프로젝트 확정 후 NAV-01로 W·현재 M 판본을 얻고 팀 후보를 다시 읽는다. 최초 Owner 부재·복수나 변경으로 생성이 거절되면 자동으로 임의 후보를 대입하지 않는다.
- **초기 안내 전용**. [대시보드](../../../../FE/user-web/src/pages/setup-dashboard/index.tsx)의 [useTeam](../../../../FE/user-web/src/features/team/hooks/use-team.ts) 소비를 `GET /api/workspaces/W/memberships?view=setup`으로 분리한다. 200 TeamListResponse의 setup 분기는 `{"view":"setup","teamInvited":true,"accessRevision":4}` 세 필드만 반환한다. teamInvited:boolean은 같은 읽기 시점의 허용 팀 행 중 Owner가 아닌 pending 또는 joined가 1개 이상일 때만 true다. 만료 경계는 서버 현재 시각, 회수는 제외한다. 역할 미매핑·조회 실패는 false 성공으로 변환하지 않는다. 로딩·실패 중 완료 표시를 보류하고 이 조회만 다시 한다. 별도 완료 원장, 메일 수신·수락 추정, 명단·연락처·총계 전송 없음. 5-29는 이 결과를 소비한다.

<a id="api-team-02"></a>
## API-TEAM-02 — 팀 초대 생성

- **연결 요구·관계:** [REQ-TEAM-002](../../FUNCTIONAL_SPEC.md#fn-req-team-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-002)

- **호출·책임** Owner의 [초대 창](../../../../FE/user-web/src/features/team/components/invite-dialog.tsx) 제출. **신규** `POST /api/workspaces/:workspaceId/invitations` · O · `onehand.team.invite`.
- **요청 DTO** TeamInviteRequest. body expectedAccessRevision:int(0~2147483647, 01 team 조회의 공간 판본), email:string, role:Collaborator/Partner, projectIds:ID[]. email은 [검증식](../../../../FE/user-web/src/features/team/model/team-types.ts) `^[^\s@]+@[^\s@]+\.[^\s@]+$`, 입력창 최대 254, store는 trim 후 길이를 검사하며 live는 trim·소문자화 후에도 254 한도를 재검사한다. 입력창 길이 제한과 서버 검사를 구분한다. Collaborator는 빈 배열 허용, 중복은 첫 순서 유지. Partner 전환 시 FE가 이전 체크를 보존하므로 전달된 모든 ID를 검증한 뒤 저장은 []·전체로 한다. UUID 표준화 후 중복 제거하며 대상이 바뀐 중복 입력도 각 제출값의 유효성을 먼저 검사한다. 임의 allProjects·Owner 입력 거절. 예 `{"expectedAccessRevision":2,"email":"collab@example.test","role":"Collaborator","projectIds":["P","P"]}`.
- **성공** 201 TeamInviteResponse. invitationId·membershipId:ID, status:pending, revision:int, expiresAt:T, deliveryStatus:off/queued(최초 예약 시점). 예 `{"invitationId":"I","membershipId":"M","status":"pending","revision":0,"expiresAt":"2027-01-05T00:00:00.000Z","deliveryStatus":"off"}`. 날짜는 예시이며 운영 기한 미확정. 증명·계정 존재 여부·메일 성공을 반환하지 않는다.
- **처리 T** 입력 구조·현재 Owner 인가 후 완료 결과를 확인한다. 신규 실행에만 W의 accessRevision 일치(불일치 409 REVISION_CONFLICT), 주소와 전체 프로젝트 유효성을 잠금 후 다시 확인한다. 이미 사라진 프로젝트 때문에 완료 결과 복구를 막지 않는다. 같은 공간의 본인/가입/대기/만료 중복은 기대판이 같은 경우 409 TEAM_ADDRESS_IN_USE, 만료도 명시 제거가 먼저다. 비교 대상은 W의 정규화 주소 키와 Auth가 신뢰 가능한 근거로 확인한 동일 계정의 현재 소속이다. 불명확한 별칭을 유추하거나 주소만으로 계정을 찾았다고 응답하지 않는다. 표시 주소가 달라도 본인과 기존 가입자는 거절하며 수신 주소의 다른 계정 보유 여부는 공개하지 않는다. 다른 공간 소속이나 다른 공간의 초대는 허용한다. 기존 계정도 아직 연결하지 않는다. 다른 공간·누락·접근 불가 프로젝트는 400 INVALID_RELATION으로 전체 실패. FE의 projects()에는 별도 보관 판정이 없다. live 선택지는 [PROJECT-01](PROJECT_API.md#api-project-01)의 `view=choice&purpose=invite`로 현재 O+J의 id·name만 읽는다. 저장 T에서도 Projects의 공개 port로 모든 전달 ID에 같은 선택 조건을 재검사한다. 별도 보관 상태나 권한을 추정하지 않는다.
- 새 소속·초대·첫 선택 순서를 보존한 관계·공간 변경 번호·INVITED 이력과 허용 시 전달 예약까지 같은 T, 한 항목 실패면 전부 rollback. 같은 의도는 최초 결과만 재확인하며 새 키 동시 제출은 한 건만 생성한다. 메일은 별도 [전달 기록](../DB-SCHEMA/WORKSPACE_TEAM.md#dictionary)을 따른다. 접수 실패·불명으로 초대를 재생성하지 않는다. 현재 목과 동일하게 미연결이며 실패한 저장은 입력 유지, 확정 뒤 조회 실패는 01만 재시도한다. 현행 [재발송 메뉴](../../../../FE/user-web/src/features/team/components/team-row-menu.tsx)는 미지원 안내만 표시한다. 실발송 기본값은 OFF다. 장차 허용하더라도 접수 이후 원 위임의 연속성·현재 대상·허가의 확정과 원작업 대사는 [초대 전달 조건](../DB-SCHEMA/WORKSPACE_TEAM.md)을 적용한다. 최초 queued는 발송 성공이나 새 실행권을 뜻하지 않는다.
- **결과 소실**. 최초와 같은 입력·키 및 현재 원 처리자 O를 확인한 경우에만 INVITED의 M과 resultRevision, 불변 I·expiresAt, 최초 deliveryStatus(OFF면 off, 나머지는 최초 queued)로 201 접수 결과를 복구한다. pending은 당시 상태다. 이후 수락·취소·만료라면 이 응답으로 행을 만들거나 현재 접근을 표시하지 않고 01의 최신 목록을 읽는다. 키 유실 시 목록에 같은 주소가 보여도 자기 명령의 확정 근거로 쓰지 않는다. 자동 재초대 금지. 전달 OFF 및 실발송 미승인 때에는 전달 완료·실제 수신자 진입을 약속하지 않는다.

<a id="api-team-03"></a>
## API-TEAM-03 — 초대 수락용 제한 정보

- **연결 요구·관계:** [REQ-TEAM-003](../../FUNCTIONAL_SPEC.md#fn-req-team-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-003)

- **호출·책임** [공개/앱 초대 진입](../../../../FE/user-web/src/pages/invitation/index.tsx), 로그인 후 재진입. **신규** `GET /api/public/workspaces/:workspaceId/invitations/:invitationId` · S · `onehand.team.invitation`.
- **요청 DTO** TeamInvitationRequest. 두 path ID와 header X-Invitation-Proof 필수(초대 전용 서명값, base64url 43자). query·body·App 자격 없음. 예 `GET /api/public/workspaces/W/invitations/I` + `X-Invitation-Proof: <초대 전용 증명>`. URL의 I는 팀 행 M과 다르다.
- **전달 전제** 초대 전달자가 수신자에게만 넘긴 전용 증명을 허용 출처의 일시 인계로 받아 해당 탭 메모리에만 둔다. 예를 들어 전달자가 지원하는 자격 인계 창에서 정확한 origin·열어 둔 창·요청 탭이 생성해 메모리에만 둔 일회용 연관값을 검증한 뒤 수신한다. 링크·쿼리·fragment·returnTo·브라우저 기록·referrer·분석·일반 저장소에 넣지 않는다. Referrer-Policy: no-referrer와 인계 전 분석 배제를 적용한다. 이 경로는 현재 미구현이다. 새로고침·다른 기기·외부 로그인 왕복으로 증명을 잃으면 신뢰 인계부터 다시 한다. **메일 링크만으로 이런 인계가 가능하다고 가정하지 않는다.** 공급자 인계 또는 별도 교환 계약이 필요하면 Q-004/027에서 재심사하기 전 live 수락을 열지 않는다.
- [팀 표의 초대 열기](../../../../FE/user-web/src/features/team/components/team-table.tsx)는 목에서 M으로 여는 동작이다. live는 01의 pending I와 W로 초대 경로만 구성하며 Owner에게 proof를 주지 않는다. 수신자의 인계가 없으면 안전한 제한 안내를 표시하고 03으로 원문을 조회하지 않는다. 타인의 수락·관리자 대리 수락·주소 복사 기능을 만들지 않는다. OFF 상태에서 별도 신뢰 인계가 없다면 목 검수 전용 진입과 live의 차이를 명시한다.
- **읽기 R** 공간·초대·소속의 동일 귀속, 서명·판본과 현재 사용/취소·만료 상태를 검사한다. 읽기로 소모·발송·가입·세션 변경 없음. 누락/오류 proof·잘못된 귀속 ID·공간·제거 대상은 같은 404 INVITATION_UNAVAILABLE, 검증 가능한 서명이 귀속까지 일치할 때만 만료/이미 사용을 409 INVITATION_EXPIRED / INVITATION_USED로 구분한다. 종결 응답에 주소·사용자·새 접근 정보 없음. 회수·취소·검증 불가 우선 404, 사용 후 시간이 지났어도 사용 기록이 있으면 409 USED, 미사용 만료만 409 EXPIRED다. 두 표기는 앞의 INVITATION_ 코드를 뜻한다. 조회가 수락을 대신하지 않는다.
- **성공** 200 TeamInvitationResponse. invitationStatus:pending, workspaceDisplay:string, role:Collaborator/Partner, recipientHint:string(도메인·로컬 각 첫 글자까지만, 짧거나 숨겨야 할 부분은 전부 가림), revision:int, expiresAt:T. 예 `{"invitationStatus":"pending","workspaceDisplay":"한결 스튜디오","role":"Partner","recipientHint":"c***@e***","revision":0,"expiresAt":"2027-01-05T00:00:00.000Z"}`. 로그인 계정 존재·초대 목록·프로젝트·사용자 ID 없음. 현 FE는 ID만으로 원문 주소를 읽어 matches를 판단한다. live adapter는 가린 안내와 본인 계정만 표시하고 최종 귀속은 04가 판정한다. 힌트로 자동 일치 처리하지 않는다. 로그인 중에는 현재 본인으로 수락 또는 계정 변경을 선택하고 비로그인 때만 신규 입력·기존 로그인을 제공한다. 본인 불일치 시 계정 변경, 만료·사용·거절은 안전한 로그인/앱 복귀, 읽기 실패는 같은 원본 재조회만 제공한다. 따라서 mock의 target.email 비교와 원문 표시를 어댑터에서 그대로 실행하지 않는다. 03은 초대 전용, 로그인 뒤 04에서만 본인과 실제 수신자 불일치를 판단한다.

<a id="api-team-04"></a>
## API-TEAM-04 — 초대 수락과 기존·신규 계정 연결

- **연결 요구·관계:** [REQ-TEAM-003](../../FUNCTIONAL_SPEC.md#fn-req-team-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-003)

- **호출·책임** [초대 수락](../../../../FE/user-web/src/features/invitations/hooks/use-invitation.ts)에서 기존 계정으로 수락 또는 [신규 이름·비밀번호](../../../../FE/user-web/src/features/invitations/components/invitation-form.tsx) 제출. **신규** `POST /api/public/workspaces/:workspaceId/invitations/:invitationId/acceptance` · S와 분기별 검증 · `onehand.team.accept`.
- **요청 DTO** TeamAcceptRequest. 03의 두 ID와 X-Invitation-Proof, Origin, Idempotency-Key. 4단계 body proof 후보를 03과 같은 전용 header로 통일한다. query 없음. body mode:existing/new, expectedRevision:int(03의 값). existing은 현재 App bearer 필수, 신규 필드 금지. new는 bearer 금지, name:string trim 후 비어 있지 않고 정리한 값 ≤100, password:string 원문 10~128, 소문자/대문자/숫자/기타 중 3종 이상, 비밀번호 trim 금지. 가입 검증을 적용하며 이름은 목 store처럼 trim한 뒤 검증한다. 초대 전용 FE는 captcha·이메일·소속·역할을 직접 받지 않는다. 주소는 초대 원본으로만 결정한다.
신규 수락 중 User 최초 생성에만 [국가·통화 공급 조건](../DB-SCHEMA/AUTH.md#account-initial-values)이 필요하다. 소속 공간의 통화를 복사하지 않는다. existing과 완료 재확인은 재공급하지 않는다.

- new에 [DeviceInput](AUTH_API.md#email-input)의 deviceSlot:mobile/personal_laptop/work_laptop, deviceId:string(공백 없는 8~200) 필수, deviceLabel?:string≤120, locale?:string≤16, timeZone?:IANA string≤100, replaceExistingDevice?:false. 선택값 미전달은 AUTH-02 기본값, 이 계약에서 명시 null·빈 값 금지. **조건부** ownershipProof?:string은 공급자가 발급한 목적·시도·수신 주소·주체가 결합된 별도 일회성 이메일 소유 증명이다. WAITING에서 첫 확인 또는 새 발급분 제출 시 필수이며 최초 CREATE에는 금지하고 다른 인증 challenge·초대 서명으로 대체할 수 없다. 공급자 규격·보관 없는 전달·유효시간이 확정되지 않으면 해당 분기를 닫는다. 신규 초대 가입에 별도 추가 인증까지 요구하는 공급자라면 정상 세션을 미리 발급하지 않는다. 5-3의 기존 로그인용 challenge를 신규 미완료 사용자에게 연결할 수 없으므로 목적과 주체가 보존되는 인계 계약 확정 전 그 경로는 차단한다.
- **요청 예** `{"mode":"existing","expectedRevision":0}` 또는 `{"mode":"new","expectedRevision":0,"name":"한결","password":"<비밀번호 예시>","deviceSlot":"personal_laptop","deviceId":"client-3e49a11d"}`. 별도 확인 분기는 같은 키의 new 본문에 `ownershipProof` 문자열 1개만 추가한다. 시도·기기·사용자·증명은 서버의 귀속 검사용이며 FE에서 userId나 계정 이메일을 주장하지 않는다. 각괄호로 감싼 비밀·식별자 표기는 형식 예시용 대체값이다. 실제 가입 강도나 자격 검증 통과 표본이 아니다.

**처리 순서와 상태**

1. 경로와 서명·기한, 분기별 자격과 키 결합을 먼저 확인한다. 취소·회수와 서명 귀속 불일치를 먼저 차단한다. 이미 사용된 건은 아래의 현재 본인 결과 확인 또는 03 종결 분기만 허용한다. 새 수락에만 03의 미사용 조건과 제출한 판본, 선택 프로젝트 전체를 다시 검사한다. 수락 전 닫기는 미제출이다. 이미 제출한 호출의 Abort는 확정 취소·서버 철회가 아니다. 메일 주소 변경이나 scope 변경을 같은 초대로 덮어쓰지 않는다.
2. existing은 [이메일 로그인](AUTH_API.md#api-auth-03), 검증된 기존 소셜 연결의 [login 교환](AUTH_API.md#api-auth-04) 또는 [추가 인증 완료](AUTH_API.md#api-auth-12)로 정상 세션이 생긴 뒤 **별도 명시 수락**한다. AuthEmailIdentity의 현재 검증 주소·verifiedAt 또는 UserOAuthAccount의 신뢰되는 동일 주체와 실제 검증된 현재 이메일 증거를 Auth port가 확인한다. 표시 이메일·과거 providerEmail·metadata·외부 토큰 그 자체로는 부족하다. 증거가 없으면 수락을 막고 본인 확인으로 돌아간다. 같은 이메일로 계정을 병합하거나 일반 가입으로 우회하지 않는다. 현재 소셜 버튼은 안내 상태다. 로그인·추가 인증을 거치면 [수락 전 복귀 순서](NAV_API.md#api-nav-01)에 따라 설정 완료 뒤 03을 다시 확인한다. 이미 로그인한 사용자가 초대 주소로 직접 진입한 경우 일반 가입을 끼워 넣지 않는다.
3. new는 기존/폐쇄 계정·진행 점유 여부를 [Auth 전용 시도](../DB-SCHEMA/WORKSPACE_TEAM.md#dictionary)로 검사한다. 먼저 예약 T, 외부 계정 생성·검증 E, 결과 기록 T를 분리한다. 외부 자격과 수신 주소 소유까지 확인되기 전에는 가입 완료나 일반 세션이 없다. 추가 확인이 필요하면 WAITING에서 같은 의도·초대·기기와 별도 공급자 증명으로 재개한다. 일반 AUTH-09가 Owner를 만드는 경로로 보내지 않는다. 비밀번호를 저장하거나 비교 해시에 넣지 않는다. 진행 건의 재제출은 기존 공급자 자격에 **다시 인증**해야 하며 새 비밀번호로 바꾸거나 가입을 다시 호출하지 않는다. 권한을 증명하지 못한 신규 요청에 가입 여부를 공개하지 않는다. 예약 이후 프로세스가 재시작돼도 작업 ID와 주체를 대사할 수 있어야 한다. 기존 계정 연결은 existing으로만 한다. 의도 키를 잃으면 주소·초대의 진행 점유를 우회하지 않는다. 별도 사용자 조회 기능을 만들지 않고 원 작업 대사 또는 기존 로그인으로 확인한다.
   - 외부 계정 생성만으로 미확인 수신자의 입력 암호가 다른 수신자의 자동 확인을 받아 활성화되지 않아야 한다. 최초 제출자와 같은 가입 의도·기기·현재 자격을 별도 소유 확인에 결합한다. 확인 메시지 열람만으로 사용/가입 완료 금지. 공급자가 부분 생성한 자격을 다른 로그인·소셜·복구에서 미리 사용할 수 있거나 이 결합을 보장하지 못하면 Q-004/027에서 차단한다.
   - WAITING은 같은 new DTO·키와 본인 재검증 후 ownershipProof를 한 번 사용한다. 확인 요청의 재전송은 [시도 단계](../DB-SCHEMA/WORKSPACE_TEAM.md#dictionary)에서 같은 발급 참조를 먼저 대조해 결과 확인만 한다. READY·UNKNOWN 재진입은 원 입력·키로 재인증하고 소모된 proof를 다시 요구하지 않는다. 최초 CREATE에 보낸 proof는 400이다. 미완료 시도에서 같은 의도의 proof 없는 재진입은 대사·본인 재확인 및 대기 안내만 가능하다. READY에서 본인 확인이 끝났으면 4로 진행한다. 새 VERIFY를 예약하려면 새 발급분을 입증해야 한다. 처리 중 또는 결과를 잃은 **동일 제출**은 원 키에 결합된 기존 처리만 대사하며 새 증명 소모·가입·암호 변경을 하지 않는다. 공급자 작업 키와 원문 증명은 FE에 돌려주지 않는다.
4. Workspace가 최종 T를 조정한다. 진행 중인 상대 가입 의도·현재/폐쇄 주체 중복을 확인하고 Auth 쪽에서 생성한 신규 User와 자격은 같은 transaction context에서만 참조한다. 기존이면 세션·User·귀속을, 신규면 READY의 동일 주체와 발급 순번을 검사한다. 기한·초대 판본·역할·프로젝트·주소 점유·중복 소속을 잠금 후 다시 확인한다. 신규 User·AuthEmailIdentity는 Auth/User port로 생성하고 동일 M의 JOINED·userId·joinedAt·revision+1, I의 사용, 선택 관계 활성, Actor·이력·accessRevision을 공동 확정한다. 신규만 같은 T에서 기기·세션과 시도 완료를 기록한다. Owner 초기 공간·타 공간 변경·설정 완료 덮어쓰기는 없다. 중간 실패는 이 T 전체를 되돌린다.
5. **성공** existing 200, new 201 TeamAcceptResponse. membershipId·userId·workspaceId:ID, revision:int, scope:{role:Collaborator/Partner, allProjects:boolean, projectIds:ID[]}, sessionResult는 기존 null, 신규만 [정상 로그인 필드](AUTH_API.md#session-response)의 kind:session, accountId:ID, onboardingRequired:false(이번 초대 공간), accessToken:string, accessTokenExpiresAt:T, refreshToken:null, refreshContext:string. 기존 세션은 변경하지 않는다. 신규만 commit 후 [세대 쿠키](AUTH_API.md#browser-context) sales_b2c_refresh.<선택값> 기본명, Path=/api/auth/refresh, host-only 기본, HttpOnly·SameSite=Lax·HTTPS/운영 Secure·세션 기한 이내 설정. X-Auth-Context는 AUTH-05에만 보낸다.
6. FE는 결과의 사용자·요청 세대가 현재 의도와 일치할 때만 정상 세션을 적용하고 [NAV-01](NAV_API.md#api-nav-01)에 W를 명시한다. 현재 U·W·M과 판본·프로젝트 허용을 다시 대조한 후 허용된 첫 선택 프로젝트(원래 순서) 또는 /app/projects에 replace 복귀하고 M과 수락 모드로 완료 안내를 한 번만 표시한다. 기존 공간의 온보딩 이탈은 유지한다. 새 로그인·다른 탭·계정 전환 뒤 늦은 응답은 적용하지 않으며 브라우저 쿠키 경쟁은 [5-2 전환 조건](AUTH_API.md#browser-context)을 따른다.

**응답 예** 기존 `{"membershipId":"M","userId":"U","workspaceId":"W","revision":1,"scope":{"role":"Partner","allProjects":true,"projectIds":[]},"sessionResult":null}`. 신규 `{"membershipId":"M","userId":"U","workspaceId":"W","revision":1,"scope":{"role":"Collaborator","allProjects":false,"projectIds":["P"]},"sessionResult":{"kind":"session","accountId":"U","onboardingRequired":false,"accessToken":"<App자격>","accessTokenExpiresAt":"2026-12-18T10:15:00.000Z","refreshToken":null,"refreshContext":"<세대 선택값>"}}`. 03과 existing은 Partner 사례다. 01 pending·02와 new는 별도 Collaborator 사례로, 신뢰 인계가 가능한 조건에서만 수락한다. 두 예시의 I·M·U는 사례마다 독립이며 같은 초대를 두 번 수락하지 않는다.

| 04 예외 | 복구 경계 |
| --- | --- |
| 404 INVITATION_UNAVAILABLE / 409 INVITATION_USED·INVITATION_EXPIRED·REVISION_CONFLICT | 03과 같은 은닉 적용. 종료·도중 변경 시 수락을 반복하지 않는다. 권한 있는 기존 계정은 현재 문맥만 재조회 |
| 403 RECIPIENT_MISMATCH / 409 INVITATION_AUTH_REQUIRED | 다른 로그인 계정은 로그아웃 후 본인 로그인. 기존/중복/자격 미입증은 가입 여부 없는 동일 안내로 인증 복귀. 제한 중에는 정상 업무 차단 |
| 409 INVITATION_VERIFICATION_REQUIRED / OPERATION_PENDING | 초대 서명 외에 공급자에서 본 시도의 자격을 다시 입증한 당사자에 한해 메일 확인 대기 또는 진행 중 안내. 소유 확인 재제출 실패는 자격 미입증 시 앞의 동일 안내, 확인이 계속 필요한 본인에게만 다시 대기를 알린다. 일반 가입 challenge·App 쿠키·신규 소속 미발급 |
| 409 AUTH_ATTEMPT_STALE / DeviceSlotAlreadyRegistered, 503 EXTERNAL_UNAVAILABLE / RESULT_UNKNOWN | 최신 계정·슬롯 재확인, 강제 교체 금지. 외부 결과 불명은 작업 ID 대사, 내부 실패는 같은 주체 재검증 후 진행. 공급자 조회/중복 방지 미지원은 해당 경로 차단 |
| commit 후 유실·재조회 실패 | 기존 수락은 같은 키·서명·현재 본인과 원 수락 이력·동일 활성 소속을 확인하면 200의 동일 식별 결과만 복구한다. 서명은 기한 안에서만 대조하고 사용한 초대의 재승인은 없다. 수락 이력의 resultRevision과 현재 소속 판본이 다르거나 새 키이면 이전 범위 재생 없이 409 REVISION_CONFLICT 또는 INVITATION_USED로 중단한다. 회수는 은닉 404다. 신규는 중복 제출 시에도 사용된 증명에 201이나 쿠키를 재생하지 않는다. 409 INVITATION_USED만으로 성공을 추정하지 않고 기존 로그인으로 재인증 후 NAV-01(W)으로 현재 참여 확인, 세션을 다시 재생하지 않는다. 양쪽 모두 이후 조회만 실패하면 로그인/생성 반복 금지 |

<a id="api-team-05"></a>
## API-TEAM-05 — 초대·가입 소속 접근 회수

- **연결 요구·관계:** [REQ-TEAM-004](../../FUNCTIONAL_SPEC.md#fn-req-team-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-004)

- **호출·책임** [행 메뉴](../../../../FE/user-web/src/features/team/components/team-row-menu.tsx)의 [제거 확인](../../../../FE/user-web/src/features/team/components/remove-dialog.tsx). **신규** `DELETE /api/workspaces/:workspaceId/memberships/:membershipId` · O · `onehand.team.revoke`.
- **요청 DTO** TeamRevokeRequest. 현재 공간과 대상 M(초대 ID가 아님), query expectedRevision 필수(부호 없는 10진 정수 0~2147483647). 예 `DELETE /api/workspaces/W/memberships/M?expectedRevision=0`. 의도 키와 현재 요청자 소속 헤더는 대상 M과 별개다. 추가 필수 header X-Removal-Target은 01의 removalTarget(패딩 없는 정규 base64url 43자)이다. 누락·형식 오류는 400, 값 변경은 409 REVISION_CONFLICT. 요청 및 204 성공의 JSON 없음. 오류는 공통 오류 DTO다.
- **처리 T** Owner 재인가 → 동일 확정 키 검사 → 같은 공간·대상·판본 및 [대화상자](../../../../FE/user-web/src/features/team/components/remove-dialog.tsx)가 보여 준 대상 확인값 재대조 → PENDING(만료 포함)은 미사용 초대 취소, JOINED 비Owner는 그 소속만 회수 → 하위 활성 관계 종료·대상 revision·accessRevision 각 1 증가와 CANCELLED 또는 REVOKED 이력 공동 확정. 철회 대상의 Actor·팀 행·기록·다른 공간·다른 기기·비밀번호는 보존한다. 프로젝트별 단건 해제나 전체 로그아웃을 실행하지 않는다. 외부 취소 호출 없음, 대기 발송은 중단하고 진행 건은 별도 대사한다. 잠금 순서를 거슬러 Auth 시도를 갱신하지 않는다. 회수 범위는 대상 소속의 현재 접근 전체다. 기존 제약의 CASCADE에 의존하지 않으며 중간 실패는 이력 포함 전체 rollback이다.
- **성공** 204 body 없음. 같은 권한·같은 키·같은 입력은 완료 이력으로 204 복구, 새 키로 이미 제거된 행은 404 NOT_FOUND, 대상이 수락으로 변경됐으면 409 REVISION_CONFLICT 후 재확인한다. 본인·모든 Owner 제거는 403 FORBIDDEN. 전송 전 닫기는 유지, 전송 후 응답 소실은 같은 키의 result로만 명령 완료를 확인한다. 키나 원 확인값을 잃었으면 01은 현재 행의 부재만 확인할 수 있다. 성공 뒤 명단 실패는 조회만 복구한다. 실패 시 변경된 권한을 재확인한 후 허용된 문맥에서만 대화상자를 유지한다.
- **대상 비교**. [저장소](../../../../FE/user-web/src/features/team/data/create-team-store.ts)가 ID·이메일·판본을 다시 비교한다. 01에서 서버 전용 분리 키로 환경·W·요청자 M·대상 M·대상 revision·화면에 제공한 이름과 주소(null 구분)를 길이 구분해 HMAC-SHA256한 값이 removalTarget이다. 접근 자격으로 쓰지 않는다. 05의 신규 명령은 같은 T에서 표시 원본까지 다시 확인한다. 주소·이름을 숨기는 범위가 바뀌거나 키 교체로 이전 확인값을 확인할 수 없을 때도 충돌로 처리한다. 변경되면 최신 명단을 읽고 다시 확인받는다. 표시 주소가 없으면 허용된 이름으로 안내하고 로그인 주소를 보충하지 않는다. 완료 복구는 같은 키와 원 입력의 결합을 우선 검사한다. 표시값·확인값을 URL·로그·분석에 남기지 않는다.

## FE 이행·후속 검증

[팀 작업 hook](../../../../FE/user-web/src/features/team/hooks/use-team-action.ts)과 초대 수락의 요청 세대·화면 수명 검사를 유지한다. 시작한 계정/로그인 세대·공간·소속·프로젝트·입력 판본별로 구독과 진행 상태를 분리한다. 중복 제출과 IME 조합 중 Enter를 막고, 이전 성공/실패/finally가 새 상태를 바꾸지 못하게 한다. 언어 변경은 일반 입력·선택 순서와 업무 값을 유지하고 안내만 바꾼다. 계정 변경·이탈 시 비밀과 이전 공간 초안/조회 캐시를 폐기한다. 취소는 원래 버튼, 제거 후 행이 없으면 다음 가능한 버튼이나 표 제목에 초점을 돌린다. mock/live와 User/Admin 상태는 분리한다. 현재 mock 라우트의 invitationId는 팀 행 ID다. live 어댑터에서는 I로 03·04를 호출하고 응답 M을 teamRowId·완료 안내에 연결한다. 로그인 복귀 주소에는 허용된 초대 path만 남긴다. 이 전환 전에는 원본 ID로 live proof를 대체하지 않는다. 표시 이메일이나 팀 범위가 바뀌면 열린 제거 창의 대상 정보를 다시 읽고 재확인한다. live에서도 불변 소속 키로 대상을 찾고 대상 판본과 표시값 확인을 모두 적용한다. 이전 이메일을 대상 검색 조건으로 사용하지 않는다.

[확정 이력](../DB-SCHEMA/WORKSPACE_TEAM.md#atomic)에 따라 02·05 완료 결과는 같은 원 처리 소속에서만 복구한다. 사용자가 바꾼 입력·로그인·공간에 이전 요청 키를 자동 이식하지 않는다. 04 new의 201 응답은 최초 발급 한 번뿐이며 C06의 일반 결과 재생에서 제외한다. 서버가 계정 확인 전 내부의 가입 존재·충돌·진행 여부별로 상태·헤더·오류 본문을 달리 노출하지 않는다. 유효한 초대 증명 아래 new의 계정 귀속을 입증하지 못하면 동일한 INVITATION_AUTH_REQUIRED로 안내한다. existing의 정상 App 본인과 수신자가 다를 때만 RECIPIENT_MISMATCH다. 초대 증명 자체가 무효면 두 분기 모두 404를 우선한다.

| 후속 실행 대상 | 검증할 경계 |
| --- | --- |
| 01 | setup의 대기→만료·가입→회수·오류, N/J 정보 차이·프로젝트 팀 탭 이메일·미수락 제외·가입일·표시 변경·빈 목록·회수 중 지연 응답 |
| 02 | 두 탭 주소 중복, 만료 후 제거, Partner 숨은 선택·다른 공간 ID, 저장 실패/응답 유실/조회 실패/전달 불명 |
| 03 | ID 단독·다른 초대 서명·만료·사용·새 탭·수신 정보 최소화, URL과 분석 이벤트 유출 방지 |
| 04 | 일반/초대 동시 가입, 기존 로그인·다른 계정·추가 인증, 공급자 성공 후 rollback·만료·취소·중복·세대 쿠키 순서·온보딩 복귀 |
| 05 | 회수와 수락·담당 배정·시간 저장 경합, 확인창 뒤 표시 변경·다른 사용자 확인값, 타 공간 유지, 제거 후 재가입·과거 참조, 동일 결과 복구 |

후속 구현은 [C10](COMMON.md#comments)의 한글 역할/API/기능/번호 흐름 주석을 적용한다. 이상의 검증은 미실행이며 [미결과 처리 시점](../../OPEN_QUESTIONS.md)을 유지한다.

<a id="team-outcomes"></a>
### 02·05의 전송 유실과 지연 제출 · 5단계 재검토 1차

- 두 경로에만 `X-Team-Mode: apply`(명시 실행) 또는 `X-Team-Mode: result`(원 결과만 확인) 단일 헤더 필수다. 누락·중복·다른 값·다른 경로의 사용은 400 VALIDATION_FAILED. 공통부의 CORS·Origin·인증·키·입력 검증, 응답·로그 보호를 동일 적용한다. 모드는 의도 지문에서 제외한다. 모드를 무시하는 구형 서버로 전송하지 않는다. 04는 수신자·기한·가입 단계별 복구를 유지한다.
- result는 **같은 경로·method·정규 입력·원키**로 현재 본인 O와 같은 활성 처리 소속을 다시 검증한다. 원 명령 키 공유 잠금 후 RC의 새 조회에서 해당 사건·대상·입력·현재 권한을 맞춘다. 확정 건만 이후 판본 변화와 분리해 02의 최초 201 또는 05의 204를 반환한다. 확정 키의 다른 입력은 409 IDEMPOTENCY_MISMATCH. 미관찰이고 아래 판본 변경으로 원 실행이 차단됐는지 확인할 수 없으면 409 OPERATION_PENDING(처리 중 또는 확인 불가), 무결성·복원 근거 손상은 503 RESULT_UNKNOWN. 자격 오류와 은닉은 공통부 우선이다. 요청자 판본 불일치의 예외는 같은 완료 명령뿐이다. 미관찰은 미접수 증거가 아니다. result는 판정 전후 모두 새 초대·회수·전달·이력·쿠키·판본 변경은 0이다. 기존 event의 결과 확인은 .replayed, 미관찰은 .failed(info), 손상은 .failed(error)로 구분한다.
- 최초 apply는 01 team의 현재 응답과 동일한 방문·계정·세션 세대·W·처리 M을 확인해 제출한다. 02는 화면에 쓰인 공간 판본, 05는 대상 판본과 제거 확인값을 고정한다. 02 예시의 W=2에서 초대 성공 후 W=3, M=0이다. 05로 취소하면 W=4, M=1이다. 다른 키로 지연된 02(W=2)는 주소가 다시 비어도 실패한다. 원키 result는 당시 pending을 확인할 뿐이다. 이후 재초대는 새 M과 새 의도다. 관련 없는 DIRECT 변경으로도 02가 충돌할 수 있으므로 01을 다시 읽고 입력을 보존해 사용자 재확인을 받는다. 판본을 자동 교체하지 않는다. 명단의 최신 판본을 옛 키에 붙여 다시 보내지 않는다.
- 목의 useTeam은 읽기 오류만으로 항상 canEdit을 끄지는 않는다. live에서는 초안과 제출 가능 여부를 분리하고 이전 목록·다른 방문의 값으로 제출하지 않는다. 가상 empty/denied, 실제 0건, 조회 장애를 구분한다. 최초 유효 전송 뒤에는 닫기·Abort가 미실행 증거가 아니다. 동일 방문에서 결과 불명 시 result만 요청한다. 사용자가 원 실행을 여전히 원하고 원 세대·입력이 유효할 때만 같은 키의 apply를 명시적으로 재시도한다. 재로그인 뒤 옛 제출을 새 자격에 얹어 실행하지 않는다. 키·입력 유실 시 현재 01만 읽고 자동 재명령 금지. 이전 제출의 첫 도착 자체를 취소할 수 없으므로 확인 없는 성공·취소 표시를 하지 않는다. 201/204 이후 목록 오류에서는 목록만 복구한다.

**미관찰 후 재개.** 원키 보호 중 일관된 최신 판정에서 사건이 없고 저장 이력의 연속성을 신뢰할 수 있을 때만 다음을 적용한다. 같은 활성 처리 M의 판본이 이미 달라졌거나, 02의 W 판본 또는 05의 같은 W에 속한 가시 대상 판본이 기대값을 지났다면 409 REVISION_CONFLICT다. 판본은 감소할 수 없으므로 옛 입력의 첫 실행도 불가능하다. 새 01 후 재확인한다. 대상 회수·타 공간은 기존 은닉을 우선한다. 판이 아직 맞으면 미도착 요청을 배제할 수 없어 OPERATION_PENDING이다. 원 입력 재시도 시 apply가 먼저 오든 지연 요청이 먼저 오든 같은 사건 하나만 확정된다. 키가 다르면 신규 명령이므로 미관찰만으로 자동 생성하지 않는다. 사라진 이력·판본 역행이 의심되면 이 추론을 중단하고 RESULT_UNKNOWN으로 격리한다.

### 6단계 3차 · 생성 화면과 초대 화면의 판본 인계

독립 예시로 같은 활성 Owner가 프로젝트 생성과 초대 창을 열었다. 01 `?view=initial-owner`의 200이다. 요청자 M의 판은 2, W의 접근 판은 7이다. 다른 소속의 화면에서는 이 항목의 ID가 요청자 M일 필요가 없다.

```json
{"view":"initial-owner","status":null,"projectId":null,"accessRevision":7,"items":[{"membershipId":"60000000-0000-4000-8000-000000000006","name":"예시"}],"total":1}
```

1. [PROJECT-03](PROJECT_API.md#api-project-03)의 열 생성 예시에 items의 membershipId와 name을 각각 expectedOwnerId·expectedOwnerName으로 넘긴다. 모든 업무 요청의 소속 헤더는 여전히 **요청자** 값이다. O가 참여자로 추가되면 O의 판은 2→3, W는 7→8, 새 P 판은 0이다. 직접 참여 사건의 양쪽 판은 DB 내부 근거다. 원 201에 사건·실행 비교 열을 더하지 않는다.
2. 201 유실 시 같은 W의 NAV-01로 현재 계정·M과 두 판을 확인하고 원 키만 PROJECT-01 result로 보낸다. 적용 뒤 다른 변경도 있을 수 있어 현재 판 3·8만으로 성공을 추론하지 않는다. 작성자가 다른 M이면 그 사람의 판을 3으로 추정하지 않는다. 새 로그인의 현재 조회권으로 이전 세대의 미확정 명령을 실행하지 않는다.
3. 이전 01 team에서 7을 본 초대 창이 현재 소속 헤더만 갱신한 채 신규 02 apply를 보내더라도 아래 409다. 낡은 요청자 헤더라면 앞선 접근 검사부터 적용한다. 01 team과 PROJECT-01 invite를 새로 읽고 선택을 다시 확인한다. invite 항목에서 W 판을 구하거나 7을 8로 자동 대입하지 않는다. **이미 확정한** 02 result는 원 입력·원 키를 대조해 당시 201을 확인할 수 있다.

```json
{"statusCode":409,"error":"REVISION_CONFLICT","retryable":false}
```
