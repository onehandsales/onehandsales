# G26 — 하위 작업·담당자 실행 결과

2026-12-04 사용자 요청 추가 검토(기준 `5decc839a4656450d09c885feff688423b3bf31d`): 하위 제목/새 하위 입력이 요청 시작 직후 pending 렌더 전의 이전 change를 받아 제출 뒤 값이 덮이는 공백을 수정했다. `useTaskMutation.isPending`으로 현재 요청 참조를 동기 검사하고 기존 snapshot·취소·재시도·부모 독립성을 유지한다. [재현·검증·원본 재열람·수명/규칙·후속 검수](G29_RESULT.md#g25-g29-extra-review-20261204). 아래 추가 코드 변경 없음은 이전 묶음 검토 당시 기록이다.

2026-12-04 개별 커밋 뒤 [G25~G29 묶음 연결 검토](G29_RESULT.md#g25-g29-final-20261204)에서 같은 부모/하위 ID·담당·완료 독립성과 기존 템플릿 복사본을 재확인했다. 이번 추가 G26 코드 변경은 없으며 브라우저/시각/사용자 검수 대기는 유지한다.

<a id="g26-parity-20261204"></a>
## B09 G26 보완·반복 검토 — 2026-12-04

착수 HEAD `b3ed4ab561f79d566b2a3d94490e32d840eeb3c2`. G25 이후 독립 보완이며 G27~G29의 개별 대조는 다음 순서다. 범위는 기존 하위 생성/제목/완료/배정과 공유 부모 담당자뿐이다.

### 직접 열람

기존 로컬 PNG를 직접 열었다. MCP/보관본/공식 사이트 새 조회 없음.
- Adding subtasks `b8bd1036-63f8-4e27-b2b7-a76abf4d8f10` 01~10: `sc_92611ceaf06340ae99ed8df9b666d850`, `sc_046bdc5a1543433f933ca84d92579603`, `sc_92544e24c71a4c93b830a3d47c959b72`, `sc_f8457681a6804fe39e695dfe885f882a`, `sc_eeefe46c51154a1a90c08876ef418fc5`, `sc_04fedc8d0016439eb35c5d23bda93a37`, `sc_ab5a7afb054844be96854877997e8065`, `sc_cc86bdd7d2b14979983e89b4b1658a11`, `sc_589deed929294b86bd4e88e18604b436`, `sc_dfaae9980c7c49f5b05aa2d3f0f3a1bf`.
- Editing a subtask `eb7720d8-fb1d-405b-8058-3f1c21adf475` 01~05: `sc_cc86bdd7d2b14979983e89b4b1658a11`, `sc_7b58c2e6afe84ff084746d9b26e8a2c7`, `sc_7d38c07db33f49d9b4f4160588f26d70`, `sc_f6fd9820dad74a1e8c7e75641dc547e4`, `sc_9487f272ece1435da2a8d001d43f9685`.
15단계/14고유 ID(Adding08=Editing01). 빈 입력/Save→Send invite→Prepare a deck, 체크·회색 제목·PROJECT TEAM·JD를 관찰했다. 제목 문자열은 초대 발송이 아니다. 원본은 제목 편집 저장 시점·해제·다중 배정·부모 자동 완료·삭제/복구를 확정하지 않는다. 기존 부모 독립성·단일 담당자·행별 저장/취소는 목 계약이다.

### 발견·수정 / 규칙별 검토

| 체크리스트 | 코드 위치·근거 |
|---|---|
| 범위/출처·구조 | SubtaskCreate/Row는 입력, TaskSubtasks는 목록/복귀, TaskAssigneePicker는 메뉴를 소유한다. 새 API·의존성·page 책임 이동 없음. |
| 데이터/권한 | useTaskMutation→기존 store.addSubtask/editSubtask/current 경로 유지. 부모/하위 ID·revision·프로젝트 팀 권한은 저장 명령에서 확인한다. 부모 완료·시간/초대 생성 없음. |
| 상태/비동기 | useTaskMutation이 실제 방문/scope 신호를 결합해 정리 전 늦은 요청을 차단한다. 닫힌 생성 입력·담당 메뉴의 이전 이벤트, 조합 종료 직후 Save, 새 편집 뒤 실패 Retry/Reload를 차단했다. |
| G25 영향 | TaskHost key의 시나리오 재마운트가 유지해야 할 하위 초안을 지우는 회귀를 발견했다. 시나리오 변경은 요청/오류/조합을 무효화하고 같은 패널 초안은 유지한다. 실제 방문/actor/workspace 변경은 초기화한다. G25 기록의 시나리오 초안 초기화 설명은 이 보완으로 정정한다. |
| 접근성/정리 | 한글 조합 settling/ticket, 오류 aria 연결, 방향키/Home/End/Escape, 메뉴별 토큰, pointer listener·rAF 정리. 선택/하위 종료 후 외부로 이동한 초점을 보존한다. |
| 주석/보안 | 변경 함수/hook에 한 줄 한국어 책임 주석. 타입 우회 없이 업무 타입 유지(테스트만 React 이전 이벤트 수집). 실제 서비스/메일 연결 없음. |
| N/A | 서버·Admin·금액/날짜 계산·새 조회·파일/첨부·새 의존성·build는 변경/승인 범위 밖. 네이티브 IME/Tab/스크롤/반응형/확대는 DOM으로 확정하지 않는다. |

2차 원본/명세/최종 코드 대조: 저장한 하위와 미저장 부모 분리, 완료 하위 재배정·부모 독립성·동일 ID 재진입을 보존했다. 현재 코드 검토에서 추가 대상 결함은 발견하지 않았다. 공유 mutation 소비의 개별 Goal 보완은 G27~G29에서 계속한다.

### 현재 검증과 실패 이력

G25와 동일한 programmatic `startVitest` 명령(cache:false, fsModuleCache:false, optimizer/coverage 비활성, threads/maxWorkers:1, configFile:false, stdout)으로 실행했다. 요청에 잘못 포함한 `task-subtasks.test.ts` 경로는 존재하지 않아 실행 파일 수에 포함하지 않았다.
- 최초 subtask-lifetime3 + task-subtasks-entry4: **4통과/3실패, 22.19s**. 조합 제출·이전 선택·G25 초안 회귀 재현.
- 수정 뒤 위7 + task-lifetime6: **12통과/1실패, 36.47s**. 실제 표본 Alex를 Joe Doe로 가정한 검사 오류를 저장된 초기값 비교로 정정했다.
- 추가 Retry/Reload·외부 초점 검사를 포함한 subtask-lifetime5 + task-subtasks-entry4 + task-lifetime6: **15/15, 40.32s**.
- 공유 영향 task-comments-entry·task-status-entry·task-lifecycle-entry: **9/9, 40.23s**.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, 변경 ts/tsx의 `node node_modules/eslint/bin/eslint.js --no-cache …` 통과. caniuse-lite 노후 경고만 있으며 갱신하지 않았다. 기존 검사 수치를 재사용하지 않았다.

### 수명·후속 확인·미확인

입력/검색/메뉴/요청은 방문 메모리다. 동일 패널 시나리오 전환은 답변 보존·요청 취소, 닫기/다른 방문/actor/workspace는 초안과 예약 폐기. 저장 하위/담당자는 workspace 목 원본으로 로그아웃/재로그인에도 유지하며 Reset/provider 재생성/새 문서는 초기화한다. 실제 서버·초대·메일 저장 없음.

후속 브라우저: owner Alex로 `/app/tasks?task=studio-a:task-initial-chat-1` → Add Subtask 두 행 → 한글 제목·체크·담당자 → 실패/취소/재시도 → 같은 프로젝트 Tasks 왕복. member/제한 초대는 허용 프로젝트만, workspace 변경 뒤 이전 행 이벤트 무효를 확인한다. 기대: 동일 ID·다른 행/부모/시간 불변, 외부 초점 보존. 실제 Tab/OS IME/스크롤/320·375px/200%와 패널 가림은 후속 브라우저 담당, 이후 사용자 직접 검수 대기다.

폰트/아이콘/아바타·42px행/52px입력/200px메뉴·그림자/색/스크롤은 기존 목 CSS이며 원본 확정 수치가 아니다. Files 붉은 선·DPR·제목 편집 정책은 근거 부족으로 유지한다. 시각 동일성·브라우저 네트워크·전체 G26/B09 완료를 선언하지 않는다.



> 현재 재검토: **부분 완료**. [2026-11-27 R4 검토](#g26-r4-recheck). 아래 과거 테스트·브라우저 결과는 당시 이력이며 현재 검증과 구분한다.

최신 연결 검증: [G27](G27_RESULT.md)에서 단위87·전체 개발/빌드143개씩과 G18~G27 단일 사용자 흐름을 확인했다. 프로젝트/작업/하위/댓글 연결 대기는 이 범위에서 해소했다. 아래는 해당 Goal 당시 실행 기록이며 원본·시각·환경 대기는 유지한다.

상태: 관찰 범위 목 구현·두 차례 검토·현재 검증; 자료·시각·환경 대기. 실제 서비스/알림/연동 완료가 아니다.

## 근거·범위

G25 `9f07a17c` 커밋 뒤 깨끗한 상태에서 시작. 같은 TaskStore/프로젝트·joined팀 ID, AppShell/Dialog를 재사용했다. FRONT_AGENT/Decision006·공통 및 G26/R06 명세를 적용했다. [R06](R06_RESULT.md)에 관찰과 목 가정을 먼저 구분했다. 확인기준일2026-11-21, 실행호스트로그21~22. App bonsai-web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`; Latest2146은 G18/G25 근거 재사용, 신규 MCP2flow15screen·실제PNG15장·ANALYSIS4/5/8절 확인. 촬영일/제품빌드/원본DPR은 미확인이다.

| Flow | Screen ID 순서 |
| --- | --- |
| Adding subtasks `b8bd1036-63f8-4e27-b2b7-a76abf4d8f10` | 01: `sc_92611ceaf06340ae99ed8df9b666d850`<br>02: `sc_046bdc5a1543433f933ca84d92579603`<br>03: `sc_92544e24c71a4c93b830a3d47c959b72`<br>04: `sc_f8457681a6804fe39e695dfe885f882a`<br>05: `sc_eeefe46c51154a1a90c08876ef418fc5`<br>06: `sc_04fedc8d0016439eb35c5d23bda93a37`<br>07: `sc_ab5a7afb054844be96854877997e8065`<br>08: `sc_cc86bdd7d2b14979983e89b4b1658a11`<br>09: `sc_589deed929294b86bd4e88e18604b436`<br>10: `sc_dfaae9980c7c49f5b05aa2d3f0f3a1bf` |
| Editing a subtask `eb7720d8-fb1d-405b-8058-3f1c21adf475` | 01: `sc_cc86bdd7d2b14979983e89b4b1658a11`<br>02: `sc_7b58c2e6afe84ff084746d9b26e8a2c7`<br>03: `sc_7d38c07db33f49d9b4f4160588f26d70`<br>04: `sc_f6fd9820dad74a1e8c7e75641dc547e4`<br>05: `sc_9487f272ece1435da2a8d001d43f9685` |

Adding subtasks01~10의 Save 입력행→Send invite→Prepare a deck→완료/JD, Editing01~05의 완료 이후 담당자 메뉴/반영을 재현했다. 제목 수정 결과·해제·취소·삭제결과·부모완료·알림은 원본 관찰이 아니다. 붉은선은 주석 후보로 보고 오류표시를 만들지 않았다. Send invite는 실제발송 명령이 아니다.

## 구현·저장·목 정책

- `/app/tasks?task=:id` 및 프로젝트 `?tab=Tasks&task=:id`의 같은 TaskPanel에 TaskSubtasks/SubtaskCreate/SubtaskRow와 useTaskMutation을 연결했다. 목록/패널/전체·프로젝트 재진입은 parentTaskId/독립subtaskID를 보존한다. 새 글로벌카드나 별도 프로젝트를 만들지 않는다.
- 신규 Save/비조합Enter 때1~200자 검증·ID 생성, 동명허용·생성순서유지·새입력한행. 실패입력 유지/재시도, UUID제출중복방지. Cancel/Escape는 새초안/진행요청만 폐기하고 부모패널/기존행을 유지한다. 빈 부모초안은 하위 생성 전에 제목/프로젝트 저장 안내.
- 기존 제목은 blur/Enter 저장, Escape 미저장제목취소. 완료/해제·담당자는 독립patch. 완료한 하위에도 배정 가능, 모두완료해도 부모상태/기한/시간/담당자와 개요작업수는 유지한다. 단일담당은 같은workspace·joined·프로젝트 접근 멤버만, 부모담당자 자동상속 없음. Unassigned로 해제 가능. 미수락/외부멤버 거부.
- 부모필드와 하위revision을 분리하고 저장직전 접근/최신revision을 재검사한다. 오래된초안은오류/Reload, 계정/workspace/Reset/패널이탈/취소 뒤늦은결과는폐기한다. 기존메모리정책 유지: 같은탭로그아웃 저장보존,refresh/newtab/Reset초기화.
- 휴지통은 원본표시를 유지하되 삭제결과/복구/시간영향 근거가 없어 명시적 미제공Dialog·복귀만 제공한다. G29부모삭제/보관·G28상태정의·정렬/손자/실제알림은 구현하지 않았다. 목삭제완료로 기록하지 않는다. 댓글/추가활동은G27.

## 두 차례 검토·발견 결함

1차 코드/흐름 검토와 단위검사에서 실제 데이터손실을 재현했다. 부모 editor초안이 Task 전체객체를 포함했고 validateTaskDraft의 spread가 과거subtasks까지 통과시켜 부모이름저장으로 최신하위목록을 지웠다. 부모저장필드6개를 명시적으로 추출하도록 수정했다. 부모수정/완료후배정/모든자식완료·동명ID/충돌을 단위·브라우저로 회귀검증했다. 최초단위83/84 실패와 수정후84/84를 구분한다. G25 공통저장경계 수정이다.

첫브라우저는8/9. 중첩삭제안내Escape가 부모TaskPanel까지닫는 공통Dialog 결함이었다. React cancel 전파를 중단하고 Tab초점순환도 가장안쪽Dialog에서 처리했다. G01기반·초대·프로젝트생성의중첩모달·G25작업까지 회귀범위를 넓혔다. 오류초안/Retry는 별도검증하고 하위삭제미제공이 실제삭제로 오해되지 않게 했다.

2차 재검토는 부모/하위 저장소 필드경계·revision·중복/취소·담당자역할·actualhistory·중첩Dialog포커스와 원본15상태를 확인했다. 입력행 오른쪽경계·행너비·compact담당자팝업을 보정했고320폭/긴한국어·키보드·합성IME·refresh초기화를검증했다. API/앱간import/의존성/Backend변경없음, 명시적 책임주석/기존컴포넌트재사용. 실제서버알림과삭제정책은후속메모다.

## 실제 명령·현재 검증

FE/user-web cwd, Node24.18.0/pnpm8.14.1. `eval "$(fnm env --shell zsh)" && fnm use 24.18.0`; `corepack pnpm typecheck`, `lint`, `test`, `build`. 최종타입/lint/build통과, 단위21파일84/84. 최초타입은 검사코드배열원소undefined경고를 optional접근으로수정했다. 최초단위83/84→수정84/84, 최초dev8/9→최종개발/빌드각37/37. 과거통과로 대체하지 않았다.

브라우저명령: `PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g18-g27/G26/<run>.json caffeinate -i corepack pnpm exec playwright test tests/e2e/foundation.spec.ts tests/e2e/invitations.spec.ts tests/e2e/project-creation.spec.ts tests/e2e/project-views.spec.ts tests/e2e/project-stage-tags.spec.ts tests/e2e/project-settings.spec.ts tests/e2e/tasks.spec.ts tests/e2e/subtasks.spec.ts --workers=2 --reporter=list,json --output=/tmp/onehandsales-g18-g27/G26/<run>`; 빌드는 `-c playwright.preview.config.ts`. 최초dev는tasks/subtasks9개. 개발5175/빌드4175, 기존5173보존. bundle500kB/caniuse경고 유지.
- `dev-first`: 통과 8, 실패 1; 전체 요청 22468, API/외부 0, 실패 요청 0, console/page 오류 0.
- `dev-final`: 통과 37, 실패 0; 전체 요청 112359, API/외부 0, 실패 요청 0, console/page 오류 0.
- `build-final-browser`: 통과 37, 실패 0; 전체 요청 760, API/외부 0, 실패 요청 0, console/page 오류 0.

차단없이 실제요청/실패/socket/console관찰. 캡처17개 요청1875,API/외부·실패·console0. 최초capture는비동기저장checkbox를 즉시판정하는 Playwright check사용으로실패했고 실제click→저장값대기로 바로잡았다. 실패로그보존. 장애목은normal복원. 실제OSIME/보조기술/추가브라우저/실기기환경은미구성대기이며합성IME로검증했다고쓰지않는다.

## 시각 비교·미확인

원본 `bonsai_analysis/flows/Project detail/Adding a task/{Adding subtasks,Editing a subtask}/screens`.1440×900정규화(MCP기준,원본viewport/DPR확정아님),실제Chromium1440×900DPR1/320×600. source15/captures15+좁은2/compare15쌍·diff·5review시트/MCP/로그/실패trace는 `/tmp/onehandsales-g18-g27/G26/` 임시보관.15원본과대응구현비교를직접검토했다. `_evidence`/RESULTS/evidence복원없음.

패널스크롤은 원본Subtasks제목Y382(일부352/278)를목표로 맞췄으나 현재G25활동1개·댓글인계높이로 최대142~196px에제한됐다. 실제상태/높이를조작해원본과동일하다고하지않았고 capture-report에실제scrollTop/max를기록했다. G27활동·댓글연결후이영역을다시대조한다. 현재비교는하위행기능/배치비교이며동일전체scroll달성은대기다.

잔여: G27부모할당활동/댓글폼·전체스크롤,원본의붉은선·과거빈개요와현재집계차이,가상Alex/아바타/고정UTC,키보드outline·취소/오류표시추가,폰트/아이콘/미세간격·shadow,원본미수록모바일. 제목편집저장시점/다중배정/해제/부모연동/삭제복구/알림은목선택또는서버메모,실제정책확정아님. R06전체완료아님.

## 5173 확인 순서

1. `/app/tasks`→Continue as Alex→Initial Chat→Add Subtask→Send invite/Save→Prepare a deck/Save.
2. Send invite완료→해당행담당자→Alex→두번째도완료→부모InProgress유지. 첫제목수정Enter/취소Escape,부모이름수정후두행유지.
3. 닫기→Projects→같은프로젝트Tasks→같은ID열기→뒤로/앞으로. 휴지통→미제공안내→Escape→부모패널·하위행유지.
4. Taskpreviewcontrols write-error→하위실패/입력보존/재시도,slow→Cancel/Escape→늦은행없음→normal.320폭/키보드담당자선택/긴한국어 확인. refresh는인증과데이터초기화.

개별커밋후G27로이어간다. push/배포없음. [연속결과](G18_G27_RESULT.md).

### G27 최종 연결·회귀

[G27 결과](G27_RESULT.md)의 전체 회귀와 단일 연결 시나리오에서 같은 고객/필드/이미지/프로젝트/초대/작업/하위/댓글 ID를 확인했다. G26 활동 높이·스크롤은 G27에서15원본 상태를 재캡처/비교했다. 최초 실패와 당시 수치는 위에 보존한다. 현재 전체 검사143개씩 통과가 미수록 원본/서버 정책·시각 동일성·실제 OS 환경 완료를 뜻하지 않는다.

## 2026-11-22 G28 연결 회귀

[G28 결과](G28_RESULT.md)에서 상태 UI를 native select에서 원본 메뉴/정의 설정으로 보완했다. 동일 작업/하위/댓글 ID와 과거 활동 표시명 snapshot, 완료 의미·시간 불변을 검증한다. 공통 mutation 재시도 중 오류/버튼 유지로 더블클릭의 backdrop 닫힘을 수정했다. 이번 실제 전체 검사/재실행 결과는 G28에 기록하며 위 과거 실행 결과를 덮지 않는다. 기존 자료·시각·환경 대기는 유지한다.

## 2026-11-22 G29 연결 회귀

[G29 결과](G29_RESULT.md)에서 같은 Task ID의 완료→보관/삭제, 전체·프로젝트·개요·Dashboard 제외와 기록 시간 보존을 대조했다. 하위/댓글/늦은 변경·협업자 접근과 기존 상태 정의를 함께 검증한다. 이번 명령/실패·재실행은 G29 결과에 기록하며 위 과거 검사 수치·미수록/시각/환경 대기를 덮지 않는다.


<a id="g26-r4-recheck"></a>
## G26 R4 재검토 — 2026-11-27 KST

기준 커밋 `5cd3178`, 깨끗한 Git에서 시작했다. FRONT_AGENT/Decision006·컴포넌트/상태/접근성/테스트/주석·엔지니어링 검토, G26 완료 기준·R06 소비, 현재 SubtaskCreate/Row/TaskSubtasks/AssigneePicker·TaskStore·G25 패널, 분석/원본을 전후 대조했다.

### 직접 확인한 원본

Gummble MCP 새 조회와 PNG 직접 확인: Adding subtasks `b8bd1036-63f8-4e27-b2b7-a76abf4d8f10` **01~10**, Editing a subtask `eb7720d8-fb1d-405b-8058-3f1c21adf475` **01~05**. 15단계 ID/순서 일치. 빈 목록→Save 입력행→Send invite→두 번째 Prepare a deck→목록, 강조 행·담당자/빨간 휴지통, 완료의 초록 체크/회색 제목, 완료 후 PROJECT TEAM→JD 아바타를 대조했다. 하위 행42px·입력52px·담당 메뉴200px의 기존 CSS와 원본 구성을 비교했지만 정확한 CSSviewport/DPR은 미확인이다. Files 붉은 선은 원인 미확인으로 제품 오류 표시를 만들지 않았다.

### 발견·수정

- 하위 제목을 바꾼 직후 체크박스로 이동하면 blur 저장이 먼저 시작되어 완료 의도가 누락됐다. 행 내부 이동은 제목을 보류하고 완료/배정과 함께 저장하며 행을 떠나거나 Enter일 때 제목을 확정한다. 실제 수락된 요청만 재시도 대상으로 보존한다.
- 하위 입력의 composition 이벤트가 부모 편집기까지 전달되어 취소 이후에도 부모 저장을 막았다. 생성/행 제목/담당 검색의 조합 수명을 분리하고 Enter/Escape를 보호했다.
- 빈 하위 제목 오류의 aria-invalid/설명 연결·초점을 보완했다.
- 저장 후 렌더 전에 실행된 초점 복귀가 사라진 입력에 남았다. 입력행 종료 렌더 뒤 Add Subtask로 복귀하도록 수정했다.
- 담당자 이니셜을 이름별 첫 글자로 통일해 Joe Doe는 JD, Alex (preview)는 A가 된다. 부모/하위 picker와 보드가 같은 계산을 사용한다.
- 원본 강조 행에서 보이는 초록 체크 외곽선을 보완했다. hover/focus 구분 자체는 원본에서 확정되지 않아 기존 웹 대응 정책을 유지한다.

### 현재 검증·네 기준 재대조

새 App DOM **최초3/3 실패**로 제목/완료 경합·조합 누출·오류 연결 문제를 재현했다. 첫 보완 후 성공 초점 검사가 실패해 수정·재검토했다. 최종 하위 DOM3 + G25 DOM6 + task-store17 = **26/26, 30.30s** 통과했다. 완료 하위 배정·다른 하위 미완료 유지, 같은 하위/부모 ID 재진입, 제목취소·실패재시도·중복생성 방지·부모 독립성·시간 $20.04 보존을 확인했다. store 검사는 범위/권한·취소/로그아웃·stale revision과 전체 자식 완료 시 부모 불변도 포함한다.

app/node TypeScript noEmit incremental false·전체 lint·Vite 메모리1976modules/3outputs 통과. G25 부모/보드 picker 공유 영향은 G25 DOM을 재실행했다. 공통 Dialog·고객/프로젝트·저장소는 변경하지 않았다. R4 관찰5항목 구성/동작 대조, 남은 분석2항목 대기. 기존 문서·코드·테스트만 수정하고 증거/임시/보고 파일은 생성하지 않았다.

### 잔여와 영향

원본의 제목 편집 저장/취소, 완료 해제·다중 담당/해제·부모 자동 완료·하위 삭제/복구·알림·권한·순서/중첩 정책은 미수록이다. 휴지통은 기존 미제공 안내로 복귀하며 삭제 구현 완료가 아니다. Send invite는 문자열이고 실제 초대가 아니다. 정확한 폰트/아이콘/스크롤·hover/focus·색/간격은 동일성 미확인이다.

연결 browser session이 없어 실제 E2E/픽셀 비교·OS IME·네이티브 초점/스크롤·확대/좁은 화면·network 검사를 수행하지 않았다. 합성 DOM 결과는 이를 증명하지 않는다. 따라서 **부분 완료**이며 G19~G25의 기존 원본/브라우저 잔여를 해소한 것으로 표시하지 않는다. 실제 API/Backend/DB·push·배포 및 G30·G31 착수 없음.


### G25–G29 최종 연결 재검토 보완

새 하위 입력 및 기존 하위 제목의 조합 중 초점 이탈 후 재편집 저장이 막히는 결함을 추가 재현했다. 각 입력 blur에서 조합 상태를 정리했다. [전체 검증·잔여](G29_RESULT.md#g25-g29-final-recheck). 최종 전체 56 files 330/330 unit+DOM; 317.73s 통과이며 실제 브라우저·엄격 시각 동일성은 여전히 미완이다.

### G25–G29 추가 검토

담당자 검색에서 첫 ArrowUp이 마지막 선택지를 건너뛰는 결함을 수정했다. 일반 작업·하위 작업의 방향키/Home/Escape 초점 복귀와 연결 회귀 9파일 43/43을 현재 코드에서 검증했다. 시간 기록의 이니셜 누락도 공통 표시 함수로 통일했다. [추가 검토·직접 확인 원본·검증·잔여](G29_RESULT.md#g25-g29-followup-review). 원본 키보드 동작은 미확인이며 실제 브라우저·엄격 시각 동일성 대기는 유지한다.
