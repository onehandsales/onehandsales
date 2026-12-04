# G29 — 보관·삭제 실행 결과

<a id="g25-g29-extra-review-20261204"></a>
## 사용자 요청 추가 검토 — 2026-12-04

기준 HEAD `5decc839a4656450d09c885feff688423b3bf31d`, 착수 Git clean. 사용자의 “검토 1번만 더” 요청에 따라 같은 B09 [G25~G29]만 재검토했다. 이전 개별/묶음 커밋과 실패 이력은 보존한다. 아래 두 구현 결함을 수정했으며 G27~G29는 코드 변경 없이 연결을 재확인했다. 추가 로컬 커밋·보고 후 정지하고 G30~G31은 다음 요청 전 시작하지 않는다.

### 발견·수정·영향

- **G25 조회 재시도 수명:** 목록/패널의 이전 Retry가 실제 라우터 이동 직후, 복구 후, 빠른 연속 클릭에서도 refetch를 호출했다. `use-task-read-retry.ts`에서 실제 방문/범위·패널 열림, 저장소 version, Query 캐시의 오류 객체·status·fetchStatus를 검사한다. 같은 실패가 남아 있고 진행 중이 아닌 원본만 재조회한다. 패널의 정상 프로젝트 원본까지 무조건 재조회하던 부분도 제외했다. useTasks/useProjects는 기존 queryKey를 반환할 뿐 query 조건·권한·캐시 수명·원본 데이터는 변경하지 않는다.
- **G26 하위 입력 잠금:** 기존 `action.pending`은 React 렌더 값이어서 제출 직후 이전 change가 제목 초안을 바꿀 수 있었다. 후속 성공이 그 입력을 제출값으로 덮는 경합을 재현했다. `useTaskMutation.isPending`은 현재 AbortController 참조를 동기 검사한다. SubtaskRow/SubtaskCreate의 입력은 요청 시작 즉시 잠기며 취소/실패/완료 뒤 정상 편집·재실행을 유지한다. 새 하위 생성 방식·제목/완료/담당 patch·부모 독립성·ID·활동 정책을 바꾸지 않는다.
- 공통 변경은 작업 소비의 조회 key 공개와 요청 잠금 조회뿐이다. 프로젝트·회사·고객·팀·시간·문서·인증·Dialog 저장/권한 정책과 기존 G71 검색/최근/복귀 코드는 변경하지 않았다. 별도 업무 Goal 잔여 보완을 시작한 것이 아니다.

### 실제 실행·실패·재실행

