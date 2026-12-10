# 토스 방향 UX/UI·3개 언어 전환 계획

작성: 2026-12-10 KST · 대상: `FE/user-web` · 상태: **묶음 1 개발 완료 / 묶음 2 TG05~TG06 개발 완료·TG07~TG08 대기**

## 현재 결정과 목적

OneHand CRM의 화면을 **토스에서 참고한 깔끔함·단순함**으로 정리한다. 한국어·일본어·영어(`ko`·`ja`·`en`)를 함께 지원하고 **기본 언어는 한국어**다. 사용자가 직접 선택한 언어는 이후에도 유지하는 방향으로 구현한다. “언어 작업은 나중에”라는 이전 결정은 이번 사용자 결정으로 대체됐다.

기존 Bonsai 기반 업무 기능·필수 정보·상태·데이터 연결은 보존한다. [Bonsai flows](../../bonsai_analysis/flows)는 업무 근거와 누락 대조 자료이며 새 화면의 색·폰트·배치·문구를 그대로 복제하는 기준이 아니다. 토스의 금융 업무·앱인토스 전용 탐색을 가져오거나 모든 PC 표를 모바일 카드로 바꾸지 않는다.

최초 요청은 **TODO 아래 폴더 한 개에 작업 계획 문서화**였다. 이후 사용자 요청으로 문서를 로컬 커밋하고 한 차례 더 검토·보완했다. [커밋 후 재검토](PLANNING-REVIEW.md#post-commit-review-20261210)에 근거를 기록한다. FE 코드·의존성·설정·제품 데이터는 수정하지 않았고 서버/브라우저·제품 테스트/build·실제 API·외부 서비스·push/배포는 실행하지 않았다. 위 내용은 문서 작성/검토 당시 이력이다. 이후 사용자가 묶음 1 TG00→TG04 작업·검증·개별 커밋을 승인했다. 그 실행은 TG04와 최종 연결 검토 뒤 완료했다. 이후 사용자가 묶음 2 TG05→TG08의 작업·검증·개별 커밋을 승인했다. 현재는 TG08 뒤 묶음 연결 검토/보고 후 멈추며 TG09 이후는 시작하지 않는다.

## 읽는 순서

1. 이 문서 → [진행 순서](GOAL-WORK-ORDER.md).
2. [범위 대응표](COVERAGE.md): 현 코드·경로, 원본 134개 flow, 기존 G/R/BP 연결.
3. [공통 검토·완료 기준](COMMON-REVIEW.md), [다국어 경계](I18N-BOUNDARY.md).
4. [결정·대기 사항](DECISIONS-AND-BLOCKERS.md), [문서 검토 결과](PLANNING-REVIEW.md).
5. 실행할 `TGxx.md`의 범위·선행·행동·코드·기존 근거·완료 조건.

새 하위 폴더 없이 이 폴더의 공통 문서 7개와 Goal 문서 43개로 관리한다. 결과는 각 Goal의 결과 절에 남기며 불필요한 독립 보고서·스크린샷·로그를 추가하지 않는다. 기존 제외 경로 TODO_LOG는 사용하지 않는다.

## 6단계·43개 Goal

| 단계 | Goal | 결과 |
| --- | --- | --- |
| 1. 착수 기준 | TG00 | 최신 방향·범위·기존 완료/대기 고정 |
| 2. 공통 기반 | TG01~TG06 | 디자인·다국어·입력/오버레이·탐색·대시보드 |
| 3. 대표 화면 | TG07~TG08 | 고객 목록/상세에서 공통 패턴과 세 언어 확인 |
| 4. 내부 업무 확대 | TG09~TG32 | 프로젝트·작업·시간·문서·폼·예약·장부·설정 |
| 5. 공개·인증 확대 | TG33~TG39 | 공개 콘텐츠·템플릿·가입/로그인·온보딩 |
| 6. 통합 검증·인계 | TG40~TG42 | 세 언어 연결·화면/접근성 검토·사용자 검수 인계 |

이전 약 35개는 개략 추산이었다. 실제 코드 영역과 세 언어 검토를 배정하면서 43개로 구체화했다. 수를 채우기 위한 신규 기능이 아니며 기존 G00~G84·B01~B14를 다시 미착수로 등록하지 않는다. TG 번호는 식별자다. **TG18은 예약 유형을 사용하는 작업이므로 TG24 뒤에 실행한다.**

## 정본과 기술 기준

- [현재 UX 결정 026](../../AGENT/UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md), [UX 방향·토스 공식 출처와 적용 한계](../../AGENT/UXUI_AGENT/PLANNING/UX_UI_DIRECTION.md), [UX 검토](../../AGENT/UXUI_AGENT/UX_REVIEW_CHECKLIST.md).
- [FRONT_AGENT](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/README.md), [ENGINEERING_REVIEW_CHECKLIST](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md), [User Web 구조](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/FRONTEND_USER_WEB.md), [상태·데이터](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/STATE_AND_DATA.md).
- [컴포넌트](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/COMPONENT_DESIGN.md), [한글 주석](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/COMMENT_AND_LOGGING.md), [웹 접근성·레이아웃](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/WEB_ACCESSIBILITY_AND_LAYOUT.md), [검증 기준](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/TESTING.md).
- [TODO 소프트웨어 참조 규칙](../../AGENT/PM_AGENT/CONVENTION/TODO_SOFTWARE_AGENT_REFERENCE.md), [기획 검토 기준](../../AGENT/PM_AGENT/CONVENTION/PLANNING_REVIEW_CHECKLIST.md).

역할 문서의 과거 “Bonsai 단일 시각 재현”과 “언어 보류”보다 최신 사용자 결정과 026을 우선한다. FRONT_AGENT의 책임 분리·목 경계·상태 소유권·한글 주석·접근성·검증 규칙은 계속 적용한다. API/DB 계약 확정·BE 구현·트랜잭션/outbox·운영 배포 항목은 이번 FE 전환에서 N/A다. API/DB 선행 설계를 요구하는 옛 일반 순서로 이번 작업을 막지 않는다.

## 보존할 기준선

문서화 착수 HEAD는 `e3cf46ea423b5dc70aca84d0d8881d9087a6d730`다. 당시 UXUI_AGENT 기존 30개 수정·결정 026 추가가 미커밋으로 있었으며 보존했다. `a67b69a4`는 과거 인계 커밋이다. 다음 실행에서는 실제 HEAD·작업 트리를 다시 확인한다.

기존 경과는 G84까지 FE 목 구현 → B01~B13 보완/개발 검증 → B14 잔여 판정 → 업무 순서 1~9 웹 검수 → UWR 두 건 수정/사용자 재확인 → 제품형 UX 보완과 추가 검토다. [최신 인계](../BONSAI_PARITY/EXECUTION_PLAN.md#product-ux-review-20261210), [G84 최종 보완·검증](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G84.md#g84-product-ux-review-20261210)을 참조한다.

UWR-001·002 종료·VoiceOver 음성 검증 제외를 유지한다. 승인된 과거 개발 검증, 사용자 직접 관찰, 위임 검증, 새 TG 개발 검증, 새 사용자 검수는 별도 상태다. 과거 전체 테스트 실패 후 관련 검사 통과 기록을 “현재 전체 suite 통과”로 바꾸지 않는다.

## 범위의 끝

인증·업무는 계속 목이며 실제 API·서버 저장·외부 인증/결제/메일·Admin Web·Backend는 제외한다. 원본 미수록 정책·G06 파일 수신/Office·별도 확장은 보존한다. 화면이 바뀌어도 예약 확정·고객 수락/서명·자동화 실행·실제 고객 포털이 새로 구현된 것으로 보지 않는다.

전체 구현과 개발 검증 후 TG42에서 접속 주소·정상 가입/로그인·업무별 기대 결과·세 언어 확인·목 데이터 수명을 인계하고 사용자의 웹 검수를 기다린다. 이후 요구사항 명세 → 기능 명세 → DB/API 설계는 **별도 요청**이다.


## 묶음 1 완료·실행 환경 — 2026-12-10

TG00→TG01→TG02→TG03→TG04를 각각 작업/검토/검증/기록/로컬 커밋했다. 묶음 연결 검토의 추가 수정과 검증은 [TG04 최종 연결 결과](TG04.md#batch1-final-review-20261210)에 기록한다. 당시 TG05의 직접 선행 TG03/TG04가 충족됐다. 이후 별도 요청으로 묶음 2가 승인됐으며 실행 상태는 상단과 진행 순서를 따른다. 이번 완료는 공통 기반과 실제 소비자 연결 범위이며 업무 화면 전체 전환·전체 세 언어 번역·사용자 검수 완료가 아니다.

| Goal | 개별 커밋 | 결과 |
| --- | --- | --- |
| TG00 | `05d79771` | 최신 방향·승인 범위·보존/제외 기준 |
| TG01 | `542f826d` | 의미별 토큰·시스템 글꼴·아이콘 기준 |
| TG02 | `66cf7010` | ko 기본/ja/en 선택·선호 저장·언어/업무 수명 분리 |
| TG03 | `5bc50916` | 공통 버튼·필드·폼 상태·IME/중복 제출 보호 |
| TG04 | `48c44810` | 모달·메뉴·확인창·상태 안내·토스트 |

기존 검수 앱의 HMR과 메모리 데이터에 영향을 주지 않도록 별도 작업 트리 `/Users/jaegeunsong/Desktop/workplace/onehandsales-toss-batch1`, 브랜치 `codex/toss-batch-1`에 구현/커밋했다. 원본 `onehandsales`는 `main`의 `42e7d295ef3f752e8a5b6edea2832f5d85152c57`와 clean 상태를 유지한다. 원본 앱 5173/기존 검수 세션/개인 브라우저는 유지했고 merge/push/배포하지 않았다. 후속 작업은 이 전용 브랜치/작업 트리에서 이어가야 한다.

현재 전용 확인 주소는 http://127.0.0.1:5181/signup 이다. 이는 이번 실행의 실제 주소이며 다음 터미널에서는 서버 생존 여부를 다시 확인한다. 정상 가입은 이메일·이름·10자 이상 비밀번호(대/소문자·숫자·기호 중 3종 이상)·화면 확인 체크 → Create Free Account → 사업 설정 → Next 순서다. 검증 때 업종 Design, 사업명 입력, Registered / Incorporated Business, MYR의 현재 수록 매출 구간, 팀 단계 Next, 마지막 사용 목적 선택을 사용했다. 실제 이메일 발송/외부 인증은 없다. 같은 앱 문서에서 만든 계정은 로그아웃 후 정상 Login으로 다시 사용할 수 있으며 에이전트가 다른 문서에서 만든 계정/ID를 인계 계정으로 가정하지 않는다.

TG05 이후 내부 shell에서는 계정 메뉴와 열린 모달 헤더에서 언어를 선택한다. shell 밖 공개/인증/공유/오류 경계는 공통 하단을 유지하며 공개 탐색의 최종 배치는 TG33 담당이다. 고객 모달의 업무 본문·가입/온보딩·사이드바 등 아직 전환하지 않은 feature의 영어/레거시 스타일은 담당 Goal에 남아 있다.

같은 문서의 언어 변경은 목 저장소·세션·입력 중인 초안을 유지한다. 공급자가 유지되는 앱 내부 이동은 목 저장소/세션을 유지하며, 이동·명시적 취소에 따른 초안 수명은 각 기능의 기존 정책을 따른다. 새로고침·새 탭/새 문서·AppProviders 재생성·일부 개발 HMR/Reset에서는 목 계정/업무 데이터가 초기화될 수 있다. 언어 선호만 `onehand.locale`로 별도 유지하며 저장소 거부/손상 시 한국어로 시작한다. 이번 최종 수정 HMR 중 전용 검증 문서가 로그인으로 돌아간 것도 확인해, 새 문서의 정상 가입부터 최종 검사를 다시 수행했다. 사용자 기존 검수 문서는 해당 변경에 노출하지 않았다.

전체 테스트 suite·Safari/Firefox·실기기·실제 OS IME·원어민 검수는 실행하지 않았다. VoiceOver 음성 검증은 제외를 유지한다. 원본/정책 대기·실제 API/서버 영속성·G06/Office·별도 확장은 기존 대기를 보존한다.
