# NAV API · 접근 문맥 상세와 검색·요약 윤곽

2026-12-18 KST · **계약 상태: draft · 5-4 별도 검토·보완 완료**. 상세화는 NAV-01만 해당한다. NAV-02·03은 4단계에서 검토한 윤곽을 유지하며 5-29 미착수다.

책임 후보: Workspace 문맥 / Search / Dashboard query 조정. 데이터 객체: [D02·D15](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 sidebar는 generic Object/List 정보. 현재 업무검색/대시보드 전용 HTTP는 없음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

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
| projectScope | {allProjects:boolean, projectIds:ID[]} 또는 null | 협업자는 현재 유효한 SELECTED 프로젝트만 선택 순서로, 0개도 가능. Owner/Partner는 true와 [], 전체 권한인 비초대 일반 문맥은 확인된 경우만 true. 직접 참여만으로 초대 역할 범위를 확장하지 않는다. 초대 역할에만 FE invitation을 구성 |
| workspaceName, companySummary | string 또는 null, {name:string} 또는 null | 현재 공간명과 허용된 회사명만. 회사 정보 미설정/표시 비허용이면 회사 객체 없음. 조회 장애는 null 성공 금지 |
| onboardingState | required / complete / invited / no-workspace | 일반 설정 필요/완료, 이번 공간에서 초대 경로, 유효 소속 없음. 초대 수락이 다른 공간의 설정 완료를 기록하지 않음 |

**예시** `{"accountId":"U","workspaceId":"W","membershipId":"M","membershipRevision":1,"accessRevision":4,"role":"Collaborator","projectScope":{"allProjects":false,"projectIds":["P"]},"workspaceName":"한결 스튜디오","companySummary":null,"onboardingState":"invited"}`. 소속 없음 `{"accountId":"U","workspaceId":null,"membershipId":null,"membershipRevision":null,"accessRevision":null,"role":null,"projectScope":null,"workspaceName":null,"companySummary":null,"onboardingState":"no-workspace"}`.

### 조회·복귀 순서

1. Auth로 활성 계정·세션을 확인한다. Workspace의 일관된 읽기 R에서 현재 소속·범위·프로젝트 유효성·회사 설정을 조회한다. 기본 공간을 생성하거나 최근 방문 상태를 저장하지 않는다. 로그인 성공·AUTH-07의 사용자 확인은 업무 권한 검사를 대체하지 않는다. 사용자 인증 성공 후 회사·소속 조회만 실패했다면 초기 가입·로그인·초대 명령을 되풀이하지 않는다.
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

<a id="api-nav-02"></a>
## API-NAV-02 — 허용 업무 전역 검색

- **연결 요구·관계:** [REQ-NAV-002](../../FUNCTIONAL_SPEC.md#fn-req-nav-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-002)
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

<a id="api-nav-03"></a>
## API-NAV-03 — 업무·재무 요약

- **연결 요구·관계:** [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006)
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
