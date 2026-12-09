# G16 — 문서 브랜드 기본값 실행 결과

<a id="g15-g16-final-review-20261204"></a>
## 묶음 종료 재검토 — 2026-12-04

- Goal별 로컬 커밋: G15 `95648f04`, G16 `c30677b4`. 두 커밋 뒤 합산 diff·실제 저장/문서 소비·결과 링크를 다시 확인했다. 현재 해결 가능한 추가 발견 결함 없음. 후속 근거/브라우저/시각/사용자 검수는 계속 미완료다.
- 공유 로고의 G15 선택/제거와 G16 선택/요청별 취소, 두 페이지의 재조회 초점, 주소 하위 Save와 전체 Save, 같은 회사 ID의 정보/브랜드 필드 병합, owner 명령 경계, 기존 문서 snapshot과 새 문서 기본값, scope/이력 변경 후 취소와 외부 초점 보존을 확인했다. 정상 회사·업무 ID/저장 데이터와 G13 완료 저장·인증 인계 코드는 변경하지 않았다.
- 이번 고유47건 = 회사 DOM15 + 주소 DOM4 + 회사 저장소4 + 브랜드 저장소5 + 브랜드 DOM16 + 직접 문서 소비3. 타입·변경 lint·diff 검사 통과. 커밋 뒤 새 코드 변경/실패가 없어 전체 검사를 반복하지 않았다. 현재 추가한 결과/계획 anchor3개가 실제로 존재함을 stdout으로 확인했다.
- 원본 직접 열람 합계21단계 참조/19개 고유 화면: 회사01~08, 로고01~04(회사 화면2개 중복), 공개 프로필01~03, 브랜딩01~06. 기존 PNG만 읽었으며 증거/제공 파일/세션 백업 변경·생성·복원 없음. 실제 FE 브라우저·build·캐시·보고서·외부 서비스·push/배포는 실행하지 않았다.
- **이번 G15~G16 묶음에서 종료한다.** 다음 후보는 이미 보완 기록이 있는 G17~G18의 추가 검토이며 사용자의 다음 요청 전 착수하지 않는다. G21 이후 미완료 범위나 G22 작업을 임의 재개하지 않는다. 과거 자동 연속 진행 문구는 당시 기록으로만 유지한다.

<a id="g16-followup-20261204"></a>
## G15~G16 묶음 추가 검토 중 G16 — 2026-12-04

묶음 착수 HEAD `36b6419e6ebf369fb65b8ced5687db3cac0dfbab`(main/clean), G16 시작 기준은 이번 G15 커밋 `95648f04`다. 아래 과거 실행·실패·브라우저 확인과 별개인 현재 실행이다. **이번 승인 범위는 G15~G16 추가 검토 후 종료**이며 G17 이후나 G22를 진행하지 않는다. 별도 R 선행은 없고 R01/R02 및 인증·온보딩 전체 재검증은 하지 않았다.

### 직접 원본 확인과 수용 기준

- `bonsai_analysis/flows/Settings/Editing branding settings/screens/01~06_*.png` 6개를 직접 열고 ANALYSIS의 단계·UI·R4·업무 규칙·미확인을 대조했다. 01 로고/84×84/No image/샘플 청구서, 02 Font·Color `#22AD01`/White Label, 03 헤더 5항목, 04 회색 건축 Abstract, 05 식물 Plant, 06 Plant 유지/저장 성공 표시를 확인했다. 기존 보관 원본만 읽었고 추가 MCP/공식 사이트 조회·보관본 생성은 하지 않았다.
- 원본은 미리보기와 새 문서 적용 안내, 저장 성공 표시의 근거다. 정확한 저장 필드·권한·취소·키보드·파일 제한·서버 동작의 근거로 확대하지 않는다. `Discard`, `Cancel image`, 재시도, owner-only, 메모리 저장은 기존 목/접근성 계약이다.
- 수용 기준: 미리보기→명시 저장/폐기→같은 회사 재진입, 로고 교체/취소/실패, 현재 요청만 취소, 제거된 제어의 초점 복구와 외부 초점 보존, 실제 라우터·scope 수명, 회사 저장과 브랜드 기본값/기존 문서 복사의 독립성. 기존 D01~D04를 재개발하지 않고 필요한 회귀를 선택했다.

### 발견·수정

| 분류 | 발견·보완 | 근거 |
| --- | --- | --- |
| 구현 결함 G16-D05 | Discard/Retry 재조회로 호출 버튼이 제거되면 초점이 body에 남았다. `useBrandingEditor`의 재조회 완료 후 같은 entry에만 현재 Discard/Retry로 복원한다. 외부 제어 초점과 새 방문은 건드리지 않는다. | `use-branding-editor.ts:reload/focusAfterReload`, `pages/branding-settings/index.tsx` ref, 신규 DOM3건 |
| 구현 결함 G16-D06 | 로고 A의 이전 취소 핸들러가 B 선택 직후의 새 요청까지 중단했다. `useCompanyLogo`의 현재 요청 ref와 표시된 요청 identity를 대조한다. pending 요청 자체를 state로 보유하여 교체 중에도 새 취소 제어가 갱신되며 정상 취소가 가능하다. 거부된 취소는 초점 예약도 만들지 않는다. | `use-company-logo.ts:cancelCurrentRead/cancel/select`, `brand-logo-picker.tsx:cancel`, 이전/현재 취소 DOM2건 |

G15 공유 로고 hook의 파일 선택/제거/오류/URL 정리 계약은 유지한다. 회사/브랜드 저장 필드·권한·ID·문서 소비 코드·공통 Dialog/라우터는 변경하지 않았다. 기능 창작·새 옵션·새 서버 요청은 없다.

### 실행·실패 이력

