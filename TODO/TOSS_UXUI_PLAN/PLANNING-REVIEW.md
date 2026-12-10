# 계획 문서 검토 — 2026-12-10

대상: TOSS_UXUI_PLAN의 공통 7개·Goal 43개 문서와 연결하는 TODO 진입/UXUI 최신 언어 안내. [기획 검토 기준](../../AGENT/PM_AGENT/CONVENTION/PLANNING_REVIEW_CHECKLIST.md), [TODO 소프트웨어 참조 규칙](../../AGENT/PM_AGENT/CONVENTION/TODO_SOFTWARE_AGENT_REFERENCE.md), [FRONT 리뷰](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md)를 적용한다.

**최신 기록은 [토스 중심 재정비 검토](#redesign-doc-review-20261210)다.** 아래 최초 계획/커밋 후 검토는 당시 이력이다. 그 뒤 TG00~TG08은 이전 기준의 개발을 완료했으며 새 디자인 재작업 상태는 [진행 순서](GOAL-WORK-ORDER.md#redesign-sequence)와 각 Goal 상단을 따른다.

## 최초 문서 작성의 범위와 판정 — 이력

최초 요청에서는 문서 작성·검토만 수행했다. FE 구현, 제품 타입/lint/unit/E2E/build, 서버/브라우저 실행, 업무 저장, 실제 외부 접근, 커밋/push/배포는 하지 않았다. 이후 문서 커밋 요청과 추가 검토는 아래 후속 기록으로 구분한다. 문서 검토 통과는 제품 완료·사용자 검수 완료 또는 다음 구현 실행 승인이 아니다.

## 최초 작성 내용 검토 — 이력

- 현재 사용자 결정인 토스의 깔끔함·단순함, ko/ja/en, 한국어 기본값을 반영했다. 이전 언어 보류는 후속 결정으로 대체했다고 기록했다.
- 기존 FE 기능·데이터 연결·목 수명, G/B/R 완료 이력과 UWR 종료·VoiceOver 제외를 보존했다.
- 6단계·43개 Goal에 범위·제외·직접 선행·행동/결과·코드·기존 근거·검토/완료 조건·결과 절을 배정했다.
- TG18은 예약 유형을 참조하므로 TG24 뒤로 배치했다. 조기 진입 Goal과 후속 편집기의 연결 검증을 구분했다.
- 35개 feature·43개 page 단위(테스트 제외)·41개 stylesheet·134개 기존 flow와 G00~G84·R01~R22·BP-001~052를 연결했다. 존재하는 소스 경로와 기존 색인의 대조이며 실제 화면 전수 검증은 아니다.
- API/DB 명세·BE 작업·트랜잭션/outbox·실운영 항목은 사용자 지시에 따라 N/A다. 이를 구현 선행 조건으로 강제하지 않는다.
- 신규 전체 기능, 원본 미수록 정책, G06 수신/Office, 실제 결제/서버 저장을 이번 전환 완료에 합치지 않았다.
- 기존 역할 문서 전체를 일괄 개정하지 않았다. 현재 방향의 충돌은 026/이 계획 우선, 기술 규칙 유지, TG00에서 실제 사용하는 현재 참조를 동기화한다.

## 최초 작성 시 실제 문서 검사 결과

| 검사 | 실제 결과 |
| --- | --- |
| 문서 구조 | 새 폴더 1개, Markdown 50개(공통 7 + TG 43), 새 하위 폴더 없음 |
| 로컬 링크·앵커 | 계획 50개 + TODO 진입 1개 + UXUI 31개, 총 82개 문서의 링크 3,085개·앵커 참조 583개 확인. 끊어진 대상 0 |
| Goal·실행 순서 | TG00~TG42 43개, 실행 순서 43개/중복 0, 직접 선행 누락·역전·순환 0 |
| flow 배정 | F001~F134 134개/고유 134개, 기존 G00~G84의 새 참조 담당 누락 0 |
| 상태 표현 | TG 43개 모두 미착수·검증 미실행, 계획과 제품 완료 구분 |
| 공백·형식 | git diff --check 통과, 새 문서 포함 trailing whitespace·마지막 개행 검사 통과 |
| 변경 범위 | 이번 착수 대비 새 계획 50개, TODO/README와 UXUI 현재 안내 10개만 변경. 다른 기존 AGENT/TODO 파일의 hash 동일·삭제 0 |
| 코드 보존 | FE/user-web/src 전체 파일 경로/내용 hash 동일, Git에서 FE/의존성/설정 변경 없음 |
| Git 기준 | HEAD e3cf46ea423b5dc70aca84d0d8881d9087a6d730 유지, 기존 UXUI 미커밋 변경 보존 |

문서·추적성 검토 판정: **통과(이번 문서화 범위)**. 기능·원본 시각·모든 정책의 누락 0이라는 판정은 아니다. 브라우저/타입/lint/unit/E2E/build·실제 외부 연동은 이번에 실행하지 않았고 제품 검증 통과로 기재하지 않는다.

## 최초 작성 당시 남은 것 — 이력

구현 선택(폰트/토큰 수치·언어 리소스/선호 저장·구체 배치)은 담당 Goal에서 결정한다. 한국어 기본값은 사용자 답변으로 확정해 대기 질문이 아니다. 자료 부족/확장 대기는 [대기 목록](DECISIONS-AND-BLOCKERS.md)에 유지한다.

최초 계획 작성 HEAD: `e3cf46ea423b5dc70aca84d0d8881d9087a6d730`. 기존 미커밋 UXUI 문서 변경을 보존했으며 그 당시 제품 구현은 모든 TG 미착수였다.

<a id="post-commit-review-20261210"></a>
## 문서 커밋 후 추가 누락 검토 — 2026-12-10

사용자가 Git 커밋 후 한 차례 더 누락 검토를 요청했다. 문서 82개를 `42a2447567e9e7958912edba768a447547a3501e` (`docs: plan Toss-style UX and Korean Japanese English support`)로 커밋한 뒤 아래를 검토·보완했다. 보완 내용은 별도 후속 문서 커밋에 포함하며 실제 최종 HEAD는 Git에서 확인한다. push/배포·FE 구현·제품 검증은 실행하지 않았다.

### 발견한 계획의 빈틈과 보완

| 항목 | 현재 코드/규칙 근거 | 문서 보완·담당 |
| --- | --- | --- |
| 페이지 목록 밖의 초기 문서·공통 경계 | [index.html](../../FE/user-web/index.html)의 `lang=en`·초기 제목·폰트 preload, [RouteFrame](../../FE/user-web/src/app/layouts/route-frame.tsx)의 제목/이동 초점 같은 effect, [QueryScope](../../FE/user-web/src/app/providers/query-scope.tsx)의 캐시 폐기 | COVERAGE 1.1에 공통 진입·layout·도구/자산 담당 추가. TG01/02/05에 초기 언어/제목·폰트·초점/캐시 수명 검사 명시 |
| JSX 밖의 영문 오류·활동 문구 | [입금 검증](../../FE/user-web/src/features/invoices/model/invoice-receipt.ts)의 Error/field, [입금 hook](../../FE/user-web/src/features/invoices/hooks/use-invoice-receipt.ts)의 message 보관, [대시보드 표시](../../FE/user-web/src/features/dashboard/model/dashboard-values.ts)의 생성 활동/상태 문장 | I18N-BOUNDARY·TG02/06에 오류 종류/필드와 현재 locale 표시 분리, 사용자 원문/사건 ID 보존 추가. 오류 재시도·업무 저장 없이 언어 전환 검증 |
| 조회 결과의 영문 표시와 언어 전환 | [예약 계산](../../FE/user-web/src/features/scheduling/model/booking-time.ts)의 영문 slot.label·날짜 제목, [공개 예약 hook](../../FE/user-web/src/features/scheduling/hooks/use-public-booking.ts)의 조회 결과 캐시 | TG24/40에 기존 조회 결과에서 표시 갱신·동일 slot.start/start/end/offset·선택 보존 추가. 계산용 locale·업무 주 기준과 UI 형식 분리 |
| 남아 있는 개발 표현의 구체적 대상 | 초기 HTML의 `UI preview`, [예약 설정](../../FE/user-web/src/features/scheduling/components/scheduling-workspace.tsx)의 connection.status 직접 렌더와 [타입](../../FE/user-web/src/features/scheduling/model/scheduling-types.ts)의 `mock-connected` | TG05/24/41에 정리 대상 명시. 저장 값/목 경계를 보존하고 업무용 Preview와 구분. 정적 확인이며 브라우저 재현·제품 수정은 아직 미실행 |
| 검증 범위의 기록 방식 | 이전 공통 기준은 세 언어/상태를 요구했지만 결과 대응 형식·key 변수/복수형·실제 네트워크 관찰 기준이 덜 구체적이었음. [FRONT 검증 규칙](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/TESTING.md) 참조 | COMMON-REVIEW에 화면/상태 × ko/ja/en 결과 형식, 가로채기 없는 외부 요청 관찰을 추가. TG02/40/41에 초기 선호 복원·캐시된 오류/활동·문구 변수 검사 배정 |

위 보완은 기존 TG·G/BP/R의 범위 안에서 수행했다. 새 기능 Goal·B/UWR 묶음을 추가하지 않았다. UWR-001/002 종료·VoiceOver 음성 제외·G06 Office/미수록 정책·실연동 대기를 유지했다. 공통 오류 번역의 구체 구현과 도구 선택은 TG02에서 정하며 API 오류 계약이나 DB 설계로 승격하지 않는다.

### 후속 문서 검사 결과

- 새 파일/폴더 추가 없이 기존 문서만 보완했다. 계획은 공통 7개 + TG 43개, 6단계를 유지한다.
- TG00~TG42 순서 43개/고유 43개, 직접 선행 누락·역전·순환 0. 모두 미착수·제품 검증 미실행 상태다.
- flow 134개/고유 134개, 기존 G 85개·R 22개·BP 52개 참조를 유지했다. feature/page/style 담당과 공통 진입부를 함께 검토했다.
- 링크/앵커·공백 최종 검사: 계획 50개·TODO 진입 1개·UXUI 31개, 총 82개 문서의 로컬 링크 3,129개·앵커 참조 584개 확인. 끊어진 대상·trailing whitespace·마지막 개행 오류 0, git diff --check 통과.
- FE/BE는 `e3cf46ea` 대비 변경 없음. 제품 코드·의존성·설정·프로세스·브라우저·검수 데이터는 건드리지 않았다.

판정: **발견한 계획 누락을 보완했으며 현재 문서 범위에서 추가 차단 사유는 확인되지 않았다.** 정적 배정·근거 검토 결과이며 모든 UI 동작의 누락 0·번역/시각/사용자 검수 완료를 뜻하지 않는다. 실제 남은 개발 표현은 담당 TG에서 구현·검증해야 한다. 다음 실행 후보는 TG00이며 이번 검토로 착수하지 않는다.

<a id="redesign-doc-review-20261210"></a>
## 토스 중심 화면 재구성 계획 검토 — 최신

착수 기준: 전용 작업 트리 `/Users/jaegeunsong/Desktop/workplace/onehandsales-toss-batch1`, 브랜치 `codex/toss-batch-1`, HEAD `e2a21b591f9318900011bb6638eb7e28c9d6287f`, clean. 원본 `onehandsales/main`의 `42e7d295ef3f752e8a5b6edea2832f5d85152c57`와 구분한다. 원본에 병합·복사하지 않는다.

### 발견과 반영

| 발견 | 반영 |
| --- | --- |
| 추상적인 깔끔함·단순함만으로 구조 변경의 범위/판정이 부족 | 탐색·정보 위계·화면 구획·입력/완료 경험까지 재구성. 실제 토스 참고와 OneHand 적용 판단을 연결하고 디자인/개발 검증을 각각 판정 |
| 공통 토큰을 먼저 확정하고 대표 화면을 나중에 보는 순서 | TG01에 대표 시안·사용자 방향 확인을 배정. 이후 TG02~TG08 공통 확정/전체 적용, 기존 43개 ID와 후속 의존성 보존 |
| UX/TODO/FE 진입의 묶음 1 승인·모든 TG 미착수, 다른 안내의 묶음 2 실행 표현 | 최신 안내를 문서 재정비로 동기화. 이전 TG00~TG08 결과·체크·커밋 보존, 새 재작업 상태 분리. TG09 자동 착수 근거로 사용하지 않음 |
| 업무 흐름 보존이 기존 레이아웃/클릭 순서 고정으로 오해될 수 있음 | 필수 입력·가능한 행동·저장 결과·권한·연결은 보존하고 메뉴/탭/페이지·모달 선택은 재구성 가능. 기존 근거→새 진입→결과/복귀의 대응 기록 추가 |
| 원본 README의 Bonsai 단일 UX·설계 병행·조사 미착수와 최신 사용자 결정 충돌 | 현재 작업 트리의 루트/역할 진입에 최신 결정 링크·역사 구분 추가. 과거 제품 정책 본문이나 원본 작업 폴더를 일괄 수정하지 않음 |
| 최초 대기 목록의 HTML `UI preview`를 다시 미수정으로 읽을 가능성 | 현재 index.html의 OneHand CRM·lang=ko와 TG05 결과 대조. TG05 완료 유지, 예약 상태 직접 표시는 TG24 대기로 보존 |

공식 Typography·라이팅·UI/UX 가이드를 다시 읽었고 Gummble Toss iOS 이미지 4개를 직접 확인해 홈·상세/목록·입력 3개를 근거로 채택했다. 검색어와 다른 캐릭터 화면은 제외했다. [확인 범위·URL·적용 한계](../../AGENT/UXUI_AGENT/PLANNING/UX_UI_DIRECTION.md#toss-reference-register)를 기록했다. 컬러 개편 페이지는 조회 오류로 재확인하지 못했다. 전체 토스 흐름·데스크톱 UI·실계정 조사를 완료했다는 뜻은 아니다.

### 문서 검사·보존 결과

| 검사 | 실제 결과 |
| --- | --- |
| 문서 구조·변경 범위 | 계획 50개(공통 7 + TG 43)·새 하위 폴더 없음. 기존 Markdown 68개 수정, 새 파일·삭제·제품 소스/의존성/설정 변경 없음 |
| 로컬 링크·앵커·형식 | 계획 50 + TODO 진입 1 + UXUI 31 = 82개 문서의 로컬 링크 3,260개·앵커 참조 706개 확인. 제목 변경으로 끊긴 과거 인계 앵커 1개를 복구한 뒤 끊어진 대상·공백/마지막 개행 오류 0 |
| 그 밖의 진입 문서 | 루트/AGENT/SOFTWARE/FRONT/FE README 5개의 이번 변경분에 포함된 링크 9개·앵커 2개 유효. 옛 본문의 누락 결과 파일을 복원하지 않음 |
| Goal·의존성 | TG00~TG42 43개/고유 43개. 직접 선행의 누락·역전·순환 0. TG01 대표 방향 확인이 공통 적용보다 먼저이며 이전 완료만으로 통과하지 않음 |
| 업무 추적성 | F001~F134 134개, G 85개·R 22개·BP 52개의 기존 대응 집합 동일 |
| 이전 결과 보존 | TG00~TG08의 이전 결과 본문·완료 체크 개수 동일. 새 상태/조건은 별도 절에 추가, UWR 종료·VoiceOver 제외 유지 |
| Git/원본 보존 | 전용 브랜치 HEAD e2a21b59 유지, 문서 수정은 미커밋. 원본 main HEAD 42e7d295·clean 유지. git diff --check 통과 |

제품 타입/lint/unit/E2E/build·실제 브라우저 확인은 문서만 변경해 N/A이며 실행하지 않았다. 서버/브라우저·기존 검수 문서·개인 파일/증거·계정/목 데이터는 조작하지 않았다. 새 보고서·스크린샷·로그·분석 파일을 만들지 않았다.

판정: **현재 문서 범위의 정합성 검토 통과**. 새 디자인의 구현·사용자 방향 확인이나 기능 누락 0 판정은 아니다. 기존 완성도를 지우지 않고 새 재작업 범위와 다음 요청의 시작점을 구분했다.

### 남은 실행과 사용자 확인

새 대표 시안과 디자인 방향 확인은 미착수다. 다음 별도 요청 후보는 **재작업 묶음 1 TG00→TG01**이다. TG01의 대표 결과를 보고 방향을 확인한 뒤 승인 범위에서 완료/커밋하고, 후속 재작업 묶음 2 TG02~TG08은 별도 요청으로 진행한다. 전체 개발 검증/사용자 업무 검수·실제 API/DB 계약 확정과 구분한다.

UWR-001/002 종료, VoiceOver 제외, 원본 미수록 정책·G06/Office·외부 연동·추가 범위 대기는 유지한다. 문서 정합성 판정으로 제품 누락 0이나 새 디자인 완료를 선언하지 않는다.
