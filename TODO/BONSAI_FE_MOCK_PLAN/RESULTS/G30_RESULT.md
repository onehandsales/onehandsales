# G30 — 작업 템플릿 작성 실행 결과

> 현재 결과는 [2026-11-27 재검토](#g30-r4-recheck)를 기준으로 읽는다. 과거 브라우저·시각 비교 이력은 현재 증거가 아니다.

2026-11-22 KST. 상태: 관찰 범위 목 구현·누락 보완·두 차례 검토·시각 비교·현재 회귀 검증; 자료·시각·환경 대기; G31 연결 검증은 아래 후속 기록 참고. 원본 미수록·시각 차이·환경 대기는 별도다. 아래 최종 실행 결과까지는 G30 최초 커밋12b20736 시점의 기록이다. G31 적용 후 독립성은 마지막 후속 절에서 검증 결과를 추가했다.

## 기준과 소유 범위

시작 HEAD `f14542e0`, clean. G28 `dc631acf`·G29 결과와 현재 G01/25 코드를 대조했다. 기존 127.0.0.1:5173 PID59363·사용자 자료를 보존했다. FRONT_AGENT README·아키텍처·컴포넌트·상태·목·접근성·한글 주석·테스트·엔지니어링 검토, PM/UX·Decision006 및 공통 계획을 적용했다. AGENT_USAGE_RULES.md는 없으며 과거 TODO 접근 금지/서버 선행 지침 대신 사용자 범위와 Decision006을 적용했다. Backend/DB/API 계약/HTTP adapter를 수정하지 않는다.

기존 Templates 소개 그림/문구는 유지하고 실제 빈 저장소·선택·작성 흐름으로 연결했다. TaskStore와 기존 G25~29 업무 원본은 교체하지 않았다. AppProviders에 별도 TemplateStore를 연결했고 기존 Dialog·QueryScope·가상 세션·Object URL 수명을 재사용했다. 기존 소개 컴포넌트의 책임을 task-template의 workspace로 옮겼다. 신규 기능·hook·함수에는 한글 책임 주석을 적용했다.

## 원본 확인

[R06 이번 소비 분석](R06_RESULT.md)의 2026-11-22 G30/G31 절을 따른다. App Bonsai Web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4` / `bonsai-web`. MCP batch3flow19단계 성공, G30은 아래2flow12단계(공통1장 중복). 각 ANALYSIS와 로컬 PNG를 직접 확인했다. get_app 첫 인자 검증 실패 후 올바른 slug/version_id로 Latest/2146·642screens 확인. 카탈로그 버전이며 촬영일·서비스 빌드·실제 viewport/DPR은 미확인이다. 현재 사이트를 새 디자인 근거로 사용하지 않았다.

| Flow | 단계순 Screen ID |
| --- | --- |
| Creating a task template `4c98a858-6ef7-4a6a-8e83-e626772a4df0` | 01 `sc_6ec51256385940f2bd7d36a76874d691`, 02 `sc_f38d24ed977448da8e9f4a82a4403686`, 03 `sc_ca533f6c3a4e43759ed9b62cfad3a964`, 04 `sc_e6ee191223c2486caf3d9d87a12154e8` |
| Editing a template task `91a75fcf-9857-41ff-85c2-c2de0bae87d9` | 01 `sc_e6ee191223c2486caf3d9d87a12154e8`, 02 `sc_3088f428e5f84ace8f8cc9d9826275f6`, 03 `sc_5d0895da618a47a4a2f0a2da3bfe2f7f`, 04 `sc_1d39460fb10d405593f5c080ed7d6df1`, 05 `sc_821e823e6105444082ad4c65794640fc`, 06 `sc_330426d10b684bcd95b8f55415c0957c`, 07 `sc_ce3533bae1e9437a9649f05418b21537`, 08 `sc_cd414dd8295f418b979e3494a1cfd1eb` |

원본: `bonsai_analysis/flows/Tasks/Creating a task template/screens/`, `Tasks/Editing a template task/screens/`. 원본2880×1800을 MCP 메타데이터1440×900 비교 좌표로 정규화했다. 이것으로 실제 DPR=2를 확정하지 않는다. MCP 응답 `/tmp/onehandsales-g30-g31/mcp-sources.json`, 앱/검색 결과 `research-metadata.json`. source/create-01~04.png·edit-01~08.png. 최초 시스템python PIL 부재는 기존 `/tmp/onehand-visual-venv`로 해결했고 앱 의존성은 추가하지 않았다.

## 구현과 명시한 목 정책

- `/app/tasks?tab=Templates`: 빈 안내 → New Template → 이름만 있는0개 작업 → New Task → 편집 → Save Task → 목록/재진입. `template`, `templateTask`, `templateDialog` query와 실제 브라우저 이력을 사용한다. 직접 URL의 사라진 ID는 unavailable/복귀로 처리한다.
- 이름 trim1~120자, 작업/하위 제목1~200자, 설명4000자. 중복 이름은 허용하되 workspace/template/task/subtask/file ID는 각각 분리한다. owner 작성, 멤버 조회는 원본 권한 미수록에 대한 목 선택이다. 추가 전체 템플릿 삭제·드래그/다단계·일반 작업 첨부 시스템은 구현하지 않는다.
- 이름 생성/변경과 작업 저장을 분리한다. 하위 Save·체크·첨부 추가/제거는 **상위 편집 초안만** 변경하며 Save Task에서 전체 원자 저장한다. 상위 취소/Escape/이력 이탈은 모두 폐기하고 실패는 입력을 보존한다. 저장하지 않은 하위 입력은 안내 후 먼저 저장/취소하도록 해 조용한 유실을 막는다. 기존 구성 작업 삭제 확인은 명시한 목 정책이다.
- 로컬 PNG/JPEG/WebP 2MB까지 실제 디코딩 후 첨부. 손상/형식/크기 오류와 재시도·읽기 취소, 파일 선택창 취소, 초안 제거·상위 취소·저장 재진입을 분리했다. Blob은 불변 참조이며 가변 파일 목록/이름/하위 배열은 복사한다. useObjectUrl은 표시·교체·unmount 시 생성/해제하고 Reset은 저장 Blob 참조도 비운다. 구름 아이콘은 외부 업로드 성공 표시가 아니다.
- 생성 submission ID는 동일 의도를 한 번만 저장한다. 새 명시적 생성은 다른 ID다. revision 충돌·삭제 후 늦은 수정/재실행·취소·scope 변경을 거부한다. 하위 초안의 완료값은 템플릿 내부 값일 뿐 실제 작업을 변경하지 않는다.
- 목록/편집은 한 TemplateStore를 사용한다. 같은 탭 로그아웃은 저장값 유지/초안 폐기, 새로고침·새 탭·Reset은 인증과 전체 seed 초기화. query와 workspace 경계를 분리한다. 모달 닫기는 이력이 있으면 뒤로, 직접 주소면 편집 query만 제거한다. 정적인 화면에 비동기 서버 요청을 추가하지 않았다.
- G31에서만 적용/실제 작업 ID 복제·첨부/하위 ID 독립성·완료/보관/삭제 연결을 검증한다. G30 구현에 적용 화면은 포함하지 않았다.

## 두 차례 검토와 보완

1차 검토는 G30 5절/6절·R06·원본12상태와 실제 store/UI를 대조했다. 하위 미저장 입력 유실 가능성, 원본 그림을 데이터 seed로 쓰는 혼동, 상위 취소/파일 수명·동명 ID·읽기/쓰기 오류·중복/경합의 검증 누락을 보완했다. 단위 검사는 저장 원본·revision·독립 배열·삭제 재실행·scope·Reset/권한을 검증한다.

브라우저 검토에서 이름 변경 성공 후 동일 페이지 이력이 남음 → rename 성공은 원래 목록 이력으로 닫도록 수정. 삭제 publish 직후 current() 결과에서 대상이 사라져 편집기가 unmount되고 성공 복귀가 취소됨 → 조회 snapshot 유지 후 refetch하고 성공 callback에서 실제 이력 복귀. 오래된 편집 revision이 새 props로 바뀔 수 있음 → 진입 revision을 고정. 빠른 모달 재진입은 ref/query guard로 이력 중복을 막았다.

2차 재검토는 원본/구현 캡처와 public CSS 포함 실제 앱, 실패 후 재시도·좁은 화면·직접/앞뒤 이력을 재확인했다. 공개 템플릿 `.template-empty`와 충돌하여 작업 빈 박스 높이가190px로 늘어난 누락 → `.task-template-empty`로 분리하고130px 원본 상당값에 맞췄다. 입력16px·섹션18px·footer46px·간격도 원본 정규화 비교로 보정했다. 정확한 원본 폰트 값으로 단정하지 않는다. textarea 입력 후 label locator가 값까지 포함한 시험 불안정은 명시적 aria-label로 보완했다. 장애 select의 명시적 접근성 이름을 추가했다.

## 실행 검사 — 최초 결과와 재실행 구분

실행 위치 `FE/user-web`, `eval "$(fnm env --shell zsh)" && fnm use 24.18.0`, `corepack pnpm`8.14.1. Node 요구>=24<25. 모든 신규 로그/캡처는 `/tmp/onehandsales-g30-g31/G30/` 아래이며 `_evidence`를 만들지 않았다.

- 첫 typecheck/lint는 구현 소스 기준 통과. 새 단위 테스트 추가 뒤 typecheck에서 배열 undefined 가능성 오류 → 시험의 존재 assertion 수정. 이후 typecheck/lint 통과; 중단되어 실행되지 않은 lint/build를 통과로 합치지 않는다.
- 단위 전체 첫97/97, 재검사97/97. `pnpm test` 실제 결과이며 이전93건 기록을 재사용하지 않았다.
- 새 개발 E2E 첫1/4: rename 이력 결함·장애 select 이름 선택 문제. 2차2/4: 손상된1px PNG 시험 fixture와 삭제 복귀 결함. 3차3/4: textarea label 조회 문제. 손상 파일을 정상으로 받아들이도록 구현을 완화하지 않고 저장소 내 실제 PNG를 시험에 사용했다. 각 `dev-first/second/third.log/json`과 trace를 보존한다.
- 최종 typecheck/lint/unit/build 및 개발 영향 범위/빌드 전체 결과는 아래 최종 검증 절에 기록한다. 자동 retry=0. 테스트 실패·개별 재실행·전체 실행을 합쳐 쓰지 않는다.
- 첫 캡처는 Add Subtask 앞 ＋ 문구를 빠뜨린 locator로 중단 → locator 보완 후13캡처 성공. capture-first.log·capture-second.log 보존.

## 시각 비교와 남은 차이

구현 `G30/captures/create-01~04.png`, `edit-01~08.png`, `narrow-editor.png`; 좌우 비교 `G30/comparisons/`, 실제 주소·폰트·경계·스크롤 `capture-report.json`. 브라우저 Chromium1440×900 DPR1, 좁은320×600. 편집05~07은 원본 전체 모달 스크롤 대신 현재 공통 Dialog의 내부 스크롤을 사용하며 scrollTop을 기록한다. UI 전체를 PNG로 덮지 않았고 입력/첨부/하위/목록은 실제 요소다.

남은 차이: 원본의 정확한 폰트 파일/가중치와 일부 아이콘, 원본 파일04의 이름만 표시하는 상태 지속시간,05~07의 원본 그라디언트 이미지 자산, 전체 모달 스크롤과 내부 스크롤 차이. 테스트용 로컬 PNG는 원본 첨부 파일이라고 주장하지 않는다. 시안의 하단 도움말 버블·기존 공통 셸 avatar/개발 도구 차이와 모바일 원본 미수록은 유지한다. 불필요한 자동 로딩 지연/가짜 업로드 성공을 만들지 않았다. 원본100% 일치가 아니다.

미검증: 실제 OS 한글 IME·보조기술·Safari/Firefox·실기기. 합성 composition/키보드·CSS 확대를 실제 OS 검증으로 쓰지 않는다. 실제 파일 보관/업로드/영속성·서버 권한·삭제 cascade·버전 충돌 정책은 후속 질문이다.

## 미리보기 확인 순서

1. http://127.0.0.1:5173/app/tasks?tab=Templates → Continue as Alex → New Template → Default Task 생성.
2. 빈 박스 확인 → New Task → 제목/설명 입력 → 로컬 이미지 선택 → 하위 입력 Save → Escape. 다시 열면 미저장 작업은 없다.
3. 같은 내용 입력 → Save Task → 목록 펼치기 → Edit task에서 첨부/하위 재확인. 첨부 제거 후 상위 취소는 저장 파일을 유지한다.
4. Template preview controls의 write-error/slow로 실패 후 재시도·Cancel save를 확인하고 normal로 복원한다.
5. 이름 변경·동명 템플릿·Template options 선택·뒤로/앞으로/직접 URL·workspace/로그아웃 복귀·새로고침 초기화를 확인한다.


### 2차 검토의 추가 발견과 재검증

개발 영향 범위 검사에서48/49, 당시 빌드 전체156/157이었다. 실패1건은 write-error 후 Save Task 더블클릭이다. pending이 Cancel save를 footer에 끼워 넣으며 두 번째 포인터 클릭이 취소 버튼을 눌렀다. 저장/취소/삭제의 자리를 grid와 예약 공간으로 고정하고 Save Task 폭도 고정했다. 실제 더블클릭·실패 후 입력·취소·중첩 미리보기·320px 검사5/5 재통과했다. 같은 검사를 두 번 했다는 이유로 결함을 남기지 않았으며 이 수정 뒤 관련 부분을 재검토했다. 빌드 최종 영향 검사는 별도로 기록한다.

최종 정적 검사는 typecheck-commit.log/lint-commit.log, 최종 빌드는 build-commit.log. 기존 Browserslist 데이터 나이·500kB 번들 경고는 경고이며 외부 업데이트/대규모 분할을 이번 범위로 확장하지 않았다. 새 캡처의 실제 API/외부 요청·HTTP/요청 실패·console/page 오류는0이며 요청을 가로채지 않았다. 개발 HMR WebSocket/정적 자산/로컬 blob은 업무 API와 구분한다. 모든 브라우저 검사는 실제 React Router navigation을 사용했다.

## 최종 실행 결과

G30 작업 템플릿 작성의 목 구현·누락 보완·두 차례 검토·12상태 비교를 수행했다. 단위97/97, 개발 영향48/49 후 수정 대상5/5, 빌드 전체156/157 후 최신 빌드 영향10/10 통과. 최초 실패와 수정 후 재실행을 구분한다. G31 적용·독립성 연결은 G30 커밋 이후 진행하며 자료·시각·환경 대기를 유지한다.

| 검사 | 실제 결과/로그 |
| --- | --- |
| typecheck · lint | 통과, typecheck-commit.log · lint-commit.log |
| 단위 전체 | 22파일97/97, unit-complete.log |
| 개발 영향 범위 | 10파일48/49, dev-affected.log/json; 수정 및 추가 문맥 검사5/5, dev-fixed.log/json |
| 빌드 전체 | 156/157, build-all.log/json; footer 수정 후 새 build-commit.log 빌드 통과 |
| 최신 빌드 영향 범위 | 작업 작성5 + 공개 템플릿5 = 10/10, build-fixed.log/json |
| 실제 5173 캡처 | 13장, capture-final.log/capture-report.json |

브라우저 명령: `pnpm exec playwright test tests/e2e/task-template-writing.spec.ts --workers=1 --timeout=60000`, 개발 영향은 tasks/subtasks/task-comments/task-status/task-lifecycle/project-creation/project-settings/app-shell/foundation 파일을 추가했고 workers=2. 빌드 전체는 `-c playwright.preview.config.ts --workers=2 --timeout=60000`, 최신 빌드 영향은 여기에 task-template-writing.spec.ts·template.spec.ts를 지정했다. 각 실행의 PLAYWRIGHT_JSON_OUTPUT_FILE 및 --output을 위 /tmp 경로로 지정하고 `--reporter=list,json`을 사용했다.

- dev-affected: 관찰49개, 요청149816건, 실제 API/외부0건, 실패0건, console/page 오류0건.
- dev-fixed: 관찰5개, 요청11369건, 실제 API/외부0건, 실패0건, console/page 오류0건.
- build-all: 관찰157개, 요청6751건, 실제 API/외부0건, 실패0건, console/page 오류0건.
- build-fixed: 관찰10개, 요청492건, 실제 API/외부0건, 실패0건, console/page 오류0건.

현재 수정 가능한 G30 동작 누락은 보완·재검토했다. 실패한 전체 검사 기록을 최초 전체 통과로 바꾸지 않는다. 실제 서비스/API/출시 완료가 아니며 G31 구현을 이 커밋에 포함하지 않는다. 미리보기 기본 시나리오 normal 유지.


## 2026-11-22 — G31 커밋 단계의 연결 검증 추가

위 G30 최초97개/개발48/49/빌드156/157 및 당시 연결 대기는 커밋12b20736 시점의 기록이다. 그 커밋 후 [G31 결과](G31_RESULT.md)에서 작성한 정의를 실제 작업으로 적용하고 독립성을 확인했다. 제목·설명·첨부 메타데이터·하위 항목을 새 작업/하위/첨부 ID로 복사한다. 템플릿 편집·첨부 제거는 기존 작업을 덮지 않고 실제 작업 편집·완료·보관·삭제는 템플릿/다른 적용 세트에 영향을 주지 않는다. 같은 제목을 ID로 분리하고 실패/중복/취소·늦은 변경을 검증했다.

G30 표시 전용 파일 카드를 공통 LocalImageCard로 옮겨 G31 실제 작업 상세에서도 같은 로컬 미리보기/URL 수명을 사용한다. G30 작성·저장 정책을 바꾸지 않았으며 일반 작업 파일 시스템을 추가하지 않았다. 현재 단위100/100, 연결 개발9/9 및 최신 빌드9/9(각 G30 작성5·G31 적용4), 개발 영향57/58와 수정 전 빌드160/161의 최초 hash 결함/수정은 G31 결과에서 분리했다. G30의 연결 검증 대기는 이 범위에서 해소했으나 이전 시각·원본 자료·OS IME/보조기술/추가 브라우저 대기는 유지한다. 추가 변경은 G31 커밋에 포함하고 G30 커밋을 amend하지 않는다.

<a id="g30-r4-recheck"></a>
## G30 현재 재검토 — 2026-11-27 KST

판정: **R4 구성·동작 대조와 발견 결함 보완; 부분 완료**. 엄격한 원본 동일성·실제 브라우저·원본 미수록 정책은 미완이다. 위 2026-11-22 기록과 체크는 과거 이력이며 현재 검증 결과로 대체하여 읽지 않는다. 시작 HEAD `bd635ac5`, 작업 트리 clean. 사용자 승인 범위는 G30→G31이며 G32/R07·실제 API/BE/DB·push·배포는 제외한다.

### 네 기준과 직접 확인 범위

- FRONT_AGENT/Decision006 및 아키텍처·상태·목·접근성·컴포넌트·주석·검토 규칙, 현재 G30/R06의 작성 소비 범위, 실제 TemplateWorkspace/Name/TaskEditor/Subtasks/Files와 저장소·공통 Dialog·TasksPage를 재대조했다.
- Gummble에서 두 Flow 메타데이터를 다시 조회하고 기존 원본 PNG **Creating a task template 01~04 / Editing a template task 01~08**을 모두 직접 열었다. Flow/화면 ID는 위 표와 같다. MCP 1440×900, 로컬 PNG 2880×1800이며 실제 CSS viewport·DPR은 확정하지 않는다.
- 관찰 5항목 R4-F130-O01/O02, F131-O01/O02/O03을 구성·동작 기준으로 대조했다. 400/600px 모달, Edit Template Task·Delete Task, 파일명→썸네일, 두 Save, 접힌 행은 관찰 근거다. 작은 시각 차이를 허용 완료로 읽는 과거 문구보다 이번 사용자 지시를 우선한다.
- 관찰은 중간 화면을 설명한다. 하위 Save의 지속성·취소·실패·권한·첨부 한도·체크박스 기본값·다중 템플릿 선택은 여전히 목 선택이다. 원본 분석 질문 2항목은 분석 대기를 유지한다.

### 발견·수정

1. 작성/이름 변경/직접 주소 닫기의 foreign query·hash·외부 history state 유실을 수정했다. 소유한 query와 진입 표식만 정리한다.
2. 같은 편집 경로에 새 history entry로 진입해도 이전 저장과 초안이 남는 문제를 수정했다. entry별 editor를 재생성하여 요청·파일 읽기·조합 수명을 종료한다.
3. 하위 조합 중 Escape가 초안을 취소하고 부모 조합 상태까지 남기는 문제를 수정했다. 하위 키·조합 전파를 분리하고 blur에서 초기화한다. Save 뒤 Add Subtask, 취소한 저장 뒤 입력 초점도 복귀한다.
4. 제목/하위 미저장 오류와 입력의 접근성 연결·초점을 보완했다. 첫 글자를 고칠 때 초점이 오류로 다시 이동하지 않는지도 검사했다.
5. 원본에서 보이는 빈 상태의 green new task 범위, 하위 작업/삭제/접힌 행 글자 크기, 성공 안내 위치를 조정했다. 수치는 PNG를 정규화한 추정치이며 실제 렌더 동일성 판정은 하지 않았다.

파일은 로컬 File/Blob과 object URL만 사용하며 실제 업로드가 아니다. 하위 Save는 부모 초안만 바꾸고 Save Task에서 전체 저장한다. 실패·취소·이탈 뒤 저장소가 변하지 않는 목 정책을 유지했다. store·공통 Dialog·고객/프로젝트 코드는 변경하지 않았다.

### 현재 검증

- 최초 새 DOM 5개: 4실패/1통과로 위 경계를 재현했다. 첫 수정 후 14/15에서 라우터 닫힘 이전 재진입한 테스트 타이밍 1건을 고쳤다. 실패 기록을 최종 성공으로 소급하지 않는다.
- 최종 **4파일 19/19, 31.77s**: 작성 App DOM 6 + template store 4 + 작업 진입 6 + 프로젝트 연결 회귀 3. 이름/부모/하위 IME, 필수 오류, slow 저장 취소와 이력 재진입, 실패·재시도·중복 클릭, 로컬 이미지 실패/재시도/늦은 읽기 폐기, 두 Save·부모 취소를 검사했다.
- app/node TypeScript noEmit·전체 ESLint 통과. Vite 메모리 build **1976 modules / output 3** 통과. 브라우저 지원 데이터 노후 안내는 남아 있으며 의존성 갱신은 하지 않았다.
- DOM은 jsdom과 dialog/file decoder 대역을 사용하는 검사다. 이미지 실제 디코딩·OS IME·native dialog·스크롤·좁은 화면·시각 동일성의 실브라우저 증거가 아니다. 연결된 document-control 세션 조회 결과가 없어 이 검증은 수행하지 못했다.
- screenshot/trace/log/report/temp script를 저장하지 않았고 기존 증거는 보존했다. 검증은 메모리·표준출력으로 수행했다.

### 남은 이유와 영향

- 실제 브라우저 미연결: native 초점·뒤로가기·IME·파일 디코딩·반응형/스크롤의 동등성 미확인. DOM 성공으로 대체하지 않는다.
- 원본 촬영 조건/정확한 폰트·아이콘·미리보기 에셋과 원본 DOM 부재: 작은 픽셀 차이까지 제거했다는 인증 불가. 원본 PNG 직접 확인과 코드 보완만 수행했다.
- 원본 미수록: 이름 규칙/권한/두 Save의 지속성/삭제/중복/파일 제한/적용 복제 범위는 Bonsai의 확정 정책이 아니다. R06 목 선택을 유지하고 G31에서는 복제 독립성을 별도로 다시 검증한다.
- G19~G29의 기존 미확인 사항은 그대로 유지한다.

## G31 이후 전체 연결 재검토 — 2026-11-27 KST

G30 로컬 커밋 `3a4b82b4`, G31 로컬 커밋 `3d5916c0` 후 [최종 연결 결과](G31_RESULT.md#g30-g31-final-review)를 추가했다. G30 생성 후 New Task 초점과 G31 조회 재시도 후 선택 초점 결함을 재현·수정했다. 수정 후 대상12/12·전체59파일343/343(345.82s)·app/node 타입·lint·메모리build 통과. 원본19단계 식별/순서/URL/크기/SHA-256·ANALYSIS3개 LF 정규화 hash를 확인했다. 실제 브라우저·엄격 시각 동일성·원본 미수록3항목과 이전 Goal의 잔여는 미완으로 유지한다.

## 사용자 요청 추가 검토 — 2026-11-27 KST

`25bf7c30` 이후 선택 창의 이력 잔존·잘못된 템플릿 복귀 문맥 유실·첨부 취소/재시도/삭제 후 초점 유실을 재현·수정했다. 원본 첨부 카드의 구름 화살표 방향도 보완했다. 관련 9파일48개(중복 제외)·타입/lint·메모리build 통과. 이번 직접 원본 재확인은 4장이며 이전 전체343개 실행 및 19단계 대조와 구분한다. [수정·검증·원본·미확인 이유와 영향](G31_RESULT.md#g30-g31-followup-review). 실제 브라우저·엄격 시각 동일성·미수록 정책은 미완을 유지한다.


<a id="g30-parity-20261204"></a>
## B09 G30 작성 잔여 보완 — 2026-12-04

- 실제 착수 기준: `26fbc8a57993c9b42348d6dc25cfc20026f1bd06`, main/clean. 이번 승인은 G30→G31 한 묶음이며 Goal별 커밋 뒤 연결 검토·보고 후 정지한다. 기존 과거 기록/실패/증거는 유지한다.
- 판정: **구현 결함 보완·자동 검증·두 기준 검토 수행 / 실제 브라우저·정밀 시각·사용자 직접 검수 대기**. G30/B09/BP-010 전체 완료가 아니다.

### 현재 직접 열람한 원본

Gummble 유래 기존 PNG를 `view_image`로 직접 열었다. 새 다운로드·비교 이미지·MCP 재조회·브라우저 실행은 하지 않았다. 두 ANALYSIS와 화면 UI 요소를 대조했다. 별도 흐름별 UI_ELEMENTS.md는 존재하지 않으며 동일 Screen ID의 별도 ui_elements 파일도 찾지 못했다. 요소 근거는 아래 원본과 ANALYSIS다.

| Flow | 단계 순서대로 직접 본 Screen ID | 관찰 |
| --- | --- | --- |
| Creating a task template · `4c98a858-6ef7-4a6a-8e83-e626772a4df0` | 01 `sc_6ec51256385940f2bd7d36a76874d691`; 02 `sc_f38d24ed977448da8e9f4a82a4403686`; 03 `sc_ca533f6c3a4e43759ed9b62cfad3a964`; 04 `sc_e6ee191223c2486caf3d9d87a12154e8` | 소개 그림·Prefill Tasks With Templates·New Template; 이름 모달의 회색 Default Project Tasks; 입력 Default Task; 빈 구성 목록/연필/New Task/생성 안내 |
| Editing a template task · `91a75fcf-9857-41ff-85c2-c2de0bae87d9` | 01 `sc_e6ee191223c2486caf3d9d87a12154e8`; 02 `sc_3088f428e5f84ace8f8cc9d9826275f6`; 03 `sc_5d0895da618a47a4a2f0a2da3bfe2f7f`; 04 `sc_1d39460fb10d405593f5c080ed7d6df1`; 05 `sc_821e823e6105444082ad4c65794640fc`; 06 `sc_330426d10b684bcd95b8f55415c0957c`; 07 `sc_ce3533bae1e9437a9649f05418b21537`; 08 `sc_cd414dd8295f418b979e3494a1cfd1eb` | Edit Template Task·Title/Description/Files/Subtasks·두 Save/Delete Task; 파일 이름/아래 구름 화살표→그라데이션 미리보기; 하위 입력→미체크 한 행→두 행; 접힌 구성 작업 행 |

12단계 참조, **11고유 Screen ID**. Creating04=Editing01이며 양쪽을 직접 열었다. 기존 PNG 2880×1800과 문서의 MCP1440×900 기록은 구분하고 실제 DPR/CSS viewport를 확정하지 않는다. 보관본/공식 자료는 ANALYSIS의 2026-11-20 기록만 읽었으며 그 원문을 이번에 확보·열람했다고 주장하지 않는다. 과거 /tmp 증거를 복원/재생성하지 않았다.

### 발견과 보완

1. 이름/구성 작업의 조합 종료 직후 제출이 저장을 시작하는 문제: 방문별 조합 ticket과 종료 microtask, keyCode229/blur 처리를 적용했다. 새 조합을 이전 종료가 해제하지 않는다.
2. 실제 라우터·actor/workspace/시나리오 변경 직후 오래된 입력/저장/닫기·완료를 차단하도록 TemplateEntryContext/useTemplateEntry와 store.contextRevision을 추가했다. 정상 저장 version과 외부 실행 범위를 분리했다. 같은 편집기의 시나리오 전환은 초안을 보존하되 요청/조합/확인 의도를 폐기하고, 새 이력은 편집기를 다시 만든다.
3. 저장 pending 렌더 전 중복 제출·입력 변경을 동기 request/draft ref로 막았다. 하위 입력행·선택 창·삭제 확인에 각각 의도를 부여해 닫기/재열기 후 이전 제어를 거부한다.
4. Retry templates가 무조건 재조회하던 경계를 실제 queryKey/error/idle/version 확인으로 제한했다. 정상 복구 후 이전 Retry·연속 Retry·범위 직후 Retry를 차단한다.
5. 이미지 읽기는 최신 파일 배열에 합치고 현재 읽기/실패 의도만 취소/재시도한다. 취소·제거 후 File 참조와 이전 Retry를 정리하고 늦은 bitmap은 close 후 폐기한다. LocalImageCard는 제거/재열기 후 이전 Open/Close를 차단하며 템플릿 카드는 방문/범위에 따라 재생성한다.
6. 실패/취소 후 활성 입력으로 복귀하되 외부 초점을 보존한다. 성공 생성의 New Task 초점, 성공 안내의 한 번 복귀/다음 방문 정리와 이전 dismiss를 보완했다.

### FRONT_AGENT 1차 검토와 원본/연결 2차 검토

| 규칙 | 코드 위치·검증 근거 |
| --- | --- |
| 책임/import | AppShell은 TemplateEntryContext 조립만 담당. hooks/use-template-entry·mutation·composition·read-retry는 수명/요청/조합/조회, components는 초안·표시, data/create-template-store와 model/template-values는 저장/검증. shared LocalImageCard는 선택적 isCurrent callback만 받고 feature를 import하지 않는다. 새 패키지·BE import 없음. |
| 소유권/격리 | URL은 workspace/라우터, 이름·작업·파일·하위 입력은 각 편집기, 저장 원본은 workspace별 store. queryKey에 actor/workspace/revision/version, 정상 publish와 contextRevision 구분. store assertScope의 실제 owner 쓰기 제한과 Reset 유지. store4검사. |
| snapshot/경합 | 동기 draft와 request lock, AbortSignal.any, route source/preview/store 구독, 요청 identity와 모달/하위/파일 의도. 현재 lifetime8검사 및 기존 writing9검사. 기존 보수적 revision 충돌을 완화하지 않음. |
| 정리/StrictMode | 구독 해제·AbortController·조합 ticket 정리. bitmap.close, useObjectUrl의 파일 교체/unmount revoke, 카드 mounted/intent 정리. lifetime 검사는 StrictMode. FileReader는 N/A: createImageBitmap 사용. |
| 접근성 | label·aria-invalid/describedby·오류/진행 안내 유지, 조합·취소·외부 초점·New Task 초점 DOM 확인. native modal/Tab/OS IME/반응형은 미실행. |
| 주석/품질 | 변경 함수/hook/컴포넌트 책임을 한 줄 한글 기능 주석과 호출/상태 경계로 검토. 타입/lint 통과. 주석 개수로 판정하지 않음. |
| 목/보안 | 메모리 정의/Blob만 사용. 실 API·메일·업로드·다운로드·클립보드·서버 fallback 없음의 정적 확인이며 브라우저 네트워크0 관찰이 아님. Admin/새 서비스/새 observer/금액 계산은 N/A. |
| 검증 선정 | 변경 G30과 공유 mutation/이미지의 기존 적용·연결만 실행. 전체 FE/build/E2E는 실행하지 않음. |

2차에서 원본·G30/R06·최종 코드를 재대조해 이름 저장과 구성 저장, 두 Save, 상위 취소, 구성 삭제, 실제 적용 소비, query/hash/state, 같은 ID, member/다른 workspace/Reset과 저장 원본 독립성을 확인했다. 추가 검사 중 잡힌 초점/시나리오 초안 회귀를 수정하고 재검증했다. 아래 미확인은 해결된 것으로 바꾸지 않는다.

### 이번 실행·실패 이력

- 새 lifetime 초기3검사: 1통과/2실패. 종료 직후 IME 저장 결함과 닫기 뒤 이력 대기가 빠진 검사 문제를 구분해 수정했다.
- 최초 타입 검사: 새 테스트 props의 undefined 타입 및 하위 composing 잔여 참조를 수정. stdin runner 최초 문법 오류는 실행 전 실패이며 검사 통과 수에 포함하지 않는다.
- 파일 선택 실수로 공개 G06 template-entry도 포함한 실행: 총45 중42통과/3실패·미처리1건. 중단 의사를 알린 시점에는 이미 종료되어 실제 강제 종료는 하지 않았다. 무관한 공개 검사는 G30 수용 증거로 사용하지 않는다. writing의 조합 참조/오류 초점/시나리오 초안 회귀 수정 후 관련 검사만 다시 실행했다.
- 작성/lifetime/store 3파일 **16/16**, 45.98s. 추가 파일/메뉴/snapshot 및 기존 연결 3파일 **16/16**, 54.05s.
- lifetime+application 2파일: **12/13**. 실패는 QueryObserver가 refetch를 bind한 뒤 설치한 spy가 호출을 못 센 검사 문제. observer 생성 전 beforeEach로 이동했다. 제품 Retry 조건을 완화하지 않았다. 해당 실행의 기존 application **5/5**는 통과.
- 최종 변경 작성 범위: lifetime8+writing9, **17/17**, 43.20s. 현재 고유 대상은 이17 + store4 + application5 + connected journey1 = **27검사**이며 중복 실행을 합산하지 않는다.
- 최종 app 타입 `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false` 및 변경 lint `node node_modules/eslint/bin/eslint.js src/features/task-template src/components/ui/local-image-card.tsx src/app/layouts/app-shell.tsx src/app/router/task-template-lifetime-entry.test.tsx --no-cache` 통과. 첫 lint2warnings는 안정 callback/dependency로 해결했다.
- Vitest는 아래 stdin 메모리 runner의 FILES에 대상 source test 경로만 넣어 실행했다. config loader/cache/fsModuleCache/optimizer/coverage/report 저장을 끄고 기본 stdout reporter만 사용했다. NODE_DISABLE_COMPILE_CACHE=1, JITI_CACHE=false, JITI_FS_CACHE=false. caniuse-lite 노후 안내는 유지, 의존성 변경 없음.

```js
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { startVitest } from 'vitest/node';
const ctx = await startVitest('test', FILES, {
  config:false, run:true, cache:false, pool:'threads', maxWorkers:1,
  testTimeout:12000, execArgv:[], environment:'jsdom',
  setupFiles:['./vitest.setup.ts'], include:['src/**/*.test.{ts,tsx}'],
  coverage:{enabled:false}, experimental:{fsModuleCache:false},
  deps:{optimizer:{client:{enabled:false},ssr:{enabled:false}}}
}, {
  configFile:false, plugins:[react()], resolve:{alias:{'@':path.resolve('src')}},
  optimizeDeps:{noDiscovery:true,include:[]}, server:{watch:null}
});
await ctx.close();
```

### 수명·목 정책·후속 웹 검수

- 이름 trim1~120, 제목/하위 trim1~200, 설명4000, 동명 허용/ID 구분은 기존 목 검증이다. 원본 placeholder·강제 기본값·실제 권한 정책으로 확정하지 않는다.
- 하위 Save/체크/이미지는 상위 초안. Save Task만 원자 저장. Cancel save는 초안 보존, 편집기 닫기/새 이력은 미저장 초안/조합/요청 폐기. 시나리오 변경은 같은 편집 초안 보존·진행 요청 무효화. actor/workspace/Reset은 새 편집 수명.
- 파일은 PNG/JPEG/WebP≤2MB 로컬 디코딩 후 File/Blob 메모리 참조. 상위 취소는 미저장 참조 폐기, 저장 후에는 정의가 Blob을 보유. 파일 제거 후 취소는 저장 원본 유지, 제거 후 Save Task는 해당 정의 참조만 제거. Object URL은 각 표시 컴포넌트의 mount/파일 수명이며 교체/제거/unmount 때 revoke한다.
- 저장 정의는 동일 provider 안에서 로그아웃/재로그인 시 유지하고 workspace별 분리한다. Reset·provider 재생성·새 문서/새 탭에는 메모리 정의/Blob/submission이 초기화된다. URL의 ID는 서버 링크가 아니며 새 문서에서 복구하지 않는다.
- query/hash/state와 소유한 template query만 정리하는 기존 복귀 계약 유지. 주소 case/끝 슬래시는 기존 라우터에 맡기며 ID를 소문자화/추가 decode하지 않았다.
- **시각 잔여:** Gellix/400·600px 모달/파일160×84 등은 현재 CSS다. 원본 CSS 값으로 확정하지 않는다. 원본 전체 모달 스크롤과 현재 내부 제한 높이/공통 Dialog, 세부 글자·간격·색·아이콘·줄바꿈, 원본 그라데이션 파일 바이트의 동일성은 미확인. 임의 자산 생성 없음.
- **원본 부족:** 이름/권한/중복명·두 Save 영속성·파일 제한/업로드·삭제/전파·첨부 복사 정책은 R06/R4-F130-A01/F131-A01 대기. 공식 원문/실계정 추가 근거가 있어야 확정 가능하며 현재 목 계약으로만 동작한다.
- **실행 부족:** 사용자 지시로 실제 브라우저 미실행. 후속 담당 FE 검증에서 owner preview-a로 `/app/tasks?tab=Templates` → 빈 이름 오류 → 동명 템플릿2개 → 구성 제목/설명 → 메모리 검사가 아닌 실제 허용 이미지 선택/취소/손상/재시도 → 하위 Save → 상위 취소/저장 → 재진입/이름 변경/구성 삭제 취소 순으로 확인한다. member/다른 workspace/Reset에서는 저장·초안 격리를 확인한다.
- 원래 URL에 `source=review#templates`와 state를 넣고 뒤로/앞으로·같은 주소 새 이력·slow/write-error 중 취소·시나리오 변경을 확인한다. 저장 원본만 유지되고 늦은 결과/이전 Retry가 새 방문을 변경하면 안 된다.
- 실제 Tab·Escape·OS IME·이미지 디코딩·모달 스크롤/잠금·320/375px·200% 확대·외부 초점 보존은 후속 브라우저 표본이다. jsdom/showModal/matchMedia/decoder 대역으로 완료 처리하지 않는다. 이후 사용자 직접 전체 검수·발견 수정·재확인 뒤 설계로 진행한다.

### G31 공통 코드 재검토 — 2026-12-04

G30 `eb4cabce` 이후 공통 mutation에 선택적 적용 boundary를 추가했으며 작성 기본 경계는 유지했다. Retry는 실제 재시도 여부를 반환한다. [G31 현재 결과](G31_RESULT.md#g31-parity-20261204)의 G30 lifetime8개 및 작성→적용→작업 connected journey가 통과했다. trailing whitespace는 G31에서 수정했다. 기존 G30 시각/근거/브라우저·사용자 검수 대기는 유지한다.

### 묶음 종료 추가 보완 — 2026-12-04

이름·구성 작업의 실패 초점이 모달 내 문의 링크로 이동한 사용자 초점을 가져오는 결함을 수정했다. 제출 초점을 기억하고 현재 취소 의도만 복구한다. 최초 수정의 오류 입력 초점 회귀도 해소했으며 최종 작성9/적용5/추가4가 18/18 통과했다. 이번 추가 문서의 PowerShell 문자 변환 손상만 UTF-8 정정하고 과거 기록은 보존했다. [실패 이력·현재48검사·규칙·남은 조건·후속 검수](G31_RESULT.md#g30-g31-final-20261204). G30 시각/브라우저/사용자 검수 대기는 유지한다.

<a id="g30-g31-extra-review-20261204"></a>
## G30~G31 추가 검토 — 2026-12-04

- 사용자 추가 검토 요청의 실제 기준은 `bee84d65b4ea687659cb250f1ea79de7dfddc08e`, main/clean이다. 앞선 묶음48검사는 과거 실행이며 이번 실행과 구분한다. G30~G31의 기존 저장/취소/이미지/초점/적용 수명만 검토했고 다른 묶음은 시작하지 않았다.
- **발견한 구현 결함1건 수정·대상 자동 검증·규칙/연결 재검토 수행. 실제 브라우저·정밀 시각·사용자 직접 검수는 대기**다. B09/BP-010 전체 완료가 아니다.

### 발견·수정

삭제 확인의 Delete 직후 같은 처리 구간에서 Cancel을 실행하면, `useTemplateMutation.cancel`이 아직 렌더되지 않은 요청을 취소하지 못했다. 일반 시나리오에서는 저장된 구성 작업이 삭제됐고, write-error에서는 취소한 요청이 일회 실패를 소비하며 상위 편집기에 오류를 남겼다.

- `TemplateTaskEditor`의 `deleteIntent`를 확인 창마다 생성하는 AbortController로 변경했다. `remove`는 해당 확인 신호와 기존 mutation 신호를 결합한다.
- `cancelDelete`는 현재 확인의 신호를 즉시 중단한다. pending 렌더 여부에 의존하지 않으며, 이전 확인의 취소/삭제는 현재 확인에 적용되지 않는다.
- 취소된 확인의 결과는 실패 안내나 성공 이동으로 전달하지 않는다. `clearTransientIntent/disposeDelete`에서 scope/이력/이탈의 controller와 참조를 정리한다.
- 기존 mutation·템플릿 store·적용 알고리즘·삭제 권한·복사 정책은 변경하지 않았다. 이미 적용된 작업과 다른 구성 항목을 제거하는 기능을 추가하지 않았다.

### 원본과 규칙·최종 검토

이번에는 기존 PNG **Editing a template task 02**(`sc_3088f428e5f84ace8f8cc9d9826275f6`, Flow `91a75fcf-9857-41ff-85c2-c2de0bae87d9`) **1단계/1화면**만 직접 재열람했다. 원본에는 Delete Task·Save Task·하위 Save가 있으며 삭제 확인·취소·요청 수명은 미수록이다. 이번 수정은 기존 목 취소 계약의 결함 보완이며 Bonsai 확정 동작이 아니다. 앞선19단계/18화면을 이번 재열람으로 재사용하지 않았다. 추가 공식 웹·보관 자료·MCP 조회·이미지 생성 없음.

| 검토 영역 | 코드·검증 근거 |
| --- | --- |
| 책임/import | 삭제 확인 수명은 TemplateTaskEditor의 deleteIntent/remove/cancelDelete에 국한했다. hook은 기존 요청 잠금, store는 기존 owner/scope/revision·삭제 원본을 유지한다. 새 공유 의존성·API/BE 변경 N/A. |
| 상태/snapshot/권한 | 기존 templateId/taskId/revision, 상위 초안과 저장 원본을 구분한다. 확인 controller identity로 이전 이벤트를 거부한다. 실제 권한은 create-template-store.assertScope/deleteTask에 남고 UI 숨김으로 대체하지 않았다. |
| 경합/취소 | 렌더 전 취소·재열기·이전 확인·이력/시나리오 변경 직후·실패 소비를 새 StrictMode5검사로 확인했다. 정상 재삭제와 동일 원본 ID 보존도 확인했다. |
| 정리/접근성 | controller는 취소·scope/방문 변경·unmount에서 abort한다. 추가 timer/listener/Object URL 없음. 기존 제목/오류/취소 초점·IME·첨부 수명은 writing9와 connected journey로 회귀했다. 새 책임 주석을 실제 수명과 대조했다. |
| 연결/독립성 | 작성→두 적용 세트→하위/담당자/댓글/상태→보관/삭제·원본/이미지/시간 보존의 기존 connected journey를 현재 실행했다. G31 저장 정책/문서/팀/시간 기능 본문은 변경하지 않았다. |
| 미실행/N/A | 새 입력·IME 정책·새 저장소·서버 삭제/메일/외부 저장 N/A. 실제 Tab/OS IME/native dialog/320·375px/200%/파일 디코딩·시각 비교는 사용자 지시에 따른 후속 브라우저 대기다. |

FRONT_AGENT 체크리스트와 G30/G31/R06 명세·원본·최종 코드·직접 연결을 다시 대조했다. 수정 후 현재 검토 범위에서 추가 결함을 발견하지 않았다. 전체 제품에 문제가 없다는 판정은 아니다.

### 현재 검증·실패 이력

- 새 `task-template-delete-lifetime.test.tsx` 최초3검사: **1통과/2실패**, 16.94s. normal의 취소 뒤 삭제와 write-error의 실패 소비를 재현했다.
- 수정 후 새삭제3 + 기존작성9 + 작성/적용연결1: **3파일 13/13**, 55.02s.
- 이후 추가한 시나리오/같은 경로 새 이력 변경2검사는 동일 파일의 `testNamePattern:'abandons a pending deletion'`로 **2/2**, 16.37s 통과. 나머지3개는 해당 선택 실행에서 제외했다.
- **이번 중복 제외 통과 범위는 3파일15개**다. 이전48/343 등과 합산하거나 전체 FE 통과로 표시하지 않는다.
- Vitest는 [앞서 기록한 메모리/stdout runner](#g30-parity-20261204)를 사용했다. 대상 파일은 `src/app/router/task-template-delete-lifetime.test.tsx`, `task-template-writing-entry.test.tsx`, `task-template-connected-journey.test.tsx`다. config/cache/fsModuleCache/optimizer/coverage/report 출력을 비활성화했으며 임시 스크립트/로그/build를 생성하지 않았다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false` 통과.
- `node node_modules/eslint/bin/eslint.js src/features/task-template/components/template-task-editor.tsx src/app/router/task-template-delete-lifetime.test.tsx --no-cache` 통과(오류/경고0).
- `git diff --check`, 추가 문서 링크/anchor·한글·기존 이력 보존을 확인했다. caniuse-lite 노후 안내와 LF/CRLF 안내는 유지했고 환경/의존성을 변경하지 않았다.

### 후속 확인·수명·정지

- owner Alex/preview-a, studio-a, `/app/tasks?tab=Templates`: 템플릿과 구성 작업을 저장 → 다시 편집 → Delete Task → 삭제 직후 Cancel/닫기/Escape → 구성 작업/편집 초안 유지 확인 → 다시 열어 정상 삭제 확인. write-error에서는 취소 후 다음 유효 삭제가 첫 실패를 보이고 이후 재시도만 성공해야 한다.
- slow 중 같은 URL 새 이력·시나리오 변경·이탈도 확인한다. 이전 완료/확인/취소가 새 방문을 이동시키거나 저장 원본을 지우면 안 된다. 삭제 확인의 controller는 열기 단위 메모리이며 취소/정리 때 폐기한다.
- 저장 템플릿·적용 작업·Blob의 provider/workspace 수명, 로그아웃 보존과 Reset/새 문서 초기화, Object URL 표시 수명은 변경하지 않았다. 실제 API/서버 삭제·메일·업로드·다운로드·클립보드·push/배포 없음.
- 원본의 삭제 전파/영속성 등 미수록 정책과 기존 브라우저·시각·사용자 검수/Office 대기를 유지한다. **추가 로컬 커밋·보고 후 정지하며 다음 후보 B10 [G32~G34]는 별도 요청을 기다린다.**
