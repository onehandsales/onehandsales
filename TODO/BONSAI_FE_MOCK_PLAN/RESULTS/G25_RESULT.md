# G25 — 전체·프로젝트 작업 보드와 생성

2026-12-04 사용자 요청 추가 검토(기준 `5decc839a4656450d09c885feff688423b3bf31d`): 이전 목록/패널 Retry가 이동 직후·복구 후·연속 실행에서 다시 조회를 호출하는 결함을 수정했다. `useTaskReadRetry`는 실제 방문/패널 열림, 원본 version, Query 캐시의 현재 오류 객체와 fetchStatus를 검사하고 실패한 원본만 재시도한다. useTasks/useProjects는 기존 query key를 그대로 노출하며 조회·권한·데이터 정책은 유지한다. [이번 실패·수정·재검증·규칙·후속 검수](G29_RESULT.md#g25-g29-extra-review-20261204). 이전 실행 결과와 브라우저/시각/사용자 대기는 보존한다.

2026-12-04 묶음 최종 추가 보완(기준 `0b454767`): 부모 실패 이후 새 편집에 이전 Retry/Reload/Discard가 적용되는 결함과 오류 초점 탈취를 수정했다. [최초 실패·44건 연결/최종14건·규칙/수명·후속 검수](G29_RESULT.md#g25-g29-final-20261204). 아래 초기 동일 Dialog 초점 허용 설명은 이 보완으로 좁혀졌으며 과거 실패/실행 이력은 보존한다.

2026-12-04 G26 연결 정정: TaskHost의 시나리오 key 재마운트가 기존 하위 입력을 지우는 회귀를 수정했다. 같은 패널 시나리오는 초안 유지/이전 요청 취소, 실제 방문·scope 변경은 초안 폐기다. [검증·G25 영향](G26_RESULT.md#g26-parity-20261204). 아래 초기 G25 설명과 과거 실행 이력은 보존한다.

<a id="g25-parity-20261204"></a>
## B09 G25 보완·반복 검토 — 2026-12-04

실제 착수 HEAD `79b5bb96438c0e6e0d8181bb9e1e519ff18b1dbb`(main/clean). 이번 승인은 G25~G29 한 묶음이며 Goal별 커밋 후 다음 Goal로 진행하고 묶음 종료 후 정지한다. G25의 기존 필드별 저장·검색·필터·원본 ID/권한을 보존했다. 과거 330건/브라우저 표시를 이번 결과로 사용하지 않았다.

### 직접 열람과 근거

기존 PNG를 메모리 표시로 직접 열람했다. 새 Gummble 조회·보관본/공식 자료 조회는 없었다.

| Flow | 단계 순서의 Screen ID |
| --- | --- |
| Tasks `59d5186e-98e3-495f-b8c0-96eb9c943631` 01~03 | `sc_a333622d5e8c45e0b19ff4c249dc0aca`, `sc_fd79ede42b9843aca369d4e929c4272c`, `sc_6ec51256385940f2bd7d36a76874d691` |
| Project detail/Adding a task `ee93ca39-d45a-4937-8ee6-7193c985b590` 01~06 | `sc_adeac0011d87480980cfd58e53e4d751`, `sc_6400e9620c7b4e29856292f30cce1c60`, `sc_e0d23728f830469c8e36b7ce26cb4102`, `sc_7a647748d2d2495db3926d2b7b13188d`, `sc_f36eea1be7f14442b9aa8e9ca89532e3`, `sc_12595f0282da469b919de850906c592c` |

9단계 내부 ID는 중복 없음. Tasks01은 다른 Flow에서도 재사용한 Dashboard 프레임이다. Tasks03은 기존 Templates 탭/빈 상태 소비만 대조했으며 G30 개발이 아니다. 3열·검색/Filters/Board/New Task, 카드의 프로젝트/Yesterday/담당자, 개요 생성 진입, 우측 패널·제목·2열 필드·설명/Files/Subtasks/Activity, In Progress·Feb06·JoeDoe 선택을 관찰했다. 서버 생성 시점·빈 제목·다중 담당자·필터/키보드 정책은 화면만으로 확정하지 않는다. 1440×900 메타데이터와 2880×1800 PNG를 실제 CSS/DPR로 환산하지 않는다.

### 발견·보완

- **D25-01 구현 결함:** 조합 종료와 연속된 Enter가 제목 저장을 실행했다. `use-task-composition`의 종료 구간·예약 번호로 같은 처리 구간을 차단하고, 새로운 조합과 blur 후 정상 재편집을 분리했다.
- **D25-02 구현 결함:** 취소한 필터의 이전 Apply가 다시 연 필터를 닫고 옛 조건을 적용했다. `TaskFilters`가 열림별 초안/닫힘을 소유해 이전 Apply/입력을 거부한다.
- **D25-03 수명 보완:** 실제 라우터 key·runtime revision·task contextRevision을 `use-task-entry`에서 구독한다. TaskHost의 즉시 닫힘 신호와 결합해 정리 전 이벤트/진행 요청을 차단한다. 같은 시나리오 재선택도 새 문맥이며 정상 저장 version 증가는 취소 조건이 아니다. 기존 store의 역할/범위/세대 검증은 유지한다.
- 검색은 기존 즉시 URL 확정 방식이다. `use-task-directory`가 자체 URL 반영과 외부 방문을 구분해 연속 입력을 합치고 query/hash/state를 유지한다. debounce/API 추가 없음.
- TaskLink의 예약 해제/정리, TaskNotice의 열림별 닫기, 필터/안내 이동 정리를 추가했다. 검토 중 오류 초점 가드를 패널 내부로만 좁혀 Dialog 제목에서 제목 입력으로 돌아오지 않는 회귀가 발생했다. 현재 Dialog 소속까지 허용하되 다른 Dialog/외부 제어의 초점은 보존하도록 수정했다.

### 이번 검증과 실패 이력

`FE/user-web`에서 Node stdin의 `startVitest('test', files, ...)` 사용. config:false/run:true/cache:false/pool:threads/maxWorkers:1/testTimeout:12000, jsdom+vitest.setup, fsModuleCache:false, client/ssr optimizer:false, coverage:false, configFile:false, react plugin, alias src, optimizeDeps.noDiscovery:true, watch:null. NODE_DISABLE_COMPILE_CACHE=1/JITI_CACHE=false/JITI_FS_CACHE=false. 보고서·캐시·build 출력 없이 stdout만 사용했다.

- 최초 task-lifetime 4건: **2실패/2통과**(18.33s). D25-01/02 재현. 이동/닫기 검사는 기존에도 통과하여 신규 결함 증거로 과장하지 않는다.
- 수정 후 task-lifetime4 + task-entry6 + task-store17: **26통과/1실패**(59.17s). 기존 오류 초점 회귀를 확인했다.
- 초점 수정 후 task-lifetime4 + task-entry6: **10/10**(34.18s).
- 연속 검색/외부 문맥·같은 시나리오 변경 직후 저장 차단 2건 추가 후 task-lifetime: **6/6**(17.43s). 현재 고유 검사 **29건**(DOM12+store17)의 마지막 해당 실행 통과이며 합산 재실행 수를 고유 건수로 세지 않는다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`: 테스트 props helper의 undefined 타입, 제거하지 않은 Dialog import 실패를 각각 수정한 뒤 통과.
- `node node_modules/eslint/bin/eslint.js --no-cache <변경 TS/TSX>`: 최초 useMemo 의존 warning을 실제 gate key 저장으로 수정, 최종 0오류/0경고.
- caniuse-lite 오래됨 경고는 의존성 변경 없이 보존. 잘못된 문서 경로/PowerShell brace 인수 읽기 실패는 파일 검색/명시 경로로 바로잡았으며 제품 실패와 구분한다.

### 1차 규칙 검토

| ENGINEERING 항목 | 코드/검증 근거 |
| --- | --- |
| 범위·출처 | 위 9단계/목 정책/미확인 분리, BP-010·R06 소비만 |
| 책임·import | AppShell은 TaskEntryContext 조립, Host는 URL/닫기, Board는 표시, directory/editor hooks는 입력/요청, store는 권한/원본. shared Dialog/인증 수정 없음 |
| mock·동일 ID | create-task-store create/edit/current/validateTaskDraft, task-entry의 생성 ID 교체·고객/프로젝트 문맥, task-store17. fixture/서버 fallback 추가 없음 |
| 상태·비동기 | entry subscriptions+AbortSignal, 정상 version/contextRevision 분리, snapshot·중복 latch·cleanup, 취소 후 fail-once 소비와 store 원본 보존 |
| UX·접근성 | TaskPanel 오류 aria/동일 Dialog 초점, composition, TaskFilters 초안/닫힘, TaskLink 수정키 링크. 실제 Tab/OS IME/반응형은 미실행 |
| 품질·보안 | 신규/변경 hook·컴포넌트·핵심 함수 책임 주석과 타입/lint, timer/rAF·구독 정리. 실제 저장 명령 권한은 store에서 유지 |
| 검증·인계 | 위 현재 실행/실패 기록, 아래 후속 표본. Admin·실 API/메일·새 의존성·새 파일 업로드·서버 권한은 변경 대상이 없어 N/A. build는 산출물 제한으로 미실행 |

### 2차 원본·명세·연결 검토와 수명

G25/R06/기존 R4 기록·원본과 최종 TaskBoard/Host/Panel/editor/store를 다시 대조했다. 생성 후 같은 ID, 프로젝트 고정/선택, title/description 원문 초안과 정규화 저장, 정상 저장 필드/폐기 초안, 검색/필터/이력/범위를 유지한다. 검토 중 발견한 초점 회귀까지 수정·재검증했다. G26~G29 개별 검토는 이 기록으로 대신하지 않는다.

- 폼/IME/오류/진행 요청: 패널 방문 수명. 같은 경로 새 key·다른 task·닫기·scope/scenario/Reset에서 폐기/취소. 성공 원본은 지우지 않는다.
- 검색: 확정 taskQ는 URL, 조합 초안은 현재 입력 cursor. 필터 초안/안내는 열림 수명. 명시 Apply만 확정.
- 작업/회사/팀/시간: 기존 provider 메모리. 정상 작업은 이탈/로그아웃·workspace 전환 뒤 재진입에도 유지, Reset/새 provider/새 문서는 초기화. URL ID만 새 문서에 남아도 메모리 생성 객체가 재생성되지는 않는다.
- Query는 actor/workspace/revision/version, signal 취소·gcTime0. 화면 캐시는 서버 영속성이 아니다. TaskLink는 현재 pathname/query/hash/state를 보존하고 기존 다른 생성 query만 제거한다. 직접 닫기는 작업 query3개만 제거, 기존 진입은 이력 복귀.
- 동작/기능 누락을 중복 등록하지 않았다. 실제 생성 API·초대/메일/파일·시간/청구 생성 없음. 정적 확인이며 브라우저 네트워크0건 관찰이 아니다.

### 남은 차이와 후속 웹 검증

- **시각/근거 부족:** 폰트·아이콘·패널/카드 치수·그림자·native 달력·과거 사용자/날짜/1카드 대비 연결 seed3건 차이. 기존 Gellix/Lucide·seed/목 계약 유지, 동일 재현 완료 아님. 정확한 원본 자산/정책 또는 별도 제품 결정이 필요하다.
- **실행 검증 부족:** 요청에 따라 실제 브라우저·320/375px·200%·OS IME·실제 Tab·스크롤·모달 가림/초점/네트워크는 실행하지 않았다. jsdom showModal 대체를 네이티브 검증으로 세지 않는다. 사용자 직접 검수도 대기다.
- 후속 표본: owner preview-a로 `/app/tasks?source=review#board` → New Task → 프로젝트 `studio-a:team-project-2`·제목 확정 → URL의 실제 task ID 확인 → 닫기/뒤로/앞으로. `/app/projects/studio-a%3Ateam-project-2?tab=Tasks`와 Overview/전역 New에서 같은 생성·필드 저장을 확인한다.
- normal/write-error/slow에서 조합 Enter·취소/재시도·같은 경로 새 이력·workspace 변경을 실행한다. 기대: 중복 생성 없음, 성공 원본 유지, 이전 요청/입력 무효. 필터 취소/재열기와 외부 초점도 확인한다.
- member/제한 초대는 기존 허용 프로젝트와 직접 URL 거부를 비교한다. 실제 권한 서버 검증은 별도 범위다. 이후 묶음 검토에서 템플릿/시간/검색/대시보드 연결을 필요한 만큼 회귀한다.


> 현재 재검토: **부분 완료**. [2026-11-27 R4 검토](#g25-r4-recheck). 아래 과거 테스트·브라우저 결과는 당시 이력이며 현재 검증과 구분한다.

최신 연결 검증: [G27](G27_RESULT.md)에서 단위87·전체 개발/빌드143개씩과 G18~G27 단일 사용자 흐름을 확인했다. 프로젝트/작업/하위/댓글 연결 대기는 이 범위에서 해소했다. 아래는 해당 Goal 당시 실행 기록이며 원본·시각·환경 대기는 유지한다.

상태: 관찰 범위 목 구현·두 차례 검토·현재 검증; 자료·시각·환경 대기. 실제 서비스/연동 완료가 아니다.

## 범위·근거

G24 `63e4468b` 이후 시작, 기존5173과 사용자 변경 보존. FRONT_AGENT/Decision006·공통 명세/엔지니어링 검토를 적용했다. G24 시간 기록의 두 task ID, G17 joined/team/project 관계와 G18 제한 접근을 재사용했다. [R06](R06_RESULT.md)에 먼저 소비 분석을 기록했다.

확인 기준일2026-11-21(호스트 로그21~22), App bonsai-web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`. 신규 MCP2flow9screen/ANALYSIS4·5·8절/실제PNG9장 직접 확인. Latest/2146은 G18 조회 재사용, 촬영일/서비스빌드/실제viewport·DPR은 미확인.

| Flow | Screen ID 순서 |
| --- | --- |
| Tasks `59d5186e-98e3-495f-b8c0-96eb9c943631` | 01: `sc_a333622d5e8c45e0b19ff4c249dc0aca`<br>02: `sc_fd79ede42b9843aca369d4e929c4272c`<br>03: `sc_6ec51256385940f2bd7d36a76874d691` |
| Adding a task `ee93ca39-d45a-4937-8ee6-7193c985b590` | 01: `sc_adeac0011d87480980cfd58e53e4d751`<br>02: `sc_6400e9620c7b4e29856292f30cce1c60`<br>03: `sc_e0d23728f830469c8e36b7ce26cb4102`<br>04: `sc_7a647748d2d2495db3926d2b7b13188d`<br>05: `sc_f36eea1be7f14442b9aa8e9ca89532e3`<br>06: `sc_12595f0282da469b919de850906c592c` |

Tasks01은 G72 전체 대시보드 소유 화면이므로 진입/공통 프레임만 비교했다.02전체 보드·03템플릿 안내와 Adding a task01~06은 대응 상태를 캡처했다. 보드1카드/상세3카드/초대Done카드는 다른 과거 snapshot이다. 동일 작업이 역할/화면별로 다른 저장값을 갖지 않도록 G24의 두 시간 taskId+Untitled seed를 채택했다. 사용자 JoeDoe 대신 가상 Alex/수락 멤버를 표시하는 차이를 숨기지 않는다.

## 구현·상태 수명

- `/app/tasks`, 프로젝트 `?tab=Tasks`, 개요 집계, 제한 협업자와 Time Tracking 작업 링크가 단일 TaskStore를 사용한다. 같은 이름 Initial Chat1/2는 별개 ID다. 프로젝트/멤버 이름 변경은 현재 참조, 과거 시간 초/요율/금액은 그대로다.
- `TaskBoard/Panel/Host/AssigneePicker/TemplatesIntro/ProjectTaskSummary`, editor/query/scroll hook, 저장소/값 검증을 분리했다. 프로젝트 feature에는 ReactNode/callback을 주입해 역방향 순환 의존성을 만들지 않았다. 한글 책임 주석, 실제 DOM navigation, 공통 Dialog/inert/초점 관리를 재사용했다.
- `?task=new`는 미저장 초안. 유효 제목1~200+프로젝트에서 첫 저장이 ID를 생성한다. 제목blur/Enter·설명blur·선택 즉시 현재 초안 원자 저장. 빈 신규blur는 저장하지 않고 명시적Enter는 오류 표시. 빈 닫기는 레코드0. 이미 성공한 필드와 미저장/진행 입력을 구분해 Close/Escape/뒤로는 후자만 취소한다. 전체 생성은 프로젝트 선택, 프로젝트/열 진입은 ID/상태 사전 선택. 원본 저장시점은 미확인이며 목 선택이다.
- 가상 업무일2024-02-07 UTC, 날짜ISO1900~9999, 설명4000자, 단일 담당자. 같은 workspace·joined·프로젝트 접근 멤버만 선택, 대기초대 제외. collaborator는 배정 작업 편집 허용 목 정책, 직접 타workspace/미배정 작업 거부, 회사/고객/설정/재무 권한 확장 없음.
- actor/workspace/revision·요청Abort·submissionID·revision충돌로 중복/늦은 응답을 차단한다. 실패초안유지/Retry·Reload저장값 분리. 같은탭로그아웃은 원본 유지, refresh/newtab/Reset은 초기화. URL검색/필터, 패널 입력은 해당 수명, 가로 위치는 scope/경로/필터별 메모리100개 이내.
- 기본3상태 선택만 제공한다. Files/반복/시간추가/추가액션/템플릿 적용·작성은 명시적 미제공 안내. 템플릿 일러스트는 원본 로컬 자산이며 실제 seed가 아니다. 상태활동은 최소 이벤트, 하위 작업·댓글은 G26/G27 인계. G28~G31 실행 없음. Send invite 제목은 문자열이다.

## 검토·수정

1차 코드/사용자 흐름 검토: 새 제목 빈값의 명시적 검증, 현재 사용자 avatar, 조합중 담당자 키 이벤트, unchanged blur가 다음 선택을 막지 않도록 보완했다. 최초브라우저15개 중13통과2실패: 실제 sidebar가 `/app/pending/tasks`로 남아 있던 결함을 `/app/tasks`로 수정하고 이전URL도 리다이렉트했다. 다른 실패는 숨겨진 공통select의 Alex option까지 잡는 검사 범위 문제여서 열린 Task Dialog로 좁혔다. 기능 실패와 검사 실패를 구분한다.

원본 비교에서 탭여백28px·카드높이16px 차이, 제목/본문 크기·템플릿 간격·패널 Files/Subtasks높이·배경blur를 보정했다. 같은 specificity의 뒤쪽 공통 Dialog CSS가 투명배경을 덮던 것을 task-dialog 범위로 수정했다. 신규capture의 배경집계는 URL/필드만 아니라 실제 Upcoming/Overdue 갱신을 기다리도록 바로잡았다. 캡처 첫 실행은 고객 링크 전체 접근성 이름 불일치로 실패, selector 보정 후12장 촬영했다.

2차 재검토: G18 협업자 최소작업을 공통 보드/패널로 대체하고 제한 시간 탭은 G24 같은 기록만 사용하며 금액을 숨겼다. G24 작업/개요/시간과 sidebar·G14 Add task 연결을 확인했다. 좁은 보드 위치 복원 hook/회귀를 추가했다. query 지연 중 기존 편집 초안을 외부데이터로 덮지 않으며 새 패널은 현재 원본으로 시작한다. 저장 실패/취소/중복/직접URL·권한/IME 합성·narrow/keyboard와 기존 프로젝트·초대 흐름을 검토했다. 실행 가능한 알려진 결함을 다음 Goal로 넘기지 않았다.

신규 의존성·HTTP·앱간import·Backend 없음, title/description은 HTML 실행하지 않는다. 실계정 권한/실발송/첨부/반복 정책은 서버 후속 메모다.

## 현재 실행 검증

FE/user-web cwd, `eval "$(fnm env --shell zsh)" && fnm use 24.18.0`; pnpm8.14.1. `corepack pnpm typecheck`, `lint`, `test`, `build` 통과. 단위21파일81/81. 초기rootcwd pnpm12선택 실패와 unit타입 actorID 불일치 수정 로그를 보존했다. bundle500kB/caniuse경고는 남아 있으며 기능오류가 아니다.

Playwright 명령: `PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g18-g27/G25/<run>.json caffeinate -i corepack pnpm exec playwright test tests/e2e/invitations.spec.ts tests/e2e/project-creation.spec.ts tests/e2e/project-views.spec.ts tests/e2e/project-stage-tags.spec.ts tests/e2e/project-settings.spec.ts tests/e2e/tasks.spec.ts --workers=2 --reporter=list,json --output=/tmp/onehandsales-g18-g27/G25/<run>`. 빌드는 `-c playwright.preview.config.ts`. 개발5175/빌드4175, 기존5173유지.

최초dev13/15→수정G25단독5/5→중간22/22(stage파일명 오기로4개 미포함)→최종개발/빌드 각각26/26. 첫 실패를 최종통과로 합쳐 쓰지 않는다. 전체앱 E2E는 G27에서 실행한다.
- `dev-first`: 통과 13, 실패 2; 전체 요청 37420, API/외부 0, 실패 요청 0, console/page 오류 0.
- `dev-second`: 통과 5, 실패 0; 전체 요청 13071, API/외부 0, 실패 요청 0, console/page 오류 0.
- `dev-final`: 통과 22, 실패 0; 전체 요청 56089, API/외부 0, 실패 요청 0, console/page 오류 0.
- `dev-current`: 통과 26, 실패 0; 전체 요청 65457, API/외부 0, 실패 요청 0, console/page 오류 0.
- `build-current-browser`: 통과 26, 실패 0; 전체 요청 495, API/외부 0, 실패 요청 0, console/page 오류 0.

요청 차단 없이 실제 request/response/실패/socket/console을 관찰했다. 캡처12장도 API/외부·실패·console0. 목 장애는 normal로 복원. 실제OSIME/보조기술/Safari·Firefox/실기기는 환경 미구성 대기이며 합성IME·Chromium으로 대체했다고 쓰지 않는다.

## 시각 비교·잔여·임시 자료

원본 Tasks/screens3장과 Project detail/Adding a task/screens6장을 1440×900으로 정규화(MCP표시 기준, 원본DPR확정아님), 실제 Chromium1440×900DPR1 및320×600으로 캡처했다. `/tmp/onehandsales-g18-g27/G25/` source9/captures9대응+좁은3/compare쌍·diff·review, MCPJSON·capture-report·명령로그·실패JSON/trace를 임시 보관. `_evidence`/RESULTS/evidence 복원 없음.

시각 비교9상태를 직접 검토했으나 Tasks01은 프레임만 해당. 원본과의 잔여: 실제목기준3개카드·가상actor/고정시각·과거시간, 저장후 즉시집계(원본배경빈상태), native날짜/상태select·키보드outline·닫기/오류추가, 아이콘/아바타/미세간격·곡선shadow, 원본미수록모바일배치·도움말말풍선/preview도구. 완전일치 아님. G26/27 소비자료 및 R06반복·파일·Gantt/의존성/다중담당/서버권한·알림·영속저장 미확인 유지.

## 5173 확인 순서

1. `/app/tasks` → Continue as Alex → 제목검색/Filters → Templates 안내 → 뒤로.
2. New Task → 빈Enter오류/닫기 → 다시열어프로젝트·제목입력Enter → 상태/날짜/담당자/설명 → 닫기. 전체/프로젝트Tasks/Overview 같은ID·집계 확인.
3. Design Project → Time Tracking → Initial Chat 제목 링크 → 같은 작업 변경 → 닫기. $20.04과 기록초 유지 확인.
4. Task preview controls write-error→입력보존/Retry, slow→Escape/늦은생성없음 → normal. 뒤로/앞으로/직접taskURL/새로고침 초기화 확인.
5. G17 로컬초대 수락→배정 프로젝트/Tasks 동일원본·회사/설정제한.320폭/키보드/담당자Escape/패널닫기초점·보드가로위치 복귀 확인.

개별커밋 후 G26으로 이어간다. push/배포 없음. [연속 결과](G18_G27_RESULT.md).

### G26 공통 회귀

[G26 결과](G26_RESULT.md)에서 부모필드저장6개명시추출로하위목록덮임을방지하고공통Dialog의중첩cancel/Tab전파를분리했다. 최초단위83/84·dev8/9와수정후단위84·개발/빌드37개씩구분. 기존기반/초대/프로젝트/작업흐름회귀검증,자료/시각/환경대기유지.

### G27 최종 연결·회귀

[G27 결과](G27_RESULT.md)의 전체 회귀와 단일 연결 시나리오에서 같은 고객/필드/이미지/프로젝트/초대/작업/하위/댓글 ID를 확인했다. G26 활동 높이·스크롤은 G27에서15원본 상태를 재캡처/비교했다. 최초 실패와 당시 수치는 위에 보존한다. 현재 전체 검사143개씩 통과가 미수록 원본/서버 정책·시각 동일성·실제 OS 환경 완료를 뜻하지 않는다.

## 2026-11-22 G28 연결 회귀

[G28 결과](G28_RESULT.md)에서 상태 UI를 native select에서 원본 메뉴/정의 설정으로 보완했다. 동일 작업/하위/댓글 ID와 과거 활동 표시명 snapshot, 완료 의미·시간 불변을 검증한다. 공통 mutation 재시도 중 오류/버튼 유지로 더블클릭의 backdrop 닫힘을 수정했다. 이번 실제 전체 검사/재실행 결과는 G28에 기록하며 위 과거 실행 결과를 덮지 않는다. 기존 자료·시각·환경 대기는 유지한다.

## 2026-11-22 G29 연결 회귀

[G29 결과](G29_RESULT.md)에서 같은 Task ID의 완료→보관/삭제, 전체·프로젝트·개요·Dashboard 제외와 기록 시간 보존을 대조했다. 하위/댓글/늦은 변경·협업자 접근과 기존 상태 정의를 함께 검증한다. 이번 명령/실패·재실행은 G29 결과에 기록하며 위 과거 검사 수치·미수록/시각/환경 대기를 덮지 않는다.

## 2026-11-22 — G31 템플릿 연결 회귀 추가

[G31 결과](G31_RESULT.md)에서 템플릿 복사 작업을 기존 생성/편집·하위·댓글·상태/완료·보관/삭제 흐름과 함께 검사했다. 단위100/100, 개발 영향57/58 및 빌드 전체160/161의 실패는 새 적용 모달 직접 URL의 hash 복귀 결함이었고 수정 후 연결 대상9/9씩 통과했다. 기존 업무 원본/시간/금액·상태 정의와 템플릿/반복 적용 결과의 독립성을 확인했다. 기존 결과·시각/원본/환경 대기를 덮어 완료 처리하지 않는다.


<a id="g13-update"></a>
## G13 적용·연결 검토 — 2026-11-24 KST

- [x] G13 초기 빈 상태를 위해 새 가입 workspace의 자동 표본 작업3건 주입만 차단했다. 고정 fixture3건·명시 생성 작업·재로그인/Reset은 보존하며 task-store17 및 전체 회귀로 확인했다. G25~G31 전체 재검토 아님.

- [ ] 원본 동일성·실제 브라우저/console/network·OS IME와 원본 미수록 정책은 대기다. 관련 G/R 전체 완료가 아니다. [범위·검증·잔여](G13_RESULT.md#g13-r4-recheck).

> G13 커밋 전 추가 검토 — 2026-11-24 KST: 초기 대시보드에서 같은 경로로 이동할 때 로딩이 남는 결함을 재현·수정했다. G13 DOM10/company store4=14/14, 최종 전체36파일236/236·타입/lint·메모리build 통과. 원본 동일성·실제 브라우저·원본 미수록 대기와 과거 이력을 보존하며 사용자 후속 요청으로 커밋·origin/main push를 승인받았다. 배포·다음 Goal 착수 없음. [추가 검토 결과](G13_RESULT.md#g13-precommit-review).


<a id="g25-r4-recheck"></a>
## G25 R4 재검토 — 2026-11-27 KST

시작 HEAD `2905260e`, Git 변경 없음. FRONT_AGENT/Decision006·아키텍처/컴포넌트/접근성/테스트/주석/엔지니어링 검토, 현행 산출물 금지, G25·R06 소비 범위, 실제 연결 코드, 분석·원본을 작업 전후 대조했다. **구성·로컬 동작 부분 완료이며 엄격한 시각 동일성은 미완이다.**

### 원본 직접 확인

MCP 새 조회: Tasks `59d5186e-98e3-495f-b8c0-96eb9c943631` 01~03, Adding a task `ee93ca39-d45a-4937-8ee6-7193c985b590` 01~06. 위 표의 PNG9장을 직접 열었으며 MCP screen ID/순서9개가 일치한다. 메타데이터1440×900/PNG2880×1800; viewport/DPR 미확인이다. 세 열·검색/Filters/Board/New Task·프로젝트명/Yesterday/아바타, 템플릿 빈 삽화, 개요의 새 작업 진입·흰 우측 패널·제목/두 열 속성/설명/Files/Subtasks/Activity를 대조했다. Dashboard는 진입 프레임만, Templates는 빈 상태/탭 소비만이며 G30·G31 작성·적용은 착수하지 않았다.

### 발견·수정과 연결 영향

- TaskLink/Host/Board/TasksPage에서 검색·탭·생성 ID 교체·직접 닫기 시 외부 query/hash/history state 유실을 수정했다. 같은 탭 재클릭은 새 이력을 만들지 않는다.
- 패널 수명을 actor/workspace/revision/이력 key/ID에 연결해 같은 작업 재진입 때 이전 초안·지연 저장을 취소한다.
- 검색의 이력별 조합 초안을 폐기하고 늦은 compositionend를 차단한다. Apply 전 즉시 적용되던 필터를 초안으로 분리해 닫기·이탈에서 취소한다.
- 조합 중 Enter/Escape를 저장·닫기로 전달하지 않는다. 빈 제목/프로젝트 검증 오류의 입력 연결·초점 복귀를 보완했다.
- 원본에 맞게 프로젝트 진입의 새 작업은 프로젝트명 고정 텍스트, 배정된 담당자는 중복 사용자 아이콘 없이 아바타+이름으로 표시한다.
- 공통 Dialog·저장소·고객/프로젝트 모델 변경 없음. G19~G24 소비인 프로젝트→작업 및 시간 행→작업→복귀에서 동일 ID와 기존 $20.04를 확인했다.

### 검증·재검토

새 App DOM 최초5개 실패에서 URL/조합/필터/표시 결함을 보완했다. slow 조회 대기 부족 및 재시도 후 사라진 버튼을 재조회하던 검사 문제는 제품 결함과 분리했다. 최종 task-entry6 + task-store17 + project-review-entry3 = **26/26, 30.89s** 통과. 생성·중복·실패 재시도·권한/교차 범위·Reset/로그아웃 취소·동일 ID/동명 별개 ID·시간 기록 불변을 확인했다. app/node noEmit incremental false·전체 lint, 메모리 Vite **1976 modules/3 outputs, 9.77s** 통과했다.

R4 관찰4개는 구성·동작 대조 수행, 분석2개는 대기다. 과거 체크/브라우저 통과/캡처 경로는 이력이며 현재 완료 증거가 아니다. 테스트 cache/fsModuleCache/optimizer/coverage/report/trace, build 출력/public 복사를 비활성화했다. 신규 증거·임시 파일 없음.

### 미확인 — 완료로 표시하지 않음

- 원본 정보: 정확한 폰트/아이콘·치수/그림자·DPR, 필터/뷰·달력·저장/빈 제목/다중 담당자·실패/권한 분기 미수록. Gellix/Lucide, 사용자·카드 수/날짜/상태색은 기존 목 선택 또는 촬영별 차이다. 원본1카드와 연결용3seed 차이도 남아 엄격 동일성을 선언하지 않는다.
- 브라우저: 연결된 document session 없음. 현행 산출물 금지에 따라 실제 E2E·픽셀 비교·좁은 화면/확대·OS IME·네이티브 달력/초점 잠금·실제 네트워크 검증 미실행. jsdom 합성 이벤트는 이를 증명하지 않는다.
- 영향: 코드/로컬 동작 회귀는 확인했으나 작은 시각 차이와 브라우저 고유 동작은 대기다. G21~G24 잔여 유지. 실제 API/Backend/DB·push·배포 없음.


### G25–G29 최종 연결 재검토 보완

부모 제목·설명 편집에서 조합 종료 이벤트 없이 초점이 이탈한 뒤 다음 저장이 막히는 결함을 추가 재현했다. 패널 blur capture에서 조합 상태를 정리해 다음 저장을 허용했다. [전체 검증·잔여](G29_RESULT.md#g25-g29-final-recheck). 최종 전체 56 files 330/330 unit+DOM; 317.73s 통과이며 실제 브라우저·엄격 시각 동일성은 여전히 미완이다.

### G31 직접 연결 영향 — 2026-12-04

[G31 결과](G31_RESULT.md#g31-parity-20261204): TaskTemplateLink 방문/예약 frame, TaskBatchFeedback 결과 identity, 적용 파일 LocalImageCard의 task entry 경계를 보완했다. 기존 작업 저장/조회·상태·보관/삭제 정책은 변경하지 않았다. G25 Retry6과 기존 작성→적용→작업 connected journey를 통과했으며 G25의 브라우저·시각·근거 잔여는 보존한다.

2026-12-04 B10 [G32~G34] 직접 연결: [G32 작업 패널의 시간 펼침/접기·첫 기록 초점만 연결 보완·현재 연결 결과/실패 이력](../COMMON/GOAL-SPECS/G34.md#g32-g34-final-20261204). 본 Goal 전체 재검증·브라우저/시각 완료가 아니며 기존 결과와 미확인을 보존한다.