- 최초 추가 표본3건 중2실패/1통과. 보완 중5건 검사에서4실패/1통과: 초점 effect가 조회 시작보다 먼저 예약을 소비한 순서 문제를 수정했다. 같은 DOM 노드의 `.click()`은 최신 핸들러로 재연결되므로 이전 요청 이벤트 재현을 별도 포착 핸들러 호출로 바로잡았고, 같은 pathname의 새 이력이 자동으로 본문에 초점을 준다는 테스트 가정도 제거했다. 외부/본문 초점은 명시적으로 옮긴 뒤 보존을 검증한다.
- 수정한 표본5/5 통과. 교정된 실패 표본2건을 기준 `95648f04`의 hook/picker/page 소스를 **git show→Vite 메모리 transform**으로 읽어 다시 실행하여2/2 실패를 확인했다. 작업 파일/기존 증거를 되돌리거나 임시 파일을 만들지 않았다. 이로써 초점 유실과 오래된 취소를 기준 코드의 결함으로 구분했다.
- 최종 화면 회귀: `branding-entry.test.tsx`16 + `company-settings-entry.test.tsx`15 + `company-address-entry.test.tsx`4 = **3파일35/35**, 70.15초. StrictMode에서 새 이력·scope·IME/229·save-error/slow·취소·외부 초점·주소 하위/전체 저장·파일 정리를 포함한다.
- 실제 문서 소비 회귀: `proposal-store.test.ts`의 `G36 creates Drafted IDs`, `contract-store.test.ts`의 `G41 atomically creates`, `invoice-connected.test.ts`의 `G57–G60 preserves all domains`를 `testNamePattern`으로 선택했다. **3파일3/3**, 무관한21건 skipped, 23.60초. 기존 문서 snapshot과 원본 도메인 보존, 새 청구서의 최신 저장 브랜드 반영을 확인했다. 해당 Goal 전체 완료를 뜻하지 않는다.
- G16 이번 고유 검증은 **38건**. 이번 G15에서 실행한 저장소9건과 합치면 묶음 고유47건이고 G15 회귀19건은 중복 합산하지 않는다. 과거34건/48건은 이번 수치에 넣지 않았다.
- 실행은 PowerShell의 `NODE_DISABLE_COMPILE_CACHE=1`, `JITI_CACHE=false`, `JITI_FS_CACHE=false`와 `node --input-type=module` stdin의 `startVitest('test', 파일목록, ...)`. `config:false`, `configFile:false`, `cache:false`, `coverage.enabled:false`, `experimental.fsModuleCache:false`, client/ssr optimizer disabled, `optimizeDeps.noDiscovery:true/include:[]`, threads/maxWorkers1, jsdom, `vitest.setup.ts`, React plugin, stdout만 사용했다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`: 테스트의 포착 핸들러 배열 접근에서 TS2532 1건 → 기존 유사 표본과 같은 `Reflect.get`으로 타입 표현 수정 후 통과. 런타임 흐름 변경이 없어 전체 DOM 검사는 반복하지 않았다.
- `node node_modules/eslint/bin/eslint.js src/app/router/branding-entry.test.tsx src/features/company-settings/hooks/use-company-logo.ts src/features/document-branding/components/brand-logo-picker.tsx src/features/document-branding/hooks/use-branding-editor.ts src/pages/branding-settings/index.tsx --no-cache`: 통과. 테스트 타입 표현 수정 후 해당 파일 lint도 통과. `git diff --check` 통과.
- 오래된 Browserslist 데이터 경고 유지, 의존성 갱신 없음. 조사 중 잘못 지정한 소스 파일/PowerShell glob은 실제 파일명으로 바로잡았으며 변경/삭제는 없었다. 종료된 실행 세션의 출력 회수 실패 후 범위 제한 재실행으로 결과를 확보했다.

### 규칙 검토와 최종 연결 재검토

| FRONT_AGENT 기준 | 위치·판정 근거 |
| --- | --- |
| 범위/책임/import | page는 ref 조합, `useBrandingEditor`는 조회·초안·초점, `useCompanyLogo`는 로컬 읽기 요청, store는 기존 저장·권한 책임 유지. feature→app import/새 의존성 없음. |
| 상태 소유권/scope | request ref는 즉시 취소 대상, pendingRequest state는 렌더된 요청 identity. entry의 라우터/runtime/scenario guard와 AbortSignal을 유지한다. 새 이력·계정/시나리오의 오래된 조작 DOM 회귀 통과. Query 캐시 신규 설계 N/A(기존 직접 목 reader). |
| snapshot/중복/실패 | 기존 저장 snapshot과 회사/브랜드 revision 유지. 이전 로고 취소는 새 읽기를 취소하지 않고 새 취소는 정상 작동한다. 실패/재시도·진행 취소·같은 이력 중단 후 실행 통과. |
| 정리/초점/접근성 | reload 초점은 조회 시작 이후/완료 시에만 소비, 같은 entry/body 조건. 외부 초점 보존·새 방문 예약 거부. 파일 abort/bitmap.close/object URL revoke 유지. 신규 timer/listener N/A. label·오류 연결·키보드/229 DOM 회귀. 실제 Tab/OS IME/반응형은 미실행. |
| 데이터/권한 | 저장소9건은 이번 G15 실행으로 동일 ID·owner 명령 경계·취소·Reset·필드 병합 확인. 실제 문서 소비3건은 이번 G16 실행. 새문서 기본값과 기존 snapshot 분리. 서버 권한/실제 Admin API N/A(목 전용). |
| 주석/목 경계 | 변경 hook·component·handler/effect와 새 테스트에 한 줄 한글 책임 주석. 로컬 File/메모리 요청만 사용. API/서버 저장/업로드/구독/메일/PDF 생성 없음. |
| 테스트 선택/2차 검토 | 재현 가능한 결함과 공유 로고/문서 소비만 선택. 원본6단계·명세·최종 diff·저장 병합·이력/권한/초점·문서 상태를 다시 대조했다. 해결 가능한 추가 발견 결함은 없음. 브라우저·시각·사용자 직접 검수 완료와 구분한다. |

### 후속 웹 표본·저장 수명·잔여

- 별도 개발 서버 준비 후 `http://localhost:5173/app/settings/branding?keep=audit#preview`. owner `preview-a/studio-a`: No image→Abstract→Plant→Discard(저장값·Discard 초점), read-error→Retry(현재 제어 초점), 재조회 중 다른 제어로 초점 이동(유지), slow/새 이력(이전 예약 무효). 서버는 이번에 실행/접속하지 않았다.
- 로컬 PNG A 선택→읽기 중 PNG B 선택→B 미리보기; 현재 Cancel image→읽기 취소/파일 선택 버튼 복귀. 과거 요청 핸들러 재실행 방지는 DOM으로 검증했으며 사용자가 과거 핸들러를 직접 조작할 필요는 없다. 실제 파일 선택·디코딩은 브라우저 단계에서 수행한다.
- Plant Save→`/app/settings/company`에서 회사명 변경/Save→Branding 재진입: Plant·동일 company ID 유지. save-error 재시도·slow 취소·member `preview-b` 저장 불가→owner 재진입의 정상 저장값 유지. query/hash/state를 새 저장/취소 동작이 변경하지 않는다.
- 초점 예약/안내/파일 읽기는 방문 메모리. 같은 회사 새 이력에서는 기존 편집 초안을 보존하고 요청/조합/안내는 폐기한다. 이탈·actor/workspace 변경은 편집 상태 폐기. 저장된 회사·브랜드·로고 File은 provider 메모리에서 같은 계정 재로그인까지 유지하고 Reset/provider 재생성/새 문서에서 초기화한다. blob URL은 교체/제거/unmount에 해제. 기존 문서는 독립 snapshot으로 유지한다.
- **V01 유지:** Abstract crop 구도·Plant 배경·목 초기 로고와 원본 spencer.png·폰트/왕관/아이콘·간격·토스트·좁은 폭 차이. 원본 전체 자산/폰트와 후속 실제 브라우저 정밀 대조가 필요하다. 이번에 이미지·CSS를 바꾸거나 동일성을 선언하지 않았다.
- **U01/F119-A01 유지:** Desk/Custom Header 결과·로고 크기 목록·Font/Color·White Label/플랜 권한·서버 저장 및 문서 적용 정책 미수록. 추가 원본/동일 버전 실계정 근거 필요. **M01**의 지원 preset·owner-only·2MB·메모리 저장·문서 복사는 수용한 목 계약이다.
- **E01 유지:** 실제 Tab·OS IME·파일 선택/디코딩·스크롤/고정 영역·320/375px·브라우저200%·네트워크 관찰·사용자 직접 검수는 미실행. bitmap/Dialog/scroll 대체 DOM 검증으로 완료 처리하지 않는다. 원본 직접 열람은 실제 FE 브라우저 실행과 다르다. B07/BP-008 전체 완료가 아니다.

실행일: **2026-11-21 KST**. 시작 HEAD `b05f9fff`, 시작 작업 트리 clean. `34f2d63f`의 G01~G15 재점검과 `b05f9fff`의 과거 자료 삭제를 보존했다. 커밋·push·배포와 G17 이후 착수 없음.

