# G20 — 고객 필드·이미지 실행 결과

<a id="g19-g20-final-review-20261204"></a>
## G19~G20 개별 커밋 후 묶음 연결 검토 — 2026-12-04

- **G19 `ed8e3801`**, **G20 `8a27e49b`**를 각각 커밋한 뒤 실제 생성→상세→필드/값/이미지→목록→프로젝트 고객 참조를 다시 검토했다. G19의 일회 생성 폼 종료와 G20의 재사용 편집기 세대는 별도 수명이며, 같은 ClientStore/고객 ID·기본 연락처·저장 데이터·권한 경계를 유지한다.
- 신규 고객 저장은 customer/contact/submission ID를 함께 저장하고, 필드/이미지 변경은 그 고객의 해당 속성만 갱신한다. 정의 삭제도 해당 정의의 값만 제거한다. 프로젝트는 기존 clientId를 참조하며 이번에 업무 기능을 변경하지 않았다. 실제 메일·서버 업로드·외부 데이터 생성 없음.
- 이번 실행 고유 **46건**: G19 client-entry18 + client-store4 + project-client-flow1, G20 client-edit-entry20 + client-edits3. 타입/변경 lint/공백 검사 통과. 신규5건·초점/조합4건의 재실행은 중복 합산하지 않는다. 마지막 검토에서 추가 코드 결함은 발견하지 않아 같은 전체 검사를 반복하지 않았다.
- 직접 원본은 Adding a new client01~07, Clients01~05, Adding a client field01~04, Uploading a client image01~03의 **19단계/고유17화면**이다. 실제 브라우저/시각 동일성/사용자 직접 검수·R03/R20 정책 부족은 유지한다. 이전 실행/실패 기록·제공 파일·증거·세션 백업 상태는 보존했다.
- FRONT_AGENT 책임/import·상태/snapshot·취소/재시도·scope·초점/IME·주석·목 저장·테스트 선정을 Goal별 표에 기록했다. 공통 Dialog/RouteFrame/인증은 변경하지 않아 해당 Goal 전체 재검증은 N/A다. 후속 URL/역할/조작/저장 수명은 각 최신 RESULT에 있다.
- 다음 후보는 **B08 [G21~G24]**다. 기존 G21 `36b6419e`와 G22 중단 상태를 현재 TODO/코드와 다시 대조하고 필요한 부분부터 진행해야 한다. **이번에는 G21 추가 검토·G22 재개·G23/G24 보완을 시작하지 않았다.** 이 묶음 종료 후 다음 요청을 기다린다. B08/BP-009 전체 완료가 아니다.


<a id="g20-followup-20261204"></a>
## G20 추가 검토 — 2026-12-04 KST

기준 HEAD `ed8e3801`(같은 묶음 G19 커밋), 묶음 착수 `78abec7e5296962954ab6ca129bc3f3043afdb48`, main/착수 clean. 이번은 B08 **G19~G20 한 묶음**이고 G20을 독립 검토·수정·커밋한다. 아래 과거 실행/브라우저/실패 기록은 당시 결과로 보존한다.

### 발견·수정과 수용 기준

| 항목 | 실제 재현·수정 |
| --- | --- |
| G20-D05 구현 결함 | 필드 정의/고객별 값 편집을 취소한 직후 React 정리 전의 이전 제출이 취소한 값을 저장했다. 같은 방문의 편집마다 수명을 구분하여 취소·재열기·완료 때 동기 무효화하고 새 편집은 정상 실행하도록 수정했다. |
| G20-D06 구현 결함 | 닫은 정의 삭제/이미지 제거 안내의 이전 확인이 재열린 안내에서 원래 대상을 삭제하고, 이전 취소가 새 안내를 닫을 수 있었다. 시작·닫기·성공 시 편집 세대를 바꾸고 확인/취소/완료가 자신이 시작한 편집에서만 동작하도록 수정했다. |
| G20-D07 구현 결함 | 이미지 창 닫기 직후 이전 파일 선택 이벤트가 디코딩을 다시 시작했다. 파일 선택·재시도·저장에도 현재 편집 검사를 적용했다. 기존 저장 취소·bitmap.close·Blob URL 해제와 새 편집의 저장은 유지한다. |

`useClientAction`은 라우터/runtime/store 수명과 별도로 로컬 편집 세대를 소유한다. 요청 ref/AbortSignal과 즉시 세대 변경으로 중복·취소·오래된 이벤트를 차단한다. 실패는 같은 편집에서 재시도하고 명시적 닫기/성공은 해당 편집을 종료한다. StrictMode effect 재설정은 정상 실행을 막지 않는다. Definitions/ValueRow/ImageEditor/Control이 이를 소비한다.

수용 기준은 취소한 데이터가 저장되지 않고, 이전 확인/취소/입력이 새 편집을 바꾸지 않으며, 현재 편집의 실패·재시도·성공은 유지하는 것이다. 저장소·정의 ID/tombstone·고객별 값/이미지 revision·권한·2MB 파일 정책·공통 Dialog/useObjectUrl은 변경하지 않았다. 연락처 이메일·다른 고객·G19 생성/프로젝트 연결도 보존한다.

### 직접 확인한 원본과 근거 경계

공통 준비에서 기존 PNG **Clients/Adding a client field 01~04**, **Clients/Uploading a client image 01~03**의 **7단계**를 이번에 직접 열람하고 ANALYSIS R4/UI 요소·G20/R03/R20·현재 스타일과 대조했다. G19와 공유하는 중복 두 화면을 제외하면 묶음 전체는19단계/고유17화면이다. 새 MCP/공식 자료·보관본 조회나 증거 생성은 없었다.

- 관찰: 3 Fields → 맨 위 빈 행/4 Fields → Email → 저장 행 Edit/Delete, 이니셜 → Update Image 오버레이 → 사진/업데이트 안내. 정의 Email과 연락처 이메일은 별개다.
- 기존 목 정책: 이름/값 검증, 명시 저장/취소/삭제 확인, PNG/JPEG/WebP≤2MiB, 디코딩/재시도/권한/방문 수명. 캡처만으로 Bonsai 정책을 확정하지 않는다.
- G20-V01: 원본 인물 자산·JS 이니셜 규칙·폰트/행 간격/픽셀·목 확인창 차이는 남는다. 이번 동작 보완을 시각 동일성 완료로 처리하지 않는다.
- G20-U01/M01: 전체 필드 타입·문서 프리필·삭제 영향·파일 정책은 R03/R20·U03/U20·BP-020/BP-052의 기존 잔여/목 가정으로 유지한다. 추가 근거가 필요하며 중복 잔여로 등록하지 않는다.

### 실제 실행과 실패 이력

