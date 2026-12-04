# G31 — 작업 템플릿 적용 실행 결과

> 현재 결과는 [전체 연결 재검토](#g30-g31-final-review)를 기준으로 읽는다. Goal별 당시 결과와 과거 검증을 현재 증거와 구분한다.

2026-11-22 KST. 상태: 관찰 범위 목 구현·누락 보완·두 차례 검토·G30 연결 회귀·시각 비교 수행; 자료·시각·환경 대기.

## 시작 기준과 근거

G30 로컬 커밋 `12b20736` 완료와 clean 상태 확인 후 G31 코드를 시작했다. G30 커밋을 amend하지 않는다. 이전 G28 `dc631acf`/G29 `f14542e0` 및 G01·G21·G25~G30 원본 저장소/권한/실제 이력을 대조했다. 기존 127.0.0.1:5173 PID59363과 사용자/임시 자료를 보존한다. 적용 지침·누락 문서/우선순위는 [G30 결과](G30_RESULT.md)와 동일하며 Decision006·현재 사용자 범위가 우선이다. Backend/API/DB/실제 인증·외부 연결은 없다.

R06 보완은 G30 전에 두 Goal의 소비 범위로 수행했다. Gummble batch의 `Tasks/Adding a task (template)` `d348e200-5e48-4825-a646-69a6741e85d8`7단계, 해당 ANALYSIS 및 원본PNG7장을 직접 확인했다. G31 착수 때 별도 새 MCP 조회를 했다고 쓰지 않으며 동일 요청에서 확보한 근거를 사용했다. App Bonsai Web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`/bonsai-web, 재확인 카탈로그Latest/2146·642screens. 촬영일·서비스 빌드·실제 viewport/DPR은 미확인이다.

| 단계 | Screen ID | 관찰 및 적용 경계 |
| --- | --- | --- |
| 01 | `sc_fd79ede42b9843aca369d4e929c4272c` | 전체 보드·기존 Initial Chat/In Progress |
| 02 | `sc_118bf693c6174ae4b7e209fb1221a5ad` | Add from a task template 진입 힌트·기존 작업 Done; 상태 변경 과정 미수록 |
| 03 | `sc_0b8ddeccb45b4c09aac0680c15f68ca9` | Select Task Template, 두 선택 전 |
| 04 | `sc_8f8c685485c6437184cf778ab3ac510b` | Default Task만 선택·연한 버튼; 실제 disabled 속성은 미확인 |
| 05 | `sc_de382cd5fbb94d6ca3ebcf1647b1919a` | Consulting Project까지 선택·Create New Tasks |
| 06 | `sc_dcb91b20475d4ba791eedac5320b320b` | Update company guideline/To Do/No due date 새 카드·성공 안내 |
| 07 | `sc_3eef549a1670486daf06221156e198bc` | 새 카드 Feb09; 기한 편집 과정/연도·시간대는 미수록 |

MCP 원본 응답 `/tmp/onehandsales-g30-g31/mcp-sources.json`, 정규화 `source/apply-01~07.png`. 원본은 `bonsai_analysis/flows/Tasks/Adding a task (template)/screens/`. 2880×1800 PNG를 MCP 메타데이터1440×900 비교 좌표로 정규화했다. 실제 DPR=2라는 뜻이 아니다. 원본 태스크 그림/placeholder를 실제 정의 seed로 쓰지 않았다.

## 구현·목 선택·상태 수명

- 전체/프로젝트 보드의 아이콘은 `applyTemplate=new`, 필요 시 `templateProject=<id>`의 로컬 이력으로 진입한다. 수정키 새 탭 동작을 보존하고 빠른 연속 클릭은 한 이력만 만든다. 프로젝트 보드 진입은 현재 프로젝트를 미리 선택하는 목 가정이며 전역 진입은 미선택이다. 관찰 tooltip을 hover/키보드/Escape로 제공한다.
- 선택지는 G30 TemplateStore와 G21 ProjectStore의 현재 같은 workspace/접근 허용 ID를 사용한다. 이름이 같아도 ID로 구분하고 동명 선택지는 순번을 덧붙인다. 두 항목 미선택·빈 템플릿·사라진 템플릿·배정 밖/없는 프로젝트에서는 생성할 수 없다. 버튼 색에서 원본의 HTML 검증 속성을 추정하지 않고 필수 선택 검증을 목 정책으로 정했다.
- 저장된 템플릿 snapshot의 **전체 구성 작업을 한 번에 생성**한다. 하나의 항목/관계/파일이 유효하지 않거나 실패·취소·문맥 변경이면 전부 생성하지 않는다. TaskStore의 `createBatch`는 저장 직전까지 원본/프로젝트/revision·접근·scenario와 AbortSignal을 검사한다. 템플릿/프로젝트 저장소 버전이 진행 중 바뀐 경우 다른 항목 변경도 보수적으로 재확인을 요구한다.
- 각 실제 작업은 새 작업 ID, 하위는 새 subtask ID/parentTaskId, 첨부는 새 file ID를 갖는다. 제목·설명·파일 이름/불변 Blob·하위 제목을 복사한다. 실제 작업은 안정된 `To Do` 상태 ID, 담당자 없음, 기한 없음, 하위 미완료/미배정, 활동/댓글 없음으로 시작한다. 템플릿 하위의 체크값을 실제 작업 완료로 복사하지 않는 목 정책이다.
- 같은 submission ID는 성공 세트를 재사용하며 더블클릭·같은 실패 재시도로 중복 생성하지 않는다. 다시 모달을 열어 적용하거나 선택을 바꾸는 새 의도는 별도 세트다. 기존 성공 세트의 작업이 보관/삭제된 뒤 과거 submission을 다시 실행해도 부활시키지 않는다. 서버 idempotency/API 계약이 아니라 프론트 내부 목 경계다.
- 원본 정의와 적용된 작업, 반복 적용 결과 사이의 가변 배열/하위/설명/파일 메타데이터는 분리한다. Blob 바이트만 불변 참조를 공유하며 Object URL은 카드/미리보기 표시 수명마다 별도로 생성·해제한다. 생성된 작업은 기존 전체/프로젝트 보드·동일 ID 상세·요약에 즉시 연결된다. 상세의 복사된 파일은 로컬 미리보기만 제공하고 일반 Add File은 기존 미제공 안내를 유지한다.
- 적용 결과의 제목/하위/상태 변경·완료·보관·삭제는 원본 정의와 다른 세트를 변경하지 않는다. 템플릿 이름/작업/첨부 수정도 기존 실제 작업을 덮지 않는다. 기존 Initial Chat의 상태·기한·시간·금액·프로젝트 기록을 적용으로 변경하지 않는다. `Feb09`는 자동 기한이 아니다.
- 취소/Escape/이력 이탈은 진행 적용을 abort하고 선택 초안을 폐기한다. Cancel creation은 선택을 유지하며 다시 생성 가능하다. 실패는 선택/오류를 유지하고 명시적 재시도한다. 취소 후 앞으로 재진입은 새 초안이다. 원래 필터/검색/hash와 이력을 보존한다. 결과가 필터에 가려져도 생성 개수와 `View project tasks`로 실제 결과를 찾는다. 토스트만으로 성공 처리하지 않는다.
- 같은 탭 로그아웃은 저장 정의/작업 유지·초안/피드백 제거. 새 탭·새로고침·Reset은 인증과 각 저장소를 초기화한다. 목 역할: 템플릿 정의는 owner 편집/멤버 조회, 적용은 기존 작업 생성과 같이 접근 허용 프로젝트에 한정하며 협업자도 배정 범위를 넘을 수 없다. 실제 Bonsai 권한 확정이 아니다.

## 두 차례 검토·누락 보완

1차 검토는 G31 완료 조건과 R06·원본7상태를 실제 TaskBoard/TaskStore/프로젝트/TemplateStore와 대조했다. 기존 진입점이 미제공 안내에 그친 부분을 실제 선택/적용/복귀로 교체했다. 일괄 적용 실패 경계·재실행 중복·오래된 원본/접근·복사된 첨부 상세·ID 독립성·원본0개 작업의 누락을 보완했다. 이력/텍스트·시각·permission·retry 및 필요한 회귀 검사 항목을 분리했다.

G30 파일 카드와 G31 실제 작업 파일이 별도 기능을 서로 import해 순환하지 않도록, 표시 전용 LocalImageCard를 공통 UI로 이동하고 기존 G30 export/작성을 유지했다. task-template가 tasks의 공개 저장소 경계를 사용하며 tasks는 template feature를 import하지 않는다. Blob이 포함된 작업 반환/완료/편집에서 가변 데이터만 복사하는 copyTask를 사용한다. 기존 필드 저장은 첨부를 입력 초안에서 덮지 않고 현재 저장 원본의 첨부를 보존한다.

2차 검토는 새 단위/브라우저 결과와 실제 비교 캡처를 대조했다. 원본의 선택 placeholder/화살표/템플릿만 선택한 연한 버튼/진입 tooltip 누락을 보완했다. G30에서 고친 연속 클릭 시 취소 버튼 이동 결함을 적용 모달에서도 막기 위해 제출 버튼 위치와 취소 위치를 고정했다. 캡처 과정에서 저장 성공 뒤 목록의150ms 재조회가 끝나기 전에 찍힌 상태를 발견해 실제 카드의 Done/Feb09까지 기다린 뒤 다시 캡처했다. 이 캡처 준비 문제를 적용의 자동 상태/기한 변경으로 해석하지 않았다.

자료 부족(실제 권한·복사/보관·영속성·모바일 원본)과 구현 누락은 구분한다. 수정 가능한 이번 범위 누락은 코드·검증을 보완했으며 후속 반복/Gantt/일반 파일 시스템으로 확대하지 않았다. G30 연결 보완은 이번 G31 커밋에 포함하고 G30 결과에 추가 연결한다.

## 실행 기록과 최초 실패

위치 `FE/user-web`. Node24.18.0/pnpm8.14.1, `eval "$(fnm env --shell zsh)" && fnm use 24.18.0 && corepack pnpm …`. 임시 자료 모두 `/tmp/onehandsales-g30-g31/G31/`; `_evidence`를 생성하지 않았다.

- 구현 소스 첫 typecheck/lint 통과; 새 테스트 포함 typecheck/lint 통과. 로그 typecheck-first/tests/final.log·lint-first/tests/final.log.
- 단위 전체 첫99/100: 기존 불변성을 비교할 때 TaskView의 표시용 projectName/assigneeName을 Task 원본과 직접 비교한 시험 오류. 양쪽 동일 Task 원본 snapshot을 대조하도록 정정 후100/100(23파일). unit-first.log·unit-second.log를 각각 보존한다.
- 첫 개발 적용 검사2/3: 비동기 G26 완료 checkbox에 `.check()`의 즉시 상태 확인을 사용해 실패. 실제 클릭 후 저장된 완료 상태를 기다리도록 수정했고 G30·G31 연결8/8 통과. 기존 G26이 사용하는 확정 후 표시 정책을 임의 optimistic UI로 바꾸지 않았다. dev-first.log/json·dev-second.log/json 보존.
- 개발 영향·빌드 전체·최신 시각 변경 후 영향 검사는 아래 최종 절에 기록한다. 기존 테스트 통과 수는 이번 결과로 대신하지 않는다.
- 원본 비교 캡처 첫9개, 저장 후 목록 상태 준비를 명시한 재캡처9개 성공. capture-first/final/checked.log, capture-report.json. Network interception/navigation mock 없음.

## 시각 비교·잔여

구현 `G31/captures/apply-01~07.png`, `copied-details.png`, `narrow-apply.png`; 좌우 비교 `G31/comparisons/apply-01~07.png`, 전체 조건 `capture-report.json`. Chromium1440×900 DPR1, 좁은320×600. 중앙 모달은 정규화 폭460px/top60, 헤더24/32px, 본문18/24px, 선택16/22px·40px, CTA46px, 여백40/20px를 비교 추정값으로 사용했다. 정확한 원본 폰트/수치로 단정하지 않는다.

기존 canonical 작업3개/프로젝트명을 보존하여 원본의 한 Initial Chat/Consulting Project와 카드 수·행 위치·문구가 다르다. 출처가 다른 캡처의 ID를 합치거나 기존 데이터를 지우지 않았다. 원본02의 Done은 캡처 준비에서 사용자가 기존 상태 picker로 변경한 별도 행동이다. 원본07의 Feb09 역시 적용 직후 무기한 상태를 캡처한 다음 사용자가2024-02-09로 직접 편집했다. 2024는 기존 목 기준 연도이며 원본 연도 확인을 뜻하지 않는다.

남은 차이: 정확한 원본 폰트/가중치·일부 아이콘/공통 셸 avatar, canonical 데이터·상태 정의 색상, 원본 성공 안내의 일부 배치/아이콘과 추가 프로젝트 복귀 링크(생성 개수는 스크린리더용 텍스트), 네이티브 select 목록 렌더링, 원본 모바일 미수록. 320px에서 긴 선택값은 native select의 한 줄 표시 폭에 잘리며 펼친 목록에서 전체 항목을 확인한다. 제목·설명·입력/CTA 경계는 캡처와 실제 bounding box로 확인했다. 추가 복귀 링크는 필터에 가려진 생성 결과를 찾기 위한 목 UX다. G30의 그라디언트 원본 첨부/모달 전체스크롤 차이는 유지한다. 전체100% 일치나 서비스 출시 완료로 보고하지 않는다.

실제 OS 한글 IME/보조기술/Safari·Firefox/실기기 미검증. 합성 composition·CSS 확대/Chromium 키보드를 실제 OS 검증으로 쓰지 않는다. 실제 서버 권한·일괄 트랜잭션/중복 정책·파일 영속/업로드/삭제 cascade·알림은 후속 질문이고 이번에는 연결하지 않았다.

## 미리보기 확인 순서

1. http://127.0.0.1:5173/app/tasks?tab=Templates → Continue as Alex → 이름 있는 템플릿 생성 → 구성 작업2개·설명·로컬 이미지·하위 항목을 Save Task로 저장.
2. Tasks 탭 → New Task 옆 적용 아이콘 → 템플릿만 선택 → 프로젝트 선택 → Create New Tasks. 같은 제목이어도 별도 카드/ID가 생긴다.
3. 새 카드 상세의 설명·이미지·하위 미완료/미배정·No due date 확인. 템플릿의 하위 체크를 실제 완료로 복사하지 않는다.
4. 템플릿 수정 후 다시 적용. 이전 카드 제목/첨부는 유지되고 새 세트만 최신 정의를 사용한다. 실제 작업 편집·Done·Archive·Delete 후 다른 세트/템플릿 유지 확인.
5. write-error/slow 시나리오로 선택 보존·재시도·Cancel creation·뒤로 복귀를 확인한 뒤 normal로 복원한다. 프로젝트 보드에서는 현재 프로젝트 미리 선택·원래 검색 조건 복귀·View project tasks를 확인한다.
6. 새 탭/새로고침은 초기화, 같은 탭 로그아웃·재로그인은 저장값을 유지한다. 적용 자체로 기존 작업 상태/기한/시간/금액이 바뀌지 않는다.


### 2차 검토에서 추가 발견한 직접 URL 복귀 결함

프로젝트 선택/검색 복귀와 새 탭 검사를 추가해, `?applyTemplate=new#template-selection` 직접 진입 후 닫기에서 hash가 사라지는 결함을 재현했다. `setSearchParams`로 적용 query만 지우려 했지만 React Router의 search-only 이동이 hash도 제거했다. 직접 진입 닫기는 pathname/search/hash를 명시하여 필요한 두 query만 지우도록 수정했다. 이력이 있는 진입은 원래 뒤로 가기 정책을 유지한다. 개발 영향 검사의 최초 실패와 수정 뒤 재실행은 따로 기록한다. 이 결함을 다음 Goal에 미루지 않는다.


## 최종 검증 결과와 재검토 판정

G30 정의 → 전체 구성 작업 적용 → 실제 상세/프로젝트 보드 → 원본과 복사본의 독립 수정/완료/보관/삭제 연결을 실제 navigation으로 검증했다. 직접 진입 hash 유실은 수정 후 개발/빌드에서 통과했다. G30의 이력·실패·파일·초안·workspace/로그아웃 검사를 함께 실행해 공통 이미지 UI 이동의 회귀도 확인했다. 이번 범위에서 발견한 수정 가능한 누락·결함은 보완 후 재검토했고 원본 자료·환경 대기는 분리한다.

| 검사 | 실제 결과와 로그 |
| --- | --- |
| 최종 typecheck · lint | 통과, typecheck-final-style.log · lint-final-style.log |
| 단위 전체 | 첫99/100(시험 비교 객체 오류), 수정 후100/100·23파일, unit-first.log · unit-second.log |
| 개발 영향 범위 | 13파일57/58·hash 복귀 결함, dev-affected.log/json |
| 수정 후 개발 대상 | G30 작성5 + G31 적용4 = 9/9, dev-fixed.log/json |
| 빌드 전체 | 수정 전160/161·동일 hash 결함, build-all.log/json |
| 최신 빌드 | 통과, build-final-style.log; 500kB chunk 경고는 남아 있으며 범위 밖 번들 재구성은 하지 않음 |
| 최신 빌드 영향 범위 | G30 작성5 + G31 적용4 = 9/9, e2e-final-style.log · build-final-style.json |
| 기존 5173 캡처 | 최종9장·원본7상태 비교, capture-final-style.log · capture-report.json |

실행 명령은 `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`와 `pnpm exec playwright test [파일] --workers=2 --timeout=90000 --reporter=list,json`이다. 빌드는 `-c playwright.preview.config.ts`, 전체는 파일 제한 없이 실행했다. 개발 영향13파일은 task-template-writing/application, tasks, subtasks, task-comments, task-status, task-lifecycle, project-creation, project-settings, project-views, g18-g27-journey, app-shell, foundation이다. 실제 최초 실행/timeout 옵션·결과는 각 로그와 JSON에 보존했다. `PLAYWRIGHT_JSON_OUTPUT_FILE` 및 `--output`은 위 /tmp 하위에 지정했다. 최종 최신 빌드는 전체161개를 다시 돌린 것이 아니라 수정 영향9개를 실행했다. 최초 전체 통과로 합산하지 않는다.

최종 시각 재검토에서 적용 힌트가 DOM 표시 검사에는 통과해도 실제 화면에서는 보이지 않는 결함을 발견했다. 캡처의 blur/hover 준비만 보정해도 해결되지 않아 부모 `.task-new-group`의 `overflow:hidden`이 툴팁을 잘라내는 원인을 확인했다. 해당 적용 버튼 그룹에서만 overflow를 열고 양끝 버튼 radius를 유지했다. 원본에 맞춰 버튼 폭56px·힌트14/20px·40px 높이를 추정 보정했으며 좁은 폭에서는 그룹 왼쪽에 정렬했다. 실제 `elementFromPoint`로 페인트/잘림을 확인하는 데스크톱·320px 검사와 키보드 Escape/포커스 검사를 보완했다. 수정 전 이미지는 `before-tooltip-fix/captures-apply-02.png` 및 `comparisons-apply-02.png`, 수정 후는 기존 comparisons/apply-02.png다. 최신 capture/compare 스크립트와 비교 이미지 경로는 위 /tmp 아래다.

- dev-first: 관찰 3개, 요청 7604건, 실제 API/외부 0건, 실패 요청 0건, console/page 오류 0건.
- dev-second: 관찰 8개, 요청 19011건, 실제 API/외부 0건, 실패 요청 0건, console/page 오류 0건.
- dev-affected: 관찰 58개, 요청 173087건, 실제 API/외부 0건, 실패 요청 0건, console/page 오류 0건.
- dev-fixed: 관찰 9개, 요청 22817건, 실제 API/외부 0건, 실패 요청 0건, console/page 오류 0건.
- build-all: 관찰 161개, 요청 6967건, 실제 API/외부 0건, 실패 요청 0건, console/page 오류 0건.
- build-fixed: 관찰 9개, 요청 165건, 실제 API/외부 0건, 실패 요청 0건, console/page 오류 0건.

네트워크를 차단/가로채지 않고 관찰했다. 같은 origin의 정적 자산/개발 HMR과 실제 API를 구분한다. 모든 검사 context는 종료되며 기존 미리보기의 정상 기본값과 PID59363을 보존했다. 실패 재현 시나리오는 테스트 context에 한정했다. Backend/DB/실제 인증·서비스 호출·push·배포·_evidence 생성은 없다.

### 툴팁 추가 보완의 최종 재검증

부모 overflow 결함 수정 뒤 개발 해당 흐름1/1·빌드 연결9/9를 수행했다. 원본 힌트 크기·버튼 폭과 좁은 화면 정렬을 추가 보정한 최신 빌드에서도 연결9/9가 통과했다. typecheck-final-style.log·lint-final-style.log·build-final-style.log 및 e2e-final-style.log/build-final-style.json을 최종 결과로 삼으며 이전 실행 기록은 그대로 보존했다. 데이터/저장 코드에는 후속 변경이 없어 단위100/100은 동일 구현에 대한 검증이다.

- dev-tooltip: 관찰 1개, 요청 3799건, 실제 API/외부 0건, 실패 요청 0건, console/page 오류 0건.
- build-tooltip: 관찰 9개, 요청 168건, 실제 API/외부 0건, 실패 요청 0건, console/page 오류 0건.
- build-final-style: 관찰 9개, 요청 168건, 실제 API/외부 0건, 실패 요청 0건, console/page 오류 0건.
- 최종 5173 캡처9장: Chromium 148.0.7778.96, 요청1904건·실제 API/외부0건·실패0건·console/page 오류0건. capture-final-style.log, capture-report.json.

<a id="g31-r4-recheck"></a>
## G31 현재 재검토 — 2026-11-27 KST

판정: **R4 구성·동작 대조와 발견 결함 보완; 부분 완료**. 현재 시작 HEAD `3a4b82b4`(G30), clean. 과거 결과와 현재 실행을 분리한다. 엄격한 시각 동일성·실제 브라우저·원본 미수록 정책은 미완이며 G19~G29의 잔여도 보존한다.

### 네 기준·범위·원본

- FRONT_AGENT/Decision006 및 관련 아키텍처·상태·목·컴포넌트·접근성·주석·테스트·검토 기준, G31/R06 적용 소비 범위, 실제 TemplateApplyHost/TaskTemplateLink/TaskBatchFeedback와 AppShell/TaskStore/createBatch/ProjectStore/TemplateStore를 대조했다. G30와 공통 Dialog·이전 고객/프로젝트 코드도 영향 경계를 확인했다.
- Gummble Flow `d348e200-5e48-4825-a646-69a6741e85d8` 재조회, **Adding a task (template) 01~07 기존 원본 PNG 7장 직접 확인**. 화면 ID: 01 `sc_fd79ede42b9843aca369d4e929c4272c`, 02 `sc_118bf693c6174ae4b7e209fb1221a5ad`, 03 `sc_0b8ddeccb45b4c09aac0680c15f68ca9`, 04 `sc_8f8c685485c6437184cf778ab3ac510b`, 05 `sc_de382cd5fbb94d6ca3ebcf1647b1919a`, 06 `sc_dcb91b20475d4ba791eedac5320b320b`, 07 `sc_3eef549a1670486daf06221156e198bc`.
- R4-F129-O01/O02/O03 구성·전환 대조: 기존 Initial Chat의 Done 이동은 중간 조작 미수록, 두 빈 Select의 진한 버튼→템플릿만 선택한 연한 버튼→두 선택 후 진한 버튼, 생성 직후 To Do/No due date/성공 안내와 후속 Feb09를 구분한다. Feb09·기존 작업 완료를 적용의 자동 효과로 구현하지 않았다.
- 원본은 좁은 460px 추정 중앙 모달, Select Task Template, 설명·Template Name·Project·Create New Tasks·지원 링크·외부 닫기, 오른쪽 아이콘의 Add from a task template 안내다. MCP1440×900/PNG2880×1800이며 정확한 CSS viewport·DPR·폰트·원본 DOM은 미확인이다. 작은 차이도 완료로 보지 않는다.

### 발견·보완 및 기존 목 선택

1. 진입 링크가 외부 history state를 덮고 직접 닫기가 모두 지우던 결함을 재현·수정했다. query/hash를 유지하고 적용 소유 표식만 제거한다.
2. 적용 실패 후 오류 접근성 연결·초점과 진행 취소 후 선택 필드 초점이 빠져 보완했다. 실패·취소 후 선택 ID를 유지하며 같은 이력 재진입·뒤로가기의 늦은 적용은 폐기한다.
3. 성공 안내의 체크 아이콘을 추가하고 원본 문구 하나로 표시했다. 기존 프로젝트 이동 링크는 성공 문구 자체에 연결하고 접근 가능한 이름 View project tasks를 유지했다. 글자 16/22·하단90px은 정규화 추정 보완이며 실제 픽셀 검증은 아니다.
4. 템플릿 선택/대상 ID·snapshot 검증, 원자 복제·별도 ID, 목 접근 필터·일괄 실패와 의도별 idempotency는 현재 구현을 재검증하고 유지했다. 저장소나 공통 Dialog는 수정하지 않았다.

복사 정책은 **목 선택**이다. 제목·설명·첨부 이름/불변 Blob·하위 제목을 복사하고 작업/하위/첨부 ID는 새로 발급한다. 작업 To Do·기한 없음·미배정, 하위 미완료·미배정, 활동/댓글 없음이다. Blob 외 가변 원본을 공유하지 않는다. 파일은 로컬 목이며 실제 업로드/다운로드/스토리지 호출이 아니다. 의도적인 재적용은 새 submission, 동일 의도 중복 클릭·실패 재시도는 한 세트만 허용한다.

### 현재 검증

- 최초 새 DOM5개에서 URL state 유실·오류 초점/연결 누락을 재현했다. 나머지 실패에는 slow 조회 완료 전 선택과 프로젝트 화면에 없는 테스트 제어 선택이 포함되며 제품 결함과 구분했다. 중간 12/14 실패 2건은 예상 오류 문구·테스트 제어 위치를 수정했다.
- 최종 **4파일 17/17, 39.35s**: 적용 App DOM5 + 적용 store3 + G30 작성 DOM6 + 프로젝트 연결3. 저장 실패·재시도·중복 클릭/의도적 반복, 취소, 새 entry·뒤로가기·권한 변경 중 늦은 요청 폐기, 빈 템플릿·다른 workspace 프로젝트 차단, 조회 실패 재시도, 프로젝트 기본 선택, 툴팁 Escape를 검사했다.
- store 검사는 서로 다른 작업/하위/첨부 ID, 복사 기본값, 템플릿 수정↔생성 작업 수정 독립성, 보관·삭제 후 원본/다른 적용 결과, 기존 프로젝트와 모든 기존 작업의 값 보존, 원본/프로젝트/권한/세션 변경 및 reset을 확인했다.
- app/node TypeScript noEmit·전체 ESLint·Vite 메모리 build **1976 modules / outputs3** 통과. Browserslist 지원 데이터 노후 안내는 남았다.
- 실제 브라우저 검증은 미수행이다. 연결된 document-control 세션 및 확인한 로컬 CDP listener가 없고 새 브라우저의 프로필·캐시 자동 생성을 허용하지 않는 이번 산출물 제한을 지켰다. jsdom/native-dialog 대역은 native 초점·select 메뉴·OS IME·스크롤·이미지 디코딩·모바일·네트워크 관측 증거가 아니다.
- 기존 원본/증거는 변경하지 않았고 screenshot/trace/report/log/임시 스크립트 등 새 검증 산출물은 만들지 않았다. 결과는 표준출력·메모리 및 기존 문서에만 반영했다.

### 미확인 사유·영향

- R4-F129-A01: 목록 전체 옵션·파일/하위/담당자 복사·반복 적용·활성 조건·후속 기한 원인·완료 전환은 원본 미수록이다. Gummble의 현재 7장도 추가 전환을 제공하지 않으므로 목 정책을 Bonsai 사실로 확정하지 않는다.
- 실제 브라우저 및 촬영 조건/원본 DOM 부족: 시각·native 입력·스크롤·확대·파일 실제 표시 검증 미완이다. 관찰된 선택 박스는 native select로 구현한 목 선택이며 펼친 메뉴의 동일성은 미확인이다.
- 생성 결과를 프로젝트로 여는 링크는 기존 목 편의 동작이다. 원본 성공 문구를 클릭할 수 있는지 확인한 것은 아니다.
- 이번 승인 범위는 G31까지이며 다음 전체 연결 검토만 수행한다. G32/R07·API/BE/DB·push·배포는 하지 않는다.

<a id="g30-g31-final-review"></a>
## G30–G31 전체 연결 재검토 — 2026-11-27 KST

G30 `3a4b82b4` → G31 `3d5916c0`를 별도 로컬 커밋한 뒤 네 기준을 다시 대조했다. **발견한 재현 가능 결함은 보완했으나 엄격한 원본 동일성·실제 브라우저·원본 미수록 정책까지 완료한 상태는 아니다.**

### 연결 검토와 추가 보완

- 템플릿 작성(이름/제목/설명/로컬 파일/완료 표식이 있는 하위 항목2개 + 별도 구성 작업1개) → 같은 프로젝트에 두 번 적용(총 작업4개) → 첫 세트의 제목·하위 제목·담당자·댓글·완료 → 보관·삭제 → 다른 세트/원본 재진입을 하나의 실제 앱 DOM 흐름으로 검사했다.
- 전체 보드·프로젝트·상세·시간 탭에서 같은 생성 작업 ID/하위 ID/댓글 ID를 확인했다. 원본 템플릿 ID와 생성 작업 ID는 다르며 반복 적용의 작업·하위·파일 ID 독립성은 store 검사와 함께 확인했다.
- 부모 Done은 두 번째 하위를 자동 완료하지 않고, 하위 완료는 부모를 자동 완료하지 않는다. 실제 생성 작업의 수정은 템플릿·다른 적용 결과에 영향을 주지 않는다. 원본 템플릿의 제목/파일을 나중에 수정해도 이미 생성한 작업의 제목·로컬 첨부는 유지된다.
- 보관/삭제는 지정한 첫 세트 ID만 제거한다. 다른 적용 세트는 To Do·미배정·미완료 하위·원래 설명/파일·댓글 없음으로 유지한다. 원본 템플릿 구성은 보존된다.
- 기존 고객 링크·프로젝트 ID·기존 Initial Chat 두 ID·시간 행 링크와 전체 시간 표시를 전후 비교했고 **기존 합계 $20.04**를 보존했다. 새 생성 작업은 기존 시간 기록을 가져오지 않는다.
- 추가 결함2건을 실패 검사로 재현하고 수정했다. G30 빈 템플릿 생성 후 사라진 진입 버튼 대신 New Task로 초점 이동, G31 선택지 조회 실패의 재시도 성공 후 사라진 Retry 대신 Template Name으로 초점 이동이다. 공통 Dialog와 고객/프로젝트/TaskStore는 변경하지 않았다.
- 연결 검사 최초 실패는 실제 Unassigned에 대한 테스트 예상 문자열 Assign 불일치였다. 이를 고친 연결 검사에서는 데이터 결함이 없었다. 초점 재현 실패(작성1/6, 적용1/5)와 수정 후 결과를 별도로 보존한다.

### 네 기준의 최종 판정

| 기준 | 이번 확인·조치 | 남은 한계 |
| --- | --- | --- |
| FRONT_AGENT·하위 규칙 | feature/UI·hook·store 책임 유지, 새/변경 함수 한글 책임 주석, 접근성·취소/이탈·목 경계·검토 준수 | 실제 브라우저·OS 입력·보조기술 미수행 |
| 갱신 Goal·R06 | G30의 두 Save·초안/첨부, G31의 선택 ID·복사/새 ID·중복 의도 구분과 전체 연결 대조 | R06 전체 완료 아님; 원본 미수록 정책은 목 선택 유지 |
| 실제 구현·영향 범위 | G30/31 feature, 작업 진입 링크/성공 안내 수정; G19~G29와 이전 Goal 현재 전체 unit/DOM 회귀 | 실제 API·BE·DB·원격 push·배포 검증 범위 아님 |
| 원본 Flow·단계·화면 | Creating a task template 01~04, Editing a template task 01~08, Adding a task (template) 01~07 직접 확인·MCP 재조회 | 픽셀 동일성·촬영 조건·원본에 없는 전환 미확인 |

### 공통 원본 기준 재대조

| 기준 | 이번 증거·미완료 |
| --- | --- |
| R4-C01 식별 | 19개 단계의 ID/순서/URL/PNG SHA-256·2880×1800이 [기존 색인](../../../bonsai_analysis/SOURCE_ANALYSIS_INDEX.json)과 일치. ANALYSIS3개는 Windows CRLF를 LF로 정규화한 hash 일치. MCP1440×900. 촬영 viewport/DPR 미확정 |
| R4-C02/C03 구성·요소 | 빈 소개→이름→빈 템플릿→구성 작업 모달→첨부/하위→접힌 행→적용 모달→보드/안내 대조. 전체 요소별 ID/좌표 census 완결은 미확인 |
| R4-C04 표시 | 제목·placeholder·두 Save·원문 안내·No due date/Feb09 구분. 실제 줄바꿈/잘림까지 동일 판정은 미실행 |
| R4-C05/C06 배치·글자 | 모달400/600/460px, 하위/행 글자·안내 위치 등 코드 보완. 수치는 PNG 정규화 추정이며 내부 앱 font family·glyph·DPR·native 스크롤 대기 |
| R4-C07/C08 색·자산 | 빈 상태 green new task와 적용 성공 아이콘 등 보완. 정확한 원본 아이콘·그라데이션 파일·상태별 색/그림자·에셋 동일성 대기 |
| R4-C09/C10 상태·전환 | 빈 값·선택·초안/파일 실패·중복·재시도·취소·재진입·권한을 목으로 검사. 원본에 없는 오류·권한·취소·메뉴 전환은 Bonsai 사실로 확정하지 않음 |
| R4-C11/C12 저장·연결 | 하위 Save/Save Task, 복제 snapshot·새 ID·동명/반복 의도·독립 수정·시간 보존 검증. 목 지속성·서버/실계정 정책 대기 |

### 최종 실행 증거

- 초점 수정 후 대상 **3파일 12/12, 49.00s** 통과.
- 현재 전체 unit/DOM: **59파일 343/343 통과, 345.82s**.
- app/node TypeScript `--noEmit --incremental false`, 전체 ESLint 통과. Vite는 `configFile:false / write:false / emptyOutDir:false / copyPublicDir:false`로 실행해 **1976 modules / memory outputs3** 통과했다. Browserslist 데이터 노후 안내는 별도이며 의존성 갱신은 하지 않았다.
- Vitest는 Node stdin, React plugin, `config:false / cache:false / fsModuleCache:false / optimizer disabled / coverage disabled`로 실행했다. compile/JITI 캐시도 비활성화했다. 임시 스크립트·screenshot·comparison·trace·log·HTML/JSON report는 저장하지 않았다.
- jsdom은 native dialog와 파일 decoder 대역을 사용한다. 실제 업로드·브라우저 이미지 디코딩·OS IME·native select·스크롤/반응형·네트워크 관측을 통과한 것으로 표시하지 않는다.
- 원본/기존 증거는 변경·삭제·복원하지 않았다. Git 변경은 FE source/tests와 기존 RESULT/계획에 한정한다.

### 남은 사유와 영향

1. **실제 브라우저 미수행:** 연결된 document-control 세션·확인한 CDP listener가 없으며 새 브라우저 프로필/캐시 자동 생성은 이번 산출물 제한과 맞지 않아 실행하지 않았다. 따라서 실제 키보드/초점·뒤로가기·모바일/확대·IME·이미지 표시와 실브라우저 network0은 미확인이다.
2. **원본 시각 동일성 미완:** 19단계 PNG를 직접 대조하고 명확한 차이를 고쳤지만 원본 DOM/정확한 내부 폰트/아이콘·촬영 조건과 현재 브라우저 비교가 없다. 작은 픽셀 차이까지 동일하다는 판정을 내리지 않는다.
3. **원본 미수록 정책:** R4-F130-A01/F131-A01/F129-A01 분석3항목을 유지한다. 중복명/권한/길이 제한, 하위 Save 지속성/취소/파일 한도, 파일·하위·담당자 복제와 반복 적용·활성 조건은 목 선택이며 실제 Bonsai 규칙으로 확정하지 않는다. Feb09·기존 작업 Done은 적용 자동 효과가 아니다.
4. **이전 잔여:** G19~G29 및 이전 Goal의 미확인은 이번 unit/DOM 통과로 완료 처리하지 않았다. R06 전체·G32 이후·R07·API/BE/DB는 착수하지 않았다.

<a id="g30-g31-followup-review"></a>
## G30–G31 추가 검토 — 2026-11-27 KST

시작 HEAD `25bf7c30`, 작업 트리 clean을 확인했다. 사용자 요청에 따라 G30·G31을 다시 검토하고 아래 발견 사항을 보완했다. 기존 Goal별 커밋과 위 전체343개 검증은 이전 실행 기록이며, 이번 검증과 구분한다. **목 경계의 발견 결함은 수정했으나 실제 브라우저·엄격한 원본 동일성·미수록 정책은 미완이다.**

### 네 기준과 수정 범위

| 기준 | 이번 대조와 영향 |
| --- | --- |
| FRONT_AGENT·하위 규칙 | Decision006, 구조·컴포넌트·상태·목·접근성·한글 주석·테스트·검토 기준을 적용했다. 이력 수명·복귀 문맥·초점과 첨부 취소/실패를 검사했다. |
| G30·G31·R06 | 두 Save·초안 수명, 적용 ID/독립 복사와 생성 작업 연결을 재검토했다. 원본에 없는 메뉴·오류·취소·권한은 기존 목 정책을 유지했다. R06 전체 완료가 아니다. |
| 실제 구현·연결 코드 | TemplateWorkspace, TemplateFiles, 공통 LocalImageCard를 수정했다. 카드 사용처는 템플릿 편집/상세와 TaskPanel이며 Dialog·저장소·고객/프로젝트 코드는 변경하지 않았다. G19~G29 연결과 G06 공개 템플릿 회귀를 실행했다. |
| 원본 화면·분석 | 아래 원본 PNG4장을 직접 다시 열고 기존 3Flow 분석과 대조했다. 이전 19단계 전체 대조·MCP 재조회 결과는 위 기록을 참조하며 이번에 19장 전체를 다시 확인했다고 표시하지 않는다. |

### 발견·수정 사항

1. **이력 이동 후 선택 창 잔존:** Template options가 같은 route의 새로운 history entry와 뒤로가기 뒤에도 열려 있었다. 열림 상태를 현재 entry에 묶고 이탈 시 의도를 폐기했다. 복귀해도 자동으로 다시 열리지 않으며 새 클릭으로 정상 진입한다.
2. **없는 템플릿에서 복귀 시 문맥 유실:** Return to templates가 고정 URL로 이동하며 외부 query/hash/history state를 버렸다. 템플릿 소유 ID·편집 query·진입 표식만 정리하고 외부 문맥을 보존하는 실제 링크로 수정했다.
3. **첨부 제어가 사라진 후 초점 유실:** 읽기 취소·재시도 성공·첨부 삭제 후 Add File로, 재시도 실패 후 Retry image로 초점을 이어 준다. 읽는 동안 사용자가 제목 등 다른 입력으로 옮긴 초점은 유지한다. 취소 후 늦게 완료된 디코딩 결과는 버리며 파일은 Save Task 전 초안이다.
4. **첨부 구름 아이콘 방향 불일치:** Editing a template task 04·05의 아래 방향 화살표와 달리 위 방향 CloudUpload를 사용했다. 공통 카드의 표시를 CloudDownload로 보완했다. 카드 클릭은 기존 로컬 미리보기 정책이며 실제 업로드/다운로드 동작을 새로 확정한 것이 아니다. 원본의 채움·획·정확한 에셋 동일성은 여전히 미확인이다.

### 이번에 직접 다시 본 원본

- Creating a task template **04** — `sc_e6ee191223c2486caf3d9d87a12154e8`: 이름 있는 빈 템플릿·New Task·생성 안내.
- Editing a template task **04** — `sc_1d39460fb10d405593f5c080ed7d6df1`: 파일명 카드·아래 방향 구름 아이콘·Add File·하위 입력.
- Editing a template task **05** — `sc_821e823e6105444082ad4c65794640fc`: 이미지 미리보기·하위 Save·Save Task·Delete Task.
- Adding a task (template) **05** — `sc_de382cd5fbb94d6ca3ebcf1647b1919a`: 템플릿/프로젝트 선택·Create New Tasks.

원본4장은 기존 로컬 증거를 읽기 전용으로 확인했다. 선택 창의 취소·이력 복귀, 파일 실패·초점 정책은 이 캡처에서 관찰되지 않으므로 Bonsai 사실로 보고하지 않는다. 이번 검토에서 추가 MCP 화면을 확보한 것은 아니다.

### 실제 실행한 검증

- 수정 전 작성 DOM9개 중 **3실패·6통과, 22.40s**로 위 동작 결함1~3을 재현했다.
- 수정 후 G30 작성9 + G31 적용5 + 전체 연결1 + template store4 + 적용 store3: **5파일 22/22, 48.55s**.
- 재시도 연속 실패·사용자가 옮긴 초점 보존을 보강하고 아이콘 수정 후 작성9 + 템플릿 전체 연결1 + 고객 편집10 + 고객→프로젝트 연결1 + 작업 전체 연결3 + 공개 템플릿12: **6파일 36/36, 63.74s**.
- 생성 작업의 파일 미리보기 열기→닫기→초점 복귀와 동일 task ID 유지를 기존 전체 연결 검사에 추가하고 **1/1, 20.79s**로 재검증했다. 전체 흐름의 반복 적용·원본/다른 세트 독립성·상태/담당자/댓글·보관/삭제·기존 시간/금액 보존도 통과했다.
- 중복 실행을 제외하면 이번 통과 범위는 **9파일 48개**다. 전체343개를 이번에 다시 실행한 것은 아니다.
- 최종 app/node TypeScript `--noEmit --incremental false`·전체 ESLint 통과. Vite 메모리 build **1976 modules / outputs3, 8.30s** 통과. 지원 브라우저 데이터 노후 안내는 남았고 의존성은 갱신하지 않았다.
- 실행은 이전 절의 Node stdin·캐시/보고서 비활성화·메모리 build 설정을 사용했다. 스크린샷·비교 이미지·trace·로그·HTML/JSON 보고서·임시 스크립트와 새 검증 산출물은 저장하지 않았다. 기존 증거 파일은 변경·삭제·복원하지 않았다.

### 미완료 사유와 영향

- **실제 브라우저:** 이번 연결 세션 조회도 없음이었다. 새 프로필·캐시 자동 생성 없이 사용할 연결이 없어 native dialog·키보드·IME·select·실제 파일 디코딩·네트워크 관측은 수행하지 않았다. jsdom의 DOM 초점 검사와 구분한다.
- **엄격 시각 동일성:** 원본 DOM·정확한 폰트/에셋/촬영 조건과 현재 브라우저 대조가 없다. 아이콘 방향 보완과 원본 직접 확인은 픽셀 동일성 완료가 아니다.
- **원본 정책:** R4-F130-A01/F131-A01/F129-A01과 G19~G29의 기존 미확인은 유지한다. 반복 적용·복사 기본값·취소·권한·첨부 제한을 Bonsai의 확정 규칙으로 바꾸지 않았다.
- 이번 범위는 G30·G31 추가 검토와 로컬 커밋이다. G32 이후·R07·실제 API/Backend/DB·원격 push·배포는 수행하지 않는다.


<a id="g31-parity-20261204"></a>
## B09 G31 적용 잔여 보완 — 2026-12-04

- 묶음 기준 `26fbc8a57993c9b42348d6dc25cfc20026f1bd06`. G30 개별 커밋 `eb4cabce3bafa1489143ff452ca93fcfe3e24034` 이후 clean 상태에서 G31을 시작했다.
- **현재 코드 보완·자동 검증·규칙/원본 연결 검토 수행; 브라우저·정밀 시각·사용자 직접 검수 대기**. 이번 G30~G31 묶음만 승인되었으며 개별 커밋 뒤 묶음 검토·보고 후 정지한다. B10/G32 이후와 B09/BP-010 전체 완료를 포함하지 않는다.

### 직접 원본과 현재 구현 대조

기존 `Tasks/Adding a task (template)/screens` PNG 01~07을 직접 열람했다. Flow `d348e200-5e48-4825-a646-69a6741e85d8`. ANALYSIS의 UI/관찰·R4-F129-O/A와 G31/R06 명세를 현재 코드와 대조했다. 추가 다운로드·MCP·브라우저·공식 웹 재조회 없음.

| 단계 | Screen ID | 직접 관찰·해석 경계 |
| --- | --- | --- |
| 01 | `sc_fd79ede42b9843aca369d4e929c4272c` | 전체 보드, Initial Chat가 In Progress |
| 02 | `sc_118bf693c6174ae4b7e209fb1221a5ad` | Add from a task template 안내; Initial Chat는 Done으로 보이나 중간 조작 미수록 |
| 03 | `sc_0b8ddeccb45b4c09aac0680c15f68ca9` | Select Task Template·설명·두 Select…·Create New Tasks·지원 링크 |
| 04 | `sc_8f8c685485c6437184cf778ab3ac510b` | Default Task만 선택, Project 비어 있음, 연한 버튼. 실제 disabled 이유는 미확인 |
| 05 | `sc_de382cd5fbb94d6ca3ebcf1647b1919a` | Default Task/Consulting Project와 진한 생성 버튼 |
| 06 | `sc_dcb91b20475d4ba791eedac5320b320b` | To Do의 Update company guideline·Consulting Project·No due date 및 Tasks created successfully. |
| 07 | `sc_3eef549a1670486daf06221156e198bc` | 같은 카드의 Feb09 표시. 날짜 변경 과정·자동 기한 정책은 미확인 |

G31 7단계/7고유 화면. [G30의12단계](G30_RESULT.md#g30-parity-20261204)를 합쳐 19단계 참조/18고유 Screen ID이며 Creating04=Editing01 중복을 따로 기록했다. PNG2880×1800과 과거 MCP1440×900은 다른 근거다. 원본의 서버 생성·업로드·완료값·첨부/하위 복제 정책은 확정하지 않는다.

현재 목 정책: 템플릿/프로젝트 ID 선택, 전체 snapshot 검증 후 작업 일괄 생성; 새 작업/하위/첨부 ID, To Do·미배정·기한 없음·하위 미완료·빈 활동. 같은 submission 재시도는 같은 결과, 새 선택/새 창의 반복 적용은 별도 의도다. 원본과 가변 배열/메타데이터는 복사하고 불변 Blob 바이트는 공유한다. 기본값·원자성·재시도·권한은 기존 목 계약이지 캡처에서 확정한 규칙이 아니다.

### 발견·보완

1. 이동 직후 이전 Close가 새 URL에서 navigate(-1)를 실행했고, 작업 시나리오 변경 직후 이전 Submit이 새 실행 범위에서 적용을 시작했다. 새 DOM 검사2개로 재현했다.
2. `useTemplateApplyEntry`가 기존 template/project/task entry를 조합한다. 각 원본의 contextRevision/실제 router/preview 변화 즉시 이전 조작·진행 요청을 거부한다. 정상 데이터 publish/version 변화는 허용한다. `useTemplateMutation(boundary)`는 적용의 결합 AbortSignal과 결과 유효성을 사용하고 G30 기본 동작은 유지한다.
3. 선택을 동기 ref snapshot으로 고정하고 pending 렌더 전 Select/Submit을 잠근다. 현재 요청의 Cancel creation만 실행하며 이전 취소가 재시도를 중단하지 않는다. 창 닫기는 즉시 확정하고 이전 Select/Close/완료를 거부한다.
4. 선택지 Retry가 정상인 세 reader까지 모두 다시 읽던 문제를 실제 실패/error/idle/version 검증으로 제한했다. 성공 뒤 이전 Retry는 조회와 초점 의도를 만들지 않는다. 실패/취소/조회 복구 초점은 현재 창/요청에 한하며 외부 초점을 보존한다.
5. 작업 보드의 적용 진입은 이전 방문·중복 이동을 차단하고 예약 frame을 정리한다. 적용 성공 안내는 현재 result identity의 이동/닫기만 허용한다. 적용 작업의 로컬 이미지 카드는 task entry의 방문/범위와 연결했다. 일반 Add File 안내와 실제 템플릿 Blob 미리보기는 구분한다.
6. G30 커밋의 `use-template-entry.ts` 빈 줄 trailing whitespace를 정리했다. G30 staging diff-check에서 발견됐으나 같은 셸의 다음 commit이 실행된 이력을 보존한다. 최종 diff-check는 별도로 재확인한다.

`apply-task-template.ts`의 전체 template/project store version 충돌 검사와 task-store.createBatch 원자 저장 알고리즘은 바꾸지 않았다. 다른 템플릿 저장도 기존 정책대로 적용 충돌을 일으키는 검사, 취소가 write-error 한 번 실패를 소비하지 않는 검사와 잘못된 파일/하위의 부분 생성 거부를 추가했다.

### 1차 FRONT_AGENT 검토

| 규칙 | 코드 위치·근거 |
| --- | --- |
| 책임/import | TemplateApplyHost는 선택/표시/이동, useTemplateApplyEntry는 세 feature 공개 entry 결합, mutation은 요청, apply-task-template는 원본/목적지 검증, tasks.createBatch는 원자 복사. Task useTaskEntry를 feature index에서 공개; 깊은 교차 feature import 없음. shared UI는 업무 저장소를 import하지 않음. |
| 상태 소유권 | URL의 applyTemplate/templateProject와 외부 query/hash/state, 모달 선택 ref·표시 state, 저장소의 원본/작업/적용 결과를 구분. 선택은 ID이며 동명 표시문자나 경로 대소문자를 ID로 변환하지 않음. |
| 권한/범위 | template/project/task의 실제 store scope와 relation 검증 유지. 제한 초대 허용 프로젝트/거부 프로젝트는 template-application store 검사. UI 숨김만으로 판정하지 않음. |
| snapshot/비동기 | 선택 ref와 동기 request lock, 제출 복사, revision/version 재확인, identity가 맞는 Cancel, 실제 router/context 직후 차단. 새 applied task publish는 context 변경이 아니므로 정상 성공 복귀 가능. |
| 정리 | entry 구독/AbortController 정리, QueryScope 새 이력/preview 범위 캐시 폐기, 링크 frame cleanup, 파일카드/useObjectUrl 해제. 취소 초점의 무조건 RAF를 effect 조건으로 교체. StrictMode 새6검사. |
| 접근성 | 기존 select/label/aria 오류 연결·pending 안내·취소 버튼 유지, 실패/취소/Retry 초점과 외부 초점 검사. select 전용 적용 폼에 텍스트 IME 입력은 N/A이며 G30 작성 IME8검사 회귀. 실제 Tab/네이티브 select/스크롤/반응형 미실행. |
| 주석·품질 | 새 apply entry와 변경 제어의 한 줄 한글 책임 주석을 호출/상태 소유권과 대조. app 타입·변경 lint·diff-check 확인. 새 패키지/서버 의존 없음. |
| 목 경계/검증 | 실제 API·파일 업로드·메일·시간/결제/초대 생성 없음의 코드 확인. 로컬 생성은 FE 메모리뿐. 네트워크0 관찰/실계정 결과가 아님. 일반 파일/전체 템플릿 삭제·BE/DB·새 알림은 N/A. |

### 2차 원본·명세·연결 검토와 현재 실행

- 원본 선택 화면/성공 카드, 기존 G31/R06, 실제 작성 원본→createBatch→보드/패널/첨부→하위/담당자/댓글/상태/보관/삭제→원본과 다른 적용 세트·프로젝트 시간을 재대조했다. 기존 connected journey가 실제 동일 ID·과거 시간 문자열/링크·고객 링크·독립 파일/하위/활동을 검사한다.
- 생성 자체가 기존 Initial Chat 상태/기한·시간·금액을 변경하지 않고, 원본 수정/파일 제거/구성 삭제가 과거 적용본을 덮지 않는다. 보관/삭제된 과거 submission은 부활시키지 않는다.
- 최초 새 lifetime2검사 **0/2**: 이동 뒤 이전 Close와 작업 scenario 직후 Submit을 재현. 수정 뒤 application2+기존entry5+store3 **10/10**, 63.18s.
- 추가 lifetime6+G30 lifetime8+connected1+G25 Retry6 실행 **19/21**, 75.50s. 2실패는 검사에서 Task 탭에 없는 Template scenario를 찾은 것과 project-1 이름을 Design으로 잘못 가정한 것. 실제 tools 위치/fixture ID를 확인해 검사만 수정했다. 이력 보존.
- 수정된 lifetime6+connected1 **7/7**, 48.65s. 메모리 store 추가2 포함 template-application **5/5**, 19.13s.
- **현재 고유31검사:** G31 lifetime6 + 기존application-entry5 + application-store5 + 직접connected1 + 공유 mutation/Retry 영향 G30 lifetime8 + 최근26fbc8a5의 G25 Retry6. 중복 실행 합산 없음.
- 타입 최초 미사용 refetch1건은 아직 추가 전이었던 Retry 검사에 연결하여 해결했다. 최종 `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false` 통과.
- 최종 `node node_modules/eslint/bin/eslint.js src/features/task-template src/features/tasks/components/task-template-link.tsx src/features/tasks/components/task-batch-feedback.tsx src/features/tasks/components/task-panel.tsx src/features/tasks/index.ts src/app/router/task-template-application-lifetime.test.tsx --no-cache` 통과(0오류/경고).
- Vitest는 [G30 결과의 stdin runner](G30_RESULT.md#g30-parity-20261204)로 해당 파일만 지정했다. cache/fsModuleCache/optimizer/coverage/build/report 출력 없음. 실제 브라우저/E2E/이미지 디코딩은 대역과 구분. caniuse-lite 노후 안내를 dependency 변경으로 확대하지 않음.

### 저장 수명·영향·후속 웹 검수

- 적용 선택/오류/요청은 모달 방문 수명. Cancel creation은 선택을 유지하고 요청만 취소, 닫기/새 이력은 선택을 폐기. 같은 모달의 시나리오 변경은 선택을 보존하고 이전 요청/초점을 무효화한다. context는 정상 저장 version과 분리된다.
- 원본 정의·적용 작업·submission 중복 기록은 provider 메모리/workspace 단위. 로그아웃은 업무 저장값을 지우지 않으며 같은 계정 재로그인에서 유지, 다른 workspace에는 섞이지 않는다. Reset/새 문서/새 탭/provider 재생성은 초기화한다. 세션·서버·다른 기기 영속성이 아니다.
- 기존 query/hash/state는 소유한 applyTemplate/templateProject/진입 표식만 정리하며 유지한다. 수정키/새 탭 링크는 일반 링크 동작이고 새 문서의 메모리 데이터를 넘기지 않는다.
- 파일 metadata/배열/하위는 새 ID/독립 복사, Blob 바이트는 불변 공유. Object URL은 표시할 때 생성하고 파일 교체/제거/카드 이탈 때 revoke한다. 작업/원본의 저장 Blob은 각각 정상 저장 수명을 따른다. 과거 작업의 첨부를 원본에서 제거했다고 지우지 않는다.
- 현재 실 API·서버 저장·파일 송수신·초대·메일·결제·시간 생성 없음. 기존 고객/팀/프로젝트/시간/문서 데이터와 권한 모델을 바꾸지 않았다. 검색은 기존 tasks reader가 같은 ID와 최신 저장본을 읽고 보관/삭제된 객체를 제외한다.
- 후속 owner preview-a 표본: `/app/tasks?tab=Templates`에서 이름 있는 템플릿·구성 작업2개(동명 포함)·하위·허용 이미지 저장 → `/app/tasks` 적용 아이콘 → template/project 선택 → Create New Tasks → 필터로 가려진 경우 View project tasks → 각 작업/하위/첨부 ID와 상태/기한 확인.
- 프로젝트 경로는 `/app/projects/studio-a%3Ateam-project-1?tab=Tasks`(Consulting)과 `...team-project-2?tab=Tasks`(Design) 사용. 프로젝트 문맥 전달, foreign query/hash/state, 직접 applyTemplate=new/templateProject, 뒤로/앞으로·같은 주소 새 이력, normal/read-error/write-error/slow와 Cancel creation/닫기/재시도, 제한 초대의 허용/거부 프로젝트를 확인한다.
- 원본 수정/첨부 제거와 두 번 적용한 작업의 독립성, 작업 댓글/완료/보관/삭제·검색/최근 조회, 같은 계정 재진입·다른 workspace·Reset을 확인한다. 새 템플릿 데이터가 필수이므로 새 문서에서는 다시 작성한다.
- **시각/실행 대기:** 현재 apply modal460px·Gellix·여백/버튼/아이콘/CSS는 원본 확정 CSS가 아니다. 원본의 전체 modal 스크롤과 공통 Dialog, 세부 글꼴/색/간격/줄바꿈·좁은 화면·실제 Tab/OS IME/파일 디코딩/스크롤·200%는 후속 브라우저 담당. 사용자 지시로 이번 미실행이며 DOM 성공으로 대체 불가.
- **근거 대기:** R4-F129-A01/R06의 실제 복제·권한·중복/공유·영속성·기한 설정은 원본 추가 수록/공식 원문/실계정 근거가 필요. 2026-11-20 공식 자료 대조와 /tmp 확보 기록은 과거 이력이며 이번 직접 열람/확보가 아니다.
- B01~B08/G25~G29 원본·브라우저·시각 및 G06 파일 수신/Office, 사용자 직접 검수 대기를 보존한다. 다음 후보 B10 [G32~G34]는 이 묶음 보고 후 **다음 요청을 기다리는 후보**다.

<a id="g30-g31-final-20261204"></a>
## G30~G31 묶음 종료 검토 — 2026-12-04

- 기준은 `26fbc8a57993c9b42348d6dc25cfc20026f1bd06`. G30 `eb4cabce` → G31 `0e240e1e` 개별 커밋 후 이번 연결 검토를 수행했다. 추가 커밋은 G30/G31 초점 보완·검사·문서 정정을 함께 기록한다. B10 이후는 착수하지 않는다.
- **코드 보완·자동 검증·두 기준 검토 수행 / 실제 브라우저·원본 시각 동일성·사용자 직접 검수 대기**. BP-010/B09 전체 완료가 아니다.

### 추가 발견과 재검토

1. 이름/구성 작업/적용의 실패 처리에서 같은 dialog 안의 다른 제어까지 초점을 가져가는 결함을 재현했다. 저장 중 Contact Support 링크로 이동한 초점이 실패 시 입력/오류 안내로 이동했다. `TemplateNameDialog`·`TemplateTaskEditor`·`TemplateApplyHost`의 `focusError`는 제출 당시 초점 또는 현재 취소 제어에 남은 초점만 복구하도록 수정했다. 다른 제어/외부 초점은 유지한다. 타이머·전역 listener·새 저장 요청은 추가하지 않았다.
2. 최초 수정에서는 form 밖의 dialog 제목에 남아 있던 초점까지 제외해 기존 오류 입력 이동 두 검사가 실패했다. 제출 당시 같은 dialog의 비링크 초점도 기억하도록 보완해 제목→첫 오류·하위 입력 안내·취소 복귀와 외부 초점 보존을 함께 재검증했다.
3. 이번 G30/G31 문서 추가 부분이 PowerShell→Node stdin 문자 변환으로 `?`가 된 것을 직접 파일 열람에서 확인했다. 세션 내 원문으로 해당 추가 부분만 UTF-8 정정했다. 기존 기준 커밋의 문서 모든 줄이 같은 순서로 보존되는지 메모리 비교했다. 과거 증거/실행/실패/세션 백업을 복원·수정한 것은 아니다. 코드는 해당 문자 손상이 없었다.
4. 새 연결 검사는 실제 UI로 템플릿/이미지 작성 → 적용 → 새 task ID → 검색 → 상세 성공 후 최근 조회 → 원래 query/hash/state 복귀 → 미리보기 닫기/재열기와 이전 이벤트 거부 → 보관 뒤 검색/최근 제외 → 원본 유지 → workspace 왕복을 확인했다. bitmap.close와 최종 Object URL create/revoke 수 일치도 메모리 대역으로 확인했다. 실제 브라우저 디코딩·네이티브 모달 관찰이 아니다.

### 이번 추가 실행·실패 이력

- 첫 연결 검사 **0/1**, 19.22s 및 unhandled1: 테스트가 Alex에게 없는 studio-b를 선택했다. 현재 fixture의 두 번째 workspace인 studio-a-two로 수정했으며 제품 권한을 변경하지 않았다.
- 수정 연결1 + 새 실패 초점3: **1통과/3실패**, 22.98s. 위 초점 결함 세 경로를 재현했다.
- 최초 초점 수정 후 작성9/적용5/묶음4: **16/18**, 76.22s. form 밖 dialog 제목의 초점 복구 두 검사 실패를 추가 수정했다.
- 최종 같은 영향 범위 **3파일 18/18**, 76.80s: `task-template-writing-entry.test.tsx`9, `task-template-application-entry.test.tsx`5, `task-template-batch-review.test.tsx`4.
- 변경한 Cancel creation의 이전 요청 격리도 `task-template-application-lifetime.test.tsx`의 `testNamePattern:'previous Cancel creation'`으로 **1/1**, 14.38s 재검증했다. 다른5개는 이번 선택 실행에서 제외했으며 이전 실행6/6 기록과 구분한다.
- 현재 묶음의 중복 제외 통과 범위는 **9파일 48개**: 작성9 + 작성수명8 + template-store4 + 적용entry5 + 적용수명6 + template-application5 + 기존 connected-journey1 + G25 task-read-retry6 + 새 묶음4. 위 G30의27/G31의31을 단순 합산하지 않는다. 과거 다른48/343 결과와 별개다.
- Vitest는 [G30의 stdin runner](G30_RESULT.md#g30-parity-20261204)에 위 파일 목록만 전달했다. `NODE_DISABLE_COMPILE_CACHE=1`, `JITI_CACHE=false`, `JITI_FS_CACHE=false`, config/cache/fsModuleCache/optimizer/coverage/report 비활성화, stdout만 사용했다.
- 최종 `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false` 통과.
- 최종 `node node_modules/eslint/bin/eslint.js src/features/task-template/components/template-name-dialog.tsx src/features/task-template/components/template-task-editor.tsx src/features/task-template/components/template-apply-host.tsx src/app/router/task-template-batch-review.test.tsx --no-cache` 통과(오류/경고0).
- 문서 문자/과거 줄 보존·상대 링크/anchor·`git diff --check`를 별도로 확인했다. caniuse-lite 노후 안내와 Windows LF/CRLF 안내는 기록하며 의존성/전역 Git 설정을 변경하지 않았다. build·브라우저·스크린샷·보고서·임시 스크립트·파일 산출물 검증은 실행하지 않았다.

### 규칙과 연결 최종 대조

| FRONT_AGENT 영역 | 코드·실행 근거와 한계 |
| --- | --- |
| 범위/출처 | 현재 G30/R06·G31/R06 및 기존 PNG19단계/18화면을 소비했다. Creating04=Editing01. 추가 공식 웹/보관 HTML 확보 없음. 과거 날짜/업로드/복제 정책은 현재 서비스 사실로 채택하지 않았다. |
| 책임/import/상태 | AppShell은 entry source 조립, template hooks는 방문/요청/IME/Retry, 컴포넌트는 폼·초점, store/model은 검증·원본/복사다. Shared LocalImageCard는 feature를 import하지 않고 callback만 받는다. 새 API/의존성/Admin 변경 N/A. |
| 실제 범위/권한 | 실제 router·runtime·세 store의 contextRevision을 즉시 확인한다. 정상 publish/version은 외부 scope로 취소하지 않는다. 실제 store의 owner/프로젝트 접근·보수적 version 충돌을 유지했다. 초기/존재하지 않는 ID를 UI 숨김만으로 처리하지 않는다. |
| 입력/snapshot/취소 | ref 초안·동기 잠금·요청별 cancel·선택 snapshot·원자 createBatch와 새 ID를 유지한다. 이전 Submit/Retry/Close/Cancel은 새 의도에 적용되지 않는다. 수정 후 해당 작성/적용18개와 이전 Cancel1개 통과. |
| effect/수명/파일 | entry 구독 해제·AbortSignal·조합 ticket·frame 정리, bitmap.close와 useObjectUrl revoke를 확인했다. immutable Blob 공유와 가변 metadata/배열 독립 복사를 구분했다. FileReader N/A(현재 createImageBitmap 사용). |
| 초점/접근성 | label/aria 오류·첫 오류·취소 복귀·새 제어 초점 보존·StrictMode를 DOM으로 검증했다. 새 함수/동작 변경의 한 줄 한글 책임 주석을 실제 소유권과 함께 검토했다. 주석 개수만 검사하지 않았다. |
| 기존 소비자 | source 수정/파일 제거와 두 적용 세트 독립성, 실제 하위/담당자/댓글/상태/보관/삭제, 고객·프로젝트 동일 ID, 기존 시간 $20.04/링크 보존을 connected journey로 확인했다. 새 검색 연결은 성공한 상세만 최근 기록하고 보관 후 제외한다. 다른 업무 본문 재구현 없음. |
| 미실행 | 실제 Tab·OS IME·파일 선택/디코딩·스크롤 잠금/overlay·320/375px·200% 확대·정밀 시각은 후속 브라우저 담당. 현재 mock 성공은 API/서버 영속성이나 네트워크0 관찰이 아니다. |

### 후속 웹 표본·저장 수명·남은 제한

- owner Alex/preview-a, studio-a: `/app/tasks?tab=Templates`에서 같은 이름 템플릿2개, 구성2개, 설명·이미지·하위2개를 작성한다. 하위 Save 후 상위 취소는 원본을 바꾸지 않아야 하며 Save Task 후에는 동일 구성 ID로 조회되어야 한다.
- `/app/tasks`와 `/app/projects/studio-a%3Ateam-project-1?tab=Tasks`에서 같은 템플릿을 각각 적용한다. 새 task/subtask/file ID, To Do·미지정·기한 없음·하위 미완료·기존 시간/문서 무변경을 확인한다. 두 적용본과 원본의 수정/파일 제거/삭제는 서로 독립이어야 한다.
- `?source=review#origin` 및 기존 중첩 state에서 검색→작업→닫기 복귀, 최근 조회, 보관/삭제 후 제외를 확인한다. slow/write-error/read-error 중 저장·취소·재열기·동일 경로 새 이력·다른 제어로 초점 이동 후 실패를 확인한다.
- member Blair/preview-b 및 제한 초대는 기존 허용 프로젝트 범위만 사용한다. 실제 저장 명령 권한과 UI를 구분한다. Alex studio-a-two로 전환하면 studio-a 초안/검색/저장 결과가 섞이면 안 된다. 원래 workspace 복귀 시 정상 저장 원본은 유지한다.
- 이름/구성/선택 초안은 열린 방문의 메모리 상태다. 진행 취소는 입력/선택을 남기고 닫기·새 이력·이탈은 해당 초안을 폐기한다. 같은 편집기 시나리오 변경은 원본과 폼 초안을 유지하면서 이전 요청/IME/파일 읽기·확인 의도를 중단한다. actor/workspace/Reset은 이전 실행 수명을 무효화한다.
- 저장 원본·적용 작업·Blob은 provider 메모리/workspace 범위이며 로그아웃 후 같은 계정 재진입에는 유지한다. Reset·provider 재생성·새 문서/새 탭에는 유지하지 않는다. Object URL은 표시 수명에만 존재하고 이탈/교체 때 revoke한다. 새 적용은 새 의도이며 이전 submission 재사용으로 보관/삭제된 작업을 복구하지 않는다.
- 미확인 사유와 영향: 원본 CSS/전체 스크롤·폰트·색·간격·이미지 바이트 부족으로 동일 시각을 확정할 수 없다. R4-F130-A01/F131-A01/F129-A01의 실제 저장/공유/권한/복제/기한 정책은 추가 원본/공식 자료가 필요하다. 현재는 기록된 목 계약만 유지한다. 실제 브라우저는 사용자 지시로 미실행이며 이후 사용자 직접 검수·수정·재확인이 필요하다.
- 실 API/Backend/DB·인증·초대·메일·결제·서명·외부 업로드/다운로드·클립보드·push/배포 없음. B01~B08/G25~G29와 G06 파일 수신/Office 등 기존 대기는 보존한다.
- **이 묶음 결과 보고 후 정지. 다음 후보는 B10 [G32~G34]이며 다음 요청 전 시작하지 않는다.**

### 묶음 추가 검토 — 2026-12-04

기준 `bee84d65`. [G30 삭제 확인의 즉시 취소 결함 보완과 현재15검사](G30_RESULT.md#g30-g31-extra-review-20261204)를 기록했다. 이번 G31 코드는 변경하지 않았고 작성/적용 연결1검사를 현재 실행해 새 작업/원본/반복 세트 독립성·이미지/시간 보존을 확인했다. 이전48검사·원본19단계/18화면과 이번15검사·재열람1화면을 구분한다. 브라우저·시각·사용자 검수는 대기이며 다음 묶음은 시작하지 않는다.