상태: **관찰 범위 목 구현·두 차례 검토·원본 비교·현재 가능한 실행 검증 수행**. Desk·왕관 옵션·원본 전체 자산·실제 OS 환경은 대기다. G01~G15 및 R01/R02의 기존 대기를 완료 처리하지 않는다.

## 1. 범위·선행 확인

- G16은 별도 R 소비가 없다. 원본 ANALYSIS의 4·5·8절과 화면 01~06을 이번 Goal에서 보완 확인했다. R01/R02 전체 상태는 유지한다.
- G01의 메모리 실행 환경·Dialog·scope 격리, G14 앱 셸·보호 경로, G15의 회사 ID·로고 읽기·설정 저장소를 재사용했다. 기존 폰트/아이콘 동일성·원본 모바일·추가 환경 대기는 G16 관찰 범위 구현을 막지 않는다.
- 새 경로는 `/app/settings/branding`. G15 Account의 Branding 후속 안내 링크를 이 경로로 바꾸고 `SettingsNavigation`을 공유한다. Team·Subscription 등 후속 목적지는 그대로다.
- 적용: AGENT 공통, PM036, UX025, FRONT_AGENT와 구조·상태·목·컴포넌트·접근성·주석·테스트·엔지니어링 검토 기준, **DECISIONS/006** 우선. 과거 실제 로그인/API 절차는 적용하지 않았다. 상위/FE 적용 AGENTS.md는 없고 BE의 지침은 이번 범위 밖이다. 공통 문서에서 참조하는 `AGENT_USAGE_RULES.md`는 없는 상태이며 사용자 지시와 현재 FRONT_AGENT를 기준으로 진행했다.
- Backend·API 계약·HTTP adapter·DB·실제 계정·업로드·발송·결제는 작업하지 않았다. 기존 5173 프로세스를 종료하거나 교체하지 않았다.

## 2. 이번에 직접 확인한 원본

`bonsai_analysis/flows/Settings/Editing branding settings/ANALYSIS.md` 및 `screens/01~06_*.png`를 읽고 원본 PNG 6개를 직접 열었다.

- App: **Bonsai Web**, ID `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`.
- Flow: **Editing branding settings**, ID `79468a76-f7fd-456e-843e-66c2763976a5`.
- 2026-11-21 KST 신규 MCP 조회: `gummble_get_flow_screens(flow_id)` 6단계, `gummble_get_app(slug=bonsai-web, limit=1)`.
- 이번 App 응답의 카탈로그는 **Latest / 2146**, 642 screens. 과거 Latest/2146 기록과 별도로 이번에 재조회했다. Flow 응답 자체에는 별도 버전 필드가 없었다. **촬영일·Bonsai 서비스 빌드·자료 보관일을 2146과 같은 뜻으로 쓰지 않는다.** 촬영일/실제 제품 빌드는 미확인이다.
- MCP 응답 메타데이터: `/tmp/onehandsales-g16/mcp-sources.json`. 현재 공식 사이트나 다른 시기의 UI를 혼합하지 않았다. ANALYSIS에 있던 과거 공식 자료 조사는 이번 신규 웹 조회가 아니다.

| 단계 | Screen ID | 이번 확인 범위 |
| --- | --- | --- |
| 01 | `sc_a2d30da474bc43909f17e726b0559b83` | Settings/Branding, Brand Settings, `spencer.png`, 84×84, No image, Sample Invoice |
| 02 | `sc_d380789677a74dfb98c181aa6f8ea9c0` | 스크롤 아래 Font/Color, White Label 3항목, Show Bonsai branding 선택 |
| 03 | `sc_159f4c9fd4464638b012a2db5441565c` | No image·Abstract·Plant·Desk·Custom Header 메뉴 |
| 04 | `sc_42454ea4d1c44374b940aa52d155a53b` | Abstract 선택과 헤더/로고 미리보기 변화 |
| 05 | `sc_936ae7a98b0c4cb5a0ac7c85438225be` | Plant 선택과 미리보기 변화 |
| 06 | `sc_56fc9c3ddb2b4075b4e6d69efe450718` | Plant 상태의 Save Changes 후 성공 표시 |

**관찰 사실:** “Changes only affect newly created documents.” 안내, 미리보기 전환, 저장 성공 문구, 왕관 아이콘과 회색 Font/Color 표시. 색 입력 표기는 `#22AD01`이다. 선택만으로 저장되거나 실제 문서가 바뀌었다는 근거는 없다.

**미확인:** 다른 로고 크기, Desk 이미지, Custom Header 선택/제한, 폰트 목록, 색 편집, 왕관의 플랜별 권한, 다른 White Label 선택 결과, 실제 저장 필드/서버 호출, 실제 청구서·제안서·계약의 적용 범위. 회색이나 왕관만 보고 실제 비활성/유료 정책을 확정하지 않았다.

**목 가정:** 미확인 옵션을 선택하면 현재 값을 유지하는 안내 Dialog를 열고 닫기/Escape로 복귀한다. 임의 업그레이드 화면·플랜 변경·새 폰트 목록을 만들지 않았다. 이 Dialog는 원본 동작이 아니다.

## 3. 구현과 책임

| 경로/구성 | 책임·구현 |
| --- | --- |
| `src/pages/branding-settings/index.tsx` | Settings 화면 조합, 명시적 저장·전체 취소·실패/재시도·미확인 Dialog |
| `features/document-branding/components/brand-fields.tsx` | 관찰 입력과 미확인 옵션 경계 |
| `header-select.tsx` | 실제 목록, 선택/외부 클릭/Tab/Escape, 화살표/Home/End/Enter, 활성 행 스크롤·포커스 |
| `brand-logo-picker.tsx` | G15 로컬 파일 처리 재사용, 파일명/제거/읽기/취소/재시도 |
| `sample-invoice.tsx` | 편집 중 로고·헤더의 동기 미리보기. Pay Invoice는 시각 샘플이며 결제 동작 없음 |
| `hooks/use-branding-editor.ts` | 저장 기준·초안·진행 요청 분리, AbortController/중복/오래된 응답 처리 |
| `model/branding-types.ts` | 허용 기본값과 snapshot 타입·입력 검증 |
| `features/company-setup/data/create-company-store.ts` | 기존 회사에 브랜드 필드만 원자적 저장, 회사/브랜드 revision 분리, 문서 기본값 복사 |
| `features/company-settings/components/settings-navigation.tsx` | G15/G16의 동일 설정 탐색·선택 표시 |

정적 미리보기에는 가짜 비동기 로딩을 추가하지 않았다. 조회·저장·실제 로컬 이미지 읽기에만 상태와 취소/오류를 둔다. 신규 책임 함수에 한글 `// 기능 : ...` 주석을 적용했다.

### G15 회사·로고와 저장 경계

