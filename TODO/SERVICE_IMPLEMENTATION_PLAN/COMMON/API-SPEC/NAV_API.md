# NAV API · 접근 문맥·허용 업무 검색·대시보드

2026-12-29 KST · **계약 상태: draft** · NAV-01은 5-4, NAV-02·03은 [5-29](../../DETAILED_DESIGN_PLAN.md#unit-5-29) 작성 범위다. [읽기 정본](../DB-SCHEMA/READ_MODELS.md) · [기존 윤곽 이력](#outline-history) · [자체 점검](../../EXECUTION_PLAN.md#stage5-29-write) · [별도 검토](../../EXECUTION_PLAN.md#stage5-29-review) [5단계 재검토 1차](../../EXECUTION_PLAN.md#stage5-recheck-1) 반영 · draft.

책임 후보: Workspace 문맥 / Search / Dashboard query 조정. 데이터 객체: [D02·D15](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 sidebar는 generic Object/List 정보. 현재 업무검색/대시보드 전용 HTTP는 없음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-NAV-01](#api-nav-01) | 현재 업무 접근 문맥 | `GET /api/users/me/work-context` | 신규 |
| [API-NAV-02](#api-nav-02) | 허용 업무 전역 검색 | `GET /api/workspaces/:workspaceId/search` | 신규 |
| [API-NAV-03](#api-nav-03) | 업무·재무 요약 | `GET /api/workspaces/:workspaceId/dashboard` | 신규 |

<a id="api-nav-01"></a>
## API-NAV-01 — 현재 업무 접근 문맥

- **연결 요구·관계:** [REQ-NAV-001](../../FUNCTIONAL_SPEC.md#fn-req-nav-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-001) · [REQ-TEAM-003](../../FUNCTIONAL_SPEC.md#fn-req-team-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-003) · [REQ-AUTH-007](../../FUNCTIONAL_SPEC.md#fn-req-auth-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-007) · [REQ-PRJ-001](../../FUNCTIONAL_SPEC.md#fn-req-prj-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-001) · [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001)

- **소비자·책임** User Web [AppShell](../../../../FE/user-web/src/app/layouts/app-shell.tsx)과 [접근 경계](../../../../FE/user-web/src/app/router/route-boundaries.tsx)의 최초 진입·재진입, 일반 가입/로그인·추가 인증 완료·[초대 수락](TEAM_API.md#api-team-04) 직후, 권한 변경 감지 후 재조회. 메뉴 열고 닫기·좁은 화면 초점·현재 위치는 FE 상태다. WorkspaceContext application이 [D02 공개 port](../DB-SCHEMA/WORKSPACE_TEAM.md#access)를 조정한다. PROJECT-03의 일반 생성 및 제안 경유 선저장 직후에도 호출한다.
- **신규** `GET /api/users/me/work-context` · A. 활성 App bearer 필수. 계정은 서버가 도출하며 X-Auth-Context·refresh·초대 proof·제한 세션·플랫폼 Admin 자격으로 접근하지 않는다. 공간 없는 계정도 호출 가능하다. 소속 기대 헤더를 처음부터 요구하지 않는다.
- **요청 DTO** NavContextRequest. path 변수·body 없음, query workspaceId?:UUID 문자열 하나. 누락은 아래 초기 결정, null·빈 값·중복·다른 타입·임의 role/returnTo·미허용 필드 거절. 예 `GET /api/users/me/work-context` 또는 `GET /api/users/me/work-context?workspaceId=W`. Authorization: Bearer <App자격>, 선택 X-Request-Id. 정렬·페이지·전체 목록은 없다.
- **성공** 200 NavContextResponse. 아래의 모든 키가 존재한다. 정상일 때 workspaceId·membershipId·역할·번호·범위는 필수다. 현재 선택 가능한 소속 자체가 없을 때에만 공간 필드를 함께 null로 보낸다.

| 필드 | 타입·조건 | 원본과 소비 |
| --- | --- | --- |
| accountId, workspaceId, membershipId | ID, ID 또는 null, ID 또는 null | User·현재 Workspace·JOINED 팀 행. FE의 session.id/actorId는 계정, invitation.teamRowId는 소속이다. BE Actor.id는 반환하지 않는다 |
| membershipRevision, accessRevision | 각각 int≥0 또는 null | 현재 소속의 조건부 변경 번호와 공간의 관계 변경 번호. 다른 사람의 변경이 본인의 가입 세대를 바꾸지 않는다 |
| role | Owner / Collaborator / Partner / Member 또는 null | 제품 역할. Member는 비초대 일반 회원 검증 문맥에만 대응, 임의로 과거 ADMIN/MEMBER를 변환하지 않는다. FE session.role은 Owner만 owner, 그 외 member |
| projectScope | {allProjects:boolean, projectIds:ID[]} 또는 null | 협업자는 현재 유효한 SELECTED 프로젝트만 선택 순서로, 0개도 가능. Owner/Partner는 true와 [], [비초대 일반 문맥](../DB-SCHEMA/WORKSPACE_TEAM.md#b07-access)은 전체 근거가 있으면 true와 [], 직접 범위만 승인됐으면 false와 현재 유효한 같은 W의 DIRECT ID만 중복 없이 반환하는 안이다. 미확정 범위를 빈 성공으로 바꾸지 않는다. 직접 참여만으로 초대 역할 범위를 확장하지 않는다. 초대 역할에만 FE invitation을 구성 |
| workspaceName, companySummary | string 또는 null, {name:string} 또는 null | 현재 공간명과 허용된 회사명만. 회사 정보 미설정/표시 비허용이면 회사 객체 없음. 조회 장애는 null 성공 금지 |
| onboardingState | required / complete / invited / no-workspace | 일반 설정 필요/완료, 이번 공간에서 초대 경로, 유효 소속 없음. 초대 수락이 다른 공간의 설정 완료를 기록하지 않음 |

**예시** `{"accountId":"U","workspaceId":"W","membershipId":"M","membershipRevision":1,"accessRevision":4,"role":"Collaborator","projectScope":{"allProjects":false,"projectIds":["P"]},"workspaceName":"한결 스튜디오","companySummary":null,"onboardingState":"invited"}`. 소속 없음 `{"accountId":"U","workspaceId":null,"membershipId":null,"membershipRevision":null,"accessRevision":null,"role":null,"projectScope":null,"workspaceName":null,"companySummary":null,"onboardingState":"no-workspace"}`.

### 조회·복귀 순서

1. Auth로 활성 계정·세션을 확인한다. Workspace의 일관된 읽기 R에서 현재 소속·범위·프로젝트 유효성·회사 설정을 조회한다. 기본 공간을 생성하거나 최근 방문 상태를 저장하지 않는다. 로그인 성공·AUTH-07의 사용자 확인은 업무 권한 검사를 대체하지 않는다. 사용자 인증 성공 후 회사·소속 조회만 실패했다면 초기 가입·로그인·초대 명령을 되풀이하지 않는다. 단일 판정과 다중 읽기의 [최종 재검사](../DB-SCHEMA/WORKSPACE_TEAM.md#work-read)를 적용한다. 명단 변경을 감지하면 NAV와 해당 선택지를 갱신한다. 초대 제출 기대판은 TEAM-01 team이 제공한다.
2. AUTH-02 정상 가입·09 확인 가입 및 TEAM-04 수락 직후는 응답 공간, 같은 로그인에서 재개할 때는 검증할 현재 공간을 명시한다. 회수·존재하지 않음·타인 공간은 동일 404, 다른 공간으로 요청을 조용히 바꾸지 않는다. 응답에 공간이 없는 AUTH-03·04·12의 새 로그인과 AUTH-04 일반 가입은 미지정 조회로 시작한다. 명시값 없이 활성 소속이 0개면 no-workspace와 계정 메뉴, 하나면 그 공간이다. 여러 개면 새 로그인에서 INITIAL_OWNER로 입증한 유일한 일반 미완료 대상과 해당 현재 소속이 있는지 먼저 검사한다. 있으면 아래 3번의 그 공간으로만 진입한다. 이는 4번의 명시한 수락 직후 복귀를 바꾸지 않는다. 대상이 중복·불명확하면 STATE_CONFLICT로 보류한다. 그 밖에 여러 개면 [목 세션](../../../../FE/user-web/src/mocks/create-preview-runtime.ts)의 첫 공간과 [초대 수락](../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts)의 새 공간 우선 동작에 맞춰 초대 소속 우선으로 초대끼리는 joinedAt 내림차순, 그 외는 joinedAt 오름차순, 동률은 소속 ID 오름차순을 **후보**로 둔다. 기존 데이터의 다중 일반 소속 기본 순서는 Q-003 확인 전 확정하지 않는다. 전환 UI·영구 선택 설정은 추가하지 않는다. 목의 배열 순서는 가입 시각이나 기본 공간을 영구 저장한 증거가 아니다. 복수 소속의 기본값이 미확정이면 임의의 첫 행을 노출하지 않고 그 분기의 확정을 보류한다. 새 프로젝트 확정 시 동일 W를 명시하고 현재 자격으로 접근 판본과 내 소속 판본을 다시 받는다. 과거 M 판본 헤더를 이 조회의 선결 조건으로 삼지 않는다. 내 M이 바뀐 201 유실도 동일하다. 소속 ID가 달라지면 이전 결과 조회·상위 저장을 중단한다.
3. [로그인](../../../../FE/user-web/src/features/mock-auth/hooks/use-login.ts)과 [추가 인증](../../../../FE/user-web/src/features/mock-auth/hooks/use-two-factor.ts)은 **수락 전** 현재 계정의 일반 초기 설정 대상이 미완료인 경우 /onboarding을 거친다. [설정 완료](../../../../FE/user-web/src/features/company-setup/hooks/use-onboarding.ts) 후 검증한 returnTo로 돌아간다. 이미 완료한 계정은 공개 선택 의도가 있으면 /auth/continue, 없으면 검증된 returnTo를 따른다. 초대 화면 자체는 /invite/:workspaceId/:invitationId와 /app/invitations/:workspaceId/:invitationId 둘 다 WorkspaceBoundary 밖에 있다. 로그인 복귀에는 [허용된 앱 경로](../../../../FE/user-web/src/features/preview/model/preview-return-path.ts)인 후자의 검증된 W·I 경로만 다시 구성해 query·hash·proof를 제거하고 수락 전에는 해당 공간의 소속을 요구하지 않는다. 소속 없는 계정에 새 공간을 만들지 않는다. AUTH-03·12의 onboardingRequired는 해당 초기 판정의 안내값이다. AUTH-04는 이 필드 없이 NAV로 판정한다. 정상 세션으로 NAV를 확인하고 현재 일반 설정 대상이 있는 경우에만 required로 보낸다. no-workspace는 회사 설정을 요구하지 않으며 본인 초대 진입과 계정 메뉴를 허용한다. 일반 미완료 공간과 수락 공간이 공존할 때 설정 이탈 기록은 원 공간에 남긴다. [5-6](SETTINGS_API.md#api-settings-02)의 SetupSummary로 현재 일반 초기 회사의 완료를 확인한다. 이전 로그인 힌트나 직군 완료 시각으로 확정하지 않는다. SETTINGS-02 성공 후 같은 W로 SETTINGS-01과 NAV-01을 재조회한다. /app에 전달한 setupJustCompleted와 공개 선택 인계는 분리한다. 이번에 설정을 마친 사용자는 같은 계정·공간·인증 세대에 남은 선택을 대시보드의 명시적인 링크로만 이어간다. 회수된 소속·없는 회사 근거는 임의의 새 Owner 생성 사유가 아니다.
4. **수락 성공 직후**는 해당 초대 공간에서 회사 설정을 건너뛰고 TEAM-04 결과와 현재 NAV의 U·W·M이 일치하고 해당 업무 조회가 허용한 첫 선택 프로젝트 또는 /app/projects로 간다. 이후 일반 재진입은 허용된 직접 경로를 존중한다. 외부 URL·다른 계정 의도·허용되지 않은 직접 주소·누락 대상은 제한 안내 및 현재 허용 목록으로 복귀한다. 서버가 임의 리다이렉트 URL을 반환하지 않는다. 수락 확정 후 NAV 조회 실패는 같은 W로 조회만 재시도한다. 소속이 바뀌었으면 이전 성공 안내·프로젝트 선택을 이식하지 않는다.
5. 계정·세션 세대·공간·소속·판본·프로젝트와 요청 순서를 조회 키로 사용한다. 변경/회수 시 이전 화면을 가리고 대기 요청 중단, 이전 검색·최근 결과·파일·타이머 표시·업무 캐시와 초안을 분리/폐기한다. 화면 정리 자체가 서버 저장·타이머 삭제 명령은 아니다. 소속이 바뀐 뒤 과거 성공·실패·finally를 새 상태에 적용하지 않는다. 명단 변경만 감지된 경우 현재 문맥과 영향받는 후보를 재조회한다. 타 기기 즉시 화면 차단은 미검증이며 재진입·포커스 복귀·거절 시 갱신하고 서버는 매 업무마다 재판정한다. 동일 W·M에서 accessRevision만 달라져도 검색·요약·선택지·파일 등 영향 결과를 무효화한다. 서버의 현재 소속 확인과 프로젝트별 재인가는 응답 적용 검사와 독립이다.

<a id="work-rights"></a>
### 역할·기능별 접근표

[메뉴](../../../../FE/user-web/src/features/app-shell/workspace-menu.tsx), [협업 프로젝트](../../../../FE/user-web/src/features/invitations/components/collaboration-project.tsx), [할 일](../../../../FE/user-web/src/features/tasks/data/create-task-store.ts), [시간](../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts) 기준이다. 서버 판정은 [C02](COMMON.md#access)의 A/W/N/J/O/S와 개별 업무 조건 전부를 적용한다.

| 행동 | Owner | 초대 Collaborator | 초대 Partner |
| --- | --- | --- | --- |
| 공간·프로젝트 조회 | 가입 공간 전체 프로젝트 | 해당 공간의 선택 0..N만 | 해당 공간의 모든 프로젝트 |
| 팀 명단·생성·철회 | N 목록, O 초대·제거. 자기 자신·Owner 제거 불가 | 전체 명단/관리 불가 | 전체 명단/관리 불가 |
| 초대 수락 | 대상 주소·본인 증명·타 공간 조건 | 수신자일 때만 동일 조건 | 수신자일 때만 동일 조건 |
| 프로젝트 생성·수정, 고객·문서·청구·입금 | N 및 각 업무 조건 | 전역 권한 없음. 허용된 프로젝트의 고객 표시명은 가능 | 동일. 전체 프로젝트가 재무 권한을 주지 않음 |
| 작업·하위 작업 | 현재 프로젝트 가입 후보 지정. 상태 설정·보관·삭제 O. 적용 링크의 실제 조건은 비초대이며 비Owner 직접 진입·실행은 Q-003 확정 전 허용하지 않는 후보 | 허용 범위의 작업 및 현재 후보 지정, Owner 전용 조작 차단. 템플릿 적용 링크 숨김, 서버 차단 후보와 목 직접 적용의 차이는 TASK-16·Q-003 | 같은 제한, 프로젝트 범위만 전체 |
| [서비스](SERVICE_API.md#service-common) | N 목록·정적 탐색, Owner만 편집/삭제 확인·변경·결과. 문서 선택은 해당 작업 권한 추가 | 영역·선택·복사 차단 | 동일 |
| 시간 | 프로젝트 팀원에 한해 수동 대리 가능, 타이머 본인 | 허용 프로젝트의 제한 시간 표시, 생성 허용 경로에서 본인만 | 같은 제한, 프로젝트 범위만 전체 |
| 설정·메뉴 | 현재 일반 메뉴와 각 설정별 권한 | 프로젝트·할 일 메뉴. 개인 프로필·알림·client-mode는 허용 경로와 개별 검사 | 동일 |
| [제품 구독](SUBSCRIPTION_API.md#boundary) | 현재 O의 구독과 영수증·구매·해지·의견. 원 결과는 해당 주체만. 비초대 일반 소속은 목 읽기 전용, 실제 재무 열람은 승인 조건. 메뉴·체험 배너는 별칭 이동만, 목적지의 구독 01이 다시 판정 | 구독 화면과 업무 차단 | 구독 화면과 업무 차단 |

- 비초대 일반 member의 팀 읽기는 N, 쓰기는 O다. 고객/프로젝트 쓰기를 일괄 Owner로 제한하지 않는다. 조직 Team의 직위, 플랫폼 ADMIN, 초대 전 pending/expired, 회수 상태만으로 업무를 허용하지 않는다. 기존 역할의 입증·미확인 사업 권한은 Q-003에 남긴다. 미매핑 기존 일반 역할에 일괄 전체 프로젝트를 부여하지 않는다. 활성 계정 없는 행, 제한 인증, 정지·삭제 계정은 업무 요청을 통과하지 못한다. 계정 삭제 요청 기록 자체는 정지 판정에 쓰지 않는다.
- 초대 경로에서 /app과 기존 projects·tasks 별칭을 정규화하되 프로젝트 ID 대소문자를 보존한다. 현재 협업 탭은 개요·할 일·시간·팀 안내다. 전역 생성 메뉴는 숨기고 검색·타이머는 대상 권한을 검사한다. /app/pending/time-tracking의 별칭 허용 뒤 /app/time-tracking 본 경로는 현재 허용 목록에 없다. 이를 전체 시간 보고 권한으로 확대하지 않는다. 사용자 설정·프로젝트별 시간 표시와 새 기록 생성 권한을 구분한다.
- 계정 메뉴의 본인 이름은 [SETTINGS-08 name](SETTINGS_API.md#api-settings-08)에서 읽고 공간 제목·업무 인가와 분리한다. 팀 후보 이름, 프로젝트 참여·과거 작성자, 청구 시각의 보존값은 [팀 01](TEAM_API.md#api-team-01)과 [D02](../DB-SCHEMA/WORKSPACE_TEAM.md#access)를 따른다. 뒤의 NAV-02·03도 대상별 범위 밖 자료를 검색·집계에 노출할 수 없다. 검색·대시보드·집계는 권한을 적용한 후보로만 개수·합계·추천·최근 항목을 만들고, 파일은 현재 부모와 프로젝트의 읽기/변경 권한을 발급과 제공 때 각각 확인한다. 직접 URL, 숨은 메뉴, 전체 프로젝트 범위도 해당 도메인의 허용 근거가 없으면 거절한다. Q-003에서 세부 허용 범위를 확정한다. 무소속 안내에서도 본인 이름을 읽을 수 있다. 초대 소속의 개인 설정 정식 경로·알림 별칭과 무소속·일반 온보딩 경계는 [개인 화면 진입](SETTINGS_API.md#personal-fe)을 따른다. 이름 조회 실패를 소속 회수로 처리하지 않는다.

### 오류·기술 이행·검증

- 오류 DTO는 [C05](COMMON.md#errors). 403 AUTH_ORIGIN_DENIED는 호출 중단, 429 RATE_LIMITED는 대기 후 동일 조회, 400 VALIDATION_FAILED는 잘못된 선택 폐기, 401 AUTH_REQUIRED/SESSION_EXPIRED는 현재 세대만 AUTH-05 단일 갱신 후 조회 1회 또는 로그인, 403 InactiveUser/FORBIDDEN은 보호 화면 차단, 404 NOT_FOUND는 이전 선택·자료 제거 후 한 번만 기본 문맥을 재조회하고 이전 경로·하위 ID를 새 공간에 재적용하지 않는다. 알 수 없는 역할 매핑·필수 원본 불일치는 409 STATE_CONFLICT로 업무를 열지 않는다. 503 READ_FAILED / 500 INTERNAL_ERROR는 같은 조회 재시도, 빈 공간이나 가입 재시도로 처리하지 않는다. 제한 인증은 해당 확인 화면으로만 복귀한다.
- [TEAM 공통 전송](TEAM_API.md#team-wire)의 읽기 Origin·CORS·OPTIONS·Cache-Control: no-store·X-Request-Id 노출/민감정보 규칙을 적용한다. credentials omit, Set-Cookie·본문 요청·의도 키·쓰기 이력·외부 E·outbox 없음. `onehand.nav.context.succeeded` debug, `onehand.nav.context.failed` 권한 warn·은닉 info·내부 error. User/Admin·mock/live 분리, 언어 변경은 문맥을 바꾸지 않는다. PC/좁은 화면의 키보드·IME·메뉴 닫기 초점과 재시도 접근성을 유지한다. 5-2와 동일하게 요청 추적 ID는 신뢰 경계에서 검증한 UUID만 유지한다.
- 기존 [sidebar](../../../../BE/src/modules/workspace/presentation/http/user-sidebar-workspaces.controller.ts)는 generic Objects/Lists용이다. 새 adapter와 보호 경계를 동시에 전환하고 현행 route alias·계정 메뉴를 유지한다. 실제 검증은 무소속/복수 소속/초대→다른 공간, 직접 URL·권한 회수·재가입, 조회 중 세대 전환, 회사 설정 읽기 실패와 지연 복귀를 포함한다. [C10](COMMON.md#comments) 적용, 실검증 전이다.

<a id="nav-common"></a>
## 5-29 두 조회의 공통 계약

[공통 C01~14](COMMON.md) · [인증](AUTH_API.md) · [팀 전송](TEAM_API.md#team-wire) · [접근 표](../DB-SCHEMA/READ_MODELS.md#scope) · [공개 질의](../DB-SCHEMA/READ_MODELS.md#ports) · [읽기 일관성](../DB-SCHEMA/READ_MODELS.md#consistency). 두 신규 GET은 User Web 보호용 R이다. Search와 Dashboard application이 각각 인가와 조합을 책임진다. 한 HTTP 안에서 같은 TransactionContext의 RR 관찰과 별도 RC 한 문장 재인가가 필요하다. 다른 HTTP끼리 같은 snapshot을 약속하지 않는다. 변경·의도 결합·필수 쓰기 이력·전달·outbox·재생 없음. 취소/오류 시 해당 읽기만 종료한다.

| 전달 위치·필드 | wire 타입·필수성·누락 | 검증·원본 |
| --- | --- | --- |
| path workspaceId | ID 하나 필수 | 소문자 하이픈 UUID. 모든 업무 ID도 이 형식. 경로·소속·서버 영역 일치 |
| header Authorization | Bearer App access 하나 필수 | 현재 U·로그인·기기·세션. refresh, 공개 자격, ADMIN 토큰으로 대체 불가 |
| X-Workspace-Membership, X-Membership-Revision | header ID, R의 정규 십진 문자열 각 필수 | NAV-01의 M과 기대판. R은 0..2147483647, 0 허용. U·역할·Actor를 클라이언트가 결정하지 않음 |
| Origin, X-Request-Id | header 각 단일. 교차 출처 Origin 필수, 추적 ID 선택 | 허용 User Origin만 정확 일치. 동일 출처 확인 때만 Origin 생략. 신뢰 경계 UUID만 이어 받고 나머지/누락은 서버 재발급. 응답 헤더를 읽지 못해도 본문 성공 유지 |
| page, X-Nav-Set | 허용 목록에서만 query 양의 정규 십진 문자열, header 불투명 문자열 | page 생략=1. 1은 헤더 금지, 2 이상은 같은 목록 첫 응답의 set 필수. 상세는 아래. pageSize·sort·direction은 받지 않음 |
| body·cookie | 모든 예에서 **Body: 없음**, cookie 자격·설정 없음 | credentials omit. sales_b2c_refresh의 발급·교체·삭제와 Path는 AUTH의 refresh 경계에만 속한다. X-Auth-Context·의도 키·임의 계정/권한·검색 원문 query 금지 |

- GET/OPTIONS 이외 불허. TLS, 허용 출처별 CORS·Vary: Origin, preflight에 Authorization, X-Request-Id, X-Workspace-Membership, X-Membership-Revision, X-Nav-Set 및 search의 X-Nav-Search·X-Nav-Recent만 필요 범위 허용. OPTIONS는 자격/상태 변경 없음. 허용 응답·오류에 X-Request-Id 반환 및 Access-Control-Expose-Headers, Cache-Control: no-store, 민감 화면 Referrer-Policy: no-referrer. 교차 출처 정책 거절은 브라우저에서 본문 없는 실패일 수도 있다.
- 출처와 전송 기본 형식, 인증된 주체와 문맥 확인 후 분기·입력 형식·대상 접근·읽기·최종 검증 순이다. 병합 전 raw header(이름 대소문자 무시)·query 중복, 추가 업무 필드/헤더, body·배열/객체 대입, 잘못된 인코딩·NUL·고립 surrogate·필수값 공란·타입 대용 문자열 null·숫자 필드 부호·선행 0·소수·범위 초과를 거절한다. 검색 원문의 null 네 글자나 001은 문자 그대로 허용한다. 브라우저 기본 헤더와 추적 ID 재발급은 별도다. AppModule에 모듈·공개 port·TransactionManager·logger 등록, AuthGuard/CurrentUserResolver와 W 해석, ParseUUIDPipe·EmptyRequestPipe 및 whitelist/forbidNonWhitelisted·명시 변환 DTO를 연결한다. 단일 값 검사 전 암묵 변환 금지.
- JSON object, 명시 필드 모두 필수, null은 표시된 곳만 허용한다. ID·문자열·boolean·배열은 해당 JSON 타입, R과 건수는 JSON 정수(건수 0..9007199254740991), D는 실제 YYYY-MM-DD, T는 UTC 밀리초 ISO Z, Sum은 음수 없는 최소 단위 정수의 십진 문자열(0은 `"0"`, 그 외 선행 0 없음). 넘침/손상은 반올림·잘라내기 없이 실패한다. 배열 0개와 false는 유효하다. 번역문·라우터 state·계정·접근 범위 목록·내부 원본 지문은 응답에 넣지 않는다. 기간 query의 연도 제한은 원본의 시작일·기한·발행일 등 응답 D를 자르지 않는다. 각 소유자의 달력일 범위를 검증한다.

### 연속 조회와 실패

- 공통 List는 `items:행[], total:건수, page:양의 정수, pageSize:고정 정수, set:string|null`이다. 첫 페이지 빈 집합만 total=0, items=[]를 허용한다. total은 허용 성공 집합 전체, 부분 활동의 경우 명시한 성공 원본에 한정한다. offset=(page−1)×pageSize를 큰 정수로 계산하고 마지막 페이지 이내만 유효하다. 다음 페이지가 있을 때만 set을 반환한다. 검색과 일정의 분할은 전송 단위다. 스크롤·키보드로 필요해진 묶음을 첫 응답의 set으로 직접 읽고 절대 순번에 놓는다. 미수신 구간은 빈 결과로 보이지 않는다. 활동만 사용자가 더 보기를 누른다. page는 1..9007199254740991, 문법·범위 초과는 400이다. 2 이상에서 불일치한 set은 현재 마지막 페이지를 따지기 전에 409다. 20/21/40/41건의 활동은 각각 20, 20+1, 20+20, 20+20+1이며 마지막 묶음은 set=null이다.
- set은 서버 전용 키로 HMAC-SHA256, 무패딩 Base64url 43자다. `[A-Za-z0-9_-]{43}` 전체 일치와 32바이트 정규 재인코딩을 확인한다. 형식 오류는 400, 비교 불일치·키 교체는 409 STATE_CONFLICT다. 첫 페이지에서 다음 행이 있을 때 받은 값을 그 목록 수명 동안 보관한다. page>1은 이 값 하나로 원하는 묶음을 읽는다. 마지막 응답의 null은 끝 표시이고 보유한 첫 값을 지우지 않는다. 같은 조건의 중복 응답은 page별 교체한다. 범위 밖 page는 유효한 set 확인 뒤 400이다.
- 결합값은 계약·정규화·정렬 버전, endpoint와 mode/view, 서버의 현재 U·로그인 세대·W·M·소속판·accessRevision, 적용 조건(검색 비교 문자열과 바로가기 허용 여부 또는 projectId/null 또는 양끝과 UTC today), pageSize, 고정 순서의 영역 상태와 오류, total과 **정렬된 허용 행 전체의 DTO 값과 순서**이다. 스키마 순서의 배열로 타입·null과 UTF-8 바이트 길이를 구분해 직렬화한다. page·observedAt·requestId·숨은 부모 판본·가린 열·메일 원문은 제외한다. 동일 이름의 ID 교체는 검출하고 비공개 메모만 바뀌면 유지한다. 행 전체를 한 문자열로 만들지 않는다. 비교 키·태그·원문은 비기록, 키 부재는 503이다.
- 매번 새로 인가한 집합으로 계산해 상수 시간 비교한다. set은 권한 증명이나 과거 자료 복원 수단이 아니다. 자격 거절·은닉을 먼저 처리한다. 불일치면 해당 누적 결과와 대기 중 선택·팝업을 폐기하고 첫 페이지를 한 번 새로 읽는다. 반복되면 명시 Retry다. 같은 집합의 일시 통신 실패는 앞 묶음과 구분하고 해당 페이지 GET만 재시도한다. 성공 영역이 바뀐 부분 응답도 옛 집합과 잇지 않는다. 응답의 page·pageSize·total·행 수·set 유무와 보낸 조건·요청 세대를 대조한다. 다음 행이 있는 응답은 같은 set이어야 한다. 총계 201이면 2페이지도 첫 값, 3페이지는 null이다. 검증 실패 시 이어 붙이지 않는다.
- 신규 오류는 `{statusCode:정수,error:아래 코드,retryable:boolean}` 고정이다. DB/인증 예외 문구를 통과시키지 않는다. 400 VALIDATION_FAILED(입력 정정), 401 AUTH_REQUIRED 또는 SESSION_EXPIRED(인증 경계 복귀), 403 AUTH_ORIGIN_DENIED 또는 FORBIDDEN(출처/기능 차단), 404 NOT_FOUND(없는/타 공간·타 M·비허용 상세 은닉), 409 REVISION_CONFLICT(현재 M 판 불일치, NAV-01 재확인)와 STATE_CONFLICT는 false다. 431 HEADER_TOO_LARGE도 false다. 429 RATE_LIMITED는 대기 후, 503 READ_FAILED는 현재 자격을 다시 확인한 뒤 같은 조회만 재시도할 수 있어 true다. 500 INTERNAL_ERROR는 false, 추적 ID로 안내한다. 프록시 선차단·비정형 응답·JSON shape 불일치는 안전한 읽기 실패다. 보호 경계 실패에 이전 행을 유지하지 않는다.
- event는 `onehand.nav.search`, `onehand.nav.dashboard`에 `.succeeded`(debug), `.failed`(입력/401/403/409/429 warn, 은닉 info, 5xx error), `.cancelled`(debug), dashboard의 `.partial`(독립 장애 warn)을 붙인다. C09 logger에 requestId·안전한 분기/영역 코드·상태·경과와 재시도 가능 여부만 기록한다. URL 전체·선택 ID·태그·검색어·최근 목록·건수·이름·주소·금액·메일·초안·proof·stack·요청/응답 원문은 proxy, APM, FE 오류·분석에도 제거한다.

<a id="api-nav-02"></a>
## API-NAV-02 — 허용 업무 전역 검색

- **연결 요구·관계:** [REQ-NAV-002](../../FUNCTIONAL_SPEC.md#fn-req-nav-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-002)
- **신규 GET** `/api/workspaces/:workspaceId/search`. [GlobalSearch](../../../../FE/user-web/src/features/global-search/components/global-search.tsx) 열기·검색 확정·재시도·현재 원본 갱신. W와 종류별 N/J. [목 원본](../../../../FE/user-web/src/features/global-search/data/search-sources.ts)과 [검색 저장소](../../../../FE/user-web/src/features/global-search/data/create-search-store.ts)의 카탈로그 전체를 브라우저에 복사하지 않는다.

| NavSearchRequest | 전달·필수·의미 |
| --- | --- |
| mode | query 하나 필수 `match` / `recent`. 기존 q·kind 후보는 폐기. 화면에 종류 선택이 없고 민감한 q가 URL에 남는다 |
| match | header X-Nav-Search 하나 필수. 입력 1..500 UTF-16 단위 **원문**의 엄격 UTF-8 ≤1500 bytes, 무패딩 canonical Base64url ≤2000 ASCII자. 재인코딩 동일, BOM을 전송 계층에서 임의 삭제하지 않음. 정규화 후 빈 값 거절. page/Set 허용, 100건씩. X-Nav-Recent 금지 |
| recent | header X-Nav-Recent 선택, 없으면 후보 0개. `Kind:ID`를 마침표(`.`)로 이어 1..20개, 공백·중복 쌍 금지. 최장 Proposal/Contract 8+1+36, 전체 ≤919 ASCII자. 입력 순서 유지. X-Nav-Search·page·Set 금지, page=1,pageSize=20,set=null |
| 응답 200 NavSearchResponse | mode, accessRevision:R, observedAt:T, List의 다섯 필드. match만 canOpenContracts:boolean 필수(현재 N과 계약 목록 기능 허용, 건수와 무관). recent에는 이 필드가 없다. items는 아래 SearchItem이다. 원문 반사 없이 mode·page·요청 세대로 조건을 확인한다. recent는 **후보의 현재 허용 표시**만 반환한다. 시각·방문 이력은 반환하지 않음 |

두 헤더의 값은 비밀화되지 않는다. 사전 요청·길이와 proxy 중복 접힘을 검증한다. recent는 쉼표를 문법에서 제외하므로 중복 헤더를 중간 장비가 쉼표로 접어도 거절한다. 첫 값만 남기는 장비는 전환 전 수정한다. 최근 empty는 헤더 생략으로만 표현한다. 접근 가능한 종류가 하나도 없으면 403, 허용 종류가 있고 접근 행만 없으면 200 빈 목록이다. 영역 자체 불허는 제외하되 인가 판정 실패나 필요한 허용 원본 장애는 503 전체 실패다. 최근에 전달한 다른 공간·삭제·회수 ID의 개별 판정 내역은 주지 않는다. 헤더 유무·길이로 권한을 추정하지 않는다. match 최대 2000자와 recent 최대 919자는 서로 대체하는 값이다. 연속 match는 여기에 Set과 공통 자격 헤더도 들어간다. 정상 최대 요청을 통과시킬 수 있는지 각 전송 구간에서 검증한다. 문법 한도 위반은 400, 총 헤더 한도는 431이며 앞단의 비JSON 차단도 입력·조건을 보존한다. 토큰·소속·Set을 빼거나 검색어를 분할·축약해 재요청하지 않는다. 무검색·최근·0건으로 바꾸지 않는다.

### 비교와 SearchItem

정규화 F는 ECMAScript `normalize("NFKC").trim().toLocaleLowerCase("en-US")` 순이다. 내부 공백을 접거나 단어·형태소·발음을 변환하지 않는다. 실제 화면은 useSearchDialog가 F를 적용하고 createSearchStore.read에서 다시 F를 적용한다. F가 두 번 적용돼도 항상 같다고 전제하지 않는다. 예를 들어 J+U+030C는 한 번이면 j+U+030C, 두 번이면 U+01F0이다. 목 직접 read는 한 번이다. live는 원문을 전송하고 검색 대상과 입력 모두 **한 번씩** F를 적용해 같은 원문이 자신을 놓치는 이중 변환을 없앤다. FE의 모드·바로가기 판정도 원문에서 한 번이다. 정규화로 늘어난 길이를 원문 한도에 다시 대지 않는다. `F(title+" "+relation+" "+terms).includes(F(input))`의 리터럴 부분 일치다. %·_·따옴표·역슬래시는 문자다. 날짜·상태·금액·이메일·댓글·전체 본문을 검색어 필드로 넓히지 않는다. 동일 제목과 다른 ID, 같은 UUID의 다른 kind는 각각 유지한다. 권한 적용 후 `kind:id`의 영어 localeCompare 오름차순, 동률은 원 ASCII 바이트순. 서버 비교 버전 고정, SQL 기본 collation·ILIKE로 대체하지 않는다. `ＲＥＢＲＡＮＤＩＮＧ`은 rebranding, 호환 문자·결합형은 NFKC 결과로 판단한다.

공통 `kind:아래 고정 문자열,id:ID,title:string,relation:string`. 아래 추가 열만 존재한다. relation의 없는 회사명은 ""이다. 표시용 제목이 공란인 허용 원본은 FE에서 번역된 무제 표기, 검색 자료는 원문 그대로다. terms는 서버 내부값이다. 목적지는 kind별 고정 경로에 인코딩한 id만 넣어 FE가 만든다. URL 문자열을 서버에서 실행하지 않는다.

| kind·허용 원본 | title / relation / terms(미기재는 "") | 추가 wire 필드·목적지 |
| --- | --- | --- |
| Client · N | 대표 담당자명(목에만 누락 시 표시명 대체) + ` – ` + 표시명 / 회사명 / 표시명 | 없음. `/app/clients/{id}` |
| Project · J | 현재 이름 / 허용 고객 표시명 | stage:New Lead·Proposal Sent·Contract Signed·In Progress·In Review 또는 null(초대는 항상 null, N은 필수 단계), startDate:D/null. 시작일이 있으면 Started 날짜, 없으면 허용된 단계만. 둘 다 null이면 보조 문구 생략. `/app/projects/{id}` |
| Task · J+ACTIVE | 현재 제목 / 현재 프로젝트명 | status:To Do·In Progress·Done, statusName:string 현 원명, dueDate:D/null. ID와 이름이 같을 때만 번역, 기한 별도. `/app/tasks?task={id}` 및 taskPanelEntry=true |
| Invoice · N+J+청구 읽기 | `{clientName} Invoice` / `{projectName} – {clientName}`(둘 다 당시 값) / `{number} {clientName} 청구서 {clientName}の請求書` | number는 terms에서만 양의 정규 십진 문자열, 응답에 별도 필드 없음. clientName:string, status:Drafted·Scheduled·Sent·Paid, totalMinor:Sum, currency:USD, issued:D. 번역 제목·총액·발행일·상태 표시. `/app/invoices/{id}` |
| Contract · N+J | 제목 / `{현재 P명} – {계약 상대명}` | status:Drafted·Finalized. `/app/contracts/{id}` |
| Proposal · N+J, archivedAt=null | 제목 / `{현재 P명} – {현재 고객 표시명}` | status:Drafted·Sent·Accepted. `/app/proposals/{id}` |

목의 날짜 라벨·금액 Number는 표시 구현이다. 원본에 필수인 P/고객이 손상된 경우 빈 이름으로 위장하지 않는다. match 성공의 canOpenContracts=true일 때만 `contracts`, `계약서`, `契約書` 중 하나가 정규 검색어를 포함하면 정적 `/app/contracts` 이동을 첫 옵션으로 둔다. 목은 라벨만 확인한다. 이 옵션은 total·최근·행 순서 밖이며 검색 실패 시 숨긴다.

### 검색 방문과 복귀

1. AppShell 버튼 또는 Ctrl/Meta+K로 연다. 다른 열린 dialog·텍스트 입력·contenteditable·반복키·조합 중 단축키는 제외한다. 빈 입력은 recent, draft 변경 즉시 이전 선택을 잠그고 조합 종료 후 200ms 안정된 현재 입력만 확정한다. 목 change의 slice(0,500)은 이모지를 자를 수 있다. live는 조합 중 원문을 유지하고 확정 때 500단위 경계에 걸친 마지막 쌍을 통째로 제외한다. HTTP에서 초과분을 조용히 잘라 받지 않는다. 대기/오류에는 화살표·클릭·Enter로 이전 행에 갈 수 없다.
2. combobox/listbox의 활성 ID와 키보드·마우스 선택을 동기화한다. composition과 229, compositionend 직후 settling, 같은 timeStamp의 Escape 재전달 한 번을 보호한다. 독립 Escape는 닫고 트리거에 복귀한다. 선택 시 한 번 닫고 해당 경로와 searchReturn을 전달한다. 조회·hover·선택 자체로 최근에 추가하지 않는다. 위/아래는 허용 전체 순환이다. 정적 옵션 수를 b(0 또는 1)로 놓고 결과의 0 기반 위치 i≥b는 page=1+floor((i−b)/100), 내부 위치=(i−b) mod 100이다. 첫 행에서 위로 이동 시 총 201건이면 바로 3페이지 첫 행을 읽는다. 미수신 중 선택 실행과 이전 Enter 재생은 금지한다. 도착해 해당 옵션이 마운트된 뒤만 활성 ID를 바꾼다. 입력·문맥 변경은 이 이동도 취소한다. Home/End를 검색 옵션 명령으로 빼앗지 않는다.
3. 성공한 상세의 ViewedObject만 documentId와 현재 scope·종류·ID·location.key를 검증해 연속 중복 신호를 막고 앞에 삽입, 기존 같은 쌍 제거 후 20개로 자른다. 최근 제목은 다시 읽는다. 입력 취소와 같은 문서 내 상세 복귀, 다른 탭/새 문서, logout·Reset의 차이는 [수명](../DB-SCHEMA/READ_MODELS.md#local)과 아래 복귀 표를 따른다. 목 ProposalWorkspace는 같은 방문의 preparedData와 재조회 오류가 공존해도 !isFetching이면 신호를 다시 보낼 수 있다. live에서는 현재 방문·자격·해당 ID의 확정 상세 성공이며 placeholder·오류·보관·종료가 아닐 때만 등록한다. 보관 제안의 허용된 프로젝트 카드 상세와 검색 가능 여부를 분리한다.

<a id="api-nav-03"></a>
## API-NAV-03 — 업무·재무 요약

- **연결 요구·관계:** [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006)
- **신규 GET** `/api/workspaces/:workspaceId/dashboard`. N 필수, 대상별 현재 J 및 [원본 열람 범위](../DB-SCHEMA/READ_MODELS.md#scope). [홈](../../../../FE/user-web/src/pages/setup-dashboard/index.tsx)과 [일반 프로젝트](../../../../FE/user-web/src/pages/projects/index.tsx)의 [활동](../../../../FE/user-web/src/features/dashboard/components/dashboard-activity.tsx)에서 사용한다. 목 [7개 source](../../../../FE/user-web/src/features/dashboard/data/create-dashboard-store.ts)를 통째로 읽어 넘기는 방식은 메일과 불필요한 업무 행을 노출한다. 다시 읽는 시점·기간·실패·열람권이 다르므로 한 경로의 닫힌 view로 나눈다. 홈은 필요한 setup·activity·timeline·finance·time을 독립 요청하고 mail은 클릭할 때만 읽는다. 프로젝트는 activity와 그 안의 mail에 같은 projectId를 보낸다. 모든 카드 합본이나 영역마다 새 endpoint를 둘 필요가 없다.

### NavDashboardRequest와 200 NavDashboardResponse

query `view`는 아래 문자열 하나 필수. 행의 명시 필드 외 금지. 6종 응답 공통 `view, accessRevision:R, observedAt:T`. 기간과 projectId는 요청에 대응하는 적용 조건이다. 기간을 받는 세 view에서만 from/to 양끝 D 필수, 생략·한쪽만·역전·지원 범위 밖 거절. ID가 맞아도 다른 W/권한 없는 프로젝트는 404다.

| view · 현재 소비 | query와 조건 · 공통 헤더 외 | 추가 응답 필드 |
| --- | --- | --- |
| setup · 일반 홈 진입과 회사 상세 저장 직후 | 없음 | companySetup:{companyId:ID, setupComplete:boolean(성공 시 true), detailsComplete:boolean(첫 회사 상세 저장 detailsCompletedAt이 있으면 true, 로고만으로는 불가)}. 일반 초기 대상이 아직 미완료로 바뀌어 완료 행을 확보할 수 없으면 409 STATE_CONFLICT 후 NAV-01, 완료 근거와 회사 행이 서로 모순되거나 원본 장애면 503 |
| activity · 홈 또는 일반 P의 최근 활동 | projectId?:ID(없으면 홈), page/Set 허용 | projectId:ID/null, List(Activity,20), sources, sectionErrors. 날짜·통화로 자르지 않음 |
| mail · 메일 보기 | projectId?:ID(프로젝트면 필수), eventKey:아래 사건 키 문법의 문자열 한 개. 길이 1..128 ASCII, URL 인코딩 1회. N+O와 해당 J | projectId:ID/null, eventKey, recipients:string[] 당시 이메일 1개 이상, subject:string/null, subjectKey:string/null, message:string(당시 허용 빈 값 포함). 폼만 subject=null, subjectKey=`dash.formInvitation`, 나머지는 당시 제목과 subjectKey=null |
| timeline · 문서 일정 | from,to, page/Set 허용. 양끝 포함 1..366일 | from,to, today:D(UTC), List(TimelineRow,100), sources, sectionErrors. total은 문서와 문서 없는 프로젝트 표시 행을 합친 행 수 |
| time · 기간별 시간 | from,to. 양끝 포함 1..366일. 5-12 전체 기록 및 금액 권한 | from,to, currency:USD, hasAny:boolean, count:전체 기간 내 건수, totals:Breakdown, days:{day:D,values:Breakdown}[] |
| finance · 재무 카드 | from,to,currency:USD/EUR/GBP. 5-25와 같은 재무 현황 허용 범위와 청구 읽기 | from,to,currency,today:D(UTC), outstandingMinor:Sum, overdueMinor:Sum. 현재 청구 원본 USD, 다른 통화는 일치 문서가 없을 때 둘 다 "0" |

### 허용 영역·부분 실패

`sources`는 고정 소스명별 `ok/unavailable/failed`의 객체다. activity는 Projects, Tasks, Contracts, Proposals, Forms, Invoices 6키, timeline은 Projects, Invoices, Contracts, Proposals 4키다. `sectionErrors`는 이 순서로 failed마다 한 번 `{source:해당 키,code:"READ_FAILED",retryable:true}`, 정상은 []다. ok에는 허용 행이 없어도 된다. unavailable은 기능 권한 없음만 나타내고 숨은 대상의 수·ID를 주지 않는다. 개별 행 거절은 조용히 필터링한다. failed/unavailable의 **영역 값은 adapter에서 null**, items에는 ok의 행만 넣는다. 목의 예외 message와 빈 배열을 대체하지 않는다.

- 적어도 한 허용 원본 성공 시 200으로 현재 가능한 값과 제한/오류를 함께 표시한다. 정상 0건만 자료 없음이다. 일정은 P 목록 필수, 일부 문서 장애 시 남은 점만 제공하고 기간 내 문서 없음으로 확정하지 않는다. 전부 불허 403, 허용 원본 전부 실패나 공통 인가·필수 부모 판정 실패는 503이다. 단일 카드의 장애는 그 HTTP만 실패한다. 복구는 같은 view를 처음부터 다시 구성한다. 메일 실패가 활동 실패나 실제 발송 실패가 되지 않는다. Projects만 ok이고 문서 영역 모두 failed라면 P의 이름과 위치를 보존하는 document=null 행과 오류를 함께 준다. unavailable은 범위 제한으로 표시한다. null 행·total은 읽은 결과의 행 단위이며 보이지 않는 문서의 부재나 전체 문서 수를 뜻하지 않는다.
- 일반 홈에서 projectId 없는 요청도 각 사건의 실제 P에 대한 J를 확인한다. 지정 P 분기는 N+지정 J를 먼저 확인하고 각 **사건 소유자의 명시 관계**와 교집합을 취한다. 다른 P 행, 프로젝트와 무관한 공유/응답, 폼 생성, 설정·전사 합계는 이 분기에 없다. app의 화면 출발지는 서버 권한 근거가 아니다. 같은 ID를 지정한 클라이언트가 projectId를 빼도 일반 권한을 새로 검사한다.

### Activity와 메일

`eventKey:string, action:아래 코드, at:T, targetKind:아래 종류, targetId:ID, formId:ID/null, title:string, actorLabel:string/null, status:작업 상태/null, statusName:string/null, canOpen:boolean, canReadMail:boolean`. formId는 FormResponse에서만 상위 폼 ID. actorLabel은 업무가 허용한 당시 표시명, 없거나 표시 불가하면 null로 내려 일반 주체 번역. 내부 actorId·계정·이메일 대입 금지. status 쌍은 taskStatus에서만 당시 고정 ID와 당시 원명이다. 제목의 Invoice는 원 번호 문자열로 보내 FE가 번역한다. 빈 제목은 허용 원본의 무제 표시만 가능하다. 폼 응답의 email 대체와 목 계약 signature.name의 무조건 표시는 금지한다.

원본 키에서 x는 대상 UUID, e는 원본 사건 UUID다. 형식은 문자 그대로이며 원본에 없는 ID를 새로 만들지 않는다. `at` 내림차순, 동률은 eventKey 영어 localeCompare 오름차순 후 ASCII 바이트순이다. 목의 환경 기본 비교를 서버 고정 비교로 바꾼다. actor 본인만 거르지 않는다. 한 사건을 접수·재생·재시도 횟수만큼 늘리지 않는다.

| 종류와 eventKey | action·at·표시 | 연결/제외 |
| --- | --- | --- |
| Project `project:x:created` | projectCreated · createdAt, createdName/createdActorName | 자기 P. recordedOverview의 주입 표본은 운영 이력에 넣지 않음 |
| Task `task:x:e` | taskStatus/taskComment/taskAssignment · TaskActivity.at과 당시 제목·이름 | 현재 ACTIVE P 소속. 종료 시 잔존 목 주입과 구분하여 비노출. 댓글·담당 내역 본문 없음 |
| Contract `contract:x:created`, `contract:x:e` | contractCreated · createdAt과 authorName, contractSigned · signedAt과 signatureId. 계약 제목 | 실제 내부 서명만. 권한 없는 개인 서명 입력값은 노출 금지. 고객 수락/발송으로 해석하지 않음 |
| Proposal `proposal:x:created`, `proposal:x:e`, `proposal:x:accepted`, `proposal:x:archived` | proposalCreated·proposalSent·proposalAccepted·proposalArchived. createdAt·확정 sentAt·acceptedAt·archivedAt, 현재 제목, 생성·발송 당시 발신명 | accepted는 내부 수락. 보관 후 과거 활동까지 canOpen=false. 원 전달 읽기가 허용될 때만 확정 발송 메일 가능 |
| Form `form:x:created`, `share:e` | formCreated · createdAt, formShared · 해당 FormShare.createdAt. 현재 저장 제목 | 생성은 홈만, share의 x는 연결된 formId. 공유는 접수 사실, 발송 성공 아님. 해당 공유만 메일 가능 |
| FormResponse `response:x` | formResponse · 응답 createdAt, 제출 게시본 제목·허용 displayName(두 이름 사이 공백 한 칸) | 미삭제·응답 접근·해당 응답 P. `/app/forms/{formId}?formView=responses&responseId={x}`. 메일 없음 |
| Invoice `invoice:x:e`, `invoice:x:e:cancelled` | invoiceScheduled · 예약 L.createdAt, invoiceCancelled · 그 L.cancelledAt, 즉시 invoiceSent · SENT의 finishedAt | 목 send.createdAt을 운영 완료 시각으로 쓰지 않는다. 예약은 접수와 실제 취소만, 예약 실행으로 별도 활동 증설 없음. 즉시 확정/예약 원문만 메일 가능. 수납·실패·미결을 발송 성공으로 세지 않음 |

canOpen=true는 현재 상세 경로가 있을 때만이다. 검색과 같은 경로에 Form은 `/app/forms/{id}`, 응답은 표의 경로를 사용한다. canReadMail은 가능한 사건에 대해 **현재** O·관계·전달 증거·원문 접근이 모두 유효할 때만 true다. 클릭 후 같은 W와 필요한 P 및 사건을 다시 확인해 허용 필드만 텍스트로 표시한다. 없는/임의 사건·권한 없는 대상·정리한 원문은 404, 다른 사람·다른 발송의 이력으로 대체하지 않는다. 폼의 고정 표시 제목과 메시지, 청구 수신자 원 순서, 제안의 당시 수신자·제목·본문을 구분한다. 전송 인증 URL·토큰·첨부와 HTML 실행 금지. 일반 응답·브라우저 기록·영속 캐시에는 넣지 않는다. 열려 있는 동안 권한/세대/방문 변경이 감지되거나 탭/문서로 복귀할 때 즉시 지우고 현재 열람 재검사 후에만 다시 표시한다. eventKey의 문법 위반은 400, 문법에 맞는 취소·생성 등 메일이 없는 사건도 대상 판정에서 404로 숨긴다. proposal:x:e는 SENT의 실제 전달본 한 명, invoice:x:e는 즉시 SENT의 확정본 또는 예약 접수 당시 수신자 배열 순서다. 취소 사건 자체는 메일이 없고 예약 원문이 남아도 실제 발송 증명이 아니다. share:e는 H 접수 당시 수신자 한 명과 메시지만 사용한다. 후속 전달 실패도 접수 사실을 바꾸지 않는다. 전달 자료 소실·위조 의심은 성공으로 추정하지 않는다. 권한 불명·재조회 실패·화면 이탈 시 열린 본문과 메모리 캐시를 비우며 재확인은 발송 명령을 호출하지 않는다.

### TimelineRow · 시간 · 재무

- 각 일정 행은 `projectId:ID, projectName:string, document:Document/null`이다. 현재 권한 내 P의 순서(position, ID)→day 오름차순→같은 날 Invoice, Contract, Proposal→ID 순이다. 성공 집합에 문서가 없는 P에도 한 행을 남긴다. Document는 `kind,id,title,status,day` 필수, ID·상태는 02와 같다. Invoice만 title=양의 십진 문자열 번호, day=issued, totalMinor:Sum, currency:USD 추가. 나머지는 title=제목, day=createdAt의 UTC 일자, 보관 제안 제외. 예약 슬롯·발송 예정일·시작일을 문서일로 사용하지 않는다. FE는 경계를 넘는 같은 P/날짜를 병합하여 한 점에 아이콘 최대 3개와 전체 문서 목록을 표시한다. 다음 묶음 확인 전 건수를 확정하지 않는다. 기간 하루면 나눗셈 분모 최소 1이다. 예를 들어 100·101번째 행이 같은 P·날짜면 두 묶음을 같은 set으로 확인한 뒤 한 점으로 만든다. 화면에 걸친 P의 마지막 날짜가 미완이면 다른 그룹이 시작하거나 끝에 도달할 때까지 필요한 인접 묶음을 읽는다. 장애 때 그 목록을 완성으로 표시하지 않는다.
- Breakdown은 `billed,unbilled,nonbillable` 세 필드다. 앞 두 값은 각각 `{seconds:Sum,amountMinor:Sum,unpricedCount:건수}`, 마지막은 `{seconds:Sum}`이다. 허용된 저장 기록만 사용하고 비청구 초는 별도 막대에, 미가격은 초와 건수에만 반영한다. days는 양끝 포함 하루 한 행 오름차순, 빈 날도 모든 항목 0이다. totals는 일별 수치의 합이다. hasAny는 같은 접근 범위의 기간 적용 전 실제 기록 존재다. count가 0이면 hasAny로 전체 없음/기간 내 없음을 가른다. 일별 tooltip과 합계는 동일 원본을 사용한다. 기록 링크로 이동한 뒤에만 `/app/time-tracking?from=…&to=…`에서 TIME-01 records를 읽는다.
- finance 계산과 장부의 실제 입금·기타 수입·비용·월별 손익은 [사례별 산식](../DB-SCHEMA/READ_MODELS.md#math)과 [LEDGER-01](LEDGER_API.md#api-ledger-01)을 따른다. 기간·통화 동일 조건으로 호출하되 독립 응답이다. 공통 변경이 감지되면 발행 기간의 잔액과 입금 기간의 장부를 각각 갱신한다. NAV-03의 accessRevision이 현재 NAV-01과 다르거나 한쪽이 이전 로그인/방문/조건이면 합성 표시를 중단하고 문맥 확인 후 다시 읽는다. LEDGER-01 dashboard에는 accessRevision이 없다. FE 요청 문맥·무효화 세대를 대조하고 각 응답의 접근 재검사는 각 서버가 담당한다. 같은 문맥도 거래 시점 일치를 증명하지 않는다. NAV-03에는 paidMinor·manualMinor·hasAny를 재발급하지 않는다. 목 FinancialCards는 장부와 청구가 모두 필요하다. 한쪽 실패 시 해당 합성 표시를 보류하고 성공한 독립 차트·카드를 유지한다. 실패를 0으로 치환하지 않는다. 발행·기한 미수와 실제 입금을 서로 차감해 새 손익을 만들지 않는다. 목 2024년 기간은 live 서버의 기본값이 아니다. adapter가 현재 화면의 적용된 양끝·통화를 두 HTTP에 명시한다. 미선택 기본 기간의 실제 운영 기준은 Q-002에 남기고 승인 전 목 시계를 실제 거래에 적용하지 않는다. UTC 자정 경과를 인지하거나 탭에 복귀하면 today 의존 표시와 미수 경계를 재확인한다. 명시한 범위·입력 중 초안은 이동시키지 않는다.

<a id="nav-ui"></a>
### 브라우저 직접 소비와 복귀

| 현재 사용자 행동 | 최초·갱신·실패 후 행동과 명령 경계 |
| --- | --- |
| /app 진입 | NAV-01의 인증·설정 완료 경계 후 진입한다. AppShell에서 이미 얻은 본인 이름의 첫 어절과 UTC 날짜/시(12시·18시 경계)를 현지화한다. setupJustCompleted의 1초 표시는 초기 연출이다. 조회 성공이나 자료 0건의 근거가 아니다 |
| 초기 안내 | 03 setup의 detailsComplete와 [TEAM-01 setup](TEAM_API.md#api-team-01)의 teamInvited를 각각 표시한다. 후자는 미회수 비Owner 가입 또는 미만료 대기 1명 이상이다. 실패·로딩은 각각 미확인이다. 회사 상세 창의 SETTINGS-01·03, ASSET-01·02는 별도 처리다. 저장 후 현재 팀 확인 결과가 true면 예약, false면 팀 단계로 이동한다. 목에서 팀 오류가 미초대로 보일 수 있다. live는 미확인이면 재조회까지 건너뛰지 않고 사용자가 이동한 뒤 늦은 성공으로 단계를 강제하지 않는다. 예약·폼·장부는 이동만으로 완료 표시하지 않는다. 닫기/재표시·선택은 로컬 |
| 할 일 행 | [TASK-01 dashboard](TASK_API.md#api-task-01)의 완료 포함 허용 활성 행, dueDate 없는 행은 뒤, 동률 ID. referenceDay와 timeZone으로 오늘/어제 표시. 목의 고정 어제 2024-02-06을 운영 날짜로 쓰지 않는다. 체크는 TASK-05, Owner 정리는 TASK-11, 결과 불명은 같은 대상·원 키로 TASK-02 result와 cleanup-result를 각각 사용한다. 기대판과 정리의 상세판은 Tasks 계약을 따른다. 실제 변경 뒤 보드·요약·상세·대시보드 할 일·활동·검색과 최근 후보를 다시 확인한다. 동일 상태 유지나 원 결과 재생으로 활동을 추가하지 않고 재조회 실패로 체크·정리를 재전송하지 않는다 |
| 활동 | 최초 20, 다음 20씩 누적. 더 보기 시 현재 초점이 영역 안이면 영역으로 초점 이동. 프로젝트의 formShared 추가 문서 링크는 canOpen과 해당 사건으로 판정하고 목의 row.email 존재 의존을 제거한다. 메일은 해당 행 버튼에서만 열고 닫으면 현재 트리거 또는 영역으로 복귀한다. 일반 프로젝트에서 온 활동은 projectDocumentOrigin·invoiceOrigin, 작업이면 taskPanelEntry. 일반 P에서 PROJECT-02의 생성 표시를 다시 삽입하지 않는다. 초대 제한 개요는 PROJECT-02의 생성 표시만, ProjectDocuments 카드·기존 과거 요약을 홈 사건으로 다시 합치지 않는다 |
| 기간과 상세 | `timelineFrom/To`, `timeFrom/To`(각각 timelineFrom,timelineTo와 timeFrom,timeTo), `ledgerFrom,ledgerTo,ledgerCurrency`를 독립 적용한다. 미지정은 각각 기본 기간, 장부 목 기본 2024-01-01~02-06 USD, 최근 6개월은 UTC 이번 달−5개월 1일~오늘과 선택 통화다. 목 params.get은 중복 첫 값, 누락 끝은 기본값이다. live는 중복·부분·잘못된 날짜/통화에서 해당 영역만 중단 후 초기화 replace, 적용은 다른 query·hash·안전한 state를 유지한다. 기간 취소는 현재 조건 유지, 뒤/앞·같은 URL 재진입은 초안과 선택 폐기 |
| 원본으로 이동 | 장부는 `/app/bookkeeping?from=…&to=…&currency=…`와 dashboardReturn, 수입은 tab=income, 청구는 /app/invoices. 시간·프로젝트·문서·폼 링크는 해당 화면 진입 후 자체 HTTP다. /app/clients?create=client, invoices?view=create, proposals?create=proposal, contracts?create=contract, forms?create=form, tasks?task=new와 /app/scheduling, /app/settings/team?invite=1의 인계 자체는 저장이 아니다 |
| 홍보·체험 | 현재 1·2 전환과 닫기/복원, 비활성 점과 체험 시작 안내, 두 번째의 tab=expenses&bank=connect와 기간/통화, 체험 배너의 /app/pending/subscription 별칭을 유지한다. 은행 동기화·제품 구독 조회·혜택 지급이 이 조회에서 발생하지 않는다 |
| 기존 인계 검토 | 유효한 공개 인계가 있을 때 /auth/continue로 이동한다. 공개 가격 선택과 앱 제품 구매는 [구독](SUBSCRIPTION_API.md)에서 분리한다. 별도 정적/로컬 흐름은 [요구별 표](../../EXECUTION_PLAN.md#local-529)를 따른다 |

- [검색 복귀](../../../../FE/user-web/src/features/global-search/model/search-return.ts)의 documentId·revision·actorId·workspaceId, [홈 복귀](../../../../FE/user-web/src/features/dashboard/components/dashboard-navigation.tsx)의 계정·공간·/app 루트, 장부/프로젝트 origin을 구분한다. live는 소속·로그인·문서와 **실제 출발 방문**을 대조한다. 내부 /app 경계, same origin, 정규 경로와 허용 query/hash만 사용한다. 잘못된 escape·외부/상대 경로·역슬래시·공백·중첩 origin 재귀·중복 단일 query·다른 P/W·재가입 state는 버린다. router state에 원문/자격/검색어를 중첩 복사하지 않고 같은 문서의 유효 인계만 한 번 소비한다. 실패 시 해당 허용 목록 또는 현재 진입 경계로 복귀한다. 직접 URL은 origin이 없어도 현재 대상 API로 검사한다.
- [useDashboard](../../../../FE/user-web/src/features/dashboard/hooks/use-dashboard.ts)와 useSearchDialog의 mock version·contextRevision·샘플·location.key·문서 세대는 HTTP 판본이 아니다. live query key에 로그인 세대/U/W/M/판본·방문·view·허용 조건·페이지/입력 세대를 구분한다. 검색어/최근 후보/메일·비밀은 raw key에 넣지 않고 메모리 전용 요청 식별자를 쓴다. 같은 query 문자열의 다른 헤더 요청을 병합하지 않는다. 전환·Reset·권한 변경·원본 publish·이탈은 AbortSignal까지 전달하고 캐시를 즉시 분리한다. 같은 화면의 늦은 성공·실패·finally·Retry·메일 초점도 최신 요청/방문만 적용한다. 자동 Retry와 영속 저장 금지. 목은 gcTime 0과 explicit retry, slow·denied·empty·read-error를 구분한다. 권한 변경과 같은 조건 재시도도 구분한다. 인증·판본 충돌은 NAV-01에서 다시 시작하고, 세대가 같고 자격이 유효한 일시 읽기 실패만 같은 카드에서 다시 시도한다. 재조회 중 이전 메일·결과에 새 선택을 연결하지 않는다.
- 한국어 기본, 일본어·영어 변경은 문구·상태 라벨·날짜와 금액 표기를 다시 계산한다. 제목·사용자 정의 이름·입력·시각·기간·선택·현재 타이머·주문을 바꾸지 않는다. 기간 첫 오류 focus와 연결된 label/aria-describedby, 로딩 status·실패 alert, 키보드 화살표와 편집기 기본 Home/End·Escape·터치·focus 중 pointer 이탈, 팝오버 내부 링크와 모달 초점 왕복을 검증한다. 현재 소유한 초점만 돌리고 외부 초점을 빼앗지 않는다. 좁은 화면·확대·reduced motion·세 언어의 금액/타이틀 잘림도 확인한다.
- 현행 목에서 전환할 live adapter는 feature hook 아래에서 SearchItem·DashboardError·Section 등 화면 타입에 매핑한다. mock을 일반 네트워크 실패 대체재로 쓰지 않는다. 한글 주석·진단·구현 인계는 [작성 기록](../../EXECUTION_PLAN.md#rules-529)을 따른다. 전체 7개 업무 자료를 기대한 구형 reader에는 새 축약 DTO를 섞지 않는다. 실연동 전 confirmed, 보호 경계와 adapter·CORS 동시 전환 및 구현 승인이 필요하다.
- 전환 순서도 소비 단위로 맞춘다. 인가·원본별 참조와 이행 대사 → 공개 읽기 port·일관성 검증 → 보호 HTTP와 오류 변환·헤더 설정 → FE adapter와 해당 소비자 동시 적용 순이다. 실패 시 해당 live 읽기를 차단하고 마지막 호환 reader로만 복귀한다. 계정·W가 섞인 캐시나 목의 과거 본문 복원은 금지한다.

<a id="nav-examples"></a>
### 연결 예시 · GET 요청과 응답

모든 요청은 Body: 없음. 공통 `Authorization: Bearer <App access>`, `X-Workspace-Membership: 00000002-0000-4000-8000-000000000002`, `X-Membership-Revision: 2`, 허용 `Origin: https://app.example.test`다. 예시 응답은 X-Request-Id와 no-store를 동반한다. 01~07은 [검산](../DB-SCHEMA/READ_MODELS.md#math)의 추가 입금 전이다. J529-01은 일반 경계의 Owner로 계약 목록이 허용된다. D2·D3 등은 다른 P에 있고 제목·관계·번호 등 어디에도 Blue가 없어 01에 없다. 07의 허용 P는 Blue P, Green 순이다. D1 번호 1001만 12월 1일에 발행됐고 두 P의 제안·계약 생성과 다른 청구 발행은 그날 밖이다. **08~14는 독립 장애/권한 표본**으로 08~11에서 P는 24일 생성됐다. 설문은 26일 생성 뒤 공유 가능한 게시본을 갖고, 28일 해당 P의 H 접수와 수신 원문을 O가 볼 수 있다. 예시 외 활동은 없다. 12는 P에서 다른 프로젝트의 공유 키를 요청하는 독립 사례다. 13·14는 각각 독립 실패다.

**J529-01 · blue 검색** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/search?mode=match`, `X-Nav-Search: Ymx1ZQ` → 200

```json
{"mode":"match","canOpenContracts":true,"accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","items":[{"kind":"Client","id":"00000003-0000-4000-8000-000000000003","title":"민 – Blue","relation":"Blue"},{"kind":"Contract","id":"00000007-0000-4000-8000-000000000007","title":"계약","relation":"Blue P – Blue","status":"Drafted"},{"kind":"Invoice","id":"00000006-0000-4000-8000-000000000006","title":"Blue Invoice","relation":"Blue P – Blue","clientName":"Blue","status":"Sent","totalMinor":"10000","currency":"USD","issued":"2026-12-01"},{"kind":"Project","id":"00000004-0000-4000-8000-000000000004","title":"Blue P","relation":"Blue","stage":"In Progress","startDate":null},{"kind":"Proposal","id":"00000008-0000-4000-8000-000000000008","title":"제안","relation":"Blue P – Blue","status":"Sent"},{"kind":"Task","id":"00000005-0000-4000-8000-000000000005","title":"검토","relation":"Blue P","status":"In Progress","statusName":"진행","dueDate":"2026-12-30"}],"total":6,"page":1,"pageSize":100,"set":null}
```

**J529-02 · 작업 뒤 프로젝트 상세 성공, 최근 순서** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/search?mode=recent`, `X-Nav-Recent: Project:00000004-0000-4000-8000-000000000004.Task:00000005-0000-4000-8000-000000000005` → 200

```json
{"mode":"recent","accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","items":[{"kind":"Project","id":"00000004-0000-4000-8000-000000000004","title":"Blue P","relation":"Blue","stage":"In Progress","startDate":null},{"kind":"Task","id":"00000005-0000-4000-8000-000000000005","title":"검토","relation":"Blue P","status":"In Progress","statusName":"진행","dueDate":"2026-12-30"}],"total":2,"page":1,"pageSize":20,"set":null}
```

**J529-03 · 새 문서** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/search?mode=recent` → 200

```json
{"mode":"recent","accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","items":[],"total":0,"page":1,"pageSize":20,"set":null}
```

**J529-04 · 일반 진입 완료, 상세 미완료** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/dashboard?view=setup` → 200

```json
{"view":"setup","accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","companySetup":{"companyId":"0000000c-0000-4000-8000-00000000000c","setupComplete":true,"detailsComplete":false}}
```

**J529-05 · D1과 D2 잔액** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/dashboard?view=finance&from=2026-12-01&to=2026-12-31&currency=USD` → 200

```json
{"view":"finance","accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","from":"2026-12-01","to":"2026-12-31","currency":"USD","today":"2026-12-29","outstandingMinor":"4000","overdueMinor":"5000"}
```

**J529-06 · 저장 시간 이틀** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/dashboard?view=time&from=2026-12-28&to=2026-12-29` → 200

```json
{"view":"time","accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","from":"2026-12-28","to":"2026-12-29","currency":"USD","hasAny":true,"count":4,"totals":{"billed":{"seconds":"1800","amountMinor":"1000","unpricedCount":0},"unbilled":{"seconds":"960","amountMinor":"500","unpricedCount":1},"nonbillable":{"seconds":"120"}},"days":[{"day":"2026-12-28","values":{"billed":{"seconds":"1800","amountMinor":"1000","unpricedCount":0},"unbilled":{"seconds":"0","amountMinor":"0","unpricedCount":0},"nonbillable":{"seconds":"0"}}},{"day":"2026-12-29","values":{"billed":{"seconds":"0","amountMinor":"0","unpricedCount":0},"unbilled":{"seconds":"960","amountMinor":"500","unpricedCount":1},"nonbillable":{"seconds":"120"}}}]}
```

**J529-07 · 하루의 발행 문서** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/dashboard?view=timeline&from=2026-12-01&to=2026-12-01` → 200

```json
{"view":"timeline","accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","from":"2026-12-01","to":"2026-12-01","today":"2026-12-29","sources":{"Projects":"ok","Invoices":"ok","Contracts":"ok","Proposals":"ok"},"sectionErrors":[],"items":[{"projectId":"00000004-0000-4000-8000-000000000004","projectName":"Blue P","document":{"kind":"Invoice","id":"00000006-0000-4000-8000-000000000006","title":"1001","status":"Sent","day":"2026-12-01","totalMinor":"10000","currency":"USD"}},{"projectId":"0000000e-0000-4000-8000-00000000000e","projectName":"Green","document":null}],"total":2,"page":1,"pageSize":100,"set":null}
```

**J529-08 · 독립 활동 표본 W 홈** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/dashboard?view=activity` → 200

```json
{"view":"activity","accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","projectId":null,"sources":{"Projects":"ok","Tasks":"ok","Contracts":"ok","Proposals":"ok","Forms":"ok","Invoices":"ok"},"sectionErrors":[],"items":[{"eventKey":"share:0000000a-0000-4000-8000-00000000000a","action":"formShared","at":"2026-12-28T09:00:00.000Z","targetKind":"Form","targetId":"00000009-0000-4000-8000-000000000009","formId":null,"title":"설문","actorLabel":null,"status":null,"statusName":null,"canOpen":true,"canReadMail":true},{"eventKey":"task:00000005-0000-4000-8000-000000000005:0000000b-0000-4000-8000-00000000000b","action":"taskStatus","at":"2026-12-27T09:00:00.000Z","targetKind":"Task","targetId":"00000005-0000-4000-8000-000000000005","formId":null,"title":"검토","actorLabel":"민","status":"In Progress","statusName":"진행","canOpen":true,"canReadMail":false},{"eventKey":"form:00000009-0000-4000-8000-000000000009:created","action":"formCreated","at":"2026-12-26T09:00:00.000Z","targetKind":"Form","targetId":"00000009-0000-4000-8000-000000000009","formId":null,"title":"설문","actorLabel":null,"status":null,"statusName":null,"canOpen":true,"canReadMail":false},{"eventKey":"project:00000004-0000-4000-8000-000000000004:created","action":"projectCreated","at":"2026-12-24T09:00:00.000Z","targetKind":"Project","targetId":"00000004-0000-4000-8000-000000000004","formId":null,"title":"Blue P","actorLabel":"민","status":null,"statusName":null,"canOpen":true,"canReadMail":false}],"total":4,"page":1,"pageSize":20,"set":null}
```

**J529-09 · 같은 P에서 폼 생성 제외** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/dashboard?view=activity&projectId=00000004-0000-4000-8000-000000000004` → 200

```json
{"view":"activity","accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","projectId":"00000004-0000-4000-8000-000000000004","sources":{"Projects":"ok","Tasks":"ok","Contracts":"ok","Proposals":"ok","Forms":"ok","Invoices":"ok"},"sectionErrors":[],"items":[{"eventKey":"share:0000000a-0000-4000-8000-00000000000a","action":"formShared","at":"2026-12-28T09:00:00.000Z","targetKind":"Form","targetId":"00000009-0000-4000-8000-000000000009","formId":null,"title":"설문","actorLabel":null,"status":null,"statusName":null,"canOpen":true,"canReadMail":true},{"eventKey":"task:00000005-0000-4000-8000-000000000005:0000000b-0000-4000-8000-00000000000b","action":"taskStatus","at":"2026-12-27T09:00:00.000Z","targetKind":"Task","targetId":"00000005-0000-4000-8000-000000000005","formId":null,"title":"검토","actorLabel":"민","status":"In Progress","statusName":"진행","canOpen":true,"canReadMail":false},{"eventKey":"project:00000004-0000-4000-8000-000000000004:created","action":"projectCreated","at":"2026-12-24T09:00:00.000Z","targetKind":"Project","targetId":"00000004-0000-4000-8000-000000000004","formId":null,"title":"Blue P","actorLabel":"민","status":null,"statusName":null,"canOpen":true,"canReadMail":false}],"total":3,"page":1,"pageSize":20,"set":null}
```

**J529-10 · 현재 O로 메일 열기** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/dashboard?view=mail&projectId=00000004-0000-4000-8000-000000000004&eventKey=share%3A0000000a-0000-4000-8000-00000000000a` → 200

```json
{"view":"mail","accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","projectId":"00000004-0000-4000-8000-000000000004","eventKey":"share:0000000a-0000-4000-8000-00000000000a","recipients":["member@example.test"],"subject":null,"subjectKey":"dash.formInvitation","message":"검토 부탁드립니다."}
```

**J529-11 · 같은 P에서 폼만 실패** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/dashboard?view=activity&projectId=00000004-0000-4000-8000-000000000004` → 200

```json
{"view":"activity","accessRevision":4,"observedAt":"2026-12-29T11:00:00.000Z","projectId":"00000004-0000-4000-8000-000000000004","sources":{"Projects":"ok","Tasks":"ok","Contracts":"ok","Proposals":"ok","Forms":"failed","Invoices":"ok"},"sectionErrors":[{"source":"Forms","code":"READ_FAILED","retryable":true}],"items":[{"eventKey":"task:00000005-0000-4000-8000-000000000005:0000000b-0000-4000-8000-00000000000b","action":"taskStatus","at":"2026-12-27T09:00:00.000Z","targetKind":"Task","targetId":"00000005-0000-4000-8000-000000000005","formId":null,"title":"검토","actorLabel":"민","status":"In Progress","statusName":"진행","canOpen":true,"canReadMail":false},{"eventKey":"project:00000004-0000-4000-8000-000000000004:created","action":"projectCreated","at":"2026-12-24T09:00:00.000Z","targetKind":"Project","targetId":"00000004-0000-4000-8000-000000000004","formId":null,"title":"Blue P","actorLabel":"민","status":null,"statusName":null,"canOpen":true,"canReadMail":false}],"total":2,"page":1,"pageSize":20,"set":null}
```

**J529-12 · 다른 P의 공유 키 혼입** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/dashboard?view=mail&projectId=00000004-0000-4000-8000-000000000004&eventKey=share%3A0000000d-0000-4000-8000-00000000000d` → 404

```json
{"statusCode":404,"error":"NOT_FOUND","retryable":false}
```

**J529-13 · 인가 가능한 검색 원본 장애** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/search?mode=match`, `X-Nav-Search: Ymx1ZQ` → 503

```json
{"statusCode":503,"error":"READ_FAILED","retryable":true}
```

**J529-14 · 동일 소속에서 권한 판 변경** · `GET /api/workspaces/00000001-0000-4000-8000-000000000001/dashboard?view=activity&projectId=00000004-0000-4000-8000-000000000004` → 409

```json
{"statusCode":409,"error":"REVISION_CONFLICT","retryable":false}
```

<a id="outline-history"></a>
## 4단계 검토 윤곽 이력

2026-12-18 KST · **계약 상태: draft · 5-4 별도 검토·보완 완료**. 상세화는 NAV-01만 해당한다. NAV-02·03은 4단계에서 검토한 윤곽을 유지하며 5-29 미착수다.

당시 후보와 후속 인계 기록이다. 현재 계약·대응은 위 상세를 따른다.

<a id="old-api-nav-02"></a>
### 당시 API-NAV-02 — 허용 업무 전역 검색

- **당시 연결 요구:** [REQ-NAV-002](../../FUNCTIONAL_SPEC.md#fn-req-nav-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-002)
- **호출 화면·소비자:** User Web — 앱 전역 검색, 로그인·공간 및 대상 접근 필요 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Search application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/search` · W+대상별 N/J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `NavSearchRequest`:** query q?:string,kind?:client/project/task/invoice/contract/proposal + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `NavSearchResponse`:** 200 items:{kind,id,title,subtitle?,destination}[],total; 최근방문은 응답 제외. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** Search application이6모듈 query port에서 허용 자료를 조합한다. q가 비면 허용 카탈로그/로컬 최근 대상 확인용 projection을 조회하고 FE의 최근20개 ID 순서로만 표시한다(빈 q를 전체 결과 화면으로 바꾸지 않음). 정규화 검색은 title/relation/terms, kind+id로 중복 제거. 접근 거절 도메인은 제외하되 일반 조회 실패는 성공한 빈 결과로 숨기지 않는다. 작업은 5-10의 [검색·활동 인계](TASK_API.md#task-consumer)에 따라 제목·프로젝트명·기한·고정 상태와 현 원명을 사용한다. 화면에서 상태·기한을 현지화할 수 있게 작업 결과에만 relation(프로젝트명)·상태 ID/원명·기한 또는 null이 필요하다. 공통 subtitle 한 줄만으로 표시와 검색을 대신하지 않는다. 5-29에서 투영을 재확인한다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** 401 현재 인증 만료,403 모든 검색 영역 접근 불가,503 허용 원본 중 조회 실패. 이전 결과와 오류를 구분하고 최근 접근 상실 대상은 제외한다. 부분 실패 결과를 전체 검색 성공으로 단정하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 최근 방문20개는 사용자/공간 브라우저 메모리, 성공 방문시 추가·로그아웃시 제거; 최근 목록 저장 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-search-store.ts](<../../../../FE/user-web/src/features/global-search/data/create-search-store.ts>). event key `onehand.nav.search.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="old-api-nav-03"></a>
### 당시 API-NAV-03 — 업무·재무 요약

- **당시 연결 요구:** [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006)
- **호출 화면·소비자:** User Web — `/app` 대시보드와 프로젝트 일반 개요 활동, 현재 접근 범위 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Dashboard application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/dashboard` · W+투영별 N/J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `NavDashboardRequest`:** query from?:date,to?:date,currency?:enum 또는 프로젝트 개요 활동 전용 projectId:id. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용. [PRJ-006 일반 개요](PROJECT_API.md#consumer)의 활동 투영에는 projectId 조건과 N+J·각 활동 원본 권한이 함께 필요하다. 같은 공간이라도 다른 P의 활동·이메일을 반환하지 않는다. 5-29에서 활동별 반환 범위와 부분 실패를 재확인한다.
- **응답 DTO 후보 `NavDashboardResponse`:** 200 sections:{projects,tasks,invoices,proposals,contracts,forms,time}의 허용 요약,activity[],finance/moneyByCurrency,timeTotals,sectionErrors:{source,code,retryable}[],appliedConditions. 실패 영역은 null+안전한 오류, 성공한 빈 영역은 빈 배열/0, 권한 없는 영역은 unavailable로 구분한다. 원시 예외 message/stack은 제외한다. 초기 안내를 허용한 문맥의 companySetup은 {companyId,setupComplete,detailsComplete}만 받는다. 초기 미완료는 NAV-01에서 먼저 분기한다. 비대상은 unavailable, 조회 오류는 null과 sectionErrors로 구분한다. projectId 분기는 허용 활동과 해당 부분 오류만 반환하고 전체 공간·재무·회사 설정을 제공하지 않는다. 현재 DashboardActivity의 20건씩 더 보기와 활동 원본별 접근을 5-29에서 보존한다.
- **처리·데이터 연결:** Dashboard query가 7개 업무 source의 공개 query port를 조합하고 FE의 영역별 실패 표시를 유지한다. 장부 재무 카드의 수입/비용·월과 허용 거래 존재값(hasAny)은 FE가 [LEDGER-01 dashboard](LEDGER_API.md#api-ledger-01)를 직접 읽는다. NAV-03의 발행일 기준 미수·연체와 입금일 기준 수입을 구분하고 합계를 중복 공급하지 않는다. 한 영역 장애가 다른 영역을 빈 성공으로 바꾸지 않으며, 문서/폼 공유/응답 및 작업 활동은 원본 사건을 투영한다. 초기 안내의 회사 상세 완료 여부는 권한 내 [회사 요약](../DB-SCHEMA/COMPANY.md#boundary)에서만 받는다. 회사 상세 완료와 TEAM-01 setup의 만료되지 않은 비Owner 팀원 유무를 분리한다. 한쪽 실패를 미완료로 단정하지 않는다. 실제 창은 SETTINGS-01/03과 ASSET-01/02를 사용한다. 대시보드의 표시와 부분 실패는 5-29에서 재확인한다. [5-10](TASK_API.md#task-consumer)의 체크 목록과 명령 결과는 TASK-01·05·02가 담당한다. 프로젝트 범위·작업 목적지와 활동 정렬, 당시 상태 ID·표시명은 [작업 인계](TASK_API.md#task-consumer)를 따른다. 댓글 본문은 받지 않는다. 대시보드 행의 Owner 정리는 TASK-11, 응답 유실은 TASK-02 cleanup-result로 직접 이어진다. 종료한 작업은 현재 작업 원본에서 얻는 활동·링크에 포함하지 않으며 저장 시간은 유지한다. 과거 프로젝트 활동과의 구분은 5-29 확인 대기다. DashboardTime의 시간 구역은 [시간 집계 port](../DB-SCHEMA/TIME.md#time-ports)로 읽는다. 기준일과 양끝을 전달하고 허용된 저장분만 사용한다. 시간 목록 링크를 열 때만 from/to를 인계하고 해당 방문에서 TIME-01 records를 읽는다. 일별·전체 분류별 초와 금액은 정수 정밀도를 유지한다. 목 dashboardTime의 ids.length와 전체 entries.length 분기는 기간 내 건수·기간 전 허용 기록 존재 여부로 대체한다. 기존 기록의 메모·시간 ID 목록은 필요 없다. [폼 활동](FORM_API.md#lifetime)은 N·해당 J와 응답 열람 범위를 검사한다. 일반 활동에 수신자·메시지·응답자 이메일을 넣지 않는다. 메일 보기에는 O·해당 J 재확인 후 허용한 공유 당시 값만 사용한다. 5-29에서 투영과 캐시를 재확인한다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** 401/403 현재 문맥 거절,503 전체 읽기 불가. 일부 허용 source만 실패하면200의 sectionErrors/null로 구분하고 해당 원본을 재조회한다. 0건/권한없음/실패를 혼동하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 표본 recordedOverview를 실적 원장으로 가져오지 않음. 다중 읽기 일관 snapshot/버전은5단계. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [index.tsx](<../../../../FE/user-web/src/pages/setup-dashboard/index.tsx>) · [dashboard-tasks.tsx](<../../../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>). event key `onehand.nav.dashboard.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

## 4차 재검토 · 02·03에서 표시를 거두는 조건

1. recent의 **목록 세대**는 요청 시점의 순서 있는 (종류, ID) 후보와 방문을 함께 고정한다. [A,B]를 보낸 뒤 A를 다시 방문해 앞에 둔 상태에서 옛 응답이 B만 포함해도 새 A를 지우지 않는다. 순서가 같더라도 방문이 달라졌기 때문이다. 실제 접근 상실 신호는 별개로 즉시 가리고 재인가한다. 조회 오류로는 제거가 확정되지 않는다. 오래된 검색 선택·활동·원문은 bfcache 복귀에서도 인증 전 가려 둔다. 화면 이탈 때 민감 표시와 요청을 먼저 정리한다.
2. 100건 검색과 일정, 20건 활동에서 page가 같아도 검색 mode·원 조건·projectId·로그인 및 목록 세대·첫 set이 다르면 다른 요청이다. 연속 요청 중 한 건이 409로 첫 묶음을 무효화하면 같은 방문의 나머지 이전 묶음도 폐기한다. 예를 들어 201건의 마지막 page=3 응답은 set=null이므로 그 값만으로 새 목록 3쪽임을 입증할 수 없다. 보낸 첫 set과 요청 세대, 응답의 위치·건수까지 맞아야 교체한다. 총수 불변인 ID 교체도 재관찰한다.
3. 03 activity와 mail은 [사건별 증거](../DB-SCHEMA/READ_MODELS.md)를 사용한다. 지정 P의 키를 홈에서 받았더라도 P 요청에서 새로 인가한다. Form 공유 메일은 H의 초대 문구이고 완료 배지가 아니다. 동일 대상의 다른 전달·취소 사건으로 메일을 찾지 않는다. 응답 숨김·활동 대상 접근 변경·인가 유효창 종료·원문 보존 종료 신호에는 관련 열린 본문·클릭 대상·이전 오류와 캐시를 지우고 재확인한다. 민감한 열람 상태에서 재인가 유효창·재검사 간격과 만료 신호를 확보하지 못하면 Q-003·026에서 전환을 막는다. 이미 전달된 바이트를 소급 회수할 수는 없다.
4. 동일 USD 조건에서도 NAV-03 finance는 발행일, LEDGER-01 dashboard는 입금·거래일 관찰이다. 한쪽의 권한/접근판 변동이면 두 표시를 가리고 문맥부터 갱신한다. 같은 자격에서 독립 조회만 실패한 경우 성공한 독립 표시는 유지한다. 실제 0과 미확인을 구별한다. 회사 상세 완료와 TEAM-01의 유효 초대도 서로의 장애를 완료·미완료로 덮지 않는다. 슬롯·선택 캘린더·위임 자격은 timeline이나 검색 입력으로 보내지 않는다.
