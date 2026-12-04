# G21 — 두 진입점의 프로젝트 생성 결과

2026-12-04 추가 검토(기준 `3742ba54`): 조합 종료 직후 Enter/submit과 뒤따르는 새 조합을 분리하도록 생성 폼을 보완했다. 현재 생성16건 및 고객/묶음 연결 회귀를 통과했다. [재현 실패·수정·64건 검증·규칙·원본3단계 재열람·후속 웹 표본](G24_RESULT.md#g21-g24-extra-review-20261204). 기존 고객 ID·하위 고객 저장/부모 취소·수명 정책은 유지하며 브라우저/시각/사용자 검수는 대기다.

2026-12-04 묶음 종료: G21 `b86a42c6`·G22 `01eb9a39`·G23 `2f0c82d5`·G24 `13a2b64e`. [개별 커밋 후 연결 재검토](G24_RESULT.md#g21-g24-final-review-20261204)의 고객→프로젝트→필터/단계/태그/설정→고객·역할/workspace 왕복 4건을 통과했다. 추가 코드 결함은 발견하지 않았으며 검사 보강/기록만 추가한다. 브라우저·시각·사용자 직접 검수·기존 근거 잔여는 대기다. 보고 후 정지하며 G71은 다음 요청 전 시작하지 않는다.

<a id="g21-batch-20261204"></a>
## G21 추가 검토 — 2026-12-04, B08 G21~G24 한 묶음

착수 기준은 `f7e35c743d8a605e84686046800805351b33ab99`(main/clean)이다. 기존 `36b6419e`의 D01~D04와 G19 `ed8e3801`·G20 `8a27e49b`를 보존했다. 현재 승인은 [G21~G24 한 묶음](../../BONSAI_PARITY/EXECUTION_PLAN.md#g21-g24-batch-20261204)이며 종료 후 정지한다. 아래 과거 실행·실패·미확인은 현재 통과로 재사용하지 않는다.

### 원본·수용 기준·변경

기존 PNG를 직접 열어 **Clients/Adding a new project (Clients) 01~05, Projects/Creating a project (Projects) 01~06: 11단계/고유11 Screen ID**를 확인했다. Screen ID는 아래 기존 출처 표와 같으며 고객04는 후속 G23 상태01/G24 상세02·이름01, 전체01은 G22 Projects02, 전체06은 G23 태그01에서 재사용된다. ANALYSIS의 화면/UI 요소·R03·명세와 현재 호출/저장 경로를 대조했다. 새 MCP/보관본은 조회하지 않았다.

관찰: 고객 고정 모달에는 고객 선택이 없고 제목/팀/외부 X/지원 링크가 있다. 전체 생성에는 Client 선택·+New Client·Sample Client의 자동 수락/결제 **설명**, 제목·팀이 있다. 고객 생성 결과 New Lead와 전체 결과 In Progress의 캡처 차이를 보았으나 진입점의 확정 초기 정책으로 해석하지 않는다. 현재 빈 제목/placeholder·trim1~200자·고객 필수·owner 초기 팀·전역/고객 New Lead·열의 지정 단계는 기존 목 계약이다. 과거 보관본/공식 자료의 기록은 이번 직접 관찰과 분리한다.

같은 프로젝트/고객/팀 ID를 생성→상세/보드/고객에서 소비하고, 닫기·하위 폼 전환·이력/범위 교체 뒤 이전 이벤트가 저장/선택/초점을 바꾸지 않는 것을 수용 기준으로 검토했다.

| 항목 | 분류·근거·수정 |
| --- | --- |
| G21-D05 | 구현 결함: 고객 선택에서 Escape 직후 이전 옵션 클릭이 Sample Client로 값을 바꾸고 외부 초점을 가져갔다. ProjectClientPicker의 열림 차수·현재성으로 닫힌 선택을 거부하고 목록 내부 초점만 복귀한다. |
| G21-D06 | 구현 결함: +New Client 직후 이전 부모 submit이 프로젝트를 생성해 하위 고객 폼을 이탈했다. ProjectDialogForm의 부모/하위 전환 차수로 이전 부모 입력·제출/닫기와 이전 하위 완료를 차단한다. 정상 하위 저장은 같은 고객 ID를 부모 초안에 반영한다. |

변경은 생성 UI 2파일과 기존 생성 DOM 테스트에 한정했다. 저장소·query key·API·권한·원본 seed·공통 Dialog/인증은 변경하지 않았다. 이미 저장한 하위 고객은 부모 취소로 삭제하지 않는다.

### 이번 자동 검증과 실패 이력

- 신규 두 회귀 검사 최초 **2실패/13skip**,10.56초: 닫힌 선택의 값 변경, 하위 폼 중 부모 생성 재현.
- 수정 후 표적 **2통과/13skip**,11.36초.
- 최종 무캐시 메모리 Vitest **4파일26/26**,73.55초: `src/app/router/project-create-entry.test.tsx`15(StrictMode), `src/features/projects/data/project-store.test.ts`7, `project-client-flow.test.tsx`1, `project-review-entry.test.tsx`3. 위 표적 재실행은 고유 건수에 중복 합산하지 않는다.
- Node24.18.0·Vitest4.1.10. `node --input-type=module` stdin에서 `startVitest('test', [위 파일], ...)`: config:false/run:true/cache:false/coverage:false/experimental.fsModuleCache:false, client/ssr optimizer 비활성, optimizeDeps.noDiscovery, threads/maxWorkers1, jsdom·기존 setup. Node compile/JITI cache도 비활성. 자동 파일 저장 설정을 실행 전 확인했다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js <변경 src 3파일> --no-cache`, `git diff --check` 통과.
- 읽기 명령에서 PowerShell의 rg glob 전달 오류와 한글 정규식의 stdin 인코딩 오류가 각각 발생했다. 실제 폴더의 glob 옵션/UTF-8 Get-Content로 확인했으며 소스/증거 손상·산출물 생성은 없다. Browserslist 자료 경고는 그대로 유지한다.
- showModal/matchMedia 대체는 DOM 검증이다. 실제 브라우저·Tab·OS IME·스크롤·320/375px·200%·네트워크 관찰은 이번 미실행이다.

### 1차 규칙 검토와 2차 연결 검토

| FRONT_AGENT 기준 | 코드·검증 근거 |
| --- | --- |
| 책임/import | NewProjectDialog는 부모/하위 폼 전환, Picker는 선택/초점, useProjectCreation은 요청, useProjectEntry는 방문, store.create는 권한/복사/멱등을 소유한다. 새 의존성·역방향 import·Admin/BE 변경 N/A. |
| 상태/snapshot | URL 생성 문맥, 로컬 부모/고객 선택 초안과 열림 차수, Query 조회와 store 원본을 분리했다. 기존 입력 복사/제출 UUID·같은 ID 연결은 26건에서 검증했다. |
| 수명/격리 | 열림 차수와 entry.isCurrent로 닫기/하위 전환 직후 이벤트를 차단한다. 기존 AbortSignal.any·scope·시나리오·실패/취소/재시도·즉시 복귀 검사를 재실행했다. 정상 저장 version 증가는 외부 범위 교체로 취소하지 않는다. |
| 정리 | picker pointer listener 해제, 기존 요청/entry 구독 정리와 StrictMode 재실행 유지. 새 타이머/observer/FileReader/debounce는 없어 N/A. |
| 접근성/초점 | label/aria-expanded·listbox/오류 연결·키보드·조합 경계 유지. 닫힌 옵션과 외부 초점 검사 추가. 실제 native 모달·반응형은 후속이다. |
| 주석/목 경계 | 변경 컴포넌트·전환/선택/guard 함수의 한 줄 한글 책임 주석을 실제 역할별 확인했다. 실제 서버 권한·메일·자동 수락/결제 검증 N/A이며 연결하지 않았다. |
| 검증 선정 | 생성·하위 고객·목 store·단계/태그/설정 직접 연결만 검사했다. 전체 FE/build/browser는 실행하지 않았다. |

2차로 11단계·G21/R03·최종 diff와 생성→상세/보드→고객 및 단계/태그/설정 연결을 재대조했다. D05/D06 수정 후 26건·타입/lint와 최종 코드 검토에서 추가 대상 결함을 발견하지 않았다. G22~G24 자체 검토를 대신하지 않는다.

### 잔여·후속 웹 표본·수명

- 기존 V01: 표본 이름/이미지와 원본 JD/Joe Doe, 폰트·간격·외부 X·모달 높이/overlay의 정밀 차이. 원본 viewport/DPR과 실제 렌더 비교가 필요하며 동일성 미확정이다.
- 기존 U01/M01: 초기값/단계·하위 고객 취소·팀/샘플 정책은 원본 미수록이다. R03/BP-009 및 기존 관련 잔여를 유지하며 기능을 창작하지 않는다.
- E01: 브라우저 금지로 실제 키보드/IME·스크롤/가림·native 모달/네트워크·사용자 검수는 후속 담당의 브라우저 묶음과 사용자 재확인이 필요하다.
- 확인된 개발 base에 `/app/projects?keep=audit#board`, `/app/clients/studio-a%3Aclient-doe?keep=audit#projects`, `/app?create=project`를 붙인다. 이번 서버/URL 가동 확인은 하지 않았다.
- Alex owner/studio-a: 고객 선택→Escape→제목 입력은 고객/초점 유지. +New Client→취소는 부모 제목 유지, 하위 저장→부모 생성은 동일 고객/프로젝트 ID. 부모 취소는 저장된 고객 보존. write-error 재시도는 한 건, slow 중 이탈/범위 변경은 늦은 생성 없음. 제한 초대는 직접 저장도 거부한다.
- 폼/선택/열림 차수는 방문 메모리이며 닫기·하위 전환·새 이력·scope/시나리오 교체 시 이전 제어를 폐기한다. 저장 프로젝트/고객/팀은 provider의 workspace 메모리로 로그아웃/재로그인 동안 유지하고 Reset·새 문서/탭·provider 재생성 시 seed로 초기화한다.
- 실제 API/메일·문서 발송/수락/서명·PDF·결제·서버 저장을 실행하지 않았다. 기존 고객/팀/작업/시간/문서 데이터 정책은 유지한다.

다음은 같은 승인 묶음 G22다. G21 전체 시각 완료나 B08/BP-009 완료를 선언하지 않는다.


<a id="b08-g21-20261203"></a>
## B08 G21 재대조·보완 — 2026-12-03 KST

기준 `379c93ea34e289ab8fd82eabb5626462907d076c`(main/착수 clean). G21~G24 공통 준비 후 G21만 독립 보완·검토·커밋한다. 아래 과거 실행·실패·미확인은 보존하며 현재 검증으로 재사용하지 않는다. 코드/자동 검증과 실제 브라우저·시각 동일성·사용자 직접 검수를 분리하고 후자는 대기다.

### 수용 기준·직접 원본

고객 상세/전체·열 생성 → 고객/제목/팀 확인 → 저장 또는 취소 → 반환된 실제 프로젝트 ID의 상세/보드·고객/팀 선택지로 연결한다. 하위 고객의 독립 저장과 부모 프로젝트 초안을 구분한다. 같은 주소 새 이력·사용자/workspace/시나리오/Reset·이동 직후의 이전 이벤트와 요청은 저장/주소/일회 실패 상태를 바꾸지 않아야 한다.

기존 PNG **Clients/Adding a new project (Clients) 01~05**, **Projects/Creating a project (Projects) 01~06**의 **11단계/11화면을 직접 열람**했다. Flow ID와 Screen ID는 아래 기존 출처 표 및 각 ANALYSIS 단계표와 일치한다. 고객01은 앞 G20의 이미지03과 같은 Screen ID이며 G21 문맥에서 다시 열람했다. ANALYSIS·UI 요소·Goal/R03과 현재 호출/저장/소비 코드를 대조했다. 새 보관본·MCP 자료·캡처·비교 이미지는 만들지 않았다.

- 관찰: 고객 상세 + → 고객 선택 없는 New Project, Design Project/Design Project with Doe, Project Team JD/Joe Doe, 초록 Create Project/외부 X/Contact Support. 결과 Doe Company·New Lead·활동과 당시 0집계.
- 관찰: Projects 보드 → Client Select/Consulting Project 표시 → +New Client/Doe Company/Sample Client와 이메일 → Sample Client의 연노랑 자동 수락/결제 안내 → 입력 제목 → In Progress의 Consulting Project 카드/성공 안내.
- 초기 제목이 기본값인지, 상단/열 생성이 실제 초기 단계를 결정하는지, 팀 선택·중복/필수/길이·오류/취소/권한 정책은 캡처만으로 확정하지 않는다. 기존 빈 제목/placeholder, trim1~200자, 현재 workspace 고객 필수, owner 초기 팀, 전역/고객 New Lead·열의 선택 단계는 목 계약이다.
- 표본 원본 이름/시각/집계와 현재 Alex/기존3개 project seed를 구분한다. 안내는 실제 수락/결제/문서 생성을 하지 않는다. 보관본/공식 문서의 과거 기록을 이번 직접 관찰로 계산하지 않는다.

### 발견·수정 및 영향

| 항목 | 분류·근거·보완 |
| --- | --- |
| G21-D01 | 구현 결함: 준비 Dialog와 편집 Dialog가 교체되어 Close 초점/모달 수명이 유실됐다. NewProjectDialog의 준비 내용과 편집 내용을 같은 Dialog 안에서 전환한다. |
| G21-D02 | 구현 결함: 실제 라우터 이동 후 React 정리 전 이전 제출/닫기가 프로젝트를 생성하거나 새 query/hash/state를 덮었다. AppShell의 readonly ProjectEntryContext와 useProjectEntry로 실제 방문/runtime/store 문맥을 구독하고 즉시 무효화한다. |
| G21-D03 | 구현 결함: 떠난 방문의 저장 요청이 일회 실패 상태를 소비했다. useProjectCreation이 제출별 신호와 방문 신호를 결합하고 성공/실패/취소/초안 편집에 현재성을 확인한다. 명시 닫기는 즉시 abort한다. |
| G21-D04 | 구현 수명 보완: 생성 진입 링크·고객 선택의 외부 listener/초점·재시도·시나리오·지원 링크의 오래된 조작을 차단한다. 같은 URL로 즉시 돌아온 경우 새 폼 수명으로 잠금/조합을 정리한다. |

ProjectState.contextRevision은 scope/시나리오 generation만 나타내며 정상 저장의 version 증가와 분리한다. 기존 create의 입력 복사·submission ID 멱등·권한·고객/팀 참조·단계·ID 생성은 유지한다. 조회에 방문 키를 추가한 중간 변경은 기존 단계 모달 회귀 때문에 철회했고 최종 useProjects/Query 공유 계약은 기준 코드와 동일하다. 고객/태그/문서/시간 원본이나 실제 API는 바꾸지 않았다.

### 실행·실패 이력

- 신규3건 최초 **3실패/6skip**,14.13초: 모달 교체, 오래된 제출/닫기, 취소된 저장의 일회 오류 소비를 재현했다. 수정 후 **3통과/6skip**,15.11초.
- 신규6건 **5통과/1실패/6skip**,22.91초. 실패는 read-error의 첫 실제 조회가 별도 상단 Timer Query일 수 있는데 생성 모달 오류로 단정한 테스트 가정이다. 폼의 고객 준비 오류/재시도와 프로젝트 저장소의 취소 후 일회 실패를 별도 검사로 분리했다. 현재 목의 read-error는 저장소 첫 유효 조회 한 번이며 모든 소비자가 동시에 오류를 보장하는 정책이 아니다.
- 부모 문맥 교체 중 하위 고객 저장 취소 **1통과/12skip**,10.33초. 추가 결함은 재현되지 않아 고객 생성 코드를 변경하지 않았다.
- 첫 연결 묶음 **23통과/1실패**,67.82초. 공유 조회 방문 키 변경으로 부모의 placeholder 목록과 하위 단계 모달의 준비 시점이 달라져 Stage가 열리지 않는 회귀를 발견했다. 소비자별 차수를 제외한 중간 수정도 **1실패**,10.85초. G21에 불필요한 공유 조회 변경을 철회했다.
- 최종 생성/저장/직접 연결 **4파일24/24**,69.74초: project-create-entry13(StrictMode), project-store7, project-client-flow1, project-review-entry3.
- 최종 직접 소비자 회귀 **3파일15/15**,46.99초: project-directory-entry5, time-entry4, task-entry6. 두 최종 실행은 **고유39건**이며 재실행을 중복 합산하지 않는다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js --no-cache <변경 src 파일>`, `git diff --check` 통과.
- Node stdin의 `startVitest('test', [위 파일], ...)`: config:false/run:true/cache:false/coverage:false, fsModuleCache:false, optimizeDeps.noDiscovery 및 deps optimizer 비활성, maxWorkers:1, jsdom·기존 vitest.setup.ts. 임시 스크립트/보고서/캐시/build 없이 메모리·표준출력으로 수행했다. 기존 Browserslist 자료 경고는 유지한다.
- showModal/matchMedia/scrollIntoView의 DOM 대체와 가상 입력을 사용했다. 실제 브라우저·native 모달·OS IME·네트워크0건·시각 검증으로 표현하지 않는다.

### 규칙 검토·원본/연결 재검토

| FRONT_AGENT 기준 | 코드 위치·판정 근거 |
| --- | --- |
| 책임/import | AppShell은 readonly router port 조립, ProjectCreateHost는 URL·준비/종료 연결, NewProjectDialog/Picker는 제어/초점, useProjectEntry/Creation은 수명/요청, createProjectStore는 원본/권한/ID를 소유한다. feature가 router 구현을 직접 import하지 않는다. 새 라이브러리/다른 앱/Admin/BE 변경 N/A. |
| 상태/snapshot | URL의 생성 문맥, 폼의 제목/고객, Query의 조회, store의 저장 원본을 분리한다. 제출시 store.create 복사와 UUID 멱등을 유지하고 저장 후 기존 version 조회로 동일 ID를 소비한다. |
| 수명/격리 | entry 실제 router/runtime/store 구독·AbortSignal.any·request ref·contextRevision으로 이탈/중복/취소/실패/재시도를 검증했다. 정상 저장 publish를 외부 범위 변경으로 취소하지 않는다. |
| 정리/StrictMode | entry 구독과 controller, 폼 요청, picker pointer listener를 정리한다. 같은 이력 즉시 복귀와 StrictMode effect 재실행에서 새 입력/제출이 가능하다. 별도 debounce/FileReader/observer는 G21에 없어 N/A. |
| 접근성/IME | label/오류 aria 연결·첫 오류 초점·조합 Enter/Escape/native229, 선택 메뉴 키보드·Close 초점을 유지한다. 준비/재시도로 모달이 교체되지 않는다. 실제 Tab/OS IME·반응형/확대는 후속이다. |
| 한글 주석 | 변경 컴포넌트/hook/구독·제출·닫기·초안 setter·guard 함수의 한 줄 한글 책임 주석과 실제 역할을 코드별 확인했다. 개수/정규식으로 판정하지 않았다. |
| 목/검증 선정 | 가상 고객/프로젝트/팀만 소비하고 seed/기존 ID를 보존한다. 서버권한·메일·샘플 결제 검증 N/A. 생성·같은 원본 연결·실제 영향 소비자만 39건 수행하고 전체 FE/build를 반복하지 않았다. |

2차로 원본11단계·Goal/R03·최종 코드와 생성 → 상세/보드 → 단계/태그/설정 → 같은 고객 복귀를 대조했다. 준비·오류·취소·중복·같은 이력/범위 변화·하위 고객 보존·제한 초대의 저장 경계를 확인했고 발견한 대상 결함/수정 회귀는 해소했다. G22~G24 개별 검토를 대신하지 않는다.

### 잔여·후속 웹 확인·수명

- **V01:** 원본 JD/Joe Doe·회사 로고/사진과 현재 표본, 폰트/아이콘/간격/외부 X/모달 높이·overlay 및 보드 위치의 정밀 시각 차이는 유지한다. CSS 수치는 원본 확정 값이 아니다. 원본 자산/viewport·DPR과 실제 렌더 비교가 필요하다.
- **E01:** 이번 브라우저 금지에 따라 native 모달/배경 비활성·실제 Tab·OS IME·스크롤/가림·320/375px·200%·실제 네트워크·사용자 검수 미실행. 후속 브라우저 묶음에서 수행한다.
- **U01/M01:** 초기 제목/단계, +New Client 이후 동작·취소, 팀/권한/샘플 자동 처리의 원본 정책은 R03 및 기존 BP-009/BP-020/BP-024/BP-025/BP-052 잔여를 유지한다. 이를 근거로 실제 결제·lifecycle·업무 정책을 추가하지 않는다.
- 후속 URL은 확인된 개발 서버 base에 `/app/projects?keep=audit#board`, `/app/clients/studio-a%3Aclient-doe?keep=audit#projects`, `/app?create=project`를 붙인다. 이번 서버 실행/URL 가동 확인은 하지 않았다.
- Alex owner/studio-a에서 New Project → Sample/Doe 선택 → 제목 → 취소 시 생성 관련 query만 제거되고 출발 query/hash/state 유지. 직접 모달 준비 중 Close에 초점 → 준비 완료/오류 재시도에도 같은 Close 유지. 생성 성공은 기존 정책대로 필터 없는 canonical 보드 또는 새 상세로 새 목적지 이동하며 출발 query/hash/state를 복원하는 취소와 구분한다.
- 같은 표본에서 하위 +New Client → `Nested Contact / nested@example.test` 저장 → 부모 제목/고객 ID 보존 → 프로젝트 생성 → 상세 고객 링크로 같은 ID 복귀. 하위 저장 후 부모 취소는 고객을 지우지 않는다. column In Progress는 해당 단계, 전역/고객 생성은 New Lead라는 목 정책을 확인한다.
- write-error 첫 실패/재시도 한 건, slow 중 닫기/이탈/새 이력/사용자·workspace·Reset 변경 시 늦은 저장/이동 없음. 제한 초대는 생성 UI뿐 아니라 store.create도 거부한다. 다른 계정/정상 저장 업무 데이터 보존을 확인한다.
- 저장 프로젝트/고객/팀 참조는 provider의 workspace별 방문 메모리다. 같은 탭 로그아웃/재로그인은 저장값을 유지하고 다른 workspace는 격리한다. Reset·새 문서/새 탭·provider 재생성은 seed로 초기화한다. 폼·제출 ID·pending/error·메뉴/조합은 취소/이탈/새 이력/범위·시나리오 교체 시 폐기한다. 고객 하위 저장만 독립 확정이다. 실제 API·메일·문서 수락·결제·서버 저장은 없다.

다음은 같은 승인 묶음 G22이며 B08/BP-009 전체 완료가 아니다.


최신 연결 검증: [G27](G27_RESULT.md)에서 단위87·전체 개발/빌드143개씩과 G18~G27 단일 사용자 흐름을 확인했다. 프로젝트/작업/하위/댓글 연결 대기는 이 범위에서 해소했다. 아래는 해당 Goal 당시 실행 기록이며 원본·시각·환경 대기는 유지한다.

상태: 관찰 범위 목 구현·두 차례 검토·현재 검증 수행. 원본의 미수록 정책/시각 차이/환경 대기 유지. 실제 서비스 완료가 아니다.
요청일 2026-11-21 KST, 실행은21~22일. 시작 HEAD `64bb89c0`(G20), 시작 작업 트리 깨끗함. 기존5173 보존, Backend/API 없음.

## 근거와 선행 범위

FRONT_AGENT/Decision006 및 공통 시작·목·재현·검토 규칙 적용. G01/G17/G19/G20의 실제 저장소·query·초대 경계 확인. G18~20의 자료/환경 대기는 이번 작업을 막지 않으며 일괄 완료하지 않는다. [R03 보완 결과](R03_RESULT.md)의 G21 절을 먼저 기록했다.

App `bonsai-web` / `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`과 카탈로그 Latest/2146은 G18 조회 기록 재사용이다. 이번 신규 MCP는 아래2flow11screen이다. 서비스 빌드/촬영일/원본 viewport·DPR은 미확인. 확인일21~22일, 신규 MCP 응답은 `/tmp/onehandsales-g18-g27/G21/mcp-sources.json`.

| 원본 | Flow ID | Screen ID(단계 순) |
| --- | --- | --- |
| Clients/Adding a new project (Clients),01~05 | dd29b56e-cc30-4875-8f7b-302ca3909d05 | sc_7a2bb697a852495e8fd9be9fe6563b0a, sc_d0f7b82f653d46e993ad3108aba21bae, sc_c659df491c354cd8bd910fec7f59f9c8, sc_adeac0011d87480980cfd58e53e4d751, sc_6baf0c1661f749d39694f6350b4b6413 |
| Projects/Creating a project (Projects),01~06 | ddea1540-3c0b-4e00-8805-12b4adc290c1 | sc_da6135eadeff44e49c083b563487ddf5, sc_2d71503ee10849e088000dc2e54b6ccf, sc_1a98cb92e1634dd99d8c17c363bb99e8, sc_2f907e9803904b87b72a16e8ad14ef3b, sc_a49b5154a1e944b290d48ba802aad137, sc_21c57bdee8d94269af945440ba1c1c84 |

양쪽 ANALYSIS 4/5/8절과11PNG 직접 확인. 잘못 추정한 `Adding a new project (Projects)` 경로 조회는 실패했으며 실제 `Creating a project (Projects)`로 정정해 읽었다. 로컬2880×1800을 MCP 표시1440×900과 비교하기 위해1/2정규화했다. PNG로 원본DPR을 확정하지 않는다.

관찰: 고객 폼은 고객 선택 없이 제목/팀, 전체 폼은 고객 선택·New Client·고객 이메일·Sample Client 안내. 생성 뒤 고객 문맥은 Overview/New Lead, 전체 최종 화면은 In Progress. 전체 상단 생성의 초기 단계가 In Progress인 이유/팀 편집/유효성/동명 제한/취소 정책은 미수록이다. 샘플 안내는 관찰된 문구이며 실제 문서/결제 자동 처리 근거로 쓰지 않았다.

## 구현과 명시한 목 정책

- `features/projects`에 타입/저장소/query hook/생성 hook/고객 선택/생성 모달/보드/생성 직후 Overview를 분리했다. 페이지는 `/app/projects`, `/:projectId`의 조합과 권한 분기. 기존 Dialog/고객 폼/고객 저장소·G17 팀을 재사용했다.
- 고객 상세 Projects +, 전체 New Project, 상단 New→Project, 열 내부 New Project를 연결했다. 고객 문맥은 해당 고객 고정, 전체는 기존 고객 선택 또는 G19 신규 고객 폼. 고객 이름/연락처는 같은 ID 원본에서 읽는다.
- 고객/상단 기본 New Lead, 열 내부는 선택한 열의 단계. 원본이 확정하지 않은 차이를 목 정책으로 명시했다. 빈 제목/공백/200자초과/타 workspace 고객을 거부하고 동일 이름은 별도 ID. 표시 placeholder는 저장 기본 제목이 아니다.
- G17의 기존3개 프로젝트 ID를 보존하고 실제 프로젝트 원본으로 승계했다. 새 프로젝트도 초대 선택지에 나타나며 같은 ID로 초대 수락 후 접근한다. 협업자는 배정 프로젝트만 보고 생성·고객·재무 접근을 받지 않는다. G18 간략 업무 화면의 Task 연결은 G25~27 범위로 남긴다.
- 팀 초깃값은 해당 workspace의 가입 Owner. 팀 선택 UI는 근거가 없어 새로 만들지 않았다. Project.memberIds와 초대 접근권한은 구분한다. Sample Client 문구는 해당 seed ID에만 표시하며 문서 수락/결제는 실행하지 않는다.
- 제출 UUID로 이중 클릭/동시 요청 한 건만 저장. 실패 입력 유지, 취소/이탈/세션·workspace 변경/시나리오 전환은 abort+generation+revision으로 늦은 저장 차단. 생성 활동은 생성 당시 이름/행위자/고정 시각 snapshot.
- New Client 하위 폼은 부모 제목 보존. 하위 저장은 고객 저장 확정이므로 부모 취소로 고객을 삭제하지 않는다. 하위 취소는 부모 고객/제목 유지. 생성 성공만 새 상세 또는 해당 보드로 실제 navigation.
- 저장값은 같은 탭 로그아웃 후 유지, 초안은 이탈/취소 시 폐기. 새로고침/새탭/Reset은 메모리 seed와 인증 초기화. query로 생성 위치/고객/열을 전달하며 직접 URL도 검증한다. read-error/write-error/slow/empty/denied는 재현 도구에서만 활성화하고 마지막 normal 복원.
- 목록/상세/고객별 목록/팀 초대/협업자 목록은 같은 원본을 공유한다. 보드·표 전환/단계 변경/태그/설정/업무 Task는 G22~27에서 이어간다. 그 경계의 안내를 구현 완료로 쓰지 않는다.

## 1차 검토 → 수정 → 2차 재검토

1차 코드/상태 검토: 외부 호출 없이 고객 원본 유효성·팀 초기값·프로젝트 ID·초대 선택 재검증·중복 제출/늦은 응답 확인. 테스트에서 고객 링크 이름에 장식용DC가 포함되어 찾지 못함→avatar aria-hidden. Project scenario의 중첩 label이 options까지 포함→명시 aria-label. 최초 캡처에서 사이드바 Projects가 과거 pending 경로→실제 경로 및 과거 경로 redirect 연결.

1차 시각 비교: 원본과11상태 비교. 모달 제목 중앙/입력 시작선/하단 Contact Support 잘림 수정. 2차에서 고객 선택 메뉴 초기 키보드 초점의 연한 배경+흰 글자 대비 문제 발견→초점/hover에서도 녹색 배경·명시 outline. 수정 후 대상 검사/캡처 재수행.

2차 코드/흐름 재검토: 저장 전·후 scope/generation, 초안 수명, 하위 고객 취소, create→G17→G18 같은 ID 접근, 협업자 범위, 고객/전체 표시 일치, 장식 텍스트 접근성, 320폭 실제 입력 경계 확인. 이 범위에서 재현된 동작 결함은 수정했다. 아래 미수록/시각/환경 대기는 별개다.

## 실제 명령과 검증 이력

FE/user-web, `eval "$(fnm env --shell zsh)" && fnm use 24.18.0`, `corepack pnpm`8.14.1.

- `typecheck`, `lint`, `test`, `build`: 현재 타입/lint 통과, unit17파일67/67, build 통과. build의 기존 chunk size 경고는 별도이며 실패가 아니다.
- unit3추가: 기존/새ID·동시같은UUID·고객선택·초기단계·같은이름별ID·팀초대연결, 하위고객확정/실패재시도/유효성, 취소/문맥/reset/협업권한.
- 최초 개발 대상14개:11통과3실패(고객 링크/Project scenario locator). `team.spec.ts`는 실제 파일명이 아니어서 이 실행에 G17 검사는 포함되지 않았다. 최초 결과를 보존한다.
- 수정 스크립트의 잘못된 cwd 경로로 FileNotFound 뒤 실행된 두 번째 G21 검사2/3. 경로 정정 후 세 번째 G21+초대 연결4/4.
- 최종 영향 검사: `playwright test tests/e2e/project-creation.spec.ts tests/e2e/clients.spec.ts tests/e2e/client-fields-images.spec.ts tests/e2e/invitations.spec.ts tests/e2e/team-settings.spec.ts tests/e2e/app-shell.spec.ts --workers=2 --reporter=list,json --output=/tmp/onehandsales-g18-g27/G21/dev-final` 개발30/30, 동일 목록에 `-c playwright.preview.config.ts` 빌드30/30.
- 마지막 초점 대비 CSS 수정 후 build·G21 대상 개발4/4·빌드4/4·12캡처 재수행 통과. 마지막 고객 선택 비교를 다시 직접 확인해 초점의 녹색 배경/흰 글자와 외곽선이 유지됨을 확인했다.
- 로그/JSON은 `/tmp/onehandsales-g18-g27/G21/`의 `*-first/second/third/final/visual`로 최초/재실행을 구분. Playwright JSON도 같은 임시 경로로 지정했다.
- 모든 검사는 실제 navigation/click/dblclick/keyboard. 고객/전체/열 생성→취소·back/forward·재진입, 실패후retry/slow취소, readerror/empty/denied/normal, 좁은화면·긴한국어/합성IME, 새로고침 인증 초기화, 직접 URL missing을 확인했다. OS IME를 실행했다고 쓰지 않는다.
- 네트워크 observer는 가로채기 없이 request/response/requestfailed/socket/console 기록. 최종30개씩 인증/업무/외부API0, 실패0, console0. 상세 합계는 아래 최종 추가 기록. 개발5175·빌드4175, 사용자5173 보존.

## 비교 캡처와 남은 차이

원본 경로는 위2개 flow 디렉터리의 PNG. 임시 `source/{client-01~05,project-01~06}.png`, `captures/` 같은 이름+`project-narrow.png`, `comparisons/*-side-by-side.png`/`*-difference.png`, `review/` 축소비교. `capture.mjs`, `compare.py`, `capture-report.json`에 실제 준비 조건/요청 기록. 마지막 캡처는1440×900, 좁은화면320×600, 고객Overview 하단scroll442, 최종보드scroll580. 원본 동일 스크롤값 확인불가이므로 관찰 구간 정규화다.

11쌍을 직접 보고 폰트/색/배치/문구/카드·입력·버튼·지원링크 비교 및 수정. 전체 완전 일치가 아니다. 원본 Joe Doe/JS/JD와 가상 Alex/DC, 고객 사진 미확보, 기존 G17 3개 seed와 원본1개/비어있음의 차이, 공통 헤더/아이콘·폰트 세부/모달 구분선/본문 세로 간격/보드 우측 scroll 정렬/하단 검증 도구 등 차이가 남는다. seed를 몰래 지워 원본과 같은 데이터라고 만들지 않았다. 목 고정 날짜는 원본 Today와 구별한다.

원본 팀 편집/제목 초기값/상단 생성 초기 단계/신규고객 하위 세부·모바일/키보드/원본DPR 미확인. 실제 OS IME·보조기술·Safari/Firefox 환경 미실행. 문서/결제/이메일/서버권한/시간대/영속·DB 질문은 후속 메모이며 실제 호출/구현하지 않는다.

## 5173 확인 순서

1. `/app/clients`→가상 Alex→Doe Company→Projects +→제목→생성→동일고객/초기NewLead/생성활동 확인.
2. Projects→New Project→고객/제목→취소·재진입, Sample Client 안내 범위 확인. +New Client→하위 취소/저장→부모 제목 유지→생성.
3. In Progress 열 +→같은고객/다른제목 생성→해당열. 검색/카드→동일상세, 뒤로/앞으로.
4. Project preview controls write-error/slow→입력 보존·재시도·Escape취소→normal. 좁은화면 폼 스크롤/키보드고객목록 확인.
5. Team→새프로젝트 선택 초대→로컬 초대 링크→가입수락→배정된 새프로젝트만 접근. 실제 메일은 보내지 않는다.

[G18~G27 진행표](G18_G27_RESULT.md)와 관련 G/R에 연결. G21만 로컬 커밋 후 G22 진행. push/배포/Backend/G28은 제외한다.

최종 네트워크 집계: 영향 개발30개80,815요청/빌드30개865요청, 마지막 CSS 수정 후 개발4개10,973요청/빌드4개70요청. 모두 실제 API/외부·요청실패·console오류0. 마지막12캡처 요청수는 임시 capture-report.json에 기록하며 위 집계와 합쳐 테스트 수로 세지 않는다.

### G22 연결·회귀

[G22 결과](G22_RESULT.md)에서보드/표를같은원본에연결하고날짜·금액·태그투영을추가했다. G21생성/중첩고객/취소/권한·G17초대/G18수락4개와G22조회3개개발/빌드각7개현재검증. 최초환경시간초과2건과재실행은별도기록,이전원본/환경대기유지.

### G27 최종 연결·회귀

[G27 결과](G27_RESULT.md)의 전체 회귀와 단일 연결 시나리오에서 같은 고객/필드/이미지/프로젝트/초대/작업/하위/댓글 ID를 확인했다. G26 활동 높이·스크롤은 G27에서15원본 상태를 재캡처/비교했다. 최초 실패와 당시 수치는 위에 보존한다. 현재 전체 검사143개씩 통과가 미수록 원본/서버 정책·시각 동일성·실제 OS 환경 완료를 뜻하지 않는다.


<a id="g21-r4-recheck"></a>
## G21 R4 재대조·보완 — 2026-11-27 KST

현재 판정: **구현 보완·로컬 검증 수행 / 엄격한 원본 동일성·실제 브라우저·미수록 정책 미완**. 이전 체크와 브라우저/시각 수치는 당시 이력이며 이번 실행 증거로 재사용하지 않는다.

| 네 기준 | 작업 전·후 대조와 영향 |
| --- | --- |
| FRONT_AGENT | 구조·컴포넌트·상태/데이터·목·접근성/레이아웃·한글 주석·테스트·엔지니어링 체크 적용. 생성 UI/hook/표시 모델, 생성 host/link, 성공 안내만 변경. 저장소·공통 Dialog·실제 API/BE/DB/ENV/의존성 변경 없음 |
| 명세·선행 | G21·G01/G17/G19·R03, R4 관찰5/남은 분석2와 공통12기준 대조. 고객 고정·선택·초기 단계·Sample 안내·독립 고객 생성·중복/취소·같은 ID 연결을 확인 |
| 코드·소비 | 고객→프로젝트 생성과 전역/열 생성, 하위 New Client, 고객 상세 프로젝트 목록, 보드·상세·기존 팀 초대 저장소의 같은 ID를 검증. G19/G20 DOM20개 회귀 포함 |
| Flow·원본 | 고객 경로 dd29b56e-cc30-4875-8f7b-302ca3909d05 01~05 / 목록 경로 ddea1540-3c0b-4e00-8805-12b4adc290c1 01~06. MCP11단계 재조회·원본11PNG 직접 확인·ANALYSIS 단계 ID/파일 순서 일치. PNG2880×1800, MCP1440×900; 실제 CSS viewport/DPR 미확인 |

### 관찰 대응과 보완

- F021-O01: 고객 경로의 고객 입력 없음·제목/팀·외곽 닫기·Support 유지. 팀 이니셜을 이름 앞 두 글자에서 단어 첫 글자로 보완했다. 가상 소유자 표시를 원본 Joe Doe로 강제로 바꾸지 않았다.
- F021-O02: 생성 상세의 6탭·고객 링크·활동·Tasks/Documents·청구/비용/시간/내부 노트 소비를 확인. 실제 고객 이니셜 규칙·인물 파일은 미확인이다. 기존 다른 시점 seed의 업무/시간 데이터를 원본 새 생성 상태와 혼합하지 않는다.
- F107-O01: 기존 고객/기본 이메일 두 줄·+New Client·부모 제목 보존 유지. 잘못된 화살표 문자 대신 봉투 SVG, 펼침 방향 아이콘·빈 선택값 회색을 보완. SVG 원본 자산 동일성 인증은 아니다.
- F107-O02: Sample ID에만 노란 안내와 조건부 높이, placeholder/입력값 구분 유지. 실제 문서 수락/결제는 실행하지 않는다.
- F107-O03: 열 내부 생성은 해당 단계, 전역/고객은 New Lead인 기존 목 정책을 유지했다. 관찰된 In Progress를 모든 생성의 기본 상태로 확정하지 않는다.
- F021-A01/F107-A01: 생성 제목 기본값·팀 변경/권한·초기 단계 원인·오류/하위 폼 중간 화면과 폰트/정밀 배치 분석은 대기다.

비교용 절반 좌표에서 모달 좌측490/폭460/상단60, 입력 좌측530/폭380/높이40, CTA 좌측510/폭420/높이46, 팀 아바타26×26이다. 고객 모달 하단 약501, 전역 빈 폼610, Sample 안내 포함718이며 기존 CSS의 조건부 높이/여백과 대조했다. 실제 렌더 측정은 하지 않았다. 정확한 내부 폰트·weight·자산·blur·모든 줄바꿈/색/픽셀은 미완이다.

### 결함·검증·재검토

신규 DOM6개 최초 **4실패/2통과,22.21초**: 취소 시 hash/state 유실, 조합 Escape 미방어, 필수 오류의 초점/aria 연결 없음, 뒤로가기 성공 안내 재생. 생성 query만 제거하며 나머지 주소/state를 보존하고, 조합 Enter/Escape·하위 폼 전환 초기화·동일 필수 검증/초점·해당 객체 및 POP 제외 성공 안내로 보완했다. 첫 두 글자 아바타와 선택창 표시도 원본 대조에 따라 수정했다.

최종 **4파일32/32,59.85초**: G21 DOM6 + G19 DOM10 + G20 DOM10 + project store6. 두 진입점·열 생성·실패 재시도/중복·지연 요청 이력 취소·독립 고객·필드/이미지·초대 ID 소비를 포함한다. app/node 타입(noEmit/incremental false)·전체 ESLint 통과, Vite 메모리 빌드1976모듈/3출력8.07초 통과. 기존 Browserslist 데이터 경고 유지. diff 공백과 기존 문서/색인/R4 링크 정합성을 검토했다.

C01 근거/촬영 조건, C02~08 구성·문구·폰트/치수/색/자산, C09~11 입력·저장/취소·전환, C12 고객/팀/프로젝트 소비를 재대조했다. 구현 결함은 수정했지만 시각·환경 대기를 완료로 올리지 않는다.

### 미확인·미실행과 영향

연결 문서 세션 없음. 자동 산출물 금지 기준에 따라 브라우저 프로필·캡처·임시 스크립트/보고서를 만들지 않았다. 실제 브라우저 E2E·native dialog/OS IME·좁은 폭/스크롤·console/network·픽셀 비교는 미실행이다. DOM의 대체 dialog·합성 composition 통과는 이를 대신하지 않는다. 실제 API 요청 수는 null/not_observed이다. 원본 미수록 정책과 폰트/자산 부족은 엄격한 동일 재현 미완으로 유지한다. 다음은 승인된 G22이며 G25·실 API·원격 push·배포는 범위 밖이다.