- 회사 ID는 기존 `company-<workspaceId>`를 유지한다. `studio-a`, `studio-a-two`, `studio-b`별 독립 회사이고 동명 회사도 합치지 않는다. 새 브랜드 seed는 `none`, `small-square`, `font:null`, `#22AD01`, `whiteLabel:bonsai`, `brandingRevision:0`. 회사 로고 초기값은 기존처럼 null이다. 캡처용 spencer 로고를 seed에 넣지 않았다.
- G16 초안의 로고는 G15와 같은 회사 로고를 복사한다. **명시적 Save 성공 때만** 사용자가 바꾼 로고를 회사에 반영한다. 로고를 편집하지 않았으면 최신 회사 로고를 보존한다.
- 브랜드 저장은 주소·국가·통화·공개 여부·slug·회사명·detailsComplete를 바꾸지 않는다. 공개 프로필 비활성과 White Label은 다른 필드다. 인증 revision·역할·구독도 바꾸지 않는다.
- 로고 편집 시 회사 settingsRevision 충돌을 검사한다. 최신 회사 변경이 있으면 전체 브랜드/로고 저장을 거부하고 초안을 남긴다. 로고 미편집 브랜드 저장은 다른 최신 회사 필드와 합친다.
- G15의 `saveSettings`가 조회한 Company 전체를 펼치면 오래된 branding이 들어갈 수 있었다. 저장할 G15 필드를 명시해 새 브랜드 값이 덮이지 않게 보완했고 단위 회귀로 검증했다.
- 소유자만 편집, 멤버 조회 전용은 기존 목 역할을 이용한 **목 정책**이며 Bonsai 실제 플랜/권한 확정이 아니다.

### 상태 수명

| 동작 | 초안/저장값 정책 |
| --- | --- |
| 진입·재진입 | 같은 회사의 저장값을 읽고 새 초안을 만든다 |
| 헤더·로고 편집 | 초안과 Sample Invoice만 변경. 이전 저장 요청/성공 표시 취소 |
| Save 성공 | 저장 기본값과 명시적 로고 변경 확정, 새 baseline 채택 |
| 저장 실패 | 입력·선택 유지, 같은 Save로 재시도. 일회 실패 시나리오 사용 |
| Cancel save | 진행 요청만 취소, 편집 초안 유지 |
| Discard changes | 파일 읽기 포함 초안 폐기, 저장된 회사 재조회 |
| 중복 저장·새 선택 | ref와 revision으로 중복 확정 방지. 새 선택은 이전 요청을 취소 |
| 페이지 이탈·뒤로/앞으로 | 이탈 요청/초안 폐기. 재진입 시 저장값 조회 |
| workspace·계정 전환·로그아웃 | 편집/요청 격리, 이전 응답은 반영 불가. 같은 탭의 저장 회사는 유지 |
| 새로고침·새 탭·Reset preview | 기존 메모리 정책대로 초기 회사/브랜드·가상 인증 복원 |

파일은 PNG/JPEG/WebP, 2MB 이하의 G15 로컬 검증을 재사용한다. 제한은 원본 정책이 아닌 목 가정이다. 실제 decode와 blob URL을 사용하고 교체·제거·취소·이탈 시 해제한다. 늦은 읽기는 선택을 덮지 않는다. 저장 중 새 파일 읽기는 이전 저장을 취소하고 읽기 중 Save를 막는다. 외부 업로드는 없다.

### 새 문서와 기존 문서

`snapshotDocumentBranding(scope)`는 **저장된** 회사 브랜드/로고를 독립 복사한다. 단위 테스트의 최소 invoice/proposal/contract fixture에서 생성 시 복사한 값이 이후 기본값 변경으로 변하지 않고, 미저장 초안이 유입되지 않으며 복사본 수정도 저장소에 영향을 주지 않음을 확인했다.

이것은 실제 작성 화면 검증이 아니다. 제안서 G36/G37, 계약 G40~G42, 청구서 G55 이후 생성/편집 연결은 후속 대기다. G07 공개 생성기에 연결하지 않았고 문서 목록·발송·결제·서명 화면을 새로 만들지 않았다.

## 4. 시각 비교·자산

- 원본 2880×1800 PNG를 1440×900 비교 캔버스로 정규화했다. **원본의 CSS viewport/DPR을 1440/DPR2로 확정한 것이 아니다.** 실제 캡처는 Chromium, viewport 1440×900, DPR1이다.
- 01/06은 scrollY0. 02~05는 현재 `.brand-columns` 상단이 y49가 되도록 scrollY339에 맞췄다. 원본의 실제 scrollY는 미확인이고 시각 기준점을 맞춘 것이다.
- 원본 로고를 선택한 상태·No image/Abstract/Plant·메뉴 열림·저장 성공에 맞춰 캡처했다. 원본 6상태 외 320/390/768/1024/1920 폭과 320 미리보기도 캡처했다.
- 정규화 원본을 기준으로 panel x260/y235/w1120, 입력 열 약384, preview 약616, gap56, logo84, 이미지 높이150, 제목/본문/입력 글자 크기 등을 추정하고 실제 비교로 여백·미리보기 시작점·라디오·버튼을 보정했다. 정확한 디자인 토큰 측정치는 아니다.
- 내부 폰트는 원본 파일이 확보되지 않아 기존 G14/G15의 로컬 Gellix를 재사용한다. 폰트 종류·행간·자간·아이콘은 원본 동일성이 확정되지 않았다. 입력 문자/레이블/배경/테두리/강조색과 글줄·카드 크기·배치를 직접 대조했다.
- 원본 화면에서 읽을 수 있는 헤더 일부를 추출해 로컬 자산으로 썼다. Abstract는 974×214 crop을 cover 표시해 구도가 다르다. Plant는 528×300 왼쪽 식물 crop과 추정 평면 배경색을 결합했다. 전체 원본 자산 복원이 아니다. provenance: `FE/user-web/public/bonsai-branding/README.md`.
- `tests/fixtures/recorded-branding-logo.png`는 01 PNG의 깨끗한 로고 부분 crop이다. 테스트/비교 입력용이며 사용자 계정 파일을 요청하지 않았다.
- **잔여 차이:** Abstract 구도, Plant 오른쪽 배경, 폰트/왕관·사이드바 아이콘, 원본 앱 셸과 기존 G14의 Upgrade Now/아바타/접기 표시, 토스트 폭·아이콘·문자폭, 반응형 원본 미수록. Discard/Cancel/오류·미확인 Dialog는 요청한 취소·실패 확인을 위한 명시적 목 추가다. 시각 비교 수행을 완전 일치로 기록하지 않는다.

### 이번 산출 경로

사용자 지시에 따라 **`_evidence`를 만들지 않았고 삭제된 `RESULTS/evidence`를 복원하지 않았다.** 이번 진단 자료는 모두 `/tmp/onehandsales-g16`에 있다. `/tmp` 자료는 임시 보관이며 정리/재부팅으로 사라질 수 있다. 재생성 스크립트와 결과 문서·소스 자산은 저장소에 둔다.

- 원본: `bonsai_analysis/flows/Settings/Editing branding settings/screens/01~06_*.png`.
- 현재: `/tmp/onehandsales-g16/captures/01-none-top.png`, `02-none-lower.png`, `03-header-menu.png`, `04-abstract.png`, `05-plant.png`, `06-saved-plant.png`; 폭별 캡처도 같은 폴더.
- 비교: `/tmp/onehandsales-g16/comparisons/<같은 이름>-pair.png`, `*-diff.png`, `visual-comparison.json`.
- 실제 viewport/scroll/요소 경계·요청 관찰: `/tmp/onehandsales-g16/captures/browser-captures.json`.
- 재생성: `FE/user-web/scripts/capture-branding.mjs`, `scripts/compare-branding.py`. 픽셀 차이 수치는 단순 RGB 차이이며 UX 합격률/동일성 비율로 쓰지 않는다.
- 첫 캡처/첫 실패 자료도 `/tmp/onehandsales-g16/captures-first`, `dev-target-run1-files`에 따로 보존한다. 삭제된 과거 자료를 이번 확인 근거로 취급하지 않았다.