검증 설정은 기존 [G25 메모리/stdout 실행 방식](G25_RESULT.md#g25-parity-20261204)을 재확인했다. package build/test script 대신 Node stdin에서 startVitest를 호출했다. `NODE_DISABLE_COMPILE_CACHE=1`, `JITI_CACHE=false`, `JITI_FS_CACHE=false`; `config:false, run:true, cache:false, pool:'threads', maxWorkers:1, testTimeout:12000, execArgv:[], environment:'jsdom'`, 기존 vitest.setup.ts, coverage/fsModuleCache/deps optimizer 꺼짐, Vite configFile:false·React plugin·src alias·optimizeDeps noDiscovery:true/include:[]·server.watch:null. 보고서·임시 스크립트·cache/build 파일을 출력하지 않는다.

| 이번 실행 | 실제 결과 |
| --- | --- |
| 최초 task-read-retry4 + subtask-lifetime6 | **5통과/5실패, 33.02s**. 보드 Retry 2사례와 하위 잠금 1사례는 실제 결함. 패널 2사례는 독립 QueryScope가 같은 일회 read-error를 나누어 소비해 예상 버튼이 나타나지 않은 테스트 표본 오류 |
| 보완 및 표본 정정 후 같은 2파일 | **10/10, 32.17s**. 패널은 기존 denied 오류로 Retry 수명·중복을 확인하고 normal 전환으로 복구한다. denied를 일회 read-error 통과로 기록하지 않는다 |
| 추가 3사례만 선택: `locks new subtask\|scope cleanup\|panel close` | **3통과/10선택 제외, 17.35s**. 생성 입력의 동기 잠금·취소 후 재실행, 범위 변경/패널 닫기 직후 Retry 차단. 선택 제외는 통과 건수에 포함하지 않는다 |
| task-comment-lifetime4, task-status-lifetime6, task-lifecycle-lifetime7, task-connected-journey3, task-store17 | **5파일37/37, 87.92s**. 댓글·상태·완료·보관/삭제·복사 메모리 대체·프로젝트 왕복·저장 명령 권한/ID 회귀 |
| 타입 | `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false` 통과 |
| lint | `node node_modules/eslint/bin/eslint.js --no-cache` + 변경 TS/TSX 10파일 통과 |
| 차이/기록 | `git diff --check`, 추가 Markdown 링크/앵커·Git 변경 범위 검사 |

이번 최종 통과는 **고유 50검사(10+추가3+별도37)**다. 이전 묶음의 44/14건이나 초기 실패 실행을 합산하지 않는다. Browserslist 오래된 caniuse-lite 안내는 경고이며 패키지 갱신은 하지 않았다. 경로를 잘못 지정한 read-only Get-Content/rg 및 PowerShell brace 경로 조회 실패는 현재 경로/명시적 경로로 정정했고 파일 변경·삭제는 없었다.

### 규칙 및 재검토 근거

| ENGINEERING_REVIEW_CHECKLIST | 코드·검증 근거 |
| --- | --- |
| 1 범위/출처 | 같은 G25~G29 추가 검토, 아래 기존 PNG 1단계 재열람. 새로운 원본 정책/기능 없음 |
| 2 책임/import | useTasks/useProjects가 실제 query key 소유, task 전용 useTaskReadRetry가 재시도 자격 검사, TaskBoard/TaskHost가 조립. useTaskMutation이 현재 요청 소유, 하위 입력은 isPending만 소비. 새 의존성 없음 |
| 3 데이터/mock | store 변경 없음. task-store17과 connected-journey3으로 동일 ID/권한/필드·부모/하위·댓글·상태·보관/삭제 경계 재확인. 서버 fallback·계정/시간/문서 생성 없음 |
| 4 상태/비동기 | useTaskReadRetry.retry: entry.isCurrent + panelLifetime + store version + live cache 상태. 재시도 직후 fetchStatus가 바뀌어 중복 호출 차단, 복구 후 error identity 불일치. subtask change: 요청 참조 잠금으로 pending 렌더 전 공백 차단 |
| 5 UX/접근성 | 기존 오류/진행/입력 label·Dialog와 초점 정책 유지. 현재 댓글/정의/삭제의 취소·재진입·외부 초점 검사 포함. 실제 Tab/OS IME/native modal/스크롤/폭·확대는 미실행 |
| 6 품질/보안 | 신규 hook/retry/isPending/테스트에 한 줄 한글 책임 주석을 실제 역할과 대조. 타입/lint 통과. 새 타이머/listener/observer 없음, 기존 entry 구독과 AbortController 정리 유지. UI와 저장 명령 권한 구분 |
| 7 검증/인계 | 재현 실패→수정→필요 연결 재검증, 위 현재 실행과 아래 후속 웹 표본 기록. Admin/BE/API/실제 메일·서버 권한·새 의존성은 N/A(이번 변경 대상 없음). build/브라우저는 산출물 및 사용자 실행 제한으로 미실행 |

코드·명세·기존 원본 기록·연결을 다시 검토했다. 실패한 조회만 재시도하고 정상 조회는 유지하는지, 동기 잠금이 취소 후 남지 않는지, 기존 댓글·상태·보관/삭제 요청 수명이 바뀌지 않는지 확인했다. 이 추가 검토 범위에서 해결할 추가 결함은 발견하지 않았다. 전체 브라우저/원본 정책의 무결함을 선언하지 않는다.

### 원본 재열람·미확인·후속 확인

이번에는 기존 로컬 PNG **Project detail/Adding a task/Editing a subtask 02**, Flow `eb7720d8-fb1d-405b-8058-3f1c21adf475`, Screen `sc_7b58c2e6afe84ff084746d9b26e8a2c7`를 직접 다시 보았다. 하위 제목/체크/담당자·삭제 아이콘·패널 구성을 대조했다. 이 화면으로 저장 시점·pending 잠금·삭제 동작을 원본 사실로 확정하지 않는다. 원본의 붉은 표시도 제품 상태로 채택하지 않는다. 이전 42단계/39고유 화면 열람은 아래 이전 실행 이력이며 이번 전체 재열람으로 재사용하지 않는다. 새 보관본/공식 자료/Gummble 조회 없음.

조회 오류·재시도·scope·입력 잠금·취소·권한은 기존 목 계약이다. 원본의 미수록 저장/알림/공유/삭제 cascade 정책과 폰트·간격·아이콘 등 시각 잔여는 유지한다. 실제 브라우저 미실행 때문에 native focus·OS IME·스크롤·320/375px·200% 확대와 네트워크 관찰은 확인하지 않았다. 후속 브라우저 단계 담당이 아래 표본과 기존 묶음 표본을 실행하고, 이후 사용자가 전체 흐름을 직접 검수한다.

| URL·역할·표본 | 조작·기대 결과 |
| --- | --- |
| `/app/tasks`, preview-a owner | Task scenario read-error → Retry 연속 클릭 → 정상 보드. 실제 오류에서만 재시도하며 복구 후 오류 제어 제거 |
| `/app/tasks?task=studio-a%3Atask-initial-chat-1`, 같은 owner | denied 안내 → 닫기/다른 방문/normal 복구. 이전 오류 제어와 조회 완료가 새 방문을 변경하지 않음. 정상 오류/제한 안내의 시각·초점은 브라우저에서 추가 확인 |
| 같은 작업 패널, normal/slow/write-error | 하위 새 제목 Save 또는 기존 제목 Enter → 진행 중 입력 잠금 → 취소/실패 뒤 수정/재실행. 제출 제목·같은 하위 ID 유지, 부모 완료·담당과 독립 |
| 같은 작업 및 `/app/projects/studio-a%3Ateam-project-2?tab=Tasks` | 댓글→상태→보관/삭제 취소·확정→목록/프로젝트 복귀. 같은 ID/저장값·외부 초점 보존; member/제한 프로젝트는 기존 실제 명령 경계 유지 |

입력·오류·요청은 현재 패널/방문 메모리, query는 actor/workspace/revision/version별 기존 캐시와 gcTime:0, 복귀는 기존 query/hash/state 수명을 유지한다. 닫기·이탈·scope/Reset은 이전 요청과 UI 수명을 폐기하며 성공 저장 데이터는 기존 workspace 메모리에 남는다. 로그아웃과 Reset은 구분한다. 추가 저장소/localStorage/API/메일/파일 업로드/OS clipboard 실행은 없다. 정적 코드 및 jsdom 결과를 실제 브라우저 네트워크0건으로 표현하지 않는다. 코드/자동 검증 반영, 브라우저/원본 시각 동일성/사용자 직접 검수는 각각 별도 상태다.

<a id="g25-g29-final-20261204"></a>
## B09 [G25~G29] 개별 커밋 후 묶음 검토 — 2026-12-04

최초 기준 `79b5bb96438c0e6e0d8181bb9e1e519ff18b1dbb`. 개별 로컬 커밋: G25 `b3ed4ab5`, G26 `41d1f82b`, G27 `87037a29`, G28 `cf52a23d`, G29 `0b454767`. 묶음 검토 기준 `0b454767d41d4548550b6f2448bc7a5d4c16d0fb`. 해당 Goal의 결과/실패/미확인을 각각 유지한다. 코드·자동 검증 반영과 실제 브라우저·시각·사용자 검수 대기를 구분하며 **결과 보고 후 정지**한다. 다음 후보 B09 [G30~G31]은 다음 요청 전 시작하지 않는다.

### 최종 발견·수정과 연결

- G25 추가 결함: 같은 부모 필드에서 실패 후 새 입력을 시작해도 이전 Retry/Reload/Discard 이벤트가 최신 초안을 저장·교체·닫을 수 있었다. `use-task-editor`의 `failure`/`hasCurrentFailure`/`retry`와 TaskPanel 연결을 보완해 새 편집·새 요청·성공·범위 변경으로 이전 실패 의도를 폐기한다. 이미 성공한 필드와 현재 초안, 부모/하위 revision은 유지한다.
- G25 추가 초점 결함: 검증 오류 표시 전 Close 등 다른 제어로 옮긴 초점을 오류 effect가 다시 가져왔다. 제출 당시 초점과 오류의 초점 의도를 연결하고 실제 현재 초점이 다르면 보존한다. 새 생성 Dialog 제목에서 첫 오류 필드로 가는 기존 접근성 동작도 재검증했다.
- G29/G71 직접 회귀: 보관·삭제된 Task ID는 실제 search adapter의 검색/최근 조회에서 제외하고 동명 다른 ID와 과거 timeEntries를 보존한다. 검색 정책·최근20개·200ms·SearchReturn 코드는 변경하지 않았다.
- 고객→프로젝트→작업 생성→하위/담당자→댓글→완료→보관/삭제→고객 복귀, 템플릿 복사본의 독립 ID/원본 보존, 동일 작업 타이머와 전역 시간 기록, 실제 검색 상세 성공/최근/출발 복귀를 현재 앱과 store로 회귀했다. 연결 테스트에서 사용한 File/이미지/clipboard 대체는 메모리뿐이며 외부 업로드·OS 쓰기 없음. G30/G31·G32·G71·G72의 개별 보완을 시작한 것이 아니다.

### 실제 검증과 반복 검토

개별 Goal 결과의 실행 이력은 [G25](G25_RESULT.md#g25-parity-20261204)·[G26](G26_RESULT.md#g26-parity-20261204)·[G27](G27_RESULT.md#g27-parity-20261204)·[G28](G28_RESULT.md#g28-parity-20261204)·[G29](#g29-parity-20261204)에 있다. 과거 330/43건·브라우저 결과는 재사용하지 않았다.

- 추가 부모 실패 검사: task-lifetime7 중 **6통과/1실패, 19.84s**. 이전 Discard가 패널을 닫는 실제 재현 후 실패 의도를 분리했다.
- 보완 후 **8파일44/44, 138.95s**: task-lifetime7, task-entry6, task-connected-journey3, task-template-connected-journey1, time-entry4, search-sources4, global-search4, search-lifetime15.
- 후속 초점 표본 단독: **1실패/선택 제외7, 10.98s**. 이전 오류 초점이 Close에서 제목으로 이동하는 것을 재현했다. 선택 제외를 통과 건수로 계산하지 않는다.
- 초점 보완 후 task-lifetime8 + task-entry6 **14/14, 48.03s**. 마지막 변경의 영향 범위만 재실행했다. 44/14는 각각 실행 단위이며 겹치는 검사를 합산해 고유58건이라고 쓰지 않는다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`·변경4파일 `node node_modules/eslint/bin/eslint.js --no-cache ...` 통과. `git diff --check`·추가 문서 링크/앵커 검사. 실행 설정은 G25의 Node stdin startVitest(cache/config/optimizer/coverage/fsModuleCache 꺼짐, threads1, stdout)를 동일하게 적용했다. build/실제 브라우저/검증 보고서 파일 없음.

추가 보완 후 ENGINEERING_REVIEW_CHECKLIST와 원본/명세/최종 코드·연결을 다시 대조했다. 이 검토 범위에서 해결할 추가 결함은 발견하지 않았다. 이는 모든 브라우저/권한/원본 정책에 대한 무결함 선언이 아니다.

| 규칙 | 최종 코드 위치·근거 |
| --- | --- |
| 범위·출처 | G25~G29 각 RESULT의 직접 PNG/명세/목 계약·아래39고유 화면·제외 범위 |
| 책임·import | AppShell의 TaskEntryContext 조립, TaskHost URL/닫기, task hooks 입력/요청, create-task-store 원본/권한. 공통 Dialog·인증·회사/팀 저장소 변경 없음 |
| 동일 ID·목 데이터 | create-task-store create/edit/current/remove/saveStatuses, 하위·댓글의 독립 저장/활동 snapshot, task-store17 및 연결 journey·search-sources |
| 상태·비동기 | use-task-entry 실제 source/runtime/contextRevision/parent gate, use-task-mutation AbortSignal, editor 실패 의도·composition·필터/메뉴 열림 토큰. 정상 version publish와 외부 범위 전환 분리 |
| 접근성 | task-panel focusInvalidField, subtask/assignee·comment·status·actions/feedback의 owned focus·aria·IME·키보드, G25/G26/G27/G28/G29 DOM 근거. 실제 Tab·OS IME·drag·네이티브 modal·좁은 화면 미실행 |
| 품질·보안 | 변경 컴포넌트/hook/함수 한글 책임 주석을 실제 책임과 대조, 타입/lint, 구독/AbortController/rAF 정리. store 명령에서도 scope/owner·배정 프로젝트 검증, UI 숨김으로 권한 완료 선언하지 않음 |
| 검증·인계 | 위 실패·보완·재실행과 Goal별 기록, 아래 후속 웹 표본. Admin/실제 API/서버 권한/새 의존성/메일/금액 재계산은 N/A(변경/구현 범위 없음) |

### 직접 확인한 원본 총계

이번 기존 PNG 직접 열람은 **9흐름42단계/39고유 Screen ID**다. 새 보관본/공식 자료/Gummble 조회는 하지 않았다. Flow별 전체 ID는 각 RESULT에 있다.

| Goal | Flow·단계 | 중복 |
| --- | --- | --- |
| G25 | Tasks01~03, Adding a task01~06 | 이 범위9단계 내부 없음 |
| G26 | Adding subtasks01~10, Editing a subtask01~05 | Editing01 = Adding08 `sc_cc86bdd7d2b14979983e89b4b1658a11` |
| G27 | Adding a comment01~03 | Comment01 = Adding subtasks10 `sc_dfaae9980c7c49f5b05aa2d3f0f3a1bf` |
| G28 | Editing status settings01~06, Marking a task as complete01~02 | Status01 = Adding subtasks01 `sc_92611ceaf06340ae99ed8df9b666d850` |
| G29 | Archiving a task01~03, Deleting a task01~04 | 이 범위7단계 내부/앞 Goal과 중복 없음 |

보드/필드/체크/활동/메뉴/확인/알림은 원본 관찰이다. 필드 저장 시점·검증/부분 검색·권한·상태 공유·고정 시각·완료 해제·보관 내부 유지/삭제 범위는 기존 목 정책이다. 역사적 공식 자료 확인 기록은 현재 직접 열람과 구분했다. 서버 동작/댓글 공개·알림/하위 자동 완료/삭제 cascade/보관 복원/원본 hover·focus는 미확인으로 유지한다.

### 상태 수명과 후속 웹 표본

| 상태/데이터 | 저장·초기화 |
| --- | --- |
| 부모·하위·댓글 초안/조합 | 패널/입력 메모리. 닫기·실제 새 방문·다른 대상·actor/workspace 변경에서 폐기. 같은 패널의 task 시나리오 전환은 편집 초안 보존/이전 요청·조합·실패 의도 폐기. 새 조합이 이전 종료 예약으로 풀리지 않음 |
| 검색/필터/선택 | taskQ·taskStage·taskProject 등 확정은 URL, 검색 조합/필터 초안은 입력/열림 수명. 무관한 query/hash/state 보존. 메뉴/안내/선택 이벤트는 열림 객체로 격리 |
| 진행 요청·조회 캐시 | 실제 entry+actor/workspace/runtime revision+task contextRevision, AbortSignal. 정상 업무 version 갱신은 범위 이탈이 아님. query actor/workspace/revision/version·gcTime0, 이전 결과는 새 방문에 적용하지 않음 |
| 정상 작업·하위·댓글·정의/활동 | workspace provider 메모리, 같은 세션 문서의 로그아웃/재로그인·workspace 왕복은 보존. Reset/새 provider/새 문서·탭에서 초기화. 과거 활동 이름/시각 snapshot은 최신 입력과 분리 |
| 보관/삭제·시간 | 보관은 내부 Task 유지/활성 제외, 삭제는 대상 Task 제거, 연관된 독립 시간 원본/과거 이름/다른 프로젝트·팀·문서 유지. 실제 복원/cascade/회계 정책 아님 |
| 초점·복귀/최근 | 예약 초점은 소유 제어/현재 방문만. TaskLink의 출발 state+이력, 직접 URL 닫기의 작업 query 제거를 구분. SearchReturn은 기존 안전한 경로·scope, 최근 조회는 별도 actor/workspace 메모리이며 로그아웃/Reset/새 provider에서 폐기 |

| URL·역할·표본 | 후속 실제 웹 조작 | 기대 |
| --- | --- | --- |
| `/app/tasks`, owner Alex, 기본 studio-a | New Task→프로젝트 선택→한글 제목/설명/담당·기한→실패/Retry/닫기→검색/필터 | 하나의 새 ID, 저장된 필드 유지/미저장 폐기, query/hash/state와 초점 보존 |
| `/app/projects/studio-a%3Ateam-project-2?tab=Tasks` | 새 작업→하위2개→하위 완료/담당→부모와 목록 왕복 | 같은 ID/순서, 하위 완료가 부모 자동 완료를 만들지 않음 |
| `/app/tasks?task=studio-a%3Atask-initial-chat-1` | 댓글 실패/취소/재시도→상태 이름·색/순서→닫기/재열기 | 저장 댓글/활동 중복 없음, 이전 이벤트 거부, 외부 초점 유지 |
| `/app`, owner 및 허용 member/제한 초대 | 같은 작업 완료/해제→전체/프로젝트 확인→상태 정의·보관/삭제 권한 | 완료 ID 동일, owner-only 명령과 배정 프로젝트 경계 유지 |
| 작업 패널·동명 Initial Chat2개 | slow 보관 취소/정상 보관, 다른 ID Delete 취소/확정→제거 ID 직접 진입 | 선택 대상만 제외·unavailable, 다른 카드/업무 보존·살아 있는 목록 초점 |
| `/app/projects/studio-a%3Ateam-project-2?tab=Time+Tracking`, Search | 기록 확인→검색 Task→최근→SearchReturn→보관/삭제 후 재검색 | 기존 `$20.04` 보존, 실제 저장 시간은 해당 ID에만, 제거 Task 제외·출발 복귀 |
| 위 화면, owner/member/workspace 변경 | 메뉴/진행 요청 중 변경·Reset·뒤로/앞으로·같은 경로 새 이력 | 이전 저장/오류/예약 초점이 새 범위에 반영되지 않음 |

위 표는 아직 실제 브라우저에서 실행하지 않은 후속 절차다. Tab/OS IME·내부 스크롤·drag·모달/고정 영역 가림·320/375px·실제200% 확대는 후속 브라우저 담당이 확인한 뒤 사용자 전체 흐름 검수로 넘긴다. DOM/CSS zoom으로 대체하지 않았다. 정확한 원본 CSS/DPR/모바일·동일 렌더 비교가 없으므로 폰트·아이콘·색·치수·간격·그림자 차이는 시각 대기다. R06/BP-010의 미수록 정책은 원본 근거 확보 후 담당 Goal에서 판단한다. 기존 B01~B08·G06 Office/파일 수신 대기도 그대로다.

실제 인증·초대·메일·업로드·결제·서명·서버 저장/삭제 없음. 정상 저장 회사·고객·프로젝트·팀·시간·문서 원본/ID를 보존했고 외부 호출 없는 코드 확인을 브라우저 네트워크0건으로 표현하지 않는다. G25~G29/B09/BP-010 전체 완료 및 사용자 검수 완료 선언은 하지 않는다.

<a id="g29-parity-20261204"></a>
## B09 G29 보완·반복 검토 — 2026-12-04

착수 HEAD `cf52a23d25ac6874a5068e3df5e0a9dbba4af7bb`, clean. 승인 묶음의 마지막 개별 Goal이며, 이후 묶음 연결 검토·보고 후 정지한다. G30/G31 및 다른 묶음 승인이 아니다.

### 직접 원본·구분

기존 로컬 PNG 7단계를 직접 열람했다. 새 Gummble/공식 자료/보관본 조회·생성 없음. 최초 Flow UUID를 폴더명으로 조회한 명령은 경로 없음으로 실패했고, 실제 이름 기반 폴더를 찾아 열람했다.
- Archiving a task `cb1a0f7a-140a-42c9-a1a1-cae4c5d2fc9e` 01~03: `sc_ea042f68264945369fcad12326916b22`, `sc_687782a0c44149d1963c1ff835f730fd`, `sc_4146f54be90443f8b6b7e1a98b3f74d9`.
- Deleting a task `7ca1185e-e3a0-460c-825e-68035a603593` 01~04: `sc_8557a3e41edc402a8ebdf39022ee8d44`, `sc_633af570057e4f50bdad39ba5cd111b0`, `sc_33f6ac508d6e4c7794180abee8fcf138`, `sc_0886d3bb0d904283bae05691331a1627`.

관찰: Unfollow/Copy Link/Archive/Delete 순서, 보관 후 패널 종료·동명 카드 하나 제외·보관 알림, 삭제 확인 제목·영구 삭제 문장·붉은 Delete Task·닫기 X·대상 카드 제외·삭제 알림. 삭제01→02의 다른 Initial Chat 감소를 삭제 확정 효과로 합치지 않는다. 보관 확인/복원·실제 cascade·클립보드 방식·권한·시간/청구 영향은 화면만으로 확인되지 않는다. 원본 시간2행/01:00:07과 현재 저장소의 서로 다른 작업 ID를 합치지 않았다.

### 발견·수정과 반복 검토

- `TaskActions`의 렌더 boolean 토글은 같은 처리 구간의 두 클릭을 모두 열기로 처리했다. 동기 active ref로 마지막 토글 의도를 반영한다.
- 닫힌 메뉴의 Archive, 이전 삭제 확인/Cancel, 이전 안내 닫기가 재열린 창이나 새 저장을 실행/취소할 수 있었다. 실제 entry와 열림 객체를 함께 확인하고 저장 시도별 Cancel을 분리했다. 이전 실패의 Cancel도 다음 재시도를 취소하지 않는다.
- Copy Link의 중복 클릭·늦은 완료가 새 안내 상태를 바꾸던 경계를 복사 시도/열림 토큰으로 차단했다. 기존 명시적 복사만 유지하며 검증은 메모리 clipboard 대체다. 실제 OS 클립보드 쓰기는 하지 않았다.
- 바깥 클릭 때 호출 버튼으로 무조건 초점을 가져오던 처리를 제거했다. Escape/명시 닫기는 소유 초점만 복구한다. 삭제 후 `TaskFeedback` 예약 초점도 실제 방문을 확인하고 이탈 시 취소한다. 알림 해제는 해당 결과 객체만 대상으로 삼는다.

1차 규칙 검토: 컴포넌트는 메뉴/확인/안내 소유, useTaskMutation/Entry는 요청·실제 라우터/scope, store.remove는 대상 ID/revision/실제 owner 권한과 원본 저장을 소유한다. store와 공통 Dialog 정책은 변경하지 않았다. 정상 publish는 외부 범위 변경과 분리된다. snapshot/동기 잠금/실패 후 재시도/열림 종료 abort/clipboard 늦은 완료 거부, pointer/rAF 정리와 StrictMode 재실행을 코드와 DOM으로 대조했다. menuitem·aria-expanded/disabled·확인 제목·대상 숨김 설명·상태 알림 및 한국어 책임 주석을 확인했다. 정적 메뉴 IME/금액 계산/Admin/새 의존성/실제 API·외부 발송은 N/A(기능·변경 없음). 실제 Tab/네이티브 모달·반응형은 미실행이다.

2차 원본·명세·최종 코드 대조: 원본 확인 문구와 기존 owner-only 목 계약을 유지하고 보관/완료/삭제를 분리했다. 실패/취소는 원본 보존, 성공은 선택 ID만 처리한다. 같은 제목 다른 ID·시간/금액·상태 정의·저장된 다른 업무를 보존하는 기존 store 검사를 실행했다. 추가로 이전 실패 Cancel과 삭제 후 이력 이동의 예약 초점 경계를 검사한 후 발견한 대상 결함을 반영했다.

### 실제 검증·실패 이력

G25 결과의 Node inline `startVitest` 설정을 사용했다. config/cache/fsModuleCache/optimizer/coverage 비활성, jsdom/threads/maxWorkers1, stdout, 파일 보고서·build 없음.
- 새 lifetime 최초5: **1통과/4실패, 12.91s**. 토글·이전 확인·중복 복사 3결함 및 검색 input 선택자 오류1건(`Find a task` 대신 실제 `Search tasks`)을 구분했다.
- 보완 후 lifetime5 + 기존 lifecycle4: **8통과/1실패, 30.35s**. 기존 검사가 확인창을 연 뒤 시나리오를 바꿔 폐기된 창을 제출하려 했으므로, 시나리오 선택 후 새 확인창을 여는 순서로 수정했다.
- 이전 실패 Cancel 검사 추가 후 lifetime6 + lifecycle4 + task-store17: **27/27, 58.73s**. 이 실행 뒤 추가된 예약 초점 변경은 아래 실행으로 별도 검증했다.
- 최종 예약 초점 검사 포함 lifetime7 + lifecycle4: **11/11, 34.48s**. 이번 G29에서 고유 **28건(11 DOM+17 store)**을 확인했다. 이전 Goal 수치와 합쳐 전수 통과로 표시하지 않는다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, 변경4파일 `node node_modules/eslint/bin/eslint.js --no-cache ...`, `git diff --check` 통과. 기존 caniuse-lite 경고는 갱신하지 않았다. 파일 모드 LF→CRLF 경고는 검증 실패가 아니다.

### 수명·후속 검수

메뉴/확인/복사 결과는 열림별 메모리, 요청은 해당 열림+방문+scope 수명이다. 닫기·재열기·새 이력·시나리오·actor/workspace/Reset에서 이전 이벤트/완료는 무효다. 실패 후 같은 대상은 새 시도로 재실행 가능하다. 보관은 활성 조회에서 제외하되 내부 작업 보존, 삭제는 선택 Task 제거, 시간 저장소/과거 이름 snapshot은 보존한다. 정상 저장 데이터는 같은 provider의 로그아웃/재로그인에서 유지되고 Reset/provider 재생성/새 문서에서 초기화된다. 전역 성공 알림은 기존처럼 해제/다음 결과/범위 초기화까지 표시하며 자동 초점만 완료한 방문에 한정한다.

후속 owner: `/app/tasks`의 `studio-a:task-initial-chat-1` → 메뉴 반복/Copy Link 안내 닫기 → slow 보관 취소 → write-error 실패/재시도 → 동일 ID 패널 종료·동명 다른 카드 유지. 다른 카드 Delete 확인 취소/재열기/확정 → 목록 초점. `/app/projects/studio-a%3Ateam-project-2?tab=Time+Tracking`의 기존 `$20.04`와 기록 보존. member/제한 초대는 보관/삭제 거부와 허용 작업 조회를 확인한다. 제거 ID 직접 task query는 unavailable, 검색·최근에서 노출 제외가 기대된다.

실제 browser/Tab/OS IME/스크롤/320·375px/200% 확대/네이티브 모달·포커스는 후속 브라우저 담당 후 사용자 검수다. 폰트·팔레트·아이콘·shadow/메뉴/모달/토스트 치수는 원본 렌더 조건이 없어 동일성 미확인. 복원·cascade·서버 권한·실제 시간/청구 정책은 원본 근거 부족으로 R06/BP-010에 유지한다. 실제 서버 삭제·메일·외부 링크 실행 없음. 정적 확인은 네트워크0건 관찰이 아니다.


> 현재 재검토: **부분 완료**. [2026-11-27 R4 검토](#g29-r4-recheck). 아래 과거 테스트·브라우저 결과는 당시 이력이며 현재 검증과 구분한다.

상태: 관찰 범위 목 구현·두 차례 검토·시각 비교·현재 연결 회귀 수행. 자료·시각·환경 대기를 실제 서비스 완료와 구분한다.

## 기준·선행 결과

2026-11-22 KST. G28을 `dc631acf`로 커밋하고 깨끗한 작업 트리에서 G29 코드를 시작했다. R06의 이번4플로우15화면 보완 분석은 G28 전에 수행했고 [R06_RESULT](R06_RESULT.md)에 관찰/목 가정/미확인을 구분했다. FRONT_AGENT와 Decision006·관련 하위 규칙 및 엔지니어링 검토를 적용했다. 기존5173 PID59363, 기존 `/tmp` 자료와 G01~G28 구현을 보존했다. 원본 미수록·시각·환경 대기는 이번 완료로 올리지 않는다.

G01의 목 세션/취소/초기화/Dialog, G24의 프로젝트/기록 시간, G25의 단일 TaskStore·목록/패널·실제 이력, G26 하위 원본, G27 댓글/자동 활동, G28 정의/완료 의미를 재사용했다. 전체 대시보드·반복·파일·Gantt·의존성·템플릿은 구현하지 않는다.

## 원본과 관찰

App Bonsai Web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`, `bonsai-web`. 이번 MCP 앱 조회에서 카탈로그 Latest/2146을 재확인했다. 이는 촬영일·서비스 빌드가 아니다. 초기 MCP batch는 OAuth metadata HTTP 오류로 실패했고 이후 G28/G29 각각 재조회에 성공했다. G29 raw 응답 `/tmp/onehandsales-g28-g29/G29/mcp-sources.json`. 원본 CDN을 다시 내려받은 것으로 쓰지 않으며 기존 로컬 PNG와 반환 ID/순서/URL을 대조했다.

| Flow / 단계 | Screen ID | 직접 관찰 |
| --- | --- | --- |
| Archiving a task `cb1a0f7a-140a-42c9-a1a1-cae4c5d2fc9e` 01 | `sc_ea042f68264945369fcad12326916b22` | 같은 제목2개, 한 상세의7초+1시간 기록 |
| 같은 Flow 02 | `sc_687782a0c44149d1963c1ff835f730fd` | Unfollow/Copy Link/Archive/Delete 메뉴 |
| 같은 Flow 03 | `sc_4146f54be90443f8b6b7e1a98b3f74d9` | 패널 닫힘, 한 카드 제거, 보관 성공 안내 |
| Deleting a task `7ca1185e-e3a0-460c-825e-68035a603593` 01 | `sc_8557a3e41edc402a8ebdf39022ee8d44` | Untitled+동명 Initial Chat2개 |
| 같은 Flow 02 | `sc_633af570057e4f50bdad39ba5cd111b0` | Untitled 카드 메뉴, 다른 Initial Chat1개 |
| 같은 Flow 03 | `sc_33f6ac508d6e4c7794180abee8fcf138` | Confirm Deletion, 영구 삭제 문구·붉은 Delete Task·바깥 X |
| 같은 Flow 04 | `sc_0886d3bb0d904283bae05691331a1627` | Untitled 제거·다른 카드 유지·삭제 안내 |

연결 ANALYSIS와 실제 PNG7장을 직접 확인했고7개 상태 비교를 만들었다. 삭제 전에 다른 Initial Chat가 줄어든 것을 Untitled 삭제의 효과로 해석하지 않았다. 복원/청구/시간 cascade/실제 권한·실계정은 확인하지 않았다. 외부 실제 API를 호출해 조사하지 않았다.

## 구현·책임·상태 수명

- 카드/상세의 `TaskActions`: 대상 메뉴·키보드·외부 클릭·Escape, 즉시 보관과 별도 영구 삭제 확인, 요청 취소/오류 재시도. 기존 Dialog의 초점 trap/닫기/스크롤을 재사용한다. 메뉴의 미수록 Unfollow는 안내 후 복귀이며 알림/팔로우 성공을 만들지 않는다. Copy Link는 현재 작업의 로컬 URL만 안내·복사하며 외부 navigation은 없다.
- TaskStore.remove: 대상ID·workspace/계정/revision·프로젝트 접근·owner 권한·AbortSignal/generation을 저장 직전 검사한다. 보관은 `archived=true`로 내부 작업/상태/하위/댓글을 유지하고 활성 소비에서 제외한다. 삭제는 해당 작업 원본만 제거한다. 이 차이는 FE 목 정책이며 실제 DB의 soft/hard delete 계약이 아니다.
- Done과 archived는 독립이다. 같은 제목의 다른 ID, 상태 정의 이름/색/순서, 프로젝트·멤버·시간 원본은 변경하지 않는다. 활성 전체/프로젝트 보드·Dashboard·개요 집계에서 처리한 ID를 제외한다. Query 이전 snapshot도 현재 저장소에서 유효한 항목만 보여 삭제 직후 잠깐 되살아나는 표시를 막는다.
- TaskHost는 이미 열린 대상의 새로운 lifecycle 결과에서만 원래 이력으로 닫는다. 이후 앞으로/시간 참조 링크로 같은 ID를 열면 Task unavailable을 표시한다. 처음부터 없는 ID의 진입을 자동으로 닫지 않는다. 직접 URL은 해당 query만 정리하며 원래 탭/검색/해시 정책을 유지한다.
- TaskFeedback은 사라진 카드/패널과 독립적으로 성공 결과를 알리고, 원래 트리거가 없어졌을 때 목록/본문으로 초점을 복귀한다. 토스트만 띄우고 원본 변경을 생략하지 않는다.
- 삭제는 Confirm Deletion→Delete Task에서만 확정, X/바깥/Escape는 취소다. 보관 확인창은 관찰되지 않아 바로 목 요청하고 pending 동안 Cancel archive/Escape/닫기를 허용한다. 실패는 대상/입력을 유지하고 같은 버튼으로 재시도한다. request ref와 비활성 표시로 중복 실행을 막는다.
- 취소/패널 이탈/로그아웃/workspace 변경은 늦은 요청을 무효화한다. 성공한 보관/삭제는 같은 탭 로그아웃·재로그인에도 유지되고 reload/새 탭/Reset은 seed와 인증을 초기화한다. 실제 영구 저장이나 서버 복원 불가의 증거는 아니다.
- G29의 owner-only 보관/삭제는 명시한 목 권한이다. 협업자는 기존 배정 작업 조회/상태/하위/댓글을 계속 사용하되 Archive/Delete는 비활성이고 이유를 표시한다. UI와 저장소 양쪽에서 제한한다. 실제 Bonsai 역할별 권한은 미확인이다.
- 저장 뒤 삭제된 생성 submissionId를 다시 요청해도 새 Task ID를 만들지 않는다. 부모 제거 뒤 늦은 부모 수정/하위 추가·수정/댓글/완료 요청은 current 검사에서 거부된다. 다른 동명 작업으로 대상이 바뀌지 않는다.
- 하위/댓글/활동은 부모 내부 원본이다. 보관 시 내부 보존하지만 활성 UI 접근은 닫고, 목 삭제 시 부모와 함께 더 이상 조회되지 않는다. 외부 파일/알림/실제 연쇄 삭제/복원 정책을 확정하지 않는다.
- `TaskTimeToggle/TaskTimeRecords`는 기존 프로젝트 기록 중 같은 Task ID만 읽기 전용으로 펼친다. source의7초+1시간 두 행은 현재 canonical seed에서 서로 다른 Task ID를 참조하므로 제목만으로 합치지 않는다. 프로젝트 Time Tracking은 기존 기록 이름 snapshot/초/금액을 유지하고 사라진 작업 링크는 unavailable로 연결한다. 완료/보관/삭제가 $20.04를 자동 차감하거나 증가시키지 않는다. 진행 타이머·인보이스·복원 UI는 범위 밖이다.

## 검토와 수정 이력

1차 검토는 stable ID/완료·보관 구분/삭제 확인/후속 소비·시간 보존/초기화/권한/늦은 저장을 대조했다. 의미 있는 저장소 회귀3개를 추가했고 기존 포함 단위93개가 통과했다.

- 첫 단위 명령을 root cwd에서 pnpm --dir로 실행해 Corepack pnpm12와 앱 요구8의 불일치로 실패했다. 설정/의존성을 바꾸지 않고 FE/user-web cwd에서8.14.1로 실행해 통과했다. 첫 CSS append도 중복 상대 경로로 실패했고 올바른 cwd에서 기록했다. 이를 앱 실행 검증으로 계산하지 않는다.
- 첫 lint는0error/2hook 의존성 warning. 전역 메뉴 이벤트와 이력 닫기에 최신 ref를 연결해 메뉴 초점을 render마다 초기화하지 않으면서 warning을 제거했다.
- 첫 G29 브라우저3/4 통과, Project Settings와 Task Settings의 strict selector 중복1건. Task details 안으로 범위를 한정했다. navigation은 그대로 실제 경로다.
- 다음 관련 검사20/21 통과, 협업자시험에서 aria-disabled인 Delete에 click을 기다리며90초 초과. 강제 click을 넣지 않고 비활성/권한 안내/기존 작업 유지·Escape를 검사하도록 고쳤다. 구현의 disabled 의미도 실제 click/key의 no-op과 일치시켰다.
- 코드 검토에서 Project denied가 있을 때 placeholder 행의 동기 current 호출이 render 예외로 전파될 수 있음을 확인했다. 알려진 접근/취소 오류는 이전 행을 숨기고 기존 비동기 query 오류 UI로 전달한다. 알 수 없는 오류는 숨기지 않는다. 프로젝트 제한→복구 및 전체 작업 제거→빈 소비 화면→reload 복구를 브라우저 검증에 추가했다.
- 원본 비교로 삭제 modal400폭/상단60/248높이·20px 제목/18px본문·전폭320×40 붉은 버튼, 무아이콘160px 메뉴/40px행, 시간 기록 전체폭 행, 성공 toast400×56/하단100px로 보정했다. 수치는 정규화 PNG 기준 추정이다.

2차 재검토에서 수정 코드·한글 책임 주석·메뉴/모달·저장 원본/상태 수명·권한/실패/취소·7개 비교를 다시 대조했다. 발견한 수정 가능 결함은 반영했고 자료/시각/환경 대기를 분리했다. 최종 실제 실행은 아래에 기록한다. 검토 메모는 `/tmp/onehandsales-g28-g29/G29/review-1.md`, `/tmp/onehandsales-g28-g29/G29/review-2.md`, 최종 회귀는 각각의 log/json/trace로 구분한다.

## 명령과 검증 범위

Node24.18.0/pnpm8.14.1, cwd `FE/user-web`. `eval "$(fnm env --shell zsh)" && fnm use 24.18.0` 후 `corepack pnpm typecheck`, `lint`, `test`, `build`. 타입/lint/build 통과 및 단위21파일93/93. build의 기존500kB chunk/caniuse-lite 경고는 유지하고 임의 갱신하지 않았다.

Playwright는 `PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g28-g29/G29/{run}.json corepack pnpm exec playwright test ... --output=/tmp/onehandsales-g28-g29/G29/{run} --reporter=list,json`이며 retries0이다. 현재 개발은 `--workers=1 --timeout=60000`, 빌드는 `--config=playwright.preview.config.ts --workers=2 --timeout=60000`이다.

- `dev-first`: G29 최초4개,3통과/1실패.
- `dev-review`: G25~G29·G18~G27 연결6파일21개,20통과/1실패.
- `dev-final`: 위6파일과 project-settings/project-views/project-creation/project-stage-tags/invitations/app-shell/foundation, 변경 영향 범위 검사. 전체 공개 웹을 다시 실행한 것으로 쓰지 않는다.
- `build-all`: 파일 제한 없는 전체 빌드 브라우저 검사. 개발5175/빌드4175로 기존5173과 분리했다.

네트워크/console은 intercept하지 않고 fixture의 실제 요청·실패·오류를 합산해 아래에 기록한다. 합성 IME와 CSS 글자 확대를 실제 OS/보조기술 검증으로 표현하지 않는다. 실패 원문과 후속 재실행을 합쳐 최초 전체 통과로 쓰지 않는다.

## 캡처·차이·대기

원본: `bonsai_analysis/flows/Project detail/Adding a task/Archiving a task/screens/`3장 및 `Deleting a task/screens/`4장. 임시 root `/tmp/onehandsales-g28-g29/G29/`의 `source/archive-01~03.png`, `source/delete-01~04.png`, `captures/` 대응7장과 좁은 확인/확대, `compare/`7장·`sheet-0/3/6.png`, `capture.mjs`, `capture-report.json`, `compare.py`. `_evidence`와 삭제된 evidence 폴더를 만들거나 복원하지 않았다. `/tmp`는 영구 증거 보관소가 아니다.

MCP1440×900에 원본2880×1800을 정규화했으며 원본의 실제 DPR/viewport는 미확인이다. 구현은 Chromium148.0.7778.96/1440×900/DPR1, 좁은320×600. 폰트 준비/실제 상태를 기다리고 스크롤0에서 비교했다. 최종 캡처는 G28 실제 색 선택으로 To Do를 주황색으로 바꾼 뒤 G29를 조작했으며 이미지 후처리로 상태를 바꾸지 않았다. 삭제01은3개인 초기 보드, 삭제02~04는 실제 보관 이후2개 보드에서 촬영했다. 이는 캡처 준비 절차이며 원본의 미수록 중간 조작을 확정하는 뜻이 아니다.

잔여 차이: 키보드 복귀의 접근성 outline, 정확한 폰트·굵기/잉크 위치·팔레트·shadow/blur/icon, 가상 Alex/프로젝트명·Yesterday 기준 날짜·preview controls,7초만 연결된 현재 대상과 원본의2개 시간 행 차이, 기존 보드의 카드 세부 높이/기한색/간격, 실제 타이머 대신 Track Time 인계, 외부 도움말 위젯 없음. 삭제 대상 제목은 접근성 설명으로만 포함했으며 원본에 없는 업무 경고/복원 정책을 만들지 않았다. 완전 일치라고 보고하지 않는다.

자료 대기: 원본 보관 확인/복원/보관 목록·실제 삭제 cascade·권한·청구/진행 타이머 영향·실제 영속성. 환경 대기: OS 한글 IME·보조기술·Safari/Firefox·실기기·원본 모바일. 기존 G01~G28 및 R06의 미수록 항목은 유지한다. 서버 질문 해결을 위해 Backend/DB/HTTP adapter를 작성하지 않았다.

## 5173 최종 확인 순서

1. `/app/tasks` → Continue as Alex → Initial Chat 하나 → Task status/Settings에서 Done 이름 변경 → 상태 완료. Dashboard 같은 행의 취소선/유지 확인.
2. 같은 ID 상세 → 기록 시간 펼침 → 말줄임 Archive. 한 작업만 빠지고 다른 Initial Chat는 유지. 앞으로 가기 또는 기존 시간 링크는 Task unavailable.
3. Projects → Design Project with Doe Studio → Overview의 완료 집계/Tasks → Time Tracking 기록2개·$20.04 유지 확인.
4. 다른 카드 말줄임 Delete → Confirm Deletion → Escape/X/바깥 취소 → 다시 열어 Delete Task. 선택한 ID만 제거되고 성공 안내/초점 복귀.
5. Task preview controls: write-error에서 실패 후 같은 대상 재시도, slow에서 Cancel deletion/Cancel archive/뒤로 이동 → 늦은 제거 없음. normal 복원.
6. 좁은 화면/키보드 메뉴/긴 한국어/로컬 Copy Link를 확인. 협업자는 Archive/Delete 비활성 이유를 확인하고 기존 하위·댓글은 사용. 새로고침은 인증/목 원본 초기화.

G29 결과·staged diff를 확인한 후 별도 로컬 커밋으로 종료한다. G30/실제 API/Backend/DB/push/배포는 수행하지 않는다.

## 최종 검증 판정

- 타입/lint/build 통과 (`typecheck-verified.log`, `lint-verified.log`, `build-verified.log`), 단위93/93 (`unit-current.log`). 단위 실행 뒤 저장소 코드는 바뀌지 않았으며 UI/읽기 hook 보완은 현재 타입/lint·브라우저에서 확인했다.
- 개발 영향 범위58/58, 빌드 전체152/152 통과. 최초3/4·20/21과 이번 결과를 구분하며 자동 retry0/skipped0이다. 개발은 전체 공개 웹 재실행으로 표현하지 않는다.
- 개발 파일 목록: task-lifecycle/task-status/tasks/subtasks/task-comments/g18-g27-journey/project-settings/project-views/project-creation/project-stage-tags/invitations/app-shell/foundation의13개 spec 파일. 빌드는 파일 제한 없이 실행했다.
- 협업자의 기존 하위/댓글/상태 접근과 owner-only 보관/삭제, G28 이름 변경→완료→보관/삭제, 프로젝트 시간2기록·$20.04 유지, 실제 URL/앞뒤 이력/닫기/실패/취소/초기화가 현재 실행에 포함됐다.

| 실행 | 통과/실패 | 요청 | API·외부 | 요청 실패 | console/pageerror |
| --- | --- | --- | --- | --- | --- |
| `dev-first` | 3/1 | 9405 | 0 | 0 | 0 |
| `dev-review` | 20/1 | 50839 | 0 | 0 | 0 |
| `dev-final` | 58/0 | 171477 | 0 | 0 | 0 |
| `build-all` | 152/0 | 6720 | 0 | 0 | 0 |

5173 최종9캡처: 요청1883/API·외부0/실패0/console·pageerror0. 실제 delete modal x520/y60/400×248;320폭 및40% CSS 글자 확대의 내용/확정·닫기 제어를 직접 확인했다. 원본과의 차이를 이미지 후처리로 지우지 않았다. 원문/합산은 `{run}.json`, `{run}-summary.json`, log/trace에 남겼다. HTTP intercept·navigation mock은 사용하지 않았다. 실제 계정·서버·OS IME·보조기술·추가 브라우저/실기기를 검증한 것은 아니다.

기존5173 PID59363을 유지했고 테스트용5175/4175는 실행 종료 시 정리됐다. 목 장애 설정은 normal 또는 시험 컨텍스트 종료로 복원했다. `_evidence`/삭제된 evidence 복원, 기존 임시자료 삭제, API·Backend·DB·push·배포는 수행하지 않았다.

## 2026-11-22 — G31 템플릿 연결 회귀 추가

[G31 결과](G31_RESULT.md)에서 템플릿 복사 작업을 기존 생성/편집·하위·댓글·상태/완료·보관/삭제 흐름과 함께 검사했다. 단위100/100, 개발 영향57/58 및 빌드 전체160/161의 실패는 새 적용 모달 직접 URL의 hash 복귀 결함이었고 수정 후 연결 대상9/9씩 통과했다. 기존 업무 원본/시간/금액·상태 정의와 템플릿/반복 적용 결과의 독립성을 확인했다. 기존 결과·시각/원본/환경 대기를 덮어 완료 처리하지 않는다.


<a id="g29-r4-recheck"></a>
## G29 R4 재검토 — 2026-11-27 KST

### 착수와 원본 범위
- FRONT_AGENT·관련 하위 규칙·ENGINEERING_REVIEW_CHECKLIST·UXUI-REPLICATION, G29 명세 및 R06 G29 소비 범위, TaskActions/TaskHost/TaskFeedback/대시보드/저장소/시간 연결 코드를 확인했다. 착수 HEAD 37d1aa8f 뒤 clean이었다.
- Gummble MCP 재조회와 로컬 원본 직접 확인: Archiving a task `cb1a0f7a-140a-42c9-a1a1-cae4c5d2fc9e` 01–03, Deleting a task `7ca1185e-e3a0-460c-825e-68035a603593` 01–04. 원본 PNG 7/7, MCP ID·순서 일치.
- 관찰: Unfollow/Copy Link/Archive/Delete 순서, 보관 후 상세 종료·동명 카드 하나 제외·보관 알림, 삭제는 Confirm Deletion/영구 삭제 문장/빨간 Delete Task 버튼/닫기 X·대상 카드 제외·삭제 알림이다.
- 원본에서 삭제 01→02의 Initial Chat 감소는 삭제 확인 이전 변화이므로 해당 삭제의 결과로 합치지 않았다. 보관 확인 화면이 없다는 사실과 제품에 확인 과정이 없다는 단정은 구분했다.

### 발견·수정과 영향
- 성공 알림 archived/deleted 뒤 원문의 마침표가 빠져 있어 수정했다.
- G28 연결 대시보드에서 보관 pending 중 같은 경로의 새 이력으로 이동해도 요청이 확정되는 결함을 새 DOM 검사로 재현했다. 대시보드 행 key에 location.key를 포함해 행의 메뉴·확인창·보관/삭제/완료 요청을 해당 진입 수명에 묶었다. 기존 task ID·원본 데이터는 유지한다.
- 전체/프로젝트 작업 보드는 기존 진입 수명이 동작하여 같은 검사를 통과했다. 불필요한 공통 저장소/TaskActions 정책 변경 없이 대시보드 소비 경계만 보완했다.
- 보관은 활성 조회에서 제외하되 내부 데이터 유지, 삭제는 선택 Task 제거, 기존 시간/금액/이름 snapshot 유지라는 기존 목 정책을 재확인했다. 실서비스 복원·파일/댓글 cascade·청구·타이머·권한 정책의 확정이 아니다.

### 검증·네 기준 재검토
- 새 DOM 4개: 보드 이탈/확인창 종료, 보관 실패→중복 재시도→상세 종료, 삭제 취소 초점→실패→중복 확정, 대시보드 완료 및 보관 pending 이력 이탈 취소.
- 초기 실패: 알림 원문 두 건, 추가 대시보드 이탈 검사 한 건. 수정 후 lifecycle 4 + status 2 + project-review 3 + store 17 = 4 files 26/26, 33.60s.
- 대상 studio-a:task-initial-chat-1 제거 후 동명 -2 유지, 직접 URL unavailable, 프로젝트 Time Tracking $20.04 유지. 저장소 검사는 하위/댓글/완료/생성 재실행이 제거된 부모를 부활시키지 않음, 취소·실패·stale revision·권한·workspace 경계를 포함한다.
- G28 대시보드 완료 행 유지와 상세 동일 ID, G21–G24 생성 이력·보드/표·태그 초점·시간 진입 회귀를 재검사했다.
- app/node tsc noEmit/incremental false, ESLint 통과. 메모리 Vite 빌드 1976 modules / 3 outputs, 6.76s. 검증 산출물 파일 없음.
- 원본·명세·규칙·연결 코드를 다시 대조했다. G29 후 전체 고객→프로젝트→작업 연결 재검토는 별도 최종 기록으로 남긴다.

### 남은 확인과 영향
- 실제 브라우저 연결 세션 없음: 네이티브 메뉴·초점 잠금·Esc/바깥 클릭·확대/좁은 화면·네트워크 검증 미수행. DOM 이벤트 검사는 실제 브라우저 결과와 구분한다.
- PNG의 문구·구성은 직접 대조했지만 정확한 폰트/아이콘/색/그림자/간격·viewport/DPR 및 픽셀 동일성은 미확인이다. 모달 CSS의 400px 기준은 기존 목 값이며 원본 확정 치수가 아니다.
- 원본 동명 카드의 실제 ID, 두 시간행 소유 ID, 복원/삭제 cascade/진행 타이머/청구 합계·역할별 권한은 자료 부족이다. 목은 두 canonical task ID와 시간 기록을 합치거나 삭제하지 않는다.
- G21–G24의 미확인을 완료로 변경하지 않았다. G30/G31 구현과 실제 API/BE/DB/push/배포는 수행하지 않았다.


<a id="g25-g29-final-recheck"></a>
## G25–G29 전체 연결 최종 재검토 — 2026-11-27 KST

### 네 기준과 범위 확인
- FRONT_AGENT 및 관련 하위 규칙·ENGINEERING_REVIEW_CHECKLIST, 최신 G25–G29 명세와 R06 각 소비 범위, FE/user-web의 실제 연결 코드, bonsai_analysis의 원본/분석/단계를 마지막으로 대조했다.
- 시작 HEAD 2905260e의 기존 변경은 없었다. Goal별 변경을 5cd3178d(G25), 063c2f75(G26), b8d24d31(G27), 37d1aa8f(G28), d5aad0cc(G29)로 각각 로컬 커밋했고 다음 Goal로 순차 진행했다.
- G19–G24 및 G30/G31 PLAN-INDEX 객체는 시작 HEAD와 동일하다. 기존 미확인을 완료로 바꾸지 않았고 G30/G31 구현을 시작하지 않았다.
- 변경은 작업 feature/직접 연결 페이지·CSS·검사 소스와 기존 계획/RESULT 문서에 한정했다. AGENT/bonsai_analysis/Backend/DB/Admin/ENV 변경, 실제 업무 API, push/배포 없음. evidence·스크린샷·비교 이미지·trace·HTML·검증 JSON·임시 스크립트 등 파일 산출물 없음.

### 최종 연결과 추가 수정
- 새 고객 Cleaning Company → 새 프로젝트 Weekly cleaning → 새 작업 Cleaning visit을 생성했다. 고객/프로젝트/task ID를 공유한 전체 목록·상세·프로젝트 시간 화면을 왕복했다.
- 부모/하위 담당자, 서로 다른 하위 ID 2개, 하위 하나 완료, 댓글 ID와 본문, 부모 Done 후 두 번째 하위 미완료 유지를 확인했다. 하위 완료는 부모를 자동 완료하지 않는다.
- 보관 후 해당 ID 활성 제외, 같은 제목 새 작업은 다른 ID 생성, 별도 삭제 확인 후 해당 ID만 제외, 고객 프로젝트 목록 유지 및 기존 동명 Initial Chat 2개 보존을 검사했다.
- 새 프로젝트의 완료/보관/삭제는 기존 프로젝트의 7초+1시간과 $20.04에 영향을 주지 않았다. 저장소 검사와 G29 DOM에서 제거된 부모의 하위/댓글/완료/생성 재실행이 작업을 부활시키지 않음도 확인했다.
- 마지막 경계 검토에서 부모 제목, 새 하위 입력, 기존 하위 제목이 compositionend 없이 blur 후 재편집될 때 저장이 막히는 결함을 추가 재현했다. 각 입력의 조합 상태를 blur에서 정리했다. 해당 입력에 머무르는 조합 Enter/Escape 보호는 유지한다.
- G27의 남은 문구 차이 중 새 목 활동의 UTC 표시는 원본에서 확인한 a few seconds ago로 수정했다. 내부 datetime/title은 유지하며 고정 목 시각 이외 구간은 기존 UTC다. 실시간 경과/상대 시간 변환 규칙을 Bonsai의 확정 동작으로 만들지 않았다.

### 실제 검증
- 새 task-connected-journey 3개: 전체 연결 1개와 IME 이탈 2개. 추가 IME 2개는 수정 전 실패했고 수정 후 통과했다.
- 중간 전체 실행은 56 files 중 1 failed, 330 tests 중 2 failed/328 passed(322.15s)였다. 이 실행은 수정 전 입력 코드가 적재된 검토 중 실행이며 최종 통과 증거로 사용하지 않는다.
- 수정 후 관련 DOM 6 files 21/21(44.85s), 이후 활동 시간 표시 assertion을 추가하고 코드가 고정된 상태에서 전체 검사를 다시 실행했다.
- 최종 전체: 56 files 330/330 unit+DOM; 317.73s. G19/G20 고객 필드·이미지, G21–G24 프로젝트 생성/보드·표/단계·태그/상세·시간, 이전 인증·초대·설정·공개 화면 및 기존 소비 코드 회귀를 포함한다. 기존 템플릿 검사는 회귀 실행이며 G30/G31 작업 착수가 아니다.
- 최종 app/node tsc --noEmit --incremental false·전체 ESLint 통과. Vite write:false/emptyOutDir:false/copyPublicDir:false 메모리 빌드 1976 modules/3 outputs, 9.09s. tests의 cache/fsModuleCache/optimizer/coverage/파일 reporter는 비활성화했다.
- PLAN-INDEX JSON 파싱, 추가/변경 문서 링크와 앵커, git diff --check를 확인했다. 최종 commit 이후 clean 상태를 확인한다.

### 직접 본 원본과 남은 확인
| Goal | 직접 확인한 Flow·단계 |
| --- | --- |
| G25 | Tasks 01–03, Adding a task 01–06 (9) |
| G26 | Adding subtasks 01–10, Editing a subtask 01–05 (15) |
| G27 | Adding a comment 01–03 (3) |
| G28 | Editing status settings 01–06, Marking a task as complete 01–02 (8) |
| G29 | Archiving a task 01–03, Deleting a task 01–04 (7) |

Gummble MCP 9 Flow 재조회와 로컬 원본 PNG 42단계를 직접 확인했다. ID·순서 일치와 시각 확인은 원본 관찰 근거이며 FE 렌더 동일성 증명이 아니다. R4 관찰 20개는 구성·동작 재검토, 분석 9개는 대기를 유지한다.

| 남은 항목 | 이유 | 영향 |
| --- | --- | --- |
| 실제 브라우저 E2E/네트워크/네이티브 IME·키보드·초점/drag·calendar/좁은 화면·확대·scroll | 연결 document browser session 없음. 산출물 제한을 우회한 별도 브라우저/임시 캡처를 생성하지 않음 | jsdom 및 코드 검사로 실제 렌더·브라우저 고유 동작 통과를 주장할 수 없음 |
| 정확한 폰트·아이콘·색상 토큰·치수·간격·그림자·viewport/DPR | 원본 PNG는 있으나 실제 DOM/CSS·촬영 조건과 같은 조건의 FE 렌더 미확인 | 작은 차이도 엄격 동일성 미완. Gellix/Lucide 및 CSS 추정값은 확정 원본값이 아님 |
| 원본의 카드 수/이름/날짜/담당자와 canonical seed 차이 | 기존 연결 검증용 가상 seed와 여러 시점의 원본 캡처가 다름 | 데이터·촬영 상태를 맞춘 화면 동일성 확인이 남음. 동명 작업을 임의로 합치지 않음 |
| 필터/달력·저장/빈값, 하위 삭제/부모 완료 관계, 댓글 메뉴/공개·알림, 상태 정의 범위/추가·삭제·순서/권한 | 해당 결과·미수록 분기 부족 | 현재 저장/취소/실패/권한 경계는 명시한 목 정책이며 Bonsai 확정 동작이 아님 |
| 보관 복원, 실제 동명 작업 ID와 시간행 연결, 삭제 cascade/파일/청구/진행 타이머 | 원본에서 전후·실제 ID·연관 결과 확인 불가 | 목은 기존 시간·금액을 보존하지만 실서비스 정책·실제 청구를 검증한 것은 아님 |
| G21–G24의 원본·시각·브라우저 잔여 | 이번에 해당 미확인 근거를 새로 확보하지 않음 | 기존 미완 판정을 유지하고 테스트 회귀 통과로 승격하지 않음 |

판정: **G25–G29 재검토·보완·로컬 회귀와 별도 커밋 수행 / 엄격 원본 동일성·실제 브라우저·미수록 정책은 부분 완료**. 확인 가능한 결함은 최종 연결 보완까지 처리했으며 남은 항목을 완료로 표시하지 않는다.

<a id="g25-g29-followup-review"></a>
## G25–G29 추가 검토 — 2026-11-27 KST

### 범위·판정 기준

시작 HEAD `da6bcd2f`, 기존 변경 없이 시작했다. FRONT_AGENT·Decision006·엔지니어링 검토 및 상태/접근성/테스트/한글 주석 규칙, G25–G29 명세·R06 소비 범위, 실제 작업·대시보드·고객/프로젝트 연결 코드, 해당 원본 분석을 다시 대조했다. 저장·취소·실패 후 수정/재시도·중복 요청·이력 이탈·권한·IME·키보드·초점과 같은 ID/시간/금액 보존을 검토 대상으로 삼았다.

기존 목 동작의 수정 가능한 결함은 아래 두 건을 재현·수정했다. 원본의 미수록 정책 및 실제 브라우저·엄격 시각 동일성은 완료로 바꾸지 않는다. 이번은 기존 G25–G29의 추가 검토이며 G30/G31 재작업에 착수하지 않았다.

### 발견·수정 및 영향

1. 담당자 메뉴 검색 입력에서 처음 ArrowUp을 누르면 마지막이 아닌 그 앞 선택지로 이동했다. 검색 입력은 선택지 인덱스가 -1인데 순환 수식에 그대로 넣은 것이 원인이다. 선택지 밖에서 시작할 때 위 방향은 마지막, 아래 방향은 첫 항목으로 이동하도록 고쳤다. 일반 작업과 하위 작업이 같은 picker를 사용한다. 방향키·Home·Escape 복귀를 검사했으며 수정한 handler는 이름과 한글 책임 주석을 가진 함수로 분리했다. 방향키의 세부 동작은 기존 목 접근성 정책이고 Bonsai에서 관찰한 동작이라고 확정하지 않는다.
2. 작업의 시간 기록 아바타만 이름 앞 두 글자를 사용해 동일 인물이 담당자/댓글에서는 A, 시간 기록에서는 AL로 표시됐다. 기존 `taskInitials`를 사용하도록 바꿨다. Joe Doe는 JD, Alex (preview)는 A로 표시하며 알 수 없는 멤버의 대체 표시는 유지한다. 실제 task/time-entry/member ID·초·금액·날짜·저장소는 바꾸지 않았다.

진행 색인의 최상위 상태에는 이전 G21–G24 검토 때의 G25 미착수 문구가 남아 있었다. 현재 추가 검토 상태로 정정했고 G19–G24·G30/G31 객체와 미확인 판정은 보존했다.

### 이번에 직접 다시 본 원본

- Editing a subtask 04: `sc_f6fd9820dad74a1e8c7e75641dc547e4`. 완료된 하위 작업의 PROJECT TEAM 검색·선택 메뉴와 Joe Doe/JD 표시를 확인했다. 키보드 세부 동작은 화면만으로 확인되지 않는다.
- Archiving a task 01: `sc_ea042f68264945369fcad12326916b22`. 상세 담당자와 펼친 시간 기록 두 행이 모두 Joe Doe/JD로 표시됨을 확인했다. 원본 01:00:07과 두 행의 연결 ID는 미확인이고 현재 seed의 서로 다른 작업 ID를 합치지 않았다.

이번 직접 확인은 위 2장이다. 이전 9 Flow/42단계 MCP·PNG 검토는 [앞선 최종 검토](G29_RESULT.md#g25-g29-final-recheck)의 이력이며 이번에 42장을 전부 다시 확인한 것으로 쓰지 않는다. 이번 추가 검토에서 새 Gummble 조회는 하지 않았다.

### 실제 검증과 재검토

- 수정 전 담당자 키보드 검사 1/4 실패로 재현했다. 중간 9파일 실행의 42/43은 새 하위의 선택지가 한 개인 fixture에 검사 코드가 두 개 이상을 기대한 문제였고 실제 선택지 조건으로 바로잡았다. 시간 아바타 검사는 2파일 중 1/7 실패(`AL` 대 `A`)로 표시 차이를 재현했다.
- 수정 후 연결 검사 9파일 43/43(63.07s) 통과. handler 책임 분리 이후 최종 **9파일 43/43, 62.95s** 통과.
- 대상: task-entry 6, task-subtasks-entry 4, task-comments-entry 3, task-status-entry 2, task-lifecycle-entry 4, task-connected-journey 3, task-store 17, project-review-entry 3, project-client-flow 1.
- 새 고객→프로젝트→작업→하위/담당자→댓글→완료→보관/삭제 연결, 부모와 하위 완료의 독립성, 중복·실패·취소·범위/권한, 동명 다른 ID 보존, 프로젝트 시간 7초와 합계 $20.04, 원래 query/hash/history 복귀를 확인했다. G19/G20 필드·이미지 전수 검사를 이번에 다시 실행한 것은 아니다.
- 최종 `pnpm.cmd exec tsc -p tsconfig.app.json --noEmit --incremental false`, node config의 같은 검사, `pnpm.cmd exec eslint .` 모두 통과. Vite 메모리 빌드 **1976 modules / 3 outputs, 8.24s** 통과.
- Vitest는 FE/user-web cwd의 Node inline `startVitest`로 위 9파일을 실행했다. jsdom, React plugin, threads/maxWorkers=2이며 config/cache/fsModuleCache/coverage/optimizer를 끄고 stdout reporter만 사용했다. 빌드는 configFile:false/write:false/emptyOutDir:false/copyPublicDir:false로 실행했다. 기존 Browserslist 갱신 경고는 의존성 변경 없이 유지했다.
- 규칙·명세/R06·원본·변경 코드를 수정 후 다시 대조했다. 공통 Dialog/라우터/저장소/스타일은 변경하지 않았다. PLAN-INDEX 파싱·추가/변경 링크 및 앵커·diff 공백 검사 후 로컬 추가 커밋 대상으로 정리했다.

이전 전체 56파일 330/330은 `da6bcd2f`까지의 검증 이력이다. 이번에는 변경 영향에 맞춘 43개를 현재 코드에서 재실행했으며 전체 330개를 다시 통과했다고 보고하지 않는다.

### 남은 미확인과 영향

- 연결 browser session을 다시 조회했으나 없었다. 실제 브라우저 E2E·네트워크·네이티브 초점/IME·스크롤·확대/좁은 화면 검증을 수행하지 못했다. 합성 DOM 검사가 이를 대신하지 않는다.
- 원본 DOM/CSS·정확한 촬영 조건과 같은 조건의 FE 렌더 비교가 없어 폰트·색·치수·간격·아이콘·그림자·픽셀 동일성은 미확인이다. 이번 아바타 문구 보정만으로 동일 재현 완료라고 판단하지 않는다.
- 원본의 저장/취소·부모 완료·하위 삭제/복원·댓글 공개/알림·상태 정의 권한·보관 복원/삭제 cascade·시간/청구 정책은 기존 대기다. G21–G24 미확인도 유지한다.
- API/Backend/DB·환경·원격 push·배포 변경 없음. 검증용 파일·새 RESULT·스크린샷·trace·로그·임시 스크립트 등 산출물 없음.

판정: **이번 검토에서 발견한 코드 결함 2건 해소·관련 로컬 검증 통과 / 원본 동일성·실제 브라우저·미수록 정책은 부분 완료 유지**.