- 최초 신규4건 **3실패/1통과/15skip**,17.76초: 취소 후 정의/값 저장과 이전 삭제 취소의 새 안내 닫기를 재현했다. 이미지 저장만 검사한 1건 통과를 이미지 수명 전체 통과로 사용하지 않았다.
- 삭제 확인을 취소와 분리하고 이미지 선택/제거를 추가한 표적3건 **3실패/17skip**,14.73초: 이전 정의 삭제, 닫기 후 디코딩2회, 이전 이미지 제거를 확인했다.
- 수정 후 신규5건 **5통과/15skip**,21.95초.
- 변경 영향 **2파일23/23 통과**,76.83초: `client-edit-entry.test.tsx`20(StrictMode 실제 앱/라우터/store) + `client-edits.test.ts`3. 생성→정의→고객별 값→이미지 실패/재시도→목록/상세→제거/이름 변경/삭제, IME·재진입·scope·늦은 읽기/쓰기·독립 revision·외부 초점을 확인했다.
- 첫 lint는 effect 의존성 경고2개/오류0이었다. 현재성 함수를 별도 바인딩하여 의존성을 명시한 뒤 **lint 경고/오류0**, 관련 `focus|composition` **4통과/16skip**,17.91초. 반복 실행을 고유 개수에 합산하지 않는다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false` 통과.
- `node node_modules/eslint/bin/eslint.js src/features/clients/hooks/use-client-action.ts src/features/clients/components/client-field-definitions.tsx src/features/clients/components/client-field-values.tsx src/features/clients/components/client-image-control.tsx src/app/router/client-edit-entry.test.tsx --no-cache` 통과.
- Node stdin `startVitest`의 [G19 실행 설정](G19_RESULT.md#g19-followup-20261204)을 사용하고 파일 배열은 위2파일, 표적 검사는 `testNamePattern`을 지정했다. config/cache/coverage/fsModuleCache/optimizer/compile cache를 끄고 stdout만 사용했다. build/브라우저/다운로드·검증 산출물·임시 스크립트는 만들지 않았다.
- 문서 위치 확인 중 PowerShell brace 경로/없는 GOALS 경로 읽기와 문서 패치 문맥 확인이 실패했다. 실제 COMMON/GOAL-SPECS 경로/전체 문맥으로 수정했다. 제품/검증 실패와 구분한다. 기존 Browserslist 자료 경고는 갱신하지 않았다.
- 메모리 File 및 createImageBitmap/Object URL/showModal 대체로 요청·해제·늦은 이벤트를 확인했다. 실제 픽셀 디코딩·OS 파일창·native 모달·브라우저 네트워크 관찰은 미실행이다.

### 1차 규칙 검토·2차 원본/연결 재검토

| FRONT_AGENT 기준 | 코드 위치·검증 근거 |
| --- | --- |
| 범위/출처 | 원본7단계와 G20/R03/R20 소비만 재대조. 구현 D05~D07, 시각 V01, 실행 E01, 근거 U01/목 M01을 구분한다. |
| 책임/import | hook은 편집/요청 수명, 3개 컴포넌트 파일은 초안/표시/초점, 기존 store/model은 권한·ID·값을 소유한다. page/shared로 업무 책임을 옮기지 않았다. 신규 의존성·Admin/다른 앱 변경 N/A. |
| 상태/데이터 | URL은 라우터, 미저장 이름/값/파일은 편집기, 저장값은 workspace store. store.edit의 명령 복사/부분 갱신/정의·값·이미지 revision을 유지하고 저장 데이터를 UI 세대에 복제하지 않는다. |
| 요청/중복/격리 | use-client-action의 generation/ref·isCurrent·cancel/run과 기존 entry/AbortSignal. 이전 취소가 새 편집에 적용되지 않으며 실패 재시도/현재 저장은 동작함을 신규5건·전체23건으로 확인했다. Query의 방문/scope 격리는 기존 구현을 유지한다. |
| 접근성/초점 | Definitions/Values의 layout effect 의존성을 명시하고 제거된 내부 초점만 복구한다. 기존 label/aria/IME229·Escape·Dialog 유지. 외부 초점/조합4건 재검증. 실제 Tab/OS IME/320·375px/200%는 미실행이다. |
| 정리/주석 | cancel은 즉시 abort, entry cleanup은 종료 요청 정리. 이미지 decode/Blob URL 정리는 기존 hook을 유지하고 늦은 선택 진입도 차단한다. 변경 hook·함수·테스트의 한 줄 한글 책임 주석을 실제 흐름과 대조했다. |
| 목/보안/검증 선정 | 기존 store의 명령 actor/workspace/revision/초대 제한을 유지한다. 서버 API/업로드/메일·FileReader·새 계산/영속 저장 정책은 N/A. 전체 FE 대신 변경 소비자/직접 연결만 검증한다. 정적 미연결 확인은 network0건 관찰이 아니다. |

수정 후 원본·명세·최종 코드·실패 재현을 다시 대조했다. 취소·재열기·완료의 최신 의도, 필드별 독립 저장·이미지 해제와 기존 생성 고객 연결을 확인했다. 현재 검토/자동 검증 범위에서 추가 대상 결함을 발견하지 않았으며 아래 미실행/근거 부족은 완료로 바꾸지 않는다.

### 후속 웹 확인·수명·다음 범위

후속 실행 시 서버 URL/포트를 확인한다. 가상 Alex(`preview-a`, owner, `studio-a`)로 다음 순서를 사용한다.

1. `/app/clients?tab=settings&keep=audit#origin`: 필드 추가→취소→새 필드 추가/저장, 삭제 안내→취소→다른 필드 삭제. 취소한 이름/이전 삭제가 반영되지 않고 새 편집은 정상 실행되어야 한다.
2. `/app/clients/studio-a%3Aclient-doe?keep=audit#origin`: Phone Number 또는 Email 사용자 필드 값 편집→취소→다시 저장. 기본 연락처 이메일/다른 고객 값은 유지되어야 한다.
3. Update client image→사용자 PNG/JPEG/WebP 선택→취소→재열기/Save→Remove 확인/취소/재열기. 취소한 읽기/저장/제거는 반영되지 않고 목록·상세가 같은 고객 이미지를 표시해야 한다. Write error once/Slow의 실패·재시도·이탈·actor/workspace/Reset도 확인한다.
4. 생성 고객→필드/이미지→프로젝트 고객 선택에서 동일 ID 연결을 확인한다. AccountMenu 등 외부로 옮긴 초점을 완료/닫기가 빼앗지 않아야 한다.

정의·값·Blob은 workspace별 provider 메모리로 같은 문서의 로그아웃/재로그인에 유지하고 Reset/새 문서/새 탭/provider 재생성 때 초기화한다. 초안·오류·읽기·요청은 닫기/방문/범위 변경에 폐기하며 실패는 현재 초안을 유지한다. 편집 세대는 컴포넌트 메모리로 저장 revision과 별개다. Object URL은 표시 중에만 존재하고 교체/이탈 시 해제한다. 실제 서버 업로드·메일·외부 CRM 변경 없음.