## 5. 두 차례 검토와 수정

### 1차 검토

1. 같은 회사에 새 브랜드 필드가 추가되면 G15의 전체 객체 저장이 오래된 branding을 덮을 수 있음 → 저장 필드 제한, 브랜드/회사 revision 경계와 단위 회귀 추가.
2. 새 파일·헤더를 선택하는 중 이전 Save가 성공하거나 이탈 후 반영될 수 있는 경계 → 읽기/저장 AbortController·ref guard·scope 검사·초안 소유권을 구현하고 실패/취소/전환 회귀로 검증.
3. 전체 Discard 중 이미지 읽기 busy가 남는 경계 → 파일 편집기 수명 종료 시 busy 해제, 재조회 후 Save 가능 확인.
4. 최초 원본 비교의 패널/입력 여백·미리보기 제목·라디오·로고 crop 차이 → 보정 후 같은 상태 재캡처.
5. 확대/짧은 목록에서 키보드 마지막 옵션이 가려질 수 있음 → 활성 옵션 nearest 스크롤, 5개 폭에서 마지막 행 실제 viewport 포함 확인 추가.
6. 2차 원본 비교에서 메뉴 펼침 화살표·화이트라벨 행 간격·샘플 Pay Invoice 폭 차이 → G16 CSS만 보정하고 개발/빌드 대상6개씩을 재검증했다. 비교 캡처6쌍을 재생성하고 메뉴·샘플 버튼·라디오의 최종 비교를 직접 확인. 공통 G15 CSS/동작은 이 마지막 보정에서 바꾸지 않았다.

### 2차 재검토

저장 필드·권한·실패 재시도·중복/늦은 응답·파일 URL 해제·미확인 옵션의 무변경·G15 공유 상태·문서 복사 불변과 실제 링크를 다시 검토했다. 원본과 구현 6쌍을 대조하고 원본 자산 없는 구간 및 공통 G14 시각 차이를 분리했다. 테스트 실행 결과는 아래와 구분해 기록한다.

## 6. 실제 실행과 실패 이력

Node **24.18.0**, pnpm **8.14.1**, `FE/user-web`에서 실행. shell prefix는 `eval "$(fnm env --shell zsh)" && fnm use 24.18.0`. 요구 버전/명령은 현재 package.json을 확인했다.

| 명령/단계 | 이번 실행 결과 |
| --- | --- |
| `corepack pnpm typecheck` | 새 단위 테스트 scope 타입 추론 오류 1회 → PreviewScope 명시 후 통과. 오류 로그 보존 |
| `corepack pnpm lint` | 통과 |
| `corepack pnpm test` | 12 files, **47/47 통과** (기존42+G16 상태 검증5) |
| `corepack pnpm build` | 통과. 기존 큰 chunk/Browserslist 경고는 유지, 의존성 변경 없음 |
| G16 개발 브라우저 첫 대상 실행 | **5 통과/1 시간초과**. `getByLabel("Workspace", exact:true)`가 실제 select 접근 이름을 찾지 못한 테스트 선택자 오류. 제품 결함이나 전환 검증 통과로 처리하지 않음 |
| 선택자 수정 후 G16 개발 대상 재실행 | **6/6 통과**. 실제 combobox role/name으로 조회 |
| 전체 개발 Chromium (`5175`) | **96/96 통과**, 497.1초. 이 전체 실행에는 실패/재시도 없음 |
| 전체 빌드 Chromium (`4175`) | **96/96 통과**, 334.0초. 이 전체 실행에는 실패/재시도 없음 |
| 마지막 G16 전용 CSS 보정 후 | lint/build 재실행 통과, 개발 G16 **6/6**(52.0초), 빌드 G16 **6/6**(40.3초). 앞선 전체96 결과와 구분 |
| 비교 캡처 | 첫 실행 종료 Reset 검사의 같은 label 선택자 오류 → role/name 수정, 이후 성공. 첫 이미지/로그 별도 보존 |

루트에서 잘못 실행했던 초기 Playwright/캡처 명령은 각각 패키지/스크립트를 찾지 못했다. `FE/user-web`으로 cwd를 수정했다. 실제 테스트가 실행된 실패와 설정 실패를 합치지 않는다. 최종 타입 통과 이전의 새 테스트 타입 실패도 삭제하지 않았다.

실제 명령:

```sh
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm test
corepack pnpm build
PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g16/dev-target-run2.json corepack pnpm exec playwright test tests/e2e/branding-settings.spec.ts --workers=1 --reporter=line,json
PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g16/development-all.json corepack pnpm exec playwright test --workers=1 --reporter=line,json
PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g16/production-all.json corepack pnpm exec playwright test -c playwright.preview.config.ts --workers=1 --reporter=line,json
PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g16/development-g16-final.json corepack pnpm exec playwright test tests/e2e/branding-settings.spec.ts --workers=1 --reporter=line,json
PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g16/production-g16-final.json corepack pnpm exec playwright test -c playwright.preview.config.ts tests/e2e/branding-settings.spec.ts --workers=1 --reporter=line,json
node scripts/capture-branding.mjs
/tmp/onehand-visual-venv/bin/python scripts/compare-branding.py
```

명령 stdout/stderr는 `/tmp/onehandsales-g16/*-final.log`, `dev-target-run1.log/.json`, `dev-target-run2.log/.json`, `development-all.log/.json`, `production-all.log/.json`, `development-g16-final.log/.json`, `production-g16-final.log/.json`, `build-visual-final.log`, `capture-*.log`, `compare-final.log`에 있다. unit 가짜 시계 검증과 실제 Chromium navigation 검증을 구분한다.

브라우저 6개 G16 시나리오는 실제 login→Account→Branding, header/keyboard, 저장/실패/재시도/취소, 뒤로/앞으로/새로고침, workspace/로그아웃/Reset, 파일 오류/읽기/제거/URL 해제, 좁은 화면/긴 한글/합성 composition을 포함한다. navigation mock·네트워크 차단은 사용하지 않았다. 제목/입력/버튼/미리보기의 실제 경계를 검사했고 document 가로 스크롤만으로 합격시키지 않았다.

### 네트워크·console 실제 관찰

기존 자동 network fixture가 context의 request/response/requestfailed/pageerror/console 및 HMR socket을 관찰했다. 요청 가로채기/차단 없이 실패한 요청도 집계하며, 단순히 성공한 API만 세지 않았다. 여기의 총요청 수는 문서·스크립트·로컬 폰트/이미지 등 정적 요청을 포함한다.

| 실행 | 총 요청 | HMR socket | 실제 API/외부 | 요청 실패/HTTP 오류 | console/page 오류 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 전체 개발96 | 351,586 | 198 | 0 | 0 | 0 |
| 전체 빌드96 | 5,798 | 0 | 0 | 0 | 0 |
| 최종 G16 개발6 | 12,343 | 7 | 0 | 0 | 0 |
| 최종 G16 빌드6 | 111 | 0 | 0 | 0 | 0 |

첫 대상 실패 실행도 network attachment 6개에서 API/외부·실패·console0이었지만 기능 검증 통과로 합치지 않았다. 5173 별도 비교 캡처는 Chromium **148.0.7778.96**, 요청1,768·위반0·오류0. 6 원본 대응+폭별5개 상태의 메타데이터와 추가 320 미리보기 이미지까지 총12 PNG다. 요약은 `/tmp/onehandsales-g16/verification-summary.json`에 있다. 위 수치는 실행한 브라우저 시나리오 범위이며 제품 전체/실제 서비스를 검증했다는 뜻이 아니다.

