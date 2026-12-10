# UXUI_AGENT

**최신 실행 승인 — 2026-12-11:** 재작업 묶음 1 TG00→TG01의 실제 대표 화면 구현·개발 검증이 승인됐다. 직전 문서 재정비분은 별도 커밋하고 TG00도 개별 커밋한다. TG01은 사용자 디자인 방향 확인 전까지 완료 처리·완료 커밋하지 않는다. TG02 이후는 시작하지 않는다. 아래 2026-12-10의 문서 전용 범위는 당시 이력이다.

기준 갱신: 2026-12-10

OneHand CRM의 현재 UX/UI 방향은 **토스의 깔끔함과 단순함을 기준으로 탐색·정보 배치·입력/완료 경험까지 재구성**하는 것이다. [026 — 최신 재정비 결정](DECISIONS/026_uxui_toss_clarity_simplicity.md#toss-redesign-20261210)을 정본으로 삼는다. 기존 Bonsai 자료는 업무 기능과 연결 흐름을 보존하는 근거다.

이전 묶음 1 TG00~TG04·묶음 2 TG05~TG08의 개발/검증/커밋은 각 Goal의 이력으로 보존한다. 현재는 문서 재정비이며 제품 재작업은 미착수다. [재작업 묶음 1](../../TODO/TOSS_UXUI_PLAN/GOAL-WORK-ORDER.md#redesign-sequence)에서 대표 시안을 먼저 제시해 사용자가 방향을 확인한 뒤 전체에 적용한다. 이전 개발 완료를 새 디자인 확인·사용자 전체 검수 완료로 승계하지 않는다.

## 먼저 읽기

1. [현재 결정 026](DECISIONS/026_uxui_toss_clarity_simplicity.md), [결정 적용 상태](DECISIONS/README.md).
2. [UX/UI 방향과 토스 공식 출처](PLANNING/UX_UI_DIRECTION.md), [문구 기준](PLANNING/UX_WRITING_GUIDE.md).
3. [현재 Goal 계획](../../TODO/TOSS_UXUI_PLAN/README.md)과 [TODO 최신 인계](../../TODO/BONSAI_PARITY/EXECUTION_PLAN.md)와 [G84 후속 결과](../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G84.md#g84-product-ux-review-20261210). 이전 완료·현재 잔여는 실제 코드와 대조한다.
4. [Bonsai 자료의 역할](PLANNING/BONSAI_BENCHMARK_RESEARCH.md), [분석 색인](../../bonsai_analysis/README.md), 해당 flows의 분석과 원본.
5. [화면 지도](PLANNING/USER_FLOW_AND_SCREENS.md), [첫 사용](PLANNING/FIRST_USE_FLOW.md), [홈·탐색](PLANNING/WORKSPACE_HOME_UX.md), [목록·상세](PLANNING/RECORD_LIST_DETAIL_UX.md), [상호작용](PLANNING/CRM_CORE_INTERACTION_MODEL.md).
6. [FRONT_AGENT](../SOFTWARE_AGENT/FRONT_AGENT/README.md), [엔지니어링 검토](../SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md), [UX 검토](UX_REVIEW_CHECKLIST.md).

## 판단 기준

| 구분 | 현재 역할 |
| --- | --- |
| 사용자 결정 | 깔끔함·단순함의 UX/UI 전환 + 한국어·일본어·영어, 기본 한국어 |
| 토스 실제 화면·공식 자료 | [확인한 화면](PLANNING/UX_UI_DIRECTION.md#toss-reference-register)의 정보 위계·구성, 공통 시각 체계·입력·피드백 참고 |
| Bonsai 분석·원본 | 기존 기능·필드·상태·업무 연결의 근거 |
| 실제 FE + 최신 TODO | 현재 동작·완료 근거·미확인·잔여 확인 |
| OneHand 적용 판단 | PC 업무에 맞는 표·탐색·정보 그룹화와 상세 표현 |

필수 정보를 읽기 어렵게 숨기거나 기능을 없애는 방식으로 단순함을 만들지 않는다. 과도한 장식·중복 설명·불필요한 조작을 줄이고 핵심 정보와 다음 행동을 분명히 한다.

Bonsai 캡처는 이미 확보되어 있다. 로컬에는 134개 flow 분석과 순서별 원본 PNG 754개가 있다. 수집·분석 이력은 [분석 안내](../../bonsai_analysis/README.md)에서 확인하며, 이 수치를 모든 기능·시각·정책의 완료로 확대하지 않는다.

## 현재 범위와 후속 작업

- 현재 문서가 다루는 전환 대상은 FE/user-web이다. 공개·인증·내부 업무·공유 화면과 해당 상태를 함께 고려한다. 고객 화면과 운영자용 Admin Web은 구분한다.
- 인증·업무의 목 동작과 목록·상세·검색·관련 화면의 데이터 연결을 보존한다. 실제 API·서버·외부 연동, Admin Web·Backend 변경은 포함하지 않는다.
- 한국어·일본어·영어를 각 Goal에서 함께 지원하고 기본 언어는 한국어다. 기존 TG02 언어/목 수명 기반은 재사용하며 기존 폰트·토큰·개별 배치가 새 방향의 확정값은 아니다.
- 기존 종료 발견, VoiceOver 제외, 미확인 정책·G06 Office·추가 범위는 [026의 보존 기준](DECISIONS/026_uxui_toss_clarity_simplicity.md)을 따른다.
- [6단계·43개 Goal](../../TODO/TOSS_UXUI_PLAN/GOAL-WORK-ORDER.md)은 착수 기준 → TG01 대표 방향 확인 → 공통 UI/다국어 호환 → 담당 화면 전체 적용 → 통합 검증 → 사용자 웹 검수 인계로 이어진다. TG00~TG08은 이전 개발 완료/새 기준 재확인·재작업 대상이며 TG09 이후는 미착수다.

## 문서 사용 시 주의

025의 단일 Bonsai 재현 기준은 026으로 대체됐다. Kit 선택·생성 패널 고정·모바일 표 일괄 금지 등 과거 결정은 부활시키지 않는다. 이 폴더 밖 PM·FRONT_AGENT·FE README에는 과거 진행 상태와 UX 표현이 남아 있으므로 최신 사용자 결정·TODO·소스를 대조한다. 기술 규칙은 유지하고 시각 방향 충돌만 026에 따른다.

관련 문서 목록: [PLANNING](PLANNING/README.md), [DECISIONS](DECISIONS/README.md).