G20-E01의 native 모달/Tab·OS IME·decode·스크롤·반응형/확대·시각/네트워크와 사용자 직접 검수는 후속 담당이다. 원본 자산/CSS·필드/파일 정책은 추가 근거가 필요하다. 묶음 연결 검토 후 종료하며 다음 후보 G21~G24는 다음 요청 전 시작하지 않는다. G22도 재개하지 않는다.

<a id="b08-g19-g20-batch-20261203"></a>
## G19~G20 묶음 종료 연결 검토 — 2026-12-03

- G19 `4e540512`, G20 `7bfe0d8b`를 각각 커밋한 뒤 같은 ClientStore의 생성·정의/값·Blob, 프로젝트 고객 참조, AppShell의 readonly entry 주입과 기존 Dialog 소비를 다시 확인했다. 추가 코드 변경 없이 알려진 대상 결함은 해소했다.
- G19 고유37건과 G20 최종34건은 겹치는 검사가 있으므로 합산해 71개 고유 검사로 표시하지 않는다. 묶음 마지막 코드의 G20 34건에 생성→필드/값→이미지 실패/재시도→목록/상세→제거/정의 변경·삭제가 포함된다. G20이 변경하지 않은 프로젝트 소비는 G19의 현재 직접 연결 검사로 확인했다. 새 변경/실패 근거 없이 전체 검사를 반복하지 않았다.
- FRONT_AGENT의 책임/상태/취소/초점/한글 주석·mock 경계, Goal/R03/R20·원본19단계(고유17화면)와 최종 코드/문서 상태를 대조했다. 저장된 고객/연락처/필드 ID, 기본 이메일, 다른 고객·workspace 데이터는 보존된다. 동작별 검증·원본/목 정책·후속 웹 표본·수명은 각 Goal 절을 따른다.
- 브라우저·픽셀 동일성·OS IME/파일 선택·사용자 검수, 원본 자산/정책 부족은 G19/G20 V01/E01/U01/M01 및 기존 BP-009/BP-020/BP-052에 남긴다. B08 전체 완료가 아니다. 다음 승인 묶음 G21~G24로 진행하며 추가 승인·push·배포는 하지 않는다.

<a id="b08-g20-20261203"></a>
## B08 G20 재대조·보완 — 2026-12-03 KST

기준 `4e540512`(G19, main/착수 clean). G19와 독립 구현·검토·커밋이며 B07~B13 순차 승인에 따른 G19~G20 묶음의 두 번째 Goal이다. 코드·자동 검증 반영, 브라우저·시각 동일성·사용자 검수는 대기다.

### 수용 기준·출처

필드 정의 ID/이름과 고객별 값을 분리하고 같은 고객 ID의 이미지 선택 → 미리보기 → 저장/취소 → 목록/상세에 연결한다. 같은 주소 새 이력·사용자/workspace/시나리오/Reset 변경은 편집/읽기/진행 요청을 폐기하고 이미 저장한 고객/정의/값은 유지해야 한다.

기존 로컬 PNG **Clients/Adding a client field 01~04**(87c1f8ab-d786-4b2c-9861-d75e5813e639), **Clients/Uploading a client image 01~03**(44e00e8a-aa9f-41f1-b9bc-682789c80985) **7단계를 직접 열람**했다. G19 공통 준비에서 열람한 결과를 이번 G20 대조에 사용하며 과거 실행 결과로 대체하지 않는다. 01 중복2화면은 G19와 공유하는 동일 Screen ID다. 분석/기존 UI 요소/Goal/R03/R20을 함께 확인했다. 새 캡처·비교 이미지·보관본을 생성하지 않았다.

- 관찰: 3 Fields → 첫 빈 편집 행과 4 Fields → Email 이름 → 저장된 행의 Edit/Delete. Email은 필드 정의명이며 기본 연락처 이메일 값이 아니다. 이니셜/X → Update Image 오버레이 → 사진/업데이트 성공 안내.
- 파일 선택창·크롭·원본 인물 파일·실제 저장 요청은 수록되지 않았다. 2MB PNG/JPEG/WebP 한도·명시적 Save/Cancel·삭제 확인·중복명/필드값 검증·재시도·권한은 기존 목 계약이다.
- 과거 공식 자료/보관본 기록을 이번 직접 조회로 계산하지 않는다. Upgrade/Tasks 표시 차이를 필드 추가의 효과로 해석하지 않는다. 원본 사진·JS 이니셜 규칙·폰트/간격·픽셀 동일성은 미완이다.

### 발견·수정

| 항목 | 분류·원인·보완 |
| --- | --- |
| G20-D01 | 구현 결함: 라우터 이동 후 React 정리 전의 필드 저장이 원본을 변경하거나 일회 실패를 소비했다. useClientAction이 G19의 실제 방문/runtime/store 문맥 수명을 사용하고 저장 신호·성공/실패/취소를 같은 현재성 검사로 묶는다. |
| G20-D02 | 구현 결함: 필드 정의/값 저장 완료가 외부로 옮겨진 초점을 다시 가져왔다. 완료/취소 직전 편집기의 초점 소유 여부를 기록하고 제거되어 body로 유실된 경우만 해당 Edit/Add로 복귀한다. 삭제 완료도 외부 초점을 보존한다. |
| G20-D03 | 구현 수명 보완: 이미지 디코딩은 unmount 정리에만 의존했고 닫기 직후 저장/읽기 취소도 정리 시점에 의존했다. useClientImageDraft에 방문 결합 신호/현재성 검사를 적용하고 명시적 닫기에서 저장·읽기·재시도 파일 참조를 즉시 정리한다. 늦은 bitmap은 close하며 초안에 반영하지 않는다. |
| G20-D04 | 구현 수명 보완: 필드 편집·삭제 확인·이미지 안내의 이전 이벤트를 현재 방문에서만 허용한다. 경로/범위 변경 뒤 이전 native cancel·선택·완료가 새 편집에 적용되지 않는다. |

실제 수정 범위는 clients 편집 컴포넌트3개와 action/image hook2개 및 DOM 테스트다. client-edits/store의 정의 ID·revision/tombstone·고객별 값/이미지 속성 갱신 정책은 변경하지 않았다. G19 AppShell/Query guard와 기존 공통 Dialog/useObjectUrl을 소비하며 다른 Goal 본문을 재구현하지 않았다.

### 실행·실패 이력