G01~G15 전체 기존90개 회귀를 새6개와 함께 실행했다. G02 가입 중복 이력·G08 목차 복귀·G13 query/hash 및 Pause/새 이동 의도·G15 주소 Discard/국가/통화/저장된 profile URL 등이 현재 변경에서도 통과했다. 과거42/90 결과를 재사용한 기록이 아니다.

**환경 대기:** 실제 macOS 한글 IME 조작·스크린리더/보조기술·Firefox/WebKit·실기기는 이번 자동 Chromium 환경에서 실행하지 않았다. 합성 composition·CSS 24px 확대와 별개다. 원본 모바일 동작도 미수록이다. 관련 환경을 준비한 후 검증이 필요하다.

## 7. 후속 메모·현재 확인 순서

- 화면 근거 대기: Desk/Custom Header 원본 이미지와 클릭 후 화면, 로고 크기 목록, 폰트/색·White Label 옵션, 정확한 내부 폰트/아이콘, 원본 반응형.
- 서버 후속 메모: 실제 저장 필드/플랜/역할·업로드 제한·문서 종류별 적용·기존 문서 변경 정책. 이번 목 정책을 서버 계약으로 확정하지 않는다.
- G01/G14/G15 결과에는 이번 공유 변경/회귀를 추가하며 이전 미완료를 유지한다. R 전체 완료·서비스 출시·문서 발송/결제 완료를 의미하지 않는다.

기존 미리보기 **http://127.0.0.1:5173/** 보존. 다음 순서로 확인할 수 있다.

1. `/app/settings/branding`에 직접 진입 → 가상 `Continue as Alex` → Brand Settings. 또는 Account → Branding 링크로 이동한다.
2. 로컬 PNG/JPEG/WebP를 선택 → No image/Abstract/Plant를 바꾸며 Sample Invoice 확인. Save 전 Account 왕복하면 미저장 초안이 폐기된다.
3. Plant와 로고 선택 → Save Changes → 성공 메시지 → Account에서 같은 로고 확인 → Branding 재진입으로 저장값 확인.
4. 다른 헤더 선택 → Discard changes. Company 목 도구에서 save-error를 선택하고 저장 실패 후 입력 유지/재시도, slow에서 Cancel save/선택 변경/이탈을 확인한다.
5. 헤더 메뉴 화살표·Home/End·Enter·Escape, Desk/Custom Header·Font/Color·White Label 미확인 안내와 복귀를 확인한다.
6. 320px 폭에서 긴 파일명·전체 버튼·Sample Invoice를 스크롤로 확인한다. Company scenario를 normal로 돌리고, 검증용 별도 탭에서는 Reset preview로 기본값을 복원한다.

최종 자동 캡처 세션은 Reset preview 후 guest/normal로 복원했다. 사용자 기존 브라우저의 입력/탭은 건드리지 않았다.

## 8. 기록 정합성 확인

G16 명세·실행 순서표·PLAN-INDEX·계획 README/Goal 색인/FE TODO·User Web README/구조 문서·공통 목/사용자 흐름·FRONT_AGENT 최신 상태를 갱신했다. G01/G14/G15 결과에 공유 변경과 이번 회귀를 추가했다. 기존 R01/R02와 G17 이후 상태/배정은 바꾸지 않았다. 과거 실행의 테스트 수와 삭제된 과거 경로는 과거 기록으로 유지한다.

최종 검증 이후 실행 코드를 더 바꾸지 않았고 문서 정합성·JSON 파싱·diff 공백과 변경 범위를 확인했다. `_evidence`와 삭제된 과거 자료를 새로 생성하지 않았다. 서버 질문·원본 미수록·추가 환경 대기는 위와 같이 남긴다.

### G17 공통 연결·회귀 (2026-11-21)

[G17 결과](G17_RESULT.md): Team 공급자와 실제 보호 route를 추가하고 Invite Team/계정 메뉴 Team/공통 설정 Team을 연결했다. 기존 회사/주소·국가/통화·저장된 공개 주소·브랜드 저장 코드는 유지하며 G13 초대 제안은 자동 Pending으로 바꾸지 않았다. 현재 전체 개발/빌드103개씩에서 기존96개 회귀와 G17 7개를 실행했다. 마지막 G17 전용 시각 보정 후 대상7개씩 추가 통과. 기존 원본·시각·환경·후속 소비 대기를 해소한 기록은 아니다.

<a id="g08-update"></a>
## G08 적용·연결 검토 — 2026-11-24 KST

