# PROJECT API · 프로젝트·태그·업무 조건

2026-12-24 KST · **계약 상태: draft** · 5-9 별도 검토·보완 완료. [4단계 윤곽 이력](../../API_OUTLINE.md) · [D04 물리 사전](../DB-SCHEMA/PROJECT.md#dictionary) · [자체 점검](../../EXECUTION_PLAN.md#stage5-9-draft-20261224) · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-9-review-20261224)

User Web 전용. 일곱 건 모두 Projects application이 조정한다. [현행 BE](../../EXISTING_BACKEND.md#projects-5-9)에 전용 HTTP가 없다. 기존 범용 Record·저장 View·User 목 store의 반환형은 별개다. [C01~C14](COMMON.md)를 상속하고 아래에서 5-9의 예외와 실제 값을 정의한다. [자격](COMMON.md#access) · [전송](COMMON.md#wire) · [목록](COMMON.md#lists) · [오류](COMMON.md#errors) · [확정](COMMON.md#atomicity).

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-PROJECT-01](#api-project-01) | 프로젝트 목록·보드·선택지 | `GET /api/workspaces/:workspaceId/projects` | 신규 |
| [API-PROJECT-02](#api-project-02) | 프로젝트 상세·연결 업무 문맥 | `GET /api/workspaces/:workspaceId/projects/:projectId` | 신규 |
| [API-PROJECT-03](#api-project-03) | 프로젝트 생성 | `POST /api/workspaces/:workspaceId/projects` | 신규 |
| [API-PROJECT-04](#api-project-04) | 프로젝트 이름·단계·태그 연결 | `PATCH /api/workspaces/:workspaceId/projects/:projectId` | 신규 |
| [API-PROJECT-05](#api-project-05) | 태그 생성 또는 재사용 후 연결 | `POST /api/workspaces/:workspaceId/projects/:projectId/tags` | 신규 |
| [API-PROJECT-06](#api-project-06) | 공간 프로젝트 태그 이름 변경 | `PATCH /api/workspaces/:workspaceId/projects/:projectId/tags/:tagId` | 신규 |
| [API-PROJECT-07](#api-project-07) | 프로젝트 업무 조건 저장 | `PUT /api/workspaces/:workspaceId/projects/:projectId/settings` | 신규 |

<a id="wire"></a>
## 공통 전송·검증·접근

| 위치·필드 | 타입과 적용 | 출처·검증 |
| --- | --- | --- |
| path workspaceId, projectId, tagId | 경로에 나온 각 ID 필수. 표준 하이픈 UUID 문자열 | W, P, G의 예는 각각 `10000000-0000-4000-8000-000000000001`, `20000000-0000-4000-8000-000000000002`, `30000000-0000-4000-8000-000000000003`. 빈 세그먼트는 route 미일치, 잘못된 형식은 400 |
| header Authorization | `Bearer <App access>` 필수 | [5-2](AUTH_API.md)의 현재 User 자격. refresh·제한 challenge·초대 proof·관리자 확인 결과 불가 |
| header X-Workspace-Membership, X-Membership-Revision | [NAV-01](NAV_API.md#api-nav-01)의 현재 소속 ID와 판본 R의 십진 문자열(예 `0`), 필수 | 서버의 계정·W·JOINED M·현재 판본과 대조. 플랫폼 ADMIN, Actor, Team, 과거 M으로 대체 금지 |
| header Idempotency-Key | 변경 03~07에만 필수, 의도별 새 무작위 UUID v4 | 예 `40000000-0000-4000-8000-000000000004`. 고객/제안/프로젝트 키 분리. 같은 입력·같은 의도의 재시도만 같은 키 |
| header X-Project-Result | GET view=result에만 필수, 원 명령 키 한 개 | 실행·소유권 증명 아님. URL·query key·로그·영속 캐시 금지 |
| header X-Request-Id, Origin, Content-Type | 추적용 UUID 선택, 허용 User Origin, 변경은 application/json | 신뢰 경계 검증 실패/누락 추적 ID는 서버 생성. 변경 Origin 필수, 조회 생략은 동일 출처 확인 때만 |
| cookie / body / query | 쿠키 사용·변화 없음. GET은 Body: 없음, 변경은 query 없이 단일 JSON 객체 | TLS, credentials omit. X-Auth-Context·인증 쿠키 전송/설정/삭제 없음. 갱신은 별도 AUTH 흐름 |

- 정확한 허용 출처·Vary: Origin, 실제 메서드와 위 헤더의 OPTIONS preflight를 별도 처리한다. CORS는 자격 검증이나 CSRF 방어를 대신하지 않는다. 모든 성공·오류에 application/json, Cache-Control: no-store와 X-Request-Id를 반환한다. 교차 출처는 Access-Control-Expose-Headers: X-Request-Id가 있어야 FE가 읽는다. 노출 실패는 진단 한계로만 처리한다. 현 main.ts의 USER_WEB_ORIGIN과 ADMIN_WEB_ORIGIN은 앱별 출처 설정이다. 두 출처를 허용하는 공통 CORS나 credentials만으로 사용자 업무 인가·신규 헤더·노출을 보장할 수 없다. 현재 User 목에는 VITE_API_URL 소비가 없다. live 경로와 앱별 출처 일치는 전환 검증 대상이다.
- gateway/parser에서 합쳐지기 전 중복 업무 헤더·query·JSON 키, 잘못된 JSON· GET의 `{}` 포함 본문을 차단한다. request-id middleware → AuthGuard·resolver → 전역 ValidationPipe(whitelist·forbidNonWhitelisted·transform) 및 ParseUUIDPipe·필드 DTO/빈 query·body의 EmptyRequestPipe 보완 → controller → application. 변환 전 원시 타입·판별자별 허용 키 검증을 선행한다. 인증 거절 시 업무 호출 없음. 표에 없는 입력, 중복·배열·객체 대체·숨은 속성·공백 ID·임의 형 변환은 400. 서버 결정값(계정·소속 역할·Actor·ID 생성·위치·시각·판본·금액 계산·색상·배정)을 요청으로 지정하지 않는다. 구 계약 키의 재시도는 인증과 공통 경로·헤더 검증 뒤 동일 주체의 키 버전만 내부 조회해 presentation에서 해당 DTO를 고른다. 미관측은 현행 규격으로 검사한다. 파기·결과 기한 경과는 DTO 버전을 복구하지 않고 공통 안전 검사와 현재 경로·주체·기한 재확인 후 410으로 처리한다. 검증 중 최초 결합이 바뀌면 실행하지 않고 다시 판정한다. 구 규격 지원 기한 내에는 최신 DTO만 통과시키는 전역 변환으로 원 입력을 잃지 않게 해야 한다. 원 HTTP 객체를 application에 넘기지 않는다.
- 아래 표에서 `?`만 생략 가능, 명시한 null 외 필수 non-null, 공란은 명시 허용만 가능하다. DTO 타입 열의 R = JSON 정수 0~2147483647, ID는 위와 같다. S = `New Lead / Proposal Sent / Contract Signed / In Progress / In Review` 중 한 문자열(대소문자·내부 공백 포함). D = `YYYY-MM-DD` 달력일, T = UTC ISO 밀리초, Title = 문자열 trim 후 UTF-16 1~200단위. TagName은 [DB 사전](../DB-SCHEMA/PROJECT.md#dictionary)의 공백 정리 후 1~60단위. 문자열 비교·길이·NUL 거절은 FE와 서버가 동일하게 적용한다.
- 모든 경로에서 현재 계정·세션·세대·W/M을 확인한 뒤 동작·대상 J·같은 W의 고객/부모/하위 ID **전부**를 검사한다. N = 초대 제한 없는 일반 업무 자격, O = 업무 Owner, J = 해당 프로젝트 접근. Owner는 전체, 비초대 Member는 입증한 범위에만 N·J, Collaborator는 유효 SELECTED, Partner는 전체 J다. 초대 두 역할 모두 프로젝트 쓰기·전역 고객/재무·공간 사전이 열리지 않는다. 미확인 구 역할·정지·회수·pending은 차단한다. 가입 소속과 프로젝트 팀원 여부는 별도다. ACTIVE 계정·JOINED 소속이어도 해당 목적의 실효 권한이 필요하다. 01·03에 P가 없을 때는 열거·생성 범위를 먼저 검사한다. 허용된 0건은 정상이다. J 단독으로는 고객 상세·이메일·원장·문서·파일 권한을 얻지 못한다.
- 각 GET은 [읽기 전용(R)과 최신 권한 재검사](../DB-SCHEMA/PROJECT.md#atomic), 변경은 아래 T1/T2다. 회수 뒤 이전 캐시를 반환하지 않는다. 서비스가 결정한 화면 분기를 임의 query로 넓힐 수 없다. 예시 URL은 위 W/P/G를 치환하는 경로 템플릿이며 GET은 query 그대로, JSON 예시는 각기 독립 사례다. W.accessRevision은 NAV가 알려 주는 접근 범위의 판본이다. 별도 쓰기 헤더가 아니다. 호출자는 최신 M 판본을 보내며, 서버는 같은 W 안의 다른 소속 변경만으로 내 명령을 거절하지 않고 매번 필요한 J·역할·참여자와 업무 조건을 다시 판정한다. 이전 세대·다른 M 또는 권한 축소를 새 권한으로 간주하지 않는다.

<a id="result"></a>
## 변경 응답과 응답 소실 복구

03~07은 [ProjectCommand](../DB-SCHEMA/PROJECT.md#command)를 공유한다. 4단계의 전체 상세·변경 가능한 태그명 반환을 **확정 당시 최소 결과**로 좁힌다. 유실 후 개명·연결 해제·권한 변경이 있어도 성공 당시의 결과와 현재 표시를 구분해야 한다. 확정 결과와 후속 조회에는 서로 다른 요청 ID를 쓴다. 01/02로 최신값을 다시 읽고 FE adapter가 화면 모델을 재구성한다. 구형 live 소비자는 없다.

| DTO·필드 | 타입·필수·의미 |
| --- | --- |
| ProjectWriteResponse.operation, projectId, projectRevision | 각각 `CREATE/RENAME/MOVE/UNLINK/ATTACH/RENAME_TAG/SETTINGS`, ID, R. 원 동작, 생성/변경 P, 그때의 P 판본 |
| effect | `CREATED`(03), `UPDATED`(04·06·07), `TAG_CREATED/LINKED/ALREADY_LINKED`(05 신규 정의/기존 연결 추가/기연결) |
| tagId, tagRevision | ID 또는 null, R 또는 null. UNLINK·ATTACH·RENAME_TAG만 둘 다 값 필수, 그 외 둘 다 null. 제거는 제거 직전의 사전 판본 |
| ProjectResultResponse.state, operation | `unobserved/bound/applied/closed`, 위 operation 또는 null. 미관측만 null |
| canResume, result | boolean, ProjectWriteResponse 또는 null. bound 중 원 실행 세대·소속 판본·마감·비교 규격이 유효한 때만 true. 실행 예약이나 성공 보장 없음. applied만 result 필수 |

1. 현재 N과 해당 목적·대상 권한을 검사한다. 같은 M의 같은 키는 경로·동작·대상·정규 입력과 결합한다. 최초 T1 결합만 독립 commit, T2에서 최신 권한·실행 지문과 판본을 잠금 아래 재검사해 변경·필수 이력·결과를 공동 확정한다. 동일 확정 요청은 현재 권한으로 원 status와 body만 재생한다. 변경 전 판본 검사보다 이 판단이 먼저다. 바뀐 입력·다른 동작/대상으로 키를 재사용하면 409다. 기한과 잠금·실패별 전이는 [DB 3절](../DB-SCHEMA/PROJECT.md#atomic)을 따른다. 기한 내 원 결과의 권한은 원장에 남긴 동작·entry·대상으로 판정한다. 변경된 요청의 entry로 O 검사를 생략할 수 없다. 본문 내용·기대 판본·이름 변경을 동일 재시도에 섞지 않는다.
2. **ProjectResultRequest**. 03은 `GET /api/workspaces/:workspaceId/projects?view=result`, 04~07은 `GET /api/workspaces/:workspaceId/projects/:projectId?view=result`. 필수 공통 헤더와 X-Project-Result, path와 view만 허용한다. 현재 N 및 같은 M/사람 Actor·원 동작 권한(보존 중인 creationEntry가 PROPOSAL이면 O 포함), 02는 경로 P의 J, 03 적용 건은 생성 P의 현재 J도 확인한다. 절대 원 입력·비밀번호·다른 사람의 자격을 보내지 않는다. 현재 요청자의 경로 자체가 미인가면 403/은닉 404다. 허용 경로에서도 키 미관측·다른 주체/분기·다른 보존 대상은 정보 없는 unobserved다. 일치한 원 동작의 현재 권한이 사라지면 403/은닉 404다. 기한 경과·RETIRED는 대상이 지워질 수 있어 현재 경로 인가와 동일 주체·분기 검증 후 410만 준다. 상태 읽기는 명령을 실행·종료하지 않는다. 04 MOVE는 현재 전체 순서 권한, 05·06은 공간 사전 권한도 필요하다. 결과의 canResume은 서버에서 확인 가능한 조건만 나타낸다. 입력을 잃으면 true여도 재실행할 수 없다. 상태 조회 도중 확정이 늦게 보일 수 있어 직전 응답만으로 미적용을 단정하지 않는다. 기한 내 같은 동작군·대상에서 BOUND의 지문 검증 자체가 불가능하면 503 RESULT_UNKNOWN이다. 확인 가능한 세대 차이·실행 마감은 bound/false다. APPLIED·CLOSED는 현재 접근이 유효하면 옛 입력 비교 키 없이도 조회한다. 410은 적용 여부를 뜻하지 않는다.
3. 200 예시. `{"state":"unobserved","operation":null,"canResume":false,"result":null}`, `{"state":"bound","operation":"MOVE","canResume":true,"result":null}`, `{"state":"closed","operation":"MOVE","canResume":false,"result":null}`. 01 생성 확인 예는 다음과 같다.

```json
{"state":"applied","operation":"CREATE","canResume":false,"result":{"operation":"CREATE","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":0,"effect":"CREATED","tagId":null,"tagRevision":null}}
```

4. 연결 단절·5xx·파싱 실패·화면 이탈 후에는 원 키로 조회부터 한다. unobserved는 늦은 T1 가능성이 있다. 원 주체·문맥·입력·키가 남고 같은 의도일 때만 동일 요청을 다시 보낸다. bound는 추가로 canResume까지 요구한다. 마감 후 아직 종료 전이면 bound/false, 새 로그인 세대는 과거 결과 확인만 허용한다. 종료된 closed는 사용자 재검토 후 새 의도, applied는 현재값 조회만 한다. 현재 M이 낡았다면 NAV 갱신 후 확인한다. 03에서 Owner 본인의 M이 증가한 경우도 같다. 변경 재요청이 원 키 잠금 대기 한도에 도달하면 409 OPERATION_PENDING 후 상태를 확인한다. BOUND/false는 미적용 종결 증거가 아니다. 의도별 임시 로컬 식별자로 조회 세대를 나누고 결과 조회에 placeholder·공유 캐시를 쓰지 않는다. 이미 받은 applied/closed를 늦은 unobserved/bound나 조회 오류로 되돌리지 않는다. 03 결과 확인의 미관측·종료·기한 경과에서도 다른 P의 ID를 추정하지 않는다.
5. 같은 문서의 비공개 명령 상태에 키·대상·고정 입력을 분리한다. 키만 남으면 결과 조회 한정, 키 유실·문서 재진입·기한 경과·미확정 상태에서 원본 제목이나 최신값으로 성공/실패를 단정하지 않는다. 현 목록·상세 및 권한 있는 기록 대사 전 자동 대체 생성 금지. 확인 실패·원 입력 소실은 미결로 표시하고 변경 초안을 기존 의도에 덮지 않는다. 세션 전환 후 이전 자격을 재사용하지 않는다. M이 달라지면 별도 키 공간이다. FE는 최초 W·M·로그인 세대를 고정하고 새 소속/세대로 키나 초안을 넘겨 기존 명령을 다시 실행하지 않는다. 미관측은 결합 전이라 서버가 이전 의도를 복원할 수 없고 새 소속의 PK로 과거 중복을 검출할 수 없다. useProjectCreation에서 창의 submissionId를 유지한 채 입력을 고칠 수 있다. live에서는 제출본과 수정 초안을 분리하고 미정 결과부터 확인한다. 같은 계정이 재인증한 경우에도 비공개 메모리에 같은 W·M과 원 키가 남았을 때만 새 자격으로 결과를 확인한다. 로그아웃·계정 교체로 폐기한 키나 이전 화면 상태를 복원하지 않는다. 신규 키를 쓰는 의도는 앞 요청의 처리 여부와 새 저장의 영향을 사용자에게 구별해 보여 준다.

<a id="api-project-01"></a>
## API-PROJECT-01 — 프로젝트 목록·보드·선택지

- **연결 요구·관계:** [REQ-PRJ-002](../../FUNCTIONAL_SPEC.md#fn-req-prj-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-002) · [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003) · [REQ-TIM-001](../../FUNCTIONAL_SPEC.md#fn-req-tim-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-001) · [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001) · [REQ-FRM-005](../../FUNCTIONAL_SPEC.md#fn-req-frm-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-005) · [REQ-TEAM-002](../../FUNCTIONAL_SPEC.md#fn-req-team-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-002) · [REQ-CON-001](../../FUNCTIONAL_SPEC.md#fn-req-con-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-001) · [REQ-INV-002](../../FUNCTIONAL_SPEC.md#fn-req-inv-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-002) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004) · [REQ-LED-005](../../FUNCTIONAL_SPEC.md#fn-req-led-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-005) · [REQ-PRJ-001](../../FUNCTIONAL_SPEC.md#fn-req-prj-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-001) · [REQ-PRJ-003](../../FUNCTIONAL_SPEC.md#fn-req-prj-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-003) · [REQ-PRJ-004](../../FUNCTIONAL_SPEC.md#fn-req-prj-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-004) · [REQ-TSK-001](../../FUNCTIONAL_SPEC.md#fn-req-tsk-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-001) · [REQ-TSK-010](../../FUNCTIONAL_SPEC.md#fn-req-tsk-010) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-010) · [REQ-TIM-002](../../FUNCTIONAL_SPEC.md#fn-req-tim-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-002) · [REQ-LED-003](../../FUNCTIONAL_SPEC.md#fn-req-led-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-003)
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/projects` · 현재 소속 및 목적별 권한, 반환하는 각 P의 J · 신규 draft
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [client-detail.tsx](<../../../../FE/user-web/src/features/clients/components/client-detail.tsx>) · [time-types.ts](<../../../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [수동 초기값](<../../../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx>) · [프로젝트 변경/요율](<../../../../FE/user-web/src/features/time-tracking/components/manual-time-form.tsx>) · [project-settings.ts](<../../../../FE/user-web/src/features/projects/model/project-settings.ts>) · [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../../../FE/user-web/src/features/forms/model/form-sharing.ts>). event key `onehand.project.list.{succeeded,failed}` 중 결과별 한 종류. [오류·관측](#errors).

User의 보드·표·협업 목록·고객 탭·참여 초대와 업무별 선택지, 03 결과 복구. Projects가 같은 R에서 Project·Board·사전·연결과 [프로젝트 범위 및 고객명](../DB-SCHEMA/PROJECT.md#ports)을 조합한다.

| ProjectListRequest query | 필수 여부·값 |
| --- | --- |
| view? | 생략은 `directory`. `directory/client/choice/result`. FE의 board/list와 별개 |
| clientId | client와 choice 중 purpose=form에서만 필수 ID. client는 N, 폼 공유는 O와 해당 W 고객을 확인한다. 나머지는 금지 |
| purpose | choice에만 필수. 아래 목적 중 하나. 예 `timer` |

| 200 ProjectListResponse | 실제 필드와 범위 |
| --- | --- |
| 공통(result 제외) | view:요청 enum, total:R, items:목적별 배열. 권한 적용 후 전체 길이. 0이면 [] |
| directory 일반 N+각 J | scope:`standard`, boardRevision:R 또는 null(전체 순서 접근 불가), tagDefinitions:Tag[] 또는 null(공간 사전 접근 불가), items:Card[]. Card = id:ID, name:Title, clientId:ID, clientName:string, stage:S, startDate:D/null, tags:Tag[], revision:R. Tag = id:ID, name:TagName, color:`purple`, revision:R. 순서는 배열로만 전달. 일부 J만 허용된 N에는 허용 카드의 연결 태그만, 공간 사전 권한이 없으면 미사용·다른 카드 전용 정의 제외. 빈 사전 []과 비인가 null 구별 |
| directory 초대 J | scope:`collaboration`, items:{id:ID,name:Title,clientName:string,startDate:D/null,tags:{name:TagName}[]}[]만 공통 필드에 추가. 전체 고객 ID·위치·사전·판본·단계·재무 제외 [NAV-02](NAV_API.md#api-nav-02)의 초대 검색·최근에도 고객 표시명만 관계로 제공한다. stage는 null, 날짜도 없으면 보조 표시를 생략한다. |
| client | clientId:ID, items:{id:ID,clientId:ID,name:Title,stage:S}[] 전체. 다른 고객 일치 건·금액·담당자 금지 |
| choice | purpose:요청 enum, items:{id:ID,name:Title}[]에 아래 허용 필드만 추가. 작업별 현재 조건과 J 교차 |
| result | [ProjectResultResponse](#result)만. 03 생성용. id를 잃은 경우에도 원 키로 확인 |

| purpose·소비 화면 | 조건·추가 필드 |
| --- | --- |
| task / template / invite | 작업 생성 J / 템플릿 적용 O+J 후보(비초대 링크 및 배정 Collaborator 목 직접 호출과의 차이는 TASK-16·Q-003) / TEAM-02 초대 O+J. task·invite는 추가 필드 없음. template만 revision:R 필수. 고정 작업 생성은 해당 ID만, 템플릿은 P를 초기 선택해도 허용 후보에서 변경 가능. 초대는 선택 가능한 프로젝트만 |
| manual / timer | J와 해당 기록 시작/선택 권한(타이머는 현재 M의 수행 자격도 필수). clientName:string 추가. timer만 defaultRateMinor:정수 0~999999999 추가. 새 타이머·프로젝트 재선택의 입력 기본값으로만 사용 |
| proposal / contract / invoice / form | 각각 제안·계약·청구(시간 탭에서 새로 생성 포함)·폼 공유 O+J. clientId:ID 추가. 폼 공유만 query clientId로 서버가 고객과 J를 교차한 뒤 total·items를 반환한다. 예 `?view=choice&purpose=form&clientId=50000000-0000-4000-8000-000000000005` → `{"view":"choice","purpose":"form","items":[],"total":0}`. 나머지 세 목적은 기존대로 FE에서 선택 고객 필터. 실제 저장 때는 모두 서버가 재대조 |
| expense / expense-filter | 비용 편집 O+J는 clientName:string을 추가해 `프로젝트명 · 고객명`을 표시한다. 필터 N+J는 clientId:ID만 추가해 고객별로 좁힌다. 고객 연락처·요율은 양쪽 모두 제외. [05·06](LEDGER_API.md#expense-fields)은 projectId만 받고 고객은 ProjectScope에서 검사·파생 |

- `GET /api/workspaces/:workspaceId/projects?view=directory` → 아래 일반 응답. `?view=client&clientId=50000000-0000-4000-8000-000000000005` → `{"view":"client","clientId":"50000000-0000-4000-8000-000000000005","items":[],"total":0}`. `?view=choice&purpose=timer` → `{"view":"choice","purpose":"timer","items":[{"id":"20000000-0000-4000-8000-000000000002","name":"봄","clientName":"가람","defaultRateMinor":2000}],"total":1}`. `?view=choice&purpose=template` → `{"view":"choice","purpose":"template","items":[{"id":"20000000-0000-4000-8000-000000000002","name":"봄","revision":2}],"total":1}`. [TASK-16](TASK_API.md#api-task-16)에 이 revision을 전달한다. 보드 판본은 쓰지 않는다.
- 같은 directory에서 초대 역할의 200 예는 `{"view":"directory","scope":"collaboration","total":1,"items":[{"id":"20000000-0000-4000-8000-000000000002","name":"봄","clientName":"가람","startDate":null,"tags":[{"name":"검토"}]}]}`다. 서버가 scope를 정한다. 아래는 **일반** 응답이다.

```json
{"view":"directory","scope":"standard","boardRevision":8,"tagDefinitions":[{"id":"30000000-0000-4000-8000-000000000003","name":"검토","color":"purple","revision":1}],"items":[{"id":"20000000-0000-4000-8000-000000000002","name":"봄","clientId":"50000000-0000-4000-8000-000000000005","clientName":"가람","stage":"New Lead","startDate":null,"tags":[],"revision":2}],"total":1}
```

- **전집합**. W별 저장 위치순(유일, 진단 동률 id), 사전 생성시각·id순. 페이지·상한·내보내기·서버 검색·sort 없음. 마지막 항목이 끝이다. 전체가 필요하므로 C04의 일반 page와 종전 q/stage/sort 후보를 적용하지 않는다. 잘라서 성공하지 않는다. 전체 규모·왕복 비용·인가 비용은 Q-026, 필요하면 조건/판본이 일치하는 전체 수신과 이동 검증부터 다시 설계한다. 필터는 고객 원본 주소록 대신 허용 카드의 고객 ID·표시명에서 만든다. 비용 필터는 CLIENT-01의 허용 고객과 각 후보의 clientId를 맞춘다. 고객 필터 변경 시 불일치 프로젝트 선택을 해제한다. 편집에서 보낸 P로 서버가 실제 고객을 다시 유도한다.
- `?view=choice&purpose=expense`의 예는 `{"view":"choice","purpose":"expense","items":[{"id":"20000000-0000-4000-8000-000000000002","name":"봄","clientName":"가람"}],"total":1}`, `?view=choice&purpose=expense-filter`의 예는 `{"view":"choice","purpose":"expense-filter","items":[{"id":"20000000-0000-4000-8000-000000000002","name":"봄","clientId":"50000000-0000-4000-8000-000000000005"}],"total":1}`이다.
- `project-view.ts`대로 검색은 trim·소문자 처리한 제목/고객명/태그명 연결 문자열 부분 일치, 고객 ID·단계는 정확 일치다. 보드는 필터 이후에도 원 순서다. 표는 기본 제목 오름차순, en/base 제목 또는 시작일 asc/desc, null은 항상 끝, 동률은 ID localeCompare 오름차순이다. 협업 화면은 제목 소문자 부분 검색만 제공한다. 선택 해제·보기 전환은 원본을 바꾸지 않는다. FE 조건·이전 대상·스크롤 복원과 권한 차단은 [화면](#consumer)을 따른다.
- 태그 후보에는 미사용 정의도 포함한다. 현재 공간 전체를 확인할 수 있는 N에서만 사전·공유 개명을 제공하고, 부분 권한에서는 현재 연결 표시 범위만 제공한다. 표시한 카드 수만 각 열의 건수로 쓴다. 목의 project.money를 구성할 때 목록 금액은 [INVOICE-01](INVOICE_API.md#api-invoice-01)의 view=project-balances를 직접 읽어 접근 가능한 일반 목록의 projectId로만 결합한다. 표시 통화가 일치할 때만 dueMinor=BigInt(overdueMinor)+BigInt(outstandingMinor), paidMinor=BigInt(paidMinor)로 계산해 정확한 표시 문자열을 만든다. 목의 number 필드에 무조건 대입하지 않는다. 카드에는 있는데 대응 잔액이 없는 P는 명시적 0과 다르다. 새 권한·목록을 확인하고 실패 표시를 유지한다. 두 독립 GET에 한 snapshot을 가정하지 않는다. UTC 오늘 이전 만기는 overdue, 그 외 outstanding, 각각 `max(0,totalMinor−paidMinor)` 합계, 미수는 두 합계의 합, 입금은 paidMinor 합계다. 실패/대기에는 대시와 별도 재조회, 성공 빈 집합만 0이다. 금액 권한을 상속하지 않는다. 같은 W에서 N이더라도 전체 순서/사전 범위를 입증하지 못하면 이동·사전 사용/개명 버튼과 제출을 각각 차단한다. 01의 boardRevision·tagDefinitions null을 판본 0·빈 사전으로 바꾸지 않는다. 02의 boardRevision도 같은 정책이다.
- 잘못된 조합 400, 고객 은닉 404, 권한 없음 403, 일부 원본 읽기 실패 503. 준비 중인 빈 공간의 정상 0건은 생성 금지가 아니다. 목 empty 시나리오와 구분한다. 태그 필터·다른 공간·회수 중 목록·잘못된 purpose·재조회 실패를 후속 검증한다.

<a id="api-project-02"></a>
## API-PROJECT-02 — 프로젝트 상세·연결 업무 문맥

- **연결 요구·관계:** [REQ-PRJ-005](../../FUNCTIONAL_SPEC.md#fn-req-prj-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-005) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-PRJ-003](../../FUNCTIONAL_SPEC.md#fn-req-prj-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-003) · [REQ-PRJ-004](../../FUNCTIONAL_SPEC.md#fn-req-prj-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-004)
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/projects/:projectId` · J 또는 결과용 N+J · 신규 draft
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [설정 입력](<../../../../FE/user-web/src/features/projects/model/project-settings.ts>) · [수동 시간 초기값](<../../../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx>) · [타이머 초기값](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>). event key `onehand.project.detail.{succeeded,failed}` 중 결과별 한 종류. [오류·관측](#errors).

`/app/projects/:projectId` 직접 진입·상세 편집·활동·업무별 인계와 04~07 결과 확인. Projects가 해당 P의 J와 실제 화면 범위를 결정한 뒤 한 R에서 현재 고객명·생성 활동과 허용된 업무 조건을 읽는다.

| ProjectDetailRequest | 검증 |
| --- | --- |
| path | W/P 필수. 고객·팀·다른 P로 대체 금지 |
| query view? | 생략 또는 `detail`, `result`만 허용. 후자는 [원 키의 결과](#result) 전용 |

| 200 ProjectDetailResponse | 필드·사용 |
| --- | --- |
| 공통 상세 | scope:`standard/collaboration`, id:ID, name:Title, clientName:string, created:{name:Title,actorDisplayName:string 또는 null,at:T}. 생성 시 제목·허용된 당시 표시 이름·UTC 시각. 비식별/표시 불가 시 actorDisplayName은 null, FE가 안전한 대체 문구를 표시 |
| standard N+J | 위 필드와 clientId:ID, stage:S, revision:R, startDate:D/null, boardRevision:R/null, settings:{paymentType:`hourly`,currency:`USD`,rateMinor:정수 0~999999999,description:string,endDate:D/null,reminders:boolean}. settings의 시작일 입력은 최상위 startDate에서 읽는다. 태그 렌더·편집은 01의 카드와 사전을 사용한다. 카드 이동이 불가하면 boardRevision=null |
| collaboration | 공통 상세만. Overview/Tasks/Time Tracking/Team의 허용된 별도 투영. 팀 이름·아바타는 TEAM-01 project, 작업·제한 시간은 각 원본, 팀 탭 안내는 기능 확장 없음 |
| result | ProjectResultResponse만. 04~07과 해당 P가 일치해야 한다 |

`GET /api/workspaces/:workspaceId/projects/:projectId` 예시다.

```json
{"scope":"standard","id":"20000000-0000-4000-8000-000000000002","name":"봄","clientName":"가람","clientId":"50000000-0000-4000-8000-000000000005","stage":"New Lead","revision":2,"startDate":null,"boardRevision":8,"settings":{"paymentType":"hourly","currency":"USD","rateMinor":2000,"description":"","endDate":null,"reminders":true},"created":{"name":"봄 초안","actorDisplayName":"예시","at":"2026-12-24T01:00:00.000Z"}}
```

- `?view=result`와 원 MOVE 키 → `{"state":"applied","operation":"MOVE","canResume":false,"result":{"operation":"MOVE","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":3,"effect":"UPDATED","tagId":null,"tagRevision":null}}`. 일반 목록에서 tagIds는 카드의 tags로 유도한다. memberIds·timeEntries·money를 Project 행처럼 직렬화하지 않는다. 협업자의 일반 detail 요청은 예를 들어 `{"scope":"collaboration","id":"20000000-0000-4000-8000-000000000002","name":"봄","clientName":"가람","created":{"name":"봄","actorDisplayName":null,"at":"2026-12-24T01:00:00.000Z"}}`까지만 받는다. 태그 ID는 일반 01에서 같은 P로 한정한다. 01·02의 범위·P 판본 또는 이동에 필요한 보드 판본이 다르면 섞지 말고 관련 원본을 다시 읽는다. 개명은 P 판본이 같아도 정의 판본과 표시가 달라진다.
- 과거 목 recordedOverview의 완료·보관 활동과 청구/미청구 누적 초는 목에서만 유지한다. live는 실제 이력 출처가 없는 합계·작업을 만들지 않는다. 검증된 이관 이력이 있으면 활동/시간 소유자와 중복 없는 표시 범위를 정하기 전 해당 이관을 보류한다. 다른 업무 조회 실패를 표본으로 채우지 않는다.
- 없는 P·해당 J 상실은 404와 허용 목록 복귀, 현재 M 상실은 403과 NAV 재확인. 503은 본문 재시도, 자식 패널 실패는 해당 패널만 다시 읽는다. 직접 URL·다른 P로 전환·입력 중 권한 변화·허용하지 않은 탭을 후속 검증한다. 기존에 열 수 있던 상세가 제한 범위로 바뀌면 일반 설정·태그·청구·활동 캐시를 폐기하고 네 탭의 허용 데이터만 다시 읽는다.

<a id="api-project-03"></a>
## API-PROJECT-03 — 프로젝트 생성

- **연결 요구·관계:** [REQ-PRJ-001](../../FUNCTIONAL_SPEC.md#fn-req-prj-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-001) · [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001)
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/projects` · N 및 제안은 O · 신규 draft
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [new-project-dialog](<../../../../FE/user-web/src/features/projects/components/new-project-dialog.tsx>) · [new-client-dialog](<../../../../FE/user-web/src/features/clients/components/new-client-dialog.tsx>) · [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>). event key `onehand.project.create.{succeeded,failed,replayed}` 중 결과별 한 종류. [오류·관측](#errors).

신규 프로젝트 창과 제안 선저장. N 및 유효한 고객, 신규 카드 접근이 보장되는 문맥만. 제안 경로는 O도 검사한다. 수행자와 최초 참여자를 동일시하지 않는다.

| ProjectCreateRequest body | 검증·의미 |
| --- | --- |
| name, clientId | Title, ID 필수. dialog의 전역·열은 [CLIENT-01 project](CLIENT_API.md#api-client-01), 제안은 choice 또는 선저장 ID를 사용한다. 서버는 실제 W 고객을 확인한다. 고객 상세 진입은 해당 고객을 고정하고 신규/교체 피커를 숨긴다 |
| origin, stage? | `global/client/column` 필수. column에만 S 필수. global/client는 stage 금지, 서버 New Lead. 목이 들고 있는 기본 stage는 adapter가 제외한다. 화면 URL에 열 후보가 잘못되면 현행 ProjectCreateHost는 New Lead로 준비하고 wire의 잘못된 enum은 거절한다 |
| entry | `dialog/proposal` 필수. proposal은 global만 허용, 고객→프로젝트 선저장 때 사용. 권한 입력 아님 |
| expectedOwnerId, expectedOwnerName | dialog에서만 둘 다 필수. TEAM-01 initial-owner의 membershipId와 name 원문(비어 있지 않은 문자열). 제안에서 둘 다 금지. 이름·ID로 역할 부여 불가 |

`POST /api/workspaces/:workspaceId/projects` 요청과 201 ProjectWriteResponse 예시다.

```json
{"origin":"column","entry":"dialog","stage":"In Review","clientId":"50000000-0000-4000-8000-000000000005","name":"봄","expectedOwnerId":"60000000-0000-4000-8000-000000000006","expectedOwnerName":"예시"}
```

```json
{"operation":"CREATE","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":0,"effect":"CREATED","tagId":null,"tagRevision":null}
```

1. 전역·열에서 새 고객은 CLIENT-01 tags → CLIENT-03을 먼저 확정한다. 결과 유실 시 **고객 키**로만 확인하고 반환 clientId를 초안에 반영한다. 고객 목록 재조회 실패·프로젝트 실패·창 취소로 확정 고객을 없애지 않는다. 현재 창의 두 원본 준비·실패·재시도에 live의 Owner 조회를 포함하고, 신규 고객 창에서 돌아오면 중복 생성 없이 새 ID를 선택한다. 고객 진입 URL의 projectClient와 원 상세 문맥 불일치는 FE에서 차단한다. 서버는 실제 선택 고객을 독립 인가한다.
2. dialog는 TEAM-01에서 활성 Owner 한 명과 표시를 확인한다. 서버가 T2에서 다시 도출한다. 미결정·정지·표시 또는 소속 변경은 409 STATE_CONFLICT, 명단을 다시 읽고 재확인한다. proposal은 Owner를 표시하지 않고 TEAM-01을 직접 호출하지 않으므로 기대값 없이 서버에서 유일성 검사한다. 현재 목 find 첫 행을 사용하지 않는다. 표시 이름은 대체 이니셜이 아닌 TEAM-01의 name 그대로 비교한다. Owner가 없거나 둘 이상이면 임의 선택하지 않는다. 작성자와 달라도 새 P까지 접근할 근거가 확인된 N만 생성 가능하다. 선별된 기존 J만으로 새 P를 허용하지 않는다(Q-003).
3. 명령 T1 뒤 T2에서 [보드·카드·초기 DIRECT·판본·결과](../DB-SCHEMA/PROJECT.md#atomic)를 함께 확정한다. W·M·고객 불일치는 403/404, 허용하지 않는 입력 조합이면 400 INVALID_RELATION. 어느 저장 단계 실패도 새 참여와 카드가 따로 남지 않는다. 같은 제목의 다른 의도는 유일성 위반이 아니다.
4. 확정 후 같은 workspaceId로 NAV-01 필수 갱신(작성자와 참여자가 달라도 W 판본 변경) → 01/02·고객 탭·팀 후보 갱신. client는 새 P의 상세와 clientWorkOrigin, global/column은 `/app/projects`와 생성 ID 기준 성공 안내로 복귀한다. stage는 적용한 최초 입력에서 알 수 있고 최신 표시는 재조회한다. proposal은 제안 초안으로만 반환한다. 앞 단계 성공 후 NAV·표시·제안 생성 실패는 해당 단계만 재시도한다. Owner 본인 판본 변화, 두 탭 최초 추가, DIRECT 삽입 실패, 201 유실을 검증한다. dialog의 client 예 `{"origin":"client","entry":"dialog","name":"봄","clientId":"50000000-0000-4000-8000-000000000005","expectedOwnerId":"60000000-0000-4000-8000-000000000006","expectedOwnerName":"예시"}`. 전역 창은 origin만 global로 바꾼다. 제안 선저장 예 `{"origin":"global","entry":"proposal","name":"봄","clientId":"50000000-0000-4000-8000-000000000005"}`. 각각 새 의도를 쓴다. 전송 전 취소는 생성 query만 제거하고 기존 경로·hash·허용 state로 복귀한다.

<a id="api-project-04"></a>
## API-PROJECT-04 — 프로젝트 이름·단계·태그 연결

- **연결 요구·관계:** [REQ-PRJ-003](../../FUNCTIONAL_SPEC.md#fn-req-prj-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-003) · [REQ-PRJ-004](../../FUNCTIONAL_SPEC.md#fn-req-prj-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-004)
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/projects/:projectId` · N+J · 신규 draft
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>). event key `onehand.project.edit.{succeeded,failed,replayed}` 중 결과별 한 종류. [오류·관측](#errors).

N+J. 헤더 제목 편집, 보드 드롭·이동 창·상세 단계 선택, 현재 프로젝트 태그 연결 해제 중 한 명령만 수행한다.

| ProjectEditRequest body | 조건·의미 |
| --- | --- |
| action, expectedRevision | `rename/move/unlink-tag`, R 필수. 편집한 프로젝트 판본 |
| rename 전용 name | Title 필수. 다른 설정 필드 금지 |
| move 전용 stage, beforeId, expectedBoardRevision | S, ID 또는 null, R 모두 필수. beforeId 누락 금지. 표·필터 인덱스나 원시 position 입력 금지 |
| unlink-tag 전용 tagId, expectedTagRevision | ID, R 필수. 화면의 해당 연결과 표시한 정의 판본 |

`PATCH /api/workspaces/:workspaceId/projects/:projectId`. 200 ProjectWriteResponse. 각 줄은 서로 독립된 요청과 해당 응답이다.

| 요청 | 응답 |
| --- | --- |
| `{"action":"rename","expectedRevision":2,"name":"봄 캠페인"}` | `{"operation":"RENAME","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":3,"effect":"UPDATED","tagId":null,"tagRevision":null}` |
| `{"action":"move","expectedRevision":2,"stage":"In Progress","beforeId":null,"expectedBoardRevision":8}` | `{"operation":"MOVE","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":3,"effect":"UPDATED","tagId":null,"tagRevision":null}` |
| `{"action":"unlink-tag","expectedRevision":2,"tagId":"30000000-0000-4000-8000-000000000003","expectedTagRevision":1}` | `{"operation":"UNLINK","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":3,"effect":"UPDATED","tagId":"30000000-0000-4000-8000-000000000003","tagRevision":1}` |

- rename은 02의 제목·판본에서 시작하고 07과 같은 행에 조건부 저장한다. 충돌은 최신 저장본과 입력을 비교한다. 생성 활동의 원 제목과 확정 문서는 유지한다.
- move는 01/02의 P·보드 판본을 고정한다. 드롭은 표시한 대상 카드 직전, 비카드 영역과 단계 선택은 null, 이동 창은 필터 전 허용 목록의 자신 외 같은 목표 단계에서 앞 기준을 선택할 수 있다. `beforeId:null`은 보이지 않는 필터 제외 카드까지 포함한 실제 열 끝이다. 필터·보기·열 스크롤은 저장에 영향이 없다. 전체 편집 범위·기준 J·W·목표 단계·판본을 확인한 뒤 [전체 순서 이동](../DB-SCHEMA/PROJECT.md#atomic)과 판본을 한 T2에서 반영한다. 자기 자신 400 INVALID_RELATION, 다른 공간/은닉 기준 404, 바뀐 열·낡은 순서 409. 임의 끝 이동으로 대체하지 않는다. 표 정렬은 이동 명령이 아니다. 예를 들어 `{"action":"move","stage":"In Review","beforeId":"70000000-0000-4000-8000-000000000007","expectedRevision":2,"expectedBoardRevision":8}`은 해당 카드 직전이다. 자기 카드에 드롭하면 FE는 보내지 않는다. 빈 열은 전체 배열 끝이다. 저장 실패 시 임시 순서를 폐기하고 마지막 확정 배열 또는 재조회본으로 복귀한다.
- unlink-tag는 N+J와 해당 P 편집 권한으로 현재 연결과 기대 사전 판본을 확인한 뒤 해당 쌍만 삭제한다. 이미 해제된 새 요청은 409 STATE_CONFLICT. 사전 자체와 다른 P의 연결은 보존한다. 세 동작 모두 확정 후 목록·상세·고객 탭·연결 화면을 갱신한다. 헤더 편집 성공은 현재 상세 문맥을 유지한다. 태그를 해제해도 사전은 다시 선택할 수 있다. 이동한 카드가 조건에서 사라지면 보드에 초점을 돌린다. 재시도·취소·동시 이동·제목 충돌·다른 탭의 해제와 개명을 검증한다. 부분 접근자는 01에 표시된 현재 연결과 판본에 한해 P 편집 권한 내 해제를 판정한다. 해제에 사전 전체 조회를 요구하거나 공유 개명 권한을 주지 않는다.

<a id="api-project-05"></a>
## API-PROJECT-05 — 태그 생성 또는 재사용 후 연결

- **연결 요구·관계:** [REQ-PRJ-004](../../FUNCTIONAL_SPEC.md#fn-req-prj-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-004)
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/projects/:projectId/tags` · N+J·공간 사전 · 신규 draft
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>). event key `onehand.project.tagCreate.{succeeded,failed,replayed}` 중 결과별 한 종류. [오류·관측](#errors).

보드 카드의 태그 창에서 기존 정의를 선택하거나 이름을 입력해 연결한다. N+J와 공간 사전 사용 범위가 필요하다. 01의 사전에서 같은 정리 규칙을 적용한 부분 일치 후보 중 이미 연결된 항목은 제외한다. 완전 일치는 기존 정의 선택을 우선하고, 표는 이름·색을 표시한다. 현 입력창의 raw maxLength=60과 정제 후 API 길이 검사를 구분한다. 이미 붙은 exact 항목은 후보에서 제외하고 Enter로 중복 생성하지 않는다. ID를 명시한 선택이 개명되면 이름 재탐색으로 조용히 다른 ID에 붙이지 않는다. 일부 P 접근만으로 공간 사전 생성·변경을 허용하지 않는다.

| ProjectTagAttachRequest body | 검증 |
| --- | --- |
| expectedRevision | R 필수. 현재 P 판본 |
| 기존 선택 tagId, expectedTagRevision | ID, R 함께 필수. name 금지 |
| 이름 입력 name | TagName 필수. tagId·expectedTagRevision 금지. 둘 중 정확히 한 방식 |

`POST /api/workspaces/:workspaceId/projects/:projectId/tags`. 응답은 ProjectWriteResponse다.

| 요청 | 확정·응답 |
| --- | --- |
| `{"expectedRevision":2,"name":"  봄  준비 "}` | 201 `{"operation":"ATTACH","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":3,"effect":"TAG_CREATED","tagId":"30000000-0000-4000-8000-000000000003","tagRevision":0}` |
| `{"expectedRevision":2,"tagId":"30000000-0000-4000-8000-000000000003","expectedTagRevision":1}` | 200 `{"operation":"ATTACH","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":3,"effect":"LINKED","tagId":"30000000-0000-4000-8000-000000000003","tagRevision":1}` |

현재 목의 attach가 tagId와 검색 text를 함께 넘겨도 live adapter는 ID 선택 시 name을 제거한다. 기존 선택은 잠근 ID와 판본만, 이름 입력은 잠금 후 정규화 키에 현재 일치하는 정의를 재사용한다(200). 신규 정의는 purple, 정의와 연결 모두 성공해야 201이다. 정제 후 1~60자 범위 밖/공백·두 방식 혼합은 400, 타 공간 404, 판본 불일치 409다. 판본 일치·기연결이면 200 ALREADY_LINKED, 두 판본 모두 불변이다. 동명 경쟁·이미 연결·정의 생성 후 연결 실패·재조회 실패와 원 status 재생을 검증한다. 05·06 성공은 사전·카드 재조회 후 현재 창으로 복귀하고 새 확정 사실을 한 번만 표시한다. 입력 오류·충돌은 입력을 남기고 현재 연결·정의를 다시 확인한다. 추가·개명 취소는 이미 저장한 변경을 되돌리지 않는다. 기존 선택 200 예 `{"operation":"ATTACH","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":2,"effect":"ALREADY_LINKED","tagId":"30000000-0000-4000-8000-000000000003","tagRevision":1}`.

<a id="api-project-06"></a>
## API-PROJECT-06 — 공간 프로젝트 태그 이름 변경

- **연결 요구·관계:** [REQ-PRJ-004](../../FUNCTIONAL_SPEC.md#fn-req-prj-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-004)
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/projects/:projectId/tags/:tagId` · N+J·공간 사전 · 신규 draft
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>). event key `onehand.project.tagRename.{succeeded,failed,replayed}` 중 결과별 한 종류. [오류·관측](#errors).

태그 편집 창. N+J, 해당 프로젝트의 실제 연결과 **공간 공통 사전** 변경 범위를 모두 검사한다. 권한이 확인된 일반 공간 전체에 적용하며 미확인 부분 범위에서는 거절한다. 태그 ID를 아는 것만으로 다른 프로젝트를 경유해 수정할 수 없다.

| ProjectTagRenameRequest | 검증 |
| --- | --- |
| path tagId | W/P에 현재 연결된 G 필수 |
| body name, expectedProjectRevision, expectedTagRevision | TagName, R, R 전부 필수. 연결 창의 P와 열어 둔 정의를 각각 비교 |

`PATCH /api/workspaces/:workspaceId/projects/:projectId/tags/:tagId`. `{"name":"여름 준비","expectedProjectRevision":3,"expectedTagRevision":1}` → 200 ProjectWriteResponse.

```json
{"operation":"RENAME_TAG","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":3,"effect":"UPDATED","tagId":"30000000-0000-4000-8000-000000000003","tagRevision":2}
```

P·연결·정의·중복을 같은 T2에서 확인하고 사전만 갱신한다. 공란/길이 400, 미인가 403/404, 연결 제거·다른 정의와 중복 409 STATE_CONFLICT, 오래된 표시 409 REVISION_CONFLICT. 자동 병합하지 않는다. 동일 원명 저장·대소문자 변경은 자기 정의 판본만 +1. 01 사전과 같은 W의 카드·상세·협업·검색 표시를 무효화하고 원 연결을 다시 조회한다. 연결된 다른 프로젝트 목록·개수를 반환하지 않는다. 다른 P에서 동시 개명, 같은 이름 최초 생성, 해제 선행/후행을 검증한다.

<a id="api-project-07"></a>
## API-PROJECT-07 — 프로젝트 업무 조건 저장

- **연결 요구·관계:** [REQ-PRJ-005](../../FUNCTIONAL_SPEC.md#fn-req-prj-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-005)
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/projects/:projectId/settings` · N+J · 신규 draft
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [설정 입력](<../../../../FE/user-web/src/features/projects/model/project-settings.ts>) · [수동 시간 초기값](<../../../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx>) · [타이머 초기값](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>). event key `onehand.project.settings.{succeeded,failed,replayed}` 중 결과별 한 종류. [오류·관측](#errors).

일반 상세 Settings의 명시 저장. N+J. 02에서 읽은 설정 전체와 제목을 편집한다. 청구·알림 실행 권한을 사용하지 않는다.

| ProjectSettingsRequest body | 필수 타입·검증 |
| --- | --- |
| expectedRevision, name | R, Title. 제목 변경 04와 같은 판본 |
| description | string 원문 0~4000 UTF-16 단위. 공백 보존, `""`로 지움. 렌더 시 사용자 문자열을 실행하지 않음 |
| startDate, endDate | 각 D 또는 null 필수. 입력 창의 미선택 빈 값은 adapter에서 null. wire 공란·누락·시각·잘못된 달력일·1900~9999 밖 거절. 두 값이 있으면 시작≤종료 |
| rate | string trim 후 `^[0-9]{1,7}(\.[0-9]{1,2})?$`. 예 `"0"`, `"20.50"`. 0~9999999.99, 음수·지수·쉼표·셋째 자리·공란·null·숫자 타입 금지 |
| reminders | boolean 필수, false 유지. paymentType·currency·rateMinor·실행시각은 입력 금지 |

`PUT /api/workspaces/:workspaceId/projects/:projectId/settings` 요청과 200 ProjectWriteResponse 예시다.

```json
{"expectedRevision":3,"name":"봄","description":"","startDate":"2026-12-24","endDate":null,"rate":"0.00","reminders":false}
```

```json
{"operation":"SETTINGS","projectId":"20000000-0000-4000-8000-000000000002","projectRevision":4,"effect":"UPDATED","tagId":null,"tagRevision":null}
```

- projectSettingsDraft의 고정 두 자리와 validateProjectSettings를 양쪽에서 맞춘다. 400은 첫 오류 필드로 초점, 409는 현재 입력을 유지하고 명시적 저장본 다시 읽기와 재편집을 제공한다. 같은 값도 새 유효 명령이면 판본 +1, 같은 키 재생은 불변이다. 04와 동시 저장·같은 날·윤년·날짜 한쪽 해제·최대액·0·false·4001단위를 검증한다.
- 성공은 최신 02·목록·타이머 후보를 다시 읽고 Overview에 한 번 안내한다. 취소는 미확정 초안을 버리고 Overview로 돌아간다. 타이머 초안의 명시 입력·진행 중 시간·확정 시간·청구·발송 문서에 새 요율을 덮지 않는다. 수동 기록은 공란에서 시작한다. 리마인더의 true는 설정일 뿐 발송·예약·외부 호출·outbox 없음이다.

<a id="consumer"></a>
## 화면·소비 계약과 전환 조건

[ProjectsPage](../../../../FE/user-web/src/pages/projects/index.tsx)와 [공개 port](../DB-SCHEMA/PROJECT.md#ports)가 기준이다. 일반 상세는 아래 여섯 탭이다. 협업 화면은 위 02의 네 탭만 허용한다. 메뉴 표시·이전 원본·NAV 성공으로 권한을 생략하지 않는다.

| 실제 화면·명령 | 읽는 값과 소유자 · 확인 대기 조건 |
| --- | --- |
| Overview | TASK-01의 요약, TIME-01의 청구 가능 미청구/청구 초, INVOICE-01의 잔액, [LEDGER-01 project](LEDGER_API.md#api-ledger-01)의 N+J 직접 조회(해당 P 전 기간, 개인 제외, 통화별 전체·상환·미상환 금액), DOCUMENT-01/10 제안·계약, [FORM-01 project](FORM_API.md#api-form-01)의 N+J 명시 공유·미삭제 응답 합집합과 해당 프로젝트 응답 수와 NAV-03 활동을 P별로 확인한다. 일반 활동은 NAV-03에서 허용된 원본만 합치고 02 생성 표시를 중복 삽입하지 않는다. 협업은 허용 요약·시간과 02 생성 활동만. 각 원본은 자체 권한을 적용한다 |
| Invoices | 같은 projectId의 청구 ID·번호·상태·통화·잔액(기한은 집계에 사용), 시간 항목 보유 문서 표시. 목록·개요는 0 미만 잔액을 0으로 제한하고 UTC 오늘 이전 만기와 나머지 미결, 기입금을 나눈다. 현 청구 탭의 개별 표시는 총액−기입금 원차액이다. 신규 입금의 잔액 초과는 거절한다. 과거 예외 자료와 음수 표시의 정합성은 [5-17](INVOICE_API.md#api-invoice-01)에서 원차액과 0 하한을 나눠 이행 대사하도록 했고 서로 다른 계산을 같은 합계로 재사용하지 않는다. 계정/통화가 다른 금액 합산 금지 |
| Tasks | P 고정 TASK-01, 생성·하위 작업·댓글·담당 지정과 TEAM-01 assignee. 전역 신규는 01 task 선택지, 기존 P 변경 금지. 템플릿 선택은 01 template, P 판본과 J를 적용 T에서 재확인하고 독립 복사·파일 참조는 5-11이 확정한다. 적용 전용 공간 순번은 [내부 협력](../DB-SCHEMA/TASK.md#apply-generation)으로만 비교한다. [5-10](TASK_API.md#api-task-01)의 board·summary와 시간 choice가 같은 J·활성 작업을 사용한다. 상세 패널은 작업 02의 P로 귀속을 확인하고 TIME-01의 작업 상세 분기를 별도로 읽는다. 작업에서 바로 타이머를 시작할 때도 현재 J와 timer 선택 권한으로 같은 P의 기본 요율만 초기화한다 |
| Time Tracking | TIME-01의 같은 P·허용 팀원·작업 ID·청구 분류·초 집계, TEAM-01 project(표시), INVOICE-01 시간 포함 문서. 협업은 금액/요율·청구 링크 제외. project의 현재 M 중 표시 허용 기록이 있는 참여자만 사람별 요약에 넣는다. 조회한 과거 행의 M이 현재 명단에 없으면 대체 표시하고 합계에서 기록을 지우지 않는다. 수동 입력을 열 때만 TEAM-01 time으로 별도 배정 권한을 확인한다. 보관·삭제가 확인되면 [시간 열람권](TIME_API.md#time-read) 안에서만 당시 제목을 표시하고 링크를 닫는다. 조회 오류·단순 권한 거절에는 해당 원칙으로 이름을 공개하지 않는다. 새 청구는 P로 진입해 01 invoice와 고객을 대조한다. 편입/전달 snapshot을 단계나 원본 시간의 임의 상태 변경으로 대체하지 않는다 |
| Team | 일반 TEAM-01 project-team의 현재 후보·허용 이메일만. 헤더는 TEAM-01 project의 첫 표시 후보, 가입/회수는 D02 소유. 협업 헤더는 project의 현재 참여자를 Owner가 뒤에 오게 표시한다. 협업 Team은 안내. 일반 초대·자세히는 `/app/settings/team`으로 이동한다. 팀원 제거는 안내만 제공한다 |
| Settings | 02 → 07 → Overview. 이름을 04와 공유한다. 날짜·단가 위젯의 표시와 전송을 분리한다 |

- [기존 생성 흐름](../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts)의 고객·프로젝트·제안 순서를 유지한다. 제안 키를 미리 할당하고 DOCUMENT-01 create-context로 발신자·회사/로고와 양식 판본 관찰 → 새 고객에 한해 CLIENT-03 → 새 P에 한해 03(entry=proposal) → 새 P를 만들었으면 NAV-01 갱신 → DOCUMENT-02에서 원래 관찰값과 새 문맥·고객·P 재검사. 자식별 무작위 키와 확정 ID를 유지한다. 목의 고객명 등으로 조합한 childKey를 헤더에 복사하지 않는다. 리마인더·발송 성공을 암시하지 않는다. [DOCUMENT-01/02](DOCUMENT_API.md#api-document-02)의 observation을 NAV 재조회 결과로 교체하지 않는다. 원 생성 201 유실 시 같은 W·M의 NAV-01 갱신 후 최신 소속 헤더로 PROJECT-01 result에서 projectId를 먼저 확인한다.
- 계약은 기존 고객과 P 및 당사자 입력을 구분하고, 청구·시간 경유 청구는 같은 고객의 P인지 다시 검증한다. 폼 공유는 다른 고객 선택 시 P·수신자·메시지, P 또는 수신자만 변경하면 메시지를 지우고 동일 선택은 유지한다. 비용은 기존 개인 전환의 개별 해제/일괄 유지 차이(Q-018)를 보존한다. 검색/NAV와 각 문서 목록의 내부 현재 표시 query는 PROJECT HTTP 중복 호출이 아니다. 지정 탭·상위 화면의 결과만 원래 문맥에 갱신한다. 제안·계약 **목록 필터**에는 각 DOCUMENT 조회가 허용 P의 ID·이름을 내부 ProjectScope로 조합한다. N의 목록과 O의 생성 choice를 혼용하지 않는다. 프로젝트 개요는 보관 제안 표시와 문서 생성일, 폼은 공유 또는 응답 중 하나라도 있는 폼의 해당 P 응답 수가 필요하다. 의존 조회 실패를 빈 목록으로 처리하지 않는다.
- 타이머는 최초 P 부여/다른 P 선택 때 기본 요율을 쓰고 이후 수동 변경·미입력·명시 0을 유지한다. 목 TimerFields의 입력과 제한된 ProjectTimePanel의 조회를 구별한다. 현행 타이머의 초기값은 유지한다. 협업의 해당 입력 자격에서 실제 기본 요율까지 제공할 수 있는지는 Q-003의 검증 대상이다. 허용 근거가 없는 범위는 해당 timer 투영을 거절한다. 수동 시간은 P 변경 시 공란으로 초기화한다. 실행 전 대기 화면의 미청구 행은 TIME-01, 타이머·수동 입력의 P별 작업 후보는 TASK-01에서 읽는다. 선택 변경과 늦은 후보 응답을 분리하고 확정할 때 업무 권한과 모든 ID를 재검사한다. 같은 선택은 재초기화하지 않는다. 실제 변경 때 작업을 비우고 수동 기록은 본인으로 되돌린다. P 없는 타이머는 요율 공란, 작업에서 시작하면 해당 P로 초기화한다. 작업 선택에는 고정 상태 ID·현재 정의명과 기한도 필요하다. 시간 탭 이번 주는 표시 기준일의 월~일과 행의 업무일 기준이며 목 고정일을 서버 오늘로 쓰지 않는다. 전체 초(비청구 포함)·청구 가능 초의 미청구/청구 분류·팀원별 합계를 구분한다. 일별 펼침은 메모·작업명·초·현재 팀원 또는 대체 표기를 쓴다. 원 업무 열람과 현재 시간 수행은 구별한다. [시간 조회](TIME_API.md#time-read)가 허용된 시간의 작업 표시를 가려도 시간 집계를 누락하지 않는다. 대리 신규 지정은 TEAM-01 time과 저장 재검사를 거친다.
- User app provider가 mock/live와 인증을 조립한다. 현재 [useProjects](../../../../FE/user-web/src/features/projects/hooks/use-projects.ts)의 메모리 목록 한 번과 `keepPreviousData`를 live의 전역 상세 권한으로 복제하지 않는다. page가 route·탭과 feature 공개 API를 조합하고 hook이 TanStack Query 조회·명령·취소를, component가 props·callback과 제어 입력·초점을, adapter가 wire 검증·화면 모델 변환·오류 정규화를 담당한다. 기존 로컬 초안과 store를 분리하고 복잡한 폼 이행은 React Hook Form·Zod 기준에 맞춘다. adapter의 이동/JSX, UI fixture 직접 읽기, mock 자동 fallback·이중 쓰기 금지. User 공통 client만 자격을 주입한다. Admin 앱과 client에는 이 경로가 없다. ProjectView의 필수 memberIds·timeEntries·money·settings를 제한 응답에 빈 값/0으로 합성하지 않는다. scope별 화면 모델을 분리하고 id→projectId, membershipId→참여자 키, created.actorDisplayName·at→생성 활동 표시, rateMinor→요율 입력, 금액/시간→허용 패널로 변환한다. 접근을 잃은 작업 링크와 이름 대체가 필요한 행은 구별한다.
- [목록 조건](../../../../FE/user-web/src/features/projects/hooks/use-project-directory.ts)의 view·client·stage·sort·dir은 허용값으로 복원한다. q는 현행 URL 교체 동작에서 민감 검색어 유출 위험이 있다. live 후보는 원문을 현재 문서 메모리에만 두고 이력 엔트리별 비민감 참조로 복원한다. 재진입 시 원문이 없으면 검색만 초기화한다. 기존 q 링크·리퍼러·분석 로그 노출 제거와 복귀 차이를 전환 시 확인한다. 고객 경유 clientWorkOrigin, 문서 진입과 task 패널의 검색 조건·hash·이력은 허용된 내부 주소·현재 사용자·W·M·P를 재검사한 후 복원한다. 다른 ID나 허용되지 않은 탭은 안내와 안전한 복귀만 제공한다.
- 요청·캐시는 모드, 계정/로그인 세대, W/M·판본·접근 범위, P·목적·조회 조건으로 구분한다. 초기 로딩·빈 공간·조건 무결과·재조회·권한 거절·실패를 구분한다. 이전 데이터는 동일 인가 문맥에서만 유지한다. 권한 변경·로그아웃이면 이전 카드·검색·상세·초안·업무 패널·최근 방문 표시를 제거하고 재인가한다. 새 문서에서는 서버 원본을 읽는다. 직접 주소로 상세를 열어도 02와 해당 탭의 허용 원본을 읽는다. 협업 경로에서 일반 상세의 응답을 재사용하지 않는다. 비밀키와 원 입력을 영속화하지 않는다. 명령용 확인 상태와 일반 query를 분리한다. 접근 판본만 갱신된 같은 주체의 확정 ID는 새 요청에 재인가 후 넘긴다. 취소된 제안의 초안을 임의로 다시 열지 않는다.
- 제출 시 초안과 기대 판본·키를 고정하고 버튼과 submit 양쪽 중복을 막는다. 목 useProjectAction의 useCurrentRevision 치환·Abort만으로 낡은 요청을 해결하지 않는다. 입력·경로·탭·문맥 변경 시 각각 요청 세대를 올리고 이전 성공/실패/finally·안내·초점 이동을 모두 무시한다. 조회 AbortSignal은 실제 전송/목 지연까지 전달한다. 이탈 시 구독·listener·timer·observer를 정리한다. 취소/닫기는 전송한 명령의 rollback 보장이 없다. 결과 유실은 원 키로 확인한다. 저장 후 조회만 실패하면 저장 완료와 조회 재시도를 분리하고 생성 알림은 POP·재진입에서 재생하지 않는다. NAV 갱신은 이전 저장·제안 초안을 새 판본으로 일괄 재제출하는 허가가 아니다. 같은 W·M·주체임을 검증하고 확정된 자식 ID만 이어 쓴다. 승인되지 않은 이전 요청은 재확인한다.
- 한국어 기본·일본어·영어 변경 중 원문·단계 키·필터·초안·합계·통화·타이머 유지. IME 조합 중 Enter/Escape 오작동·이중 전송 방지, 오류 label/aria 연결, 아이콘 이름·버튼 type·표 머리글, 키보드 이동 창·터치·좁은 폭·확대·reduced motion·포커스 복귀를 후속 검증한다.

<a id="errors"></a>
## 공통 오류·관측·주석·수용 조건

아래는 전 경로에 해당하는 오류만 적용한다. [C05](COMMON.md)의 wire와 FE 분리를 따른다. `{"statusCode":409,"error":"REVISION_CONFLICT","field":"expectedRevision","retryable":false}`처럼 statusCode:int, error:string 필수, field?:허용 필드명, message?:안전한 문구, retryable?:boolean. 신규 code를 기존 예외 필터에 명시 매핑한다. 모든 오류에 message가 있다고 가정하지 않는다. 아래 code를 application 경계의 안정된 오류 분류로 두고 domain의 불변식 위반·저장소 충돌을 application에서 매핑한다. status·wire·헤더는 presentation만 결정한다. 인증 실패와 업무 대상 은닉이 입력 상세보다 우선하며, 타 공간 ID를 오류 field 값에 되돌려 주지 않는다.

| HTTP·코드 | 사용자 안내와 복구 | 수준 |
| --- | --- | --- |
| 400 VALIDATION_FAILED / INVALID_RELATION | 입력과 연결을 확인. 필드별 오류, 허용된 입력 보존. 자동 재시도 없음 | debug/warn |
| 401 AUTH_REQUIRED / SESSION_EXPIRED | 현재 자격 갱신 또는 로그인 복귀. 쓰기 유실은 원 결과부터 | warn |
| 403 FORBIDDEN / 404 NOT_FOUND | 권한 없음 또는 찾을 수 없음. 다른 W·숨은 ID·고객·관계 존재 은닉. 해당 캐시 폐기 후 허용 목록 | warn/info |
| 409 REVISION_CONFLICT / STATE_CONFLICT | 변경됨 또는 현재 적용 불가. M이면 NAV부터, 대상/Owner/단계/태그면 원본과 입력 비교. 미적용 확정 뒤 새 의도 | warn |
| 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING / COMMAND_CLOSED | 원 요청 확인 / 확인 중 / 미적용 종료를 구분. BOUND 실행 세대 불일치·미종료 실행 마감은 STATE_CONFLICT, 타 세대가 결합을 닫지 않음 | warn/info |
| 410 RESULT_EXPIRED / 429 RATE_LIMITED | 보존 상한 이후 대사 / 제한이 적용된 경우 대기. 새 키 자동 실행 금지 | info/warn |
| 503 READ_FAILED / WRITE_FAILED / RESULT_UNKNOWN, 500 INTERNAL_ERROR | 읽기 재조회 / rollback 입증 시 같은 요청 검토 / 원 결과 확인. 파싱·네트워크·내부 실패도 성공 여부 추측 금지 | error |

- 01~07별 근거와 event key는 각 절에 있다. 공통 logger port는 안전한 request ID·이벤트·단계·소요·오류 분류·commit 판정·재시도 여부만 남긴다. 성공/재생 info, 조회 detail 및 예상 취소 debug. R은 재생 명령이 없으며 result 조회 성공도 조회로 기록한다. 토큰·쿠키·키·지문·사용자 입력·검색어·이름·이메일·파일명·원문 URL·본문·응답·SQL·stack·외부 원문을 일반 로그/분석/오류에 남기지 않는다. 저장소·백업의 암호화·권한·파기와 HMAC 키 보관은 제한된 인프라 책임이다. 외부 장애는 해당 업무만 보고한다.
- [주석·검증](../../DESIGN_WORK_RULES.md#implementation). 후속 BE class/interface의 `// 역할 : ...`, controller의 `// API : ...`, 내부 함수·mapper의 `// 기능 : ...`, 권한·획득 순서·확정의 `// 1. ...`, `// 2. ...`는 선언/데코레이터 위와 주요 단계 앞에 쓴다. FE 컴포넌트·hook·handler·adapter·이름 있는 함수 위에 한글 한 줄 `// 기능 : ...`, 복잡한 상태 소유와 제약은 `// 의미 : ...`·`// 이유 : ...` 및 주요 흐름 번호를 사용한다. 비동기·분기 callback은 이름 있는 함수로 분리한다. 코드 번역·단순 setter 주석·임시 console 출력은 제외한다.
- [미결과 적용 시점](../../OPEN_QUESTIONS.md#projects-5-9). 실제 연동 전에 대상 계약 confirmed와 별도 구현 승인이 필요하다. 이후 HTTP pipe·오류 및 구 소비자 호환, 소유 모듈 의존성, 실제 DB 제약·교착·rollback·재생, 브라우저 live와 mock 무호출 회귀를 각각 확인해야 한다. 이 문서는 정적 작성 결과다.

### 2차 보완 · 01 초대 후보와 03 직후

- invite의 항목은 id·name뿐이다. TEAM-01 team의 accessRevision이 TEAM-02의 expectedAccessRevision 출처다. 후보를 연 뒤 TEAM-01을 새로 받아 판만 교체하지 않는다. W 판이 달라지면 선택지와 선택 관계를 다시 확인한다. Partner 전환 후 숨은 ID도 검사하되 선택 관계로 저장하지 않는다.
- 03의 201 소실 뒤 이전 M 판이 거절돼도 생성 실패로 판정하지 않는다. NAV-01로 같은 W·M 및 현재 판과 권한을 확인하고 원 키의 01 result를 읽는다. 확정된 생성에 옛 기대판을 다시 요구하지 않는다. 실행자 M이 달라졌거나 결과 권한이 사라지면 이전 P를 노출하지 않는다. 생성 결과가 남고 보드·상세·팀 조회만 실패하면 해당 GET만 복구한다. [공통 복구](COMMON.md#work-recovery)를 따른다.