- 최초 신규3건: **3실패/10skip**,13.71초. 2건은 이동 직후 저장/일회 실패 소비 결함, 1건은 테스트의 잘못된 AccountMenu 선택자다.
- 선택자를 실제 `.auth-account > button`으로 고친 외부 초점 검사 **1실패/12skip**,10.34초: 실제 Add New Field 초점 탈취를 재현했다.
- 보완 후 신규3건 **3통과/10skip**,15.44초.
- 이미지 이동/제거 취소·범위 변경/늦은 decode와 삭제 완료 외부 초점을 추가한 최종 **3파일34/34**,107.45초. client-edit-entry15(StrictMode), client-edits3, client-entry16(StrictMode). 같은 검사의 재실행을 고유 개수에 중복 합산하지 않는다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js --no-cache <변경 src 파일>`, `git diff --check` 통과.
- 검증은 Node stdin `startVitest`이며 [G19 실행 설정](G19_RESULT.md#b08-g19-20261203)의 cache/config/coverage/optimizer/fsModuleCache 비활성·단일 worker·jsdom을 사용했다. 이번 대상은 `src/app/router/client-edit-entry.test.tsx`, `src/features/clients/data/client-edits.test.ts`, `src/app/router/client-entry.test.tsx`다.
- Node File/Blob 메모리 표본, 대체 createImageBitmap/Object URL/showModal을 사용했다. bitmap.close와 URL 해제·실제 앱/store 연결을 확인했으며 픽셀 디코딩·OS 파일창·native dialog·업로드 성공 검증은 아니다. Browserslist 자료 경고는 기존 상태로 유지한다. 실제 브라우저/네트워크/build/다운로드는 실행하지 않았다.

### 규칙 및 최종 연결 검토

| FRONT_AGENT 항목 | 코드/검증 근거 |
| --- | --- |
| 책임·import | ClientFieldDefinitions/Values/ImageControl은 제어·초점, useClientAction/ImageDraft는 요청·파일 초안, client-edits/store는 저장 ID/버전/권한을 소유한다. 라우터 구현 직접 import·새 의존성·Admin/BE 변경 N/A. |
| 상태·snapshot | URL/방문은 G19 entry, 정의 이름·값·파일은 편집기 초안, 저장값은 workspace store. store.edit의 command 복사/최신 revision 확인을 유지하고 저장 후 기존 Query version으로 반영한다. |
| 요청·중복·격리 | 요청 ref와 AbortSignal.any, entry.isCurrent로 정상 재시도·중복·이탈·scope 변경을 처리한다. 정상 store publish는 contextRevision을 바꾸지 않아 저장 성공을 오인 취소하지 않는다. 34건에서 동일 ID/부분 변경/취소/재시도 확인. |
| 정리 | 요청 controller·entry 구독은 종료 시 해제, 이미지 마지막 파일은 명시 취소/종료 시 폐기, 늦은 bitmap.close·Object URL 해제를 확인했다. FileReader는 현재 사용하지 않아 N/A. |
| 접근성·IME | 기존 label/aria-describedby/조합 ref·native/229·편집 종료 초점을 유지했다. 외부 초점 보존을 추가했고 실제 Tab/OS IME·320/375px·200%는 후속 검증이다. |
| 한글 책임 주석 | 변경 action/image hook·start/cancel/save/remove/close 함수의 책임과 한 줄 한글 주석을 코드별 검토했다. 주석 수로 판정하지 않는다. |
| 목/검증 경계 | 메모리 Blob/현재 고객만 수정하며 API·실제 업로드·메일 없음. 서버권한·이미지 보안/정책 설계는 N/A. 변경 소비자만 검증하고 전체 FE/build는 실행하지 않았다. |

2차로 Goal/R03/R20·원본7단계·최종 코드·동일 고객 연결을 재대조했다. 생성 → 정의 → 값 → 이미지 실패/재시도 → 목록/상세 → 제거/정의 이름 변경·삭제에서 연락처 이메일/다른 고객 값은 유지한다. 해결 가능한 현재 대상 결함은 수정 후 검증했고 미확인 정책을 완료로 바꾸지 않았다.

### 남은 차이·후속 조건·저장 수명

- **G20-V01:** 인물 원본/JS 이니셜 규칙·정확한 폰트/픽셀/행 간격·정적 화면에 없는 Cancel/확인 Dialog 차이 유지. 원본 자산/촬영 조건 확보와 실제 렌더 대조가 필요하다.
- **G20-E01:** 이번 브라우저 금지로 파일창·실제 decode·Tab·OS IME·scroll/반응형/확대·network는 미실행. 후속 허용 환경에서 검증한다. 자동34건을 시각/사용자 검수로 쓰지 않는다.
- **G20-U01/M01:** 필드 타입·문서 프리필·삭제/다중 연락처/파일 한도 정책은 기존 R03/R20/U03/U20·BP-020/BP-052 잔여와 목 가정으로 유지한다. 미수록 기능을 추가하지 않는다.
- 웹 표본: 서버 포트는 후속 실행 때 확인. Alex(owner, studio-a)로 `/app/clients?tab=settings&keep=audit#origin`에서 Email 정의 생성(3 saved/1 unsaved 구분) → `/app/clients/studio-a%3Aclient-doe`에서 Email 값 → 기본 연락처 이메일과 분리 → 이름 변경 후 같은 값/ID → 다른 Sample 고객과 격리 → 삭제 확인/취소.
- 같은 상세의 Update client image → 사용자가 준비한 PNG/JPEG/WebP → 미리보기만 확인 후 Cancel → 다시 선택/Save → 목록/상세 동일 이미지. Write error once/Slow에서 저장 실패·재시도·저장 중 닫기/이탈·사용자 전환을 확인한다. 저장 전 파일/늦은 이미지가 남지 않아야 한다.
- 저장 중 AccountMenu 등 외부 제어로 초점을 옮긴 경우 완료가 이를 빼앗지 않아야 한다. 편집 안에 초점이 있었으면 제거 뒤 기존 Edit/Add로 돌아간다. 범위 변경/같은 URL 새 이력은 이전 편집을 폐기한다.
- 정의/고객별 값/Blob은 provider 메모리·workspace별 원본으로 동일 탭 재로그인에서 유지, Reset/새 문서/provider 재생성에 초기화한다. 편집 초안/오류/읽기/안내는 방문·scope·시나리오 이탈에 폐기, 실패 때 초안은 유지한다. Object URL은 표시 수명에만 존재하고 교체/이탈에 revoke된다. 서버 업로드·영속 파일·CRM 외부 데이터 생성은 없다.
- 다음은 G19~G20 묶음 연결 검토 후 B08 **G21~G24**다. B08/BP-009 전체 완료가 아니다.