- [x] 기사 안 설정 이미지는 읽기 전용, Branding settings는 기존 로컬 안내임을 확인했다. 실제 브랜드/포털 편집은 N/A이며 시작하지 않았다. [상세 판정·근거](G08_RESULT.md#g08-r4-recheck).

- [ ] 엄격한 시각 동일성·실제 브라우저/네트워크·미수록 원본은 대기다. 관련 G/R 전체 완료가 아니며 잔여 담당은 G08 결과7절에 기록했다.

<a id="g16-r4-recheck"></a>
## R4 재대조·순차 작업 — 2026-11-27 KST

판정: **관찰 구성·목 동작 보완 및 재검토 수행 / 원본 동일성·실제 브라우저·문서 작성 소비 대기**.

### 작업 전 범위와 작업 후 4항목 재대조

| 항목 | 확인 범위와 결과 |
| --- | --- |
| FRONT_AGENT | 현재 목 우선 결정, 상태/데이터의 입력 snapshot·취소·실패 보존, 페이지 조합/feature 제어, 접근성 및 한글 책임 주석을 적용했다. 실제 API/BE/DB 작업 없음. |
| 갱신 Goal | G16의 미리보기/저장 기본값 분리·새 문서 복사/기존 문서 불변·R4-F119 O01~O03/A01 및 공통12기준을 대조했다. |
| 현재 코드/영향 | BrandingSettingsPage, useBrandingEditor, BrandFields/HeaderSelect/BrandLogoPicker/SampleInvoice, branding-types/CSS, G15 로고 hook와 회사 저장소 saveBranding/saveSettings/snapshotDocumentBranding을 확인했다. 실제 문서 작성 소비자는 아직 없다. |
| Flow/단계/원본 | Settings/Editing branding settings F119 01~06. 새 MCP 목록6개와 로컬 원본6PNG를 대조·직접 확인했다. 기존 Abstract/Plant crop 자산2개도 직접 봤다. 원본 분석/이미지와 제품 자산은 변경하지 않았다. |

### 원본·구현 대응

- O01: 왼쪽 로고 파일명/제거·Small Square 84×84·5개 헤더 선택·Font/Color 왕관·화이트라벨3개 라디오와 오른쪽 Sample Invoice #1001·당사자·Pay Invoice 표시를 구분했다.
- O02: No image→Abstract→Plant는 서로 다른 사진 미리보기이며 기존 crop PNG를 사용한다. 로고84×84 표시와 헤더 경계의 겹침은 CSS로 유지한다. 원본 사진 전체/crop·폰트·정밀 치수는 아직 동일성 인증을 하지 않았다.
- O03: 저장 전 preview는 초안이며 Save 성공 후 Plant/성공 토스트가 유지된다. “Changes only affect newly created documents.” 안내에 따라 저장 기본값은 생성 시 복사한다. 기존 invoice/proposal/contract fixture의 복사본 불변은 저장소 테스트이며 실제 문서 작성 화면 검증이 아니다.
- Desk/Custom Header·Font/Color·추가 White Label/크기 선택은 결과가 원본에 없다. 현재 값과 권한을 바꾸지 않는 목 안내를 유지하며 실제 플랜 제한으로 단정하지 않는다.

### 발견한 문제·보완·재검토

- 같은 branding URL의 새 이력에서 이전 저장이 완료될 수 있었다. location.key 변경 시 이전 저장/조회·성공 안내를 정리하고 현재 초안을 유지한다.
- 같은 이력 변경에서 헤더 목록과 미수록 옵션 모달이 남을 수 있었다. BrandFields의 제어 수명과 안내 닫기를 현재 이력에 연결했다. 파일 읽기 취소는 G15에서 보완한 공통 hook을 함께 사용한다.
- 변경 후 다시 4항목을 대조했다. 새 선택이 pending 저장을 취소하는 기존 규칙, 실패 후 입력 유지/재시도, 미저장 Discard, 회사 Save 후 헤더 유지, 옵션 취소/재진입을 실제 Router에서 확인했다. 알려진 실행 가능한 결함을 G17로 넘기지 않았다.

### 검증과 미완 경계

- 신규 G16 DOM4 + G15 DOM4 + G14 DOM4 + branding store5 + company settings store4 = 5파일21/21 통과, 23.92초.
- app TypeScript --noEmit --incremental false·변경 ESLint --no-cache 통과. Vite 메모리 build 1973 modules/출력3개, write:false, 9.98초 통과. 구형 Browserslist 데이터 경고는 비차단이며 패키지는 변경하지 않았다.
- 실제 브라우저 연결/미리보기 서버가 없어 실제 렌더·네트워크/콘솔·키보드 스크롤·좁은 화면/IME/보조기술은 미검증이다. DOM의 scrollIntoView/modal 대체를 실제 브라우저 성공으로 표시하지 않는다.
- A01 원본 미확인: 사진 전체·crop·폰트·정밀 겹침/간격, Desk/Custom 결과·크기 목록·Font/Color/White Label 결과 및 플랜 정책. 작은 시각 차이를 허용 완료로 바꾸지 않는다.
- 별도 구현 대기: 실제 새 청구서/제안서/계약 작성 소비 화면 G36/G37, G40~G42, G55 이후 연결. 현재 G16 완료 체크를 올리지 않는다.
- 새 evidence/임시 파일/결과 문서 없이 기존 결과와 명세/색인을 갱신했다. 로컬 커밋 후 G17로 진행한다. push·배포 없음.

<a id="b07-g16-20261203"></a>
## B07 묶음 G16 보완 — 2026-12-03

기준 HEAD `b28b2bd7`(G15 개별 커밋, main/착수 clean). G15와 같은 회사 저장소·로고·실제 이력 포트를 사용하되 G16 구현·검증·결과·커밋은 분리한다. **코드/자동 검증 반영, 실제 브라우저·시각 동일성·사용자 직접 검수 대기**. 기존 실행·실패·미확인은 보존하며 아래의 현재 확인으로 과거 수치를 대체하지 않는다.

### 원본·수용 기준·실제 소비 범위

공통 준비에서 Settings/Editing branding settings 01~06의 로컬 원본 PNG 6개를 직접 열람했다(F119, flow 79468a76-f7fd-456e-843e-66c2763976a5). 01의 spencer.png/Small Square 84×84/No image와 Sample Invoice #1001, 02의 Font/Color #22AD01·Show Bonsai branding와 미선택 왕관 옵션, 03의 No image/Abstract/Plant/Desk/Custom Header, 04 회색 건축 Abstract, 05 초록 잎 Plant, 06 Plant 유지/저장 토스트를 확인했다. ANALYSIS와 UI 요소·현재 SampleInvoice/BrandFields/CSS/기존 crop 자산 링크를 대조했다. 추가 보관본이나 MCP 자료 생성은 없었다. 원본 사진·증거·제공 파일은 변경하지 않았다.

수용 기준은 편집 초안/미리보기/저장 기본값의 분리, 명시적인 로고 저장, 실제 이력·scope 변경 직후 오래된 조작 차단, 저장/실패/취소/재실행과 초점, 회사 필드 병합 및 기존 문서 스냅샷 보존이다. 미수록 Desk/Custom/Font/Color/로고 크기/white-label 결과는 안내로 남기며 플랜·권한을 추측하지 않는다.

별도 R Goal은 없다. G15 공통 준비와 FRONT_AGENT/checklist·PARITY·G16 명세/RESULT를 대조했다. 영향은 useBrandingEditor·HeaderSelect·BrandLogoPicker·BrandingSettingsPage다. 공통 Dialog/store/API를 변경하지 않았다. 현재 proposal/contract/invoice 생성 store는 snapshotDocumentBranding을 실제 호출한다. 과거 RESULT의 “소비 화면 아직 없음”은 당시 이력이며 현재 기능을 미구현으로 재등록하지 않는다.

### 발견·수정과 검토

| 분류/ID | 수정 내용 | 코드/검증 근거 |
| --- | --- | --- |
| 구현 결함 G16-D01 | 실제 이동 직후 이전 submit으로 Plant가 저장되었다. G15의 읽기 전용 실제 이력 포트를 적용하고 조회/저장 신호와 scope를 즉시 무효화한다. | useBrandingEditor/useCompanyEntry, 실패 재현 DOM 후 통과. |
| 구현 결함 G16-D02 | 새 방문에 조합 상태가 남아 저장이 잠겼고 229 Enter가 헤더를 확정했다. 방문별 조합 초기화와 부모 폼/목록 각 경계를 적용한다. | HeaderSelect와 useBrandingEditor, 두 실패 재현 및 종료 후 정상 선택 DOM. |
| 구현 결함 G16-D03 | 미수록 안내의 수명이 이력에만 묶였고 시나리오 변경으로 호출 요소가 사라지면 body에 초점이 유실됐다. entry별 안내·인스턴스별 닫기와 소유 초점 fallback을 적용한다. | BrandingSettingsPage, 추가 1건 실패 후 수정·통과. |
| 구현 결함 G16-D04 | 저장 취소/로고 제거·읽기 취소 후 제어 소멸 초점과 저장 오류 연결을 보완한다. 새 요청을 이전 취소로 중단하지 않게 저장 request identity를 검사한다. | useBrandingEditor/BrandLogoPicker, 오류 aria-describedby와 초점·재실행 DOM. |

1차 ENGINEERING_REVIEW_CHECKLIST: page는 조합/로컬 안내, feature hook은 브랜드 초안·조회·저장·초점, store는 회사 ID·revision·역할·원자적 필드 병합을 소유한다. feature→app import가 없고 새 의존성/실 API가 없다. 제출 시 store가 복사한 값과 actor/workspace/revision을 고정한다. effect/AbortController/구독/목록 외부 listener/object URL·bitmap을 정리한다. 변경 함수의 한 줄 한글 책임 주석을 코드 책임과 대조했다. Query 캐시는 N/A(직접 메모리 store), 새로운 비동기/API/서버 권한 규칙과 Admin은 N/A다. 실제 키보드·확대·반응형 검증은 후속 대기로 분리한다.

2차 원본·명세·최종 연결 검토: 원본 목록·미리보기·저장 토스트를 유지하고 미관찰 제어는 로컬 안내로 남겼다. 같은 경로 새 이력에는 브랜드 초안을 보존하되 진행·조합·목록·안내는 폐기한다. scope 변경은 다른 회사의 초안으로 넘어가지 않는다. 마지막 검토에서 부모 폼보다 먼저 실행되는 목록 조합 확정을 추가 차단하고 해당 2건만 재검증했다. 현재 범위의 해결 가능한 발견 결함은 해소했으며 정밀 시각·네이티브 동작을 완료로 확대하지 않는다.

### 실제 명령·결과·실패 이력

- 수정 전 신규3건 모두 실패(오래된 submit 저장, 새 방문 조합 잠금, 229 헤더 확정). 수정 후 branding-entry 7/7 통과.
- 추가 수명/초점 검증7건 중 안내 소멸 초점1건 실패, 6건 통과. 유실 초점 fallback 수정 후 아래 연결 회귀 통과.
- company-settings-entry11 + branding-entry11 + company-settings store4 + branding store5 = **4파일31/31**(57.09초).
- 실제 문서 소비 기존 테스트 중 G36 Drafted 복사/G41 독립 계약/G57~G60 invoice 연결을 선택: **3파일3/3**, 무관한21건 skipped(23.71초). 새 청구서 브랜드 반영·기존 문서/원본 도메인 불변을 확인했다.
- 마지막 목록 조합 보완 뒤 해당 IME/목록 안내 **2/2**, 9건 skipped(10.26초). 고유 합계 **34건**이며 반복 실행은 합산하지 않는다.
- 메모리 Node stdin `startVitest`, config/configFile/cache/coverage/fsModuleCache/optimizer 비활성, threads/maxWorkers1, React plugin, jsdom/setupFiles, stdout. G15와 동일한 NODE_DISABLE_COMPILE_CACHE/JITI_CACHE/JITI_FS_CACHE 설정. 임시 config/보고서/캐시/build 생성 없음.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, `node node_modules/eslint/bin/eslint.js src/features/document-branding src/pages/branding-settings src/app/router/branding-entry.test.tsx --no-cache`, `git diff --check` 통과.
- Browserslist 데이터 경고는 보존했다. 브라우저·빌드·파일 수신·외부 호출은 실행하지 않았다. jsdom Dialog/bitmap/scrollIntoView 대체는 실제 브라우저 관찰과 다르다.

### 남은 차이·후속 웹 확인·저장 수명

V01: 정확한 폰트·색/간격·원본 전체 사진과 crop·겹침·모바일은 정밀 시각 검증 대기다. 실제 원본 로고와 목 로고 없음/로컬 선택, 목 Discard/취소/도구는 차이로 남는다. U01(F119-A01): Desk/Custom 결과·Font/Color·크기 목록·white-label/플랜·서버 저장/문서 반영 정책 근거 부족. 해당 원본이 확보되어야 확정할 수 있다. M01: owner 편집·메모리 저장·지원 preset·시나리오·문서 복사는 기존 목 계약이다. E01: 실제 Tab/OS IME/scroll/sticky/320·375px/200%/파일 선택·디코딩/네트워크/사용자 직접 검수는 후속 환경에서 수행한다. BP-008/B07 완료가 아니다.

후속 웹 URL `/app/settings/branding?keep=audit#preview`, owner `preview-a`: No image→Abstract→Plant 미리보기→Discard(저장값 복귀)→Plant Save→회사 설정에서 이름 변경/Save→Branding 재진입(Plant 유지). 로고 선택/제거/읽기 취소·save-error 재시도·slow 취소 후 재실행을 확인한다. 헤더 화살표/Home/End/Enter/Escape와 미수록 Desk/Custom/Font 안내를 열고 외부 초점/같은 경로 재진입/시나리오 변경을 확인한다. member `preview-b`는 저장 불가, owner로 돌아오면 이전 정상 저장값이 유지되어야 한다. `/app/settings/company`와 같은 회사 ID/로고를 읽는다. 기존 제안서/계약/청구서 본문 재작업이나 실제 문서 발송은 범위 밖이다.

초안·안내·진행 요청·파일 미리보기는 편집 방문 수명이고 같은 경로 새 이력에서 초안만 보존한다. 페이지 이탈/사용자/workspace 변경은 편집 상태를 폐기한다. 저장된 회사·브랜드·로고 File은 provider 메모리에서 같은 계정 재로그인까지 유지되며 Reset/provider 재생성/새 문서는 fixture로 초기화한다. 파일 URL은 교체/제거/unmount에 revoke한다. 새 문서는 생성 시 저장값을 복사하고 기존 문서는 소급 변경하지 않는다. 실제 회사/문서 서버 저장·권한 변경·메일·PDF·결제는 수행하지 않는다.

### G15~G16 묶음 종료 연결 검토 — 2026-12-03

Goal별 커밋 G15 `b28b2bd7`, G16 `2a51034a`. 각 커밋 뒤 실제 AppShell 포트 소비, 회사/브랜드 필드 병합과 logo revision, 기존 문서 snapshot 호출, scope/이력/취소/초점 연결을 다시 검토했다. 이번 G15 48건과 G16 34건은 일부가 겹치므로 합산한 고유 수로 표현하지 않는다. 추가 실행을 요구하는 새 코드 변경이나 실패는 없었으며 전체 FE 테스트를 반복하지 않았다. 원본 범위는 회사8·로고4·공개 프로필3·브랜딩6단계, 중복 화면을 구분한다. 해결 가능한 발견 결함은 반영했으나 원본 근거/정밀 시각/실제 브라우저/사용자 검수는 대기다. 다음 승인 묶음 G17~G18로 순차 진행한다.


<a id="g16-uwr-001-fix-20261209"></a>
## UWR-001 직접 보완 — 2026-12-09

착수 `633730802006830dc5d768e49c1fda1c05e677d6`. Desk 안내의 Return to branding만 기존 shared Button secondary로 표시해 배경/테두리/여백/hover/focus를 제공했다. closeUnavailable·HeaderSelect·Dialog·저장 계약 변경0. [이번 전체 재현/명령·규칙·데이터·사용자 재확인](../COMMON/GOAL-SPECS/G84.md#g84-uwr-001-002-fix-20261209).

실제 기존 Chrome1112×913에서 일반 클릭/Tab→Enter/Escape/X 후 Header Image 초점 복귀,375/320 viewport emulation에서 버튼/닫기 접근과 잘림 없음. 현재 저장 No image/revision0을 보존했고 과거 Plant를 임의 복원하지 않았다. Plant 저장→Desk→Return→Discard 재조회는 새 독립 memory unit에서 확인했다. G16 선택3건·전체 이번 선택9건에 포함되며 중복 합산하지 않는다. 새 원본 열람0, 원본 동일/실기기/사용자 재확인 완료가 아니다. **수정·에이전트 재검증 완료 / 사용자 같은 조건 재확인 대기**, 기존 원본/시각/미수록 정책 대기 유지.


**사용자 재확인 갱신(2026-12-09):** 수정 `9b5edf62` 이후 [지정 두 조건에 대한 “다 정상.” 응답](../COMMON/GOAL-SPECS/G84.md#g84-uwr-user-confirmed-20261209)으로 UWR-001를 최종 종료했다. 위 재확인 대기는 당시 이력이다. 해당 발견의 종료이며 이 Goal의 전체 원본/시각·미수록 정책/BP 전체 완료로 확대하지 않는다. 이번은 문서만 반영하고 새 제품 검사/업무 실행은 하지 않았다.