> 2026-11-27 현재 결과: [G20 R4 재검토](#g20-r4-recheck) · [G19–G20 최종 연결 검토](G20_RESULT.md#g19-g20-final-review). 아래 최초 기록과 이번 검증을 구분한다.

과거 연결 검증: [G27](G27_RESULT.md)에서 단위87·전체 개발/빌드143개씩과 G18~G27 단일 사용자 흐름을 확인했다. 프로젝트/작업/하위/댓글 연결 대기는 이 범위에서 해소했다. 아래는 해당 Goal 당시 실행 기록이며 원본·시각·환경 대기는 유지한다.

상태: 관찰 범위 목 구현·두 차례 검토·현재 검증 수행. 원본 중간 상태/이미지 파일·시각 차이·환경 검증 대기는 유지한다. 시작 HEAD `57dd550b`(G19), 기존 사용자 변경 없음. 연속 요청일 2026-11-21 KST 기준 작업이며 실행 로그는 다음 날짜에 걸친 UTC timestamp를 포함한다. 사용자 승인 범위의 G20 단독 로컬 커밋이며 실제 API/업로드/Backend/DB/push/배포는 제외한다.

## 근거와 소비 범위

[R03 보완](R03_RESULT.md), [R20 보완](R20_RESULT.md)을 구현 전에 작성했다. App bonsai-web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`, 채택 카탈로그 Latest/2146은 G18 앱 조회 재사용. 이번 MCP2흐름/7단계 조회, 두 ANALYSIS 4·5·8절 및 실제 원본 PNG7개 확인. 촬영일·제품 빌드·원본 CSS viewport/DPR은 미확인이다.

| Flow | ID | 단계/Screen ID |
| --- | --- | --- |
| Clients/Adding a client field | 87c1f8ab-d786-4b2c-9861-d75e5813e639 | 01 `sc_cc68ecaccb72426b8573fca9ece52fc9`, 02 `sc_175d01279ca24ead910995ea1cc957d3`, 03 `sc_c231351f09ab4afe865acaf6e68add0f`, 04 `sc_3d631d315dcb40969d26412f158df64c` |
| Clients/Uploading a client image | 44e00e8a-aa9f-41f1-b9bc-682789c80985 | 01 `sc_b1619b6b9fc3405e8ad67fd26f405b62`, 02 `sc_1a5d9cd5fb3c48fd97c2c8a8d3d7019e`, 03 `sc_7a2bb697a852495e8fd9be9fe6563b0a` |

원본: `bonsai_analysis/flows/{위 Flow}/screens/NN_ScreenID.png`. 메타데이터 `/tmp/onehandsales-g18-g27/G20/mcp-sources.json`. Add New Field 첫 빈 행·3→4표시·Email 이름·Done 저장 행, 이미지 오버레이/X·교체 성공 알림은 관찰했다. 파일 선택/검증/저장/제거 중간 과정·고객 값 입력 UI·삭제 영향은 미수록으로 목 가정을 분리했다. 현재 사이트나 API/실계정은 조회하지 않았다.

## 구현·ID·상태 수명

- `/app/clients?tab=settings`: 정의 추가/수정/삭제 확인. 저장 정의 수와 빈 편집 행 수를 구분한다. 정의 ID는 workspace 소속이며 이름 변경에도 유지한다. 이름1~100자/trim·대소문자 중복 거부는 목 규칙이다.
- `/app/clients/:clientId`: Additional Info에서 고객별 값 편집/Done/Cancel. 정의 ID·고객 ID·각 revision을 별도로 검증한다. Email이라는 필드는 기본 연락처 이메일과 무관하다. 값은 선택 텍스트1000자 한도, 빈 값 허용의 목 가정이다.
- 정의 삭제는 확인 후 모든 고객의 해당 정의 값만 함께 삭제한다. 삭제 ID tombstone/정의·값 revision으로 늦은 저장/이름 변경/재추가가 삭제를 되살리지 못하게 한다. 문서 프리필의 서버 연쇄 영향은 확정하지 않는다.
- 대표 이미지: 선택→로컬 실제 디코딩→미리보기→Save Image, 실패 재시도/다른 선택/취소. PNG/JPEG/WebP≤2MiB는 명시한 로컬 한도이며 실제 업로드는 없다. X→확인 제거 후 이니셜로 복귀한다. 목록/상세의 같은 고객 Blob을 표시하고 Object URL은 교체·취소·이탈 시 해제한다.
- 필드·이미지 저장은 각 속성만 원자적으로 바꾼다. 오래된 이미지 초안으로 다른 값/최신 이미지를 덮지 않는다. G15 회사 로고/G73 포털 이미지와 분리한다. 파일 마지막 선택만 반영하며 취소/이탈·scope/revision/generation 변화 후 응답은 폐기한다.
- 조회/공통 생성/G19 시나리오 구조를 재사용했다. `ClientEdit` 순수 변경·저장소·`useClientAction`/이미지 초안·UI 책임을 분리하고 공통 `useObjectUrl`을 추가했다. 신규 의존성·HTTP adapter 없음.
- owner/허용 일반 member만 고객 변경 가능, G18 초대 협업자 직접 접근은 기존 저장소 제한을 유지한다. 저장 데이터는 같은 탭 재로그인 유지, workspace 격리, 새 문서/새 탭/Reset seed 초기화. 실패는 초안 유지, 취소/이탈은 폐기한다. 정상/빈/읽기 실패/권한 상태는 G19 결과 및 이번 회귀로 유지했다.

## 1차 검토와 수정

코드의 ID/저장 경계·취소/응답·이미지 수명·실제 navigation과 원본 비교를 검토했다. 다음 실행 결과와 검토 판정은 별도다.

1. 최초 환경 명령을 루트에서 실행해 Corepack pnpm12.21.0을 선택했고 요구 pnpm8.14.1과 불일치했다(`typecheck-first.log`). FE/user-web에서 Node24.18.0/pnpm8.14.1로 수정했다.
2. 새 Blob 단위 테스트에 Node Blob 타입을 직접 import해 DOM 타입과 `bytes()` 반환형이 충돌했다(`typecheck-implementation.log`). node 테스트 환경에서 global Blob을 사용하도록 수정했다. 강제 타입 캐스트 없음.
3. 첫 개발 브라우저6개 중4통과/2실패. 필드 흐름은 같은 이름의 h1/h2를 함께 선택한 테스트 locator 오류여서 level1을 명시했다. 이미지 실패 재시도 더블클릭은 앱 결함이었다: 재시도 시작에 오류가 사라져 버튼 위치가 바뀌고 둘째 클릭이 Dialog 배경 닫기가 되어 저장을 취소했다. 성공/취소 때까지 오류 영역을 유지해 버튼 이동을 막았다. 동일 재현 테스트가 수정 후 통과했다.
4. 원본 병치7개를 직접 검토하고 필드 이름16px/행52px·추가 버튼36px·위 간격을 조정했다. 이미지가 있을 때 inline baseline 때문에 상세 헤더가5px 늘어나는 현상을 grid/block 표시로 수정했다. 320폭 필드 캡처는 처음 scroll0이라 편집 행이 보이지 않아 실제 입력이 준비된 위치로 재촬영했다.
5. 최종 비교 파일 생성은 기본 python3의 Pillow 부재로 실패했다. 이미 Pillow가 있는 `/opt/anaconda3/bin/python3`로 재실행해7개를 생성했다. 앱 검사 실패와 구분하며 의존성을 추가하지 않았다.

## 현재 실행한 명령·결과

macOS `FE/user-web`, `eval "$(fnm env --shell zsh)" && fnm use 24.18.0`, Node24.18.0/pnpm8.14.1. 기존5173 보존, 검사 개발5175/빌드4175. 모든 로그/JSON/캡처는 `/tmp/onehandsales-g18-g27/G20/` **임시 보관**이다.

- `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm test`, `corepack pnpm build`: 최종 `typecheck-final.log`, `lint-final.log`, `unit-final.log`, `build-final.log` 통과. **단위64/64**, 기존 chunk>500kB 경고 유지.
- `PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g18-g27/G20/dev-final.json corepack pnpm exec playwright test tests/e2e/clients.spec.ts tests/e2e/client-fields-images.spec.ts --workers=2 --reporter=list,json --output=/tmp/onehandsales-g18-g27/G20/dev-final`: **6/6**. 빌드는 같은 대상에 `-c playwright.preview.config.ts`, `build-browser-final` 경로로 **6/6**.
- 첫 `dev-first`:4/6. 수정 후 `dev-second`, `build-browser-second`:각6/6. 이후 시각 보정 후 위 최종 실행 각각6/6을 별도 보존한다. 최초 실패를 최초 통과로 합치지 않는다.
- 단위3개 추가: 정의/값/연락처 분리·이름 검증/ID·삭제/tombstone, 독립 속성 저장/오래된 revision, 실패 원자성/형식/abort/workspace 전환. G19 단위도 함께 실행했다.
- G20 E2E3개: 정의/값/다른 고객/rename/delete·오류/취소/재진입, 실제 PNG/SVG/초과/손상 파일 디코딩·재시도/저장/목록·상세/제거/Object URL 해제, 320폭 긴 한글·합성IME·늦은 저장 중 Escape·새로고침. G19 생성/조회/탭/이력3개도 회귀했다. navigation·파일 디코딩·요청을 mock/차단하지 않았다. Object URL wrapper는 실제 함수 호출을 관찰만 한다.
- 최종 개발 요청14514/빌드103, 실제5173 캡처 요청3631. 각 **API·외부0, 요청 실패0, console오류0**. `verification-summary.json`에 최초/재실행을 분리했다.
- `node /tmp/onehandsales-g18-g27/G20/capture.mjs` 최종10PNG, 마지막 Reset 정상값 복원. `/opt/anaconda3/bin/python3 /tmp/onehandsales-g18-g27/G20/compare.py` 정상7개 비교 생성.

## 시각 비교·2차 재검토

원본2880×1800을 MCP1440×900에 정규화하고 구현1440×900/DPR1/scroll0·동일 행/입력/알림 상태로 비교했다. 원본 DPR2라고 단정하지 않는다. G19 공개 폰트를 재사용했으며 원본 파일 동일성은 미확인이다.

- `captures/field-01~04.png`, `image-01~03.png`, `field-narrow.png`, `value-narrow.png`, `image-preview-assumption.png`.
- `comparisons/{field-01~04,image-01~03}-{source,side-by-side,difference}.png`. 첫7병치를 직접 확인했고 수정 후 대표 field-02/image-03 및 좁은 입력을 재확인했다. 수정 전은 `captures-first-review/`, `comparisons-first-review/`에 보존.
- 정규화 추정값: 필드 입력549×40, 행52/편집60, 이미지84×84, overlay12px/17px. 색·테두리·패딩·행 위치를 비교했다. 측정표/브라우저 버전은 `capture-report.json`.
- 2차 코드 검토는 저장 전 최신 scope/ID/revision, 삭제 후 부활 차단, 실패·중복·취소 수명, Blob URL 정리와 Query 소비를 확인했다. 한글 책임 주석 검사16파일 누락0(`comment-review.json`), diff 공백 검사 통과. 현재 범위의 재현 결함은 수정 후 다시 발생하지 않았다. 아래 대기를 남긴 목 구현/검증 커밋 판정이다.

## 남은 차이·자료/환경 대기

- 원본 인물 이미지 파일이 없어 기존 `recorded-company-logo.png`를 시험 파일로 사용했다. 원본 인물과 같은 자산이라고 쓰지 않는다. 원본 JS 이니셜/초기X 의미 미확인: 회사명 이니셜·이미지가 있을 때만 X를 표시하는 목 가정이다.
- 원본 Cancel/확인/실패/값 편집/모바일/hover 동작은 미수록. 임시 중간 상태를 원본 관찰로 취급하지 않는다. 원본 폰트 굵기·일부 아이콘/배지·태그/상단 간격·우측 추가 정보 행/접촉 카드 높이·Help 플로팅 버튼 차이는 남는다. 완전 일치 아님.
- 실제 OS IME·보조기술·Firefox/WebKit·실기기 검증 미수행. Chromium 합성 composition/좁은 폭을 OS 검증으로 표시하지 않는다.
- 필드 타입/실제 삭제/문서 프리필/파일 압축·영속/권한 정책은 후속 서버 메모. R03 연락처·lifecycle, R20 저장 뷰·검색 등 전체 완료 아님. G21 고객 프로젝트 연결은 다음 Goal에서 수행한다.

## 5173 확인 순서

1. `/app/clients?tab=settings` → Continue as Alex → Add New Field → Email → Done. 고객 상세에서 별도 값 입력 후 저장하고 기본 연락처 email이 유지되는지 확인한다.
2. Edit Fields에서 이름 변경 → 같은 고객 값 유지 → Delete 확인/취소 및 실제 삭제. 다른 고객 값과 정의의 경계를 확인한다.
3. 상세 이미지 → Choose image → 로컬 PNG → Cancel/재진입 → 다시 선택·Save. Clients 목록/상세 왕복에서 같은 저장 이미지 확인. X→취소/제거.
4. Client preview controls Write error once → 저장 실패 입력 보존 → 재시도 더블클릭. Slow → 저장 중 Escape → 늦은 값/이미지가 반영되지 않는지 확인한다.
5. 좁은 화면·키보드·뒤로/앞으로 확인 후 Normal/Reset preview. 새로고침은 인증/저장 seed 초기화 정책이다.

### G21 원본 연결·현재 회귀

[G21 결과](G21_RESULT.md): 기존 프로젝트 ID를 유지하며 새 생성 프로젝트를 고객별 목록/전체 보드/팀 초대/초대 수락자 목록에 같은 ID로 연결했다. 영향 대상 개발/빌드30개씩 현재 검증했다. G18의 새 프로젝트 접근 연결은 수행, Tasks는 G25~27 후속 연결. 기존 원본/시각/환경 대기 및 위 과거 기록은 유지한다.

### G27 최종 연결·회귀

[G27 결과](G27_RESULT.md)의 전체 회귀와 단일 연결 시나리오에서 같은 고객/필드/이미지/프로젝트/초대/작업/하위/댓글 ID를 확인했다. G26 활동 높이·스크롤은 G27에서15원본 상태를 재캡처/비교했다. 최초 실패와 당시 수치는 위에 보존한다. 현재 전체 검사143개씩 통과가 미수록 원본/서버 정책·시각 동일성·실제 OS 환경 완료를 뜻하지 않는다.
<a id="g20-r4-recheck"></a>
## G20 R4 재대조·보완 — 2026-11-27 KST

현재 판정: **구현 보완·로컬 검증 수행 / 엄격한 원본 동일성·실제 브라우저·미수록 정책 미완**. 시작 커밋은 G19 `90b36f5d`이며 아래 과거 실행 수치를 이번 검증으로 재사용하지 않는다. 사용자 승인에 따라 G20까지만 진행한다.

### 작업 전·후 네 기준

| 기준 | 검토·보완 범위 |
| --- | --- |
| FRONT_AGENT | G19에서 읽은 규칙과 엔지니어링 체크리스트를 재대조. 한글 책임 주석·UI/hook/store 분리·초안/저장·중복/취소/최신 요청·초점·오류 설명·IME·Object URL 정리를 확인 |
| 명세·선행 | G20과 R03/R20의 필드 정의/값 분리, 빈 편집 행 개수, 이미지 선택/미리보기/저장·실패/취소, 같은 ID 재진입을 확인. R4 관찰3·남은 분석2와 공통12기준 적용 |
| 코드 영향 | 필드 정의/고객별 값/이미지 제어, 고객 page의 이력별 편집 수명, G19 생성 성공 알림 연결. 기존 useClientAction·이미지 decode 취소·store revision/tombstone·공통 Object URL 수명 유지. G01 Dialog·G15 로고·G16 브랜드 및 기존 프로젝트 선택 회귀 포함 |
| 원본 | 위 두 Flow의 MCP7단계 ID/순서/1440×900 메타데이터를 재조회. 로컬7PNG를 전부 직접 열고 ANALYSIS4/5/8절·R4 관찰과 대조. 공식 API/실계정 재조회 아님 |

### 관찰 대응과 남은 차이

| R4 항목 | 원본 단계와 현재 판단 |
| --- | --- |
| F020-O01 | 필드01의3정의 →02의첫 빈 행/4 Fields →03의Email 이름 →04의회색 이름 배경/Edit/Delete. 기존 삽입 순서·짧은 입력/오른쪽 Done·정의 ID/개수를 유지하고 조합·취소/재진입을 보완 |
| F020-O02 | 01 Upgrade Now,02–04의숨김/Tasks 붉은 점은 다른 snapshot. 필드 추가를 구독 변경/업무 알림 생성으로 연결하지 않음. 정확한 원본 셸 상태 재현은 대기 |
| F023-O01 | 이미지01의이니셜/X →02의두 줄 Update Image/밝은 오버레이 →03의인물 그림/동일 X·태그/업데이트 안내. 이니셜에도 외곽 X를 표시하고 hover/focus 색·SVG X·알림 원형 체크를 보완. 생성 알림을 새 업데이트 알림으로 교체 |
| F020-A01/F023-A01 | 필드 타입·중복/삭제 정책, 이미지 hover 원인·원본 파일/crop·제거/실패 단계는 미수록. 완료로 변경하지 않음 |

2880×1800 PNG의 비교용 절반 좌표 기준: 정의 표 좌측260/우측1380, 입력271–820·높이40, 표시 이름 높이32/행52, Done 우측 약1360, 이미지 외곽 약260–345/상단110–195, X 중심 약345/110. 실제 CSS viewport/DPR·원본 font/weight를 확정한 측정은 아니다. 구현의 Cancel은 미수록 취소/터치 접근을 위한 목 제어로 남아 원본 정적 화면과 차이가 있다. 원본 인물 이미지와 JS 이니셜 생성 규칙은 확보하지 못했다. 기존 Gellix/아이콘을 동일 자산으로 인증하지 않는다.

공통12기준: C01 ID/순서/파일/크기 대조, C02–04 셸/표/이니셜/오버레이/알림과 문구·정의/값 대응, C05–08 비교 좌표와 폰트/색/자산의 확인 한계, C09–11 입력/빈 행/실패/취소/저장·재진입, C12 G19 같은 ID/목록·상세·기존 선택 연결을 확인했다. 전수 요소 계수·실제 렌더 픽셀 비교·시각 동일성은 미완이다.

### 발견한 문제와 조치

1. 필드 정의와 값의 조합 중 Escape가 편집을 취소했다. Enter/Escape의 composition ref·native isComposing·229 방어를 동일하게 적용했다.
2. 조합 중 Cancel을 누른 뒤 새 편집에서 저장이 막혔다. 정의/값의 시작·취소에 조합 상태를 초기화했다.
3. 동일 고객 URL의 새 이력에서 이미지 편집·늦은 디코딩이 남았다. 상세/탭의 편집 경계를 location.key·목 시나리오에 연결해 입력·삭제 확인·요청·읽기·안내를 함께 폐기했다. 이미 저장한 고객/정의/값은 유지한다.
4. 이름 편집 종료가 항상 Add New Field로 돌아갔다. 실제 편집하던 행이 렌더된 뒤 해당 Edit로 복귀하도록 수정했다. 값 편집은 예약된 RAF 대신 렌더 완료 시 초점을 복구한다. 오류 메시지는 입력의 aria-describedby로 연결했다.
5. 생성 직후 이미지 저장 시 성공 안내 두 개가 같은 위치에 겹쳤다. DOM에서2개를 재현하고 성공 callback으로 생성 안내를 닫아 최신 업데이트1개만 남겼다.
6. 원본은 이니셜 상태에도 X가 있지만 기존 코드는 사진이 있을 때만 표시했다. X를 유지하되 업로드한 이미지가 없으면 `No image to remove`로 안내하며 삭제 성공/고객 변경을 만들지 않는다. 이 중간 안내와 이미지 삭제 확인은 원본 관찰이 아닌 목 가정이다.

### 검증 과정과 해석

- 최초 DOM6개:4실패/2통과. 조합 Escape, 정의·값 재편집 저장, 동일 이력 이미지 편집 문제가 재현됐다. 지연 저장2개는 최초 대기 시간이 조회 지연까지 포괄하지 못해 즉시 편집 종료·3.3초 후 저장 상태까지 검사하도록 강화했다. 최초2통과만으로 원본 코드의 취소가 정상이라고 결론내리지 않는다.
- 보완 후 G20 DOM6+G19 DOM8+기존 고객 edit store3 **17/17**,28.67초 통과. 이후 생성→필드/값→이미지 실패 재시도/목록/상세/제거·정의 변경/삭제를 연결하고 파일 형식/용량·디코딩 실패/재시도·최신 선택/URL 해제를 추가했다.
- 확장 DOM9개 중1개는 테스트의 `.click()`이 브라우저와 달리 초점을 이동하지 않는 문제였다. 실제 시작 초점을 설정한 뒤 **9/9**,38.58초 통과. 이미지 decode mock의 TypeScript 반환 타입 오류도 테스트 코드에서 수정했다. 제품 결함으로 계산하지 않는다.
- 알림 겹침은 추가10번째 테스트에서 별도 재현했다. 선택 실행1개 실패와 넓게 매칭된4파일18개 중1실패는 수정 전 기록이다. 수정 후 최종 전체 결과를 아래에 기록한다.
- 이미지 테스트는 Node File/Blob과 실제 앱·저장소를 사용하되 `createImageBitmap`/Object URL·native dialog를 대체했다. 실제 이미지 픽셀 디코딩/OS 선택창·파일 업로드·브라우저 렌더 검증이 아니다.
- app/node `tsc --noEmit --incremental false`, 전체 eslint 통과. Vite `write:false` 메모리 빌드1976모듈/3출력,8.90초 통과. 새 임시 파일/캐시/증거/스크린샷/trace/보고서 없음.

### 남은 미확인: 이유와 영향

| 구분 | 이유 | 영향 |
| --- | --- | --- |
| 원본 정보 | 폰트 파일·원본 인물 파일/크롭·JS 이니셜 규칙·촬영 CSS viewport/DPR·미수록 필드/삭제/파일 정책 없음 | 엄격한 Bonsai 동일 재현 완료 아님. 비교 수치·파일 한도·Cancel/확인 화면은 관찰/목 가정을 구분 |
| 실행 환경 | 연결 브라우저 세션·기존 preview/debug 서버 없음. 산출물 제한에 따라 새 브라우저 프로필을 만들지 않음 | 실제 native dialog·OS IME·모바일/터치/확대·스크롤·픽셀·console/network 미실행. 실제 API 요청 수 null/not_observed |
| 작업 범위 | 고객 FE 목 한정 | 실제 업로드/영속 API/DB·문서 프리필/서버 권한·G21 새 구현은 수행하지 않음 |

### 최종 커밋 전 검증

알림 보완을 포함한 최신 전체 **44파일278/278,246.74초** 통과. G20 DOM10·G19 DOM8·고객 생성/편집 store7·기존 프로젝트 store6과 이전 전체 회귀를 포함한다. 최신 app/node 타입·전체 lint·메모리build 통과. 원본4Flow19단계의 ANALYSIS 단계 ID·PNG 순서와 MCP를 기계 대조했고 전부 일치했다. 19PNG 디코딩/2880×1800/해시를 읽기 전용 확인했으며 원본 문서·이미지는 변경하지 않았다. 결과/명세/색인의 추가 링크13개와 JSON/R4 관찰10개·남은 분석5개 배정도 확인했다. 실제 브라우저·엄격한 시각 동일성은 대기이며 테스트 통과로 승격하지 않는다.

<a id="g19-g20-final-review"></a>
## G19–G20 전체 연결·네 기준 최종 검토 — 2026-11-27 KST

G19 `90b36f5d`, G20 `31cf8033`의 별도 로컬 커밋 뒤 재검토했다. 코드 추가 수정 없이 최신 전체278개 통과의 코드와 동일한 상태를 확인했다. 실제 브라우저/픽셀 검증을 새로 수행한 것으로 계산하지 않는다.

| 기준 | 최종 재대조 결과 |
| --- | --- |
| FRONT_AGENT | 체크리스트·컴포넌트 책임/목 상태·취소/초점/IME·한글 주석과 변경 파일 검토. 공통 실행 코드/BE/Admin/ENV/의존성 변경 없음. 실제 브라우저 접근성·좁은 폭은 미실행 |
| 갱신 Goal·선행 | G19/G20·R03/R20 소비와 R4 관찰10/남은 분석5·공통12기준 대조. JSON과 달리 명세·원본 대응표에 남아 있던 미대조 표기10행 및 Goal 요약2행을 수정. 최초 결과는 과거로 명시하고 현재 결과 링크 보완 |
| FE·연결 | 생성의 같은 ID → 목록 → 상세 → 정의 추가/값 저장 → 이미지 실패·재시도·목록/상세 반영 → 취소/제거 → 정의 이름 변경/삭제를 현재 DOM10개 중 연결 테스트에서 검증. 기존 G19 DOM8·store7·프로젝트 store6 및 전체 이전 회귀 포함. 생성/이미지 성공 안내1개, Contact.email 분리, Sample 고객 격리, 이력 취소와 URL 해제 확인 |
| Flow·단계·원본 | 원본4Flow19단계·고유17Screen ID. MCP/ANALYSIS/PNG 순서 일치와 공유2화면 해시 동일. 작업 중 각 원본을 직접 확인했고 문서/PNG 변경 없음. 촬영 조건·정확한 폰트/원본 자산·픽셀·미수록 정책은 완료로 바꾸지 않음 |

최종 기능 검증: **44파일278/278,246.74초**, app/node 타입·전체 ESLint·메모리 Vite1976모듈/3출력 통과. 마지막 추가 변경은 문서 상태/연결뿐이므로 기능 검증을 불필요하게 반복하지 않았다. 추가·수정 문서 링크57개 오류0, JSON 배정·명세 관찰10행·대응표10행·diff 공백 검증을 통과했다. 별도 로컬 커밋으로 남기며 G21 신규 구현·push·배포는 수행하지 않았다.

남은 원본 정보: 정확한 font/weight·이미지/잎/아이콘 자산·viewport/DPR·이니셜/태그 표시·포털 전체 URL·미수록 필드/파일/삭제 정책. 영향은 **엄격한 Bonsai 동일성 미완**이다. 남은 실행 검증: 연결 브라우저/preview가 없고 현재 산출물 제한 때문에 새 프로필을 생성하지 않아 native dialog·OS IME·실제 파일 디코딩/선택·모바일/스크롤·network/console·픽셀 비교를 수행하지 못했다. 합성 DOM·대체 디코딩 통과는 이 검증을 대신하지 않으며 실제 API 요청 수는 미관측이다.

## 사용자 요청 추가 연결 검토 — 2026-11-27 KST

G19 검색·정렬/생성 취소의 주소 보존과 조합 초안을 보완한 뒤 G20 DOM10개·고객 편집 store3개를 포함해 **영향5파일33/33,49.11초**, app/node 타입·전체 lint·메모리build를 통과했다. [추가 발견·수정·검증·한계](G19_RESULT.md#g19-g20-additional-review). G20 실행 코드는 추가 변경하지 않았다. 위 전체278개는 수정 전 이력이며, 실제 브라우저·픽셀 동일성·원본 미수록 대기는 유지한다.
