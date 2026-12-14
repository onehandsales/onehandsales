# UXUI_AGENT

**현재 상태 · 2026-12-13**. TG00~TG42의 개발 검증·인계까지 진행했고 **사용자 전체 웹 검수는 대기**다. [최종 결과·추가 검토](../../TODO/TOSS_UXUI_PLAN/TG42.md#final-front-agent-followup)를 우선 읽는다. 첫 TG01 시안의 개발 결과는 이력으로 보존한다. [첫 진입 보완](../../TODO/TOSS_UXUI_PLAN/TG01.md#tg01-design-approved)으로 가입·로그인·사업 설정을 OneHand CRM 구조로 바꾸고 홈과 연결했으며 **디자인 방향을 확정했다**.

OneHand CRM은 **토스 공개 웹의 여백·정렬·정보 위계**를 참고해 공개·인증 화면과 로그인 후 업무 화면을 재구성한다. 사용자 방향은 [결정 026](DECISIONS/026_uxui_toss_clarity_simplicity.md#toss-web-direction-20261211)에 기록한다. 기존 Bonsai 자료는 업무 기능과 연결 흐름을 보존하는 근거다.

이전 묶음 1 TG00~TG04·묶음 2 TG05~TG08의 개발·검증·커밋과 첫 시안의 결과는 각 Goal에 남긴다. [TG01 검토 순서](../../TODO/TOSS_UXUI_PLAN/TG01.md#tg01-web-preview-review)에서 새 대표 화면을 확인할 수 있다.

## 먼저 읽기

1. [현재 결정 026](DECISIONS/026_uxui_toss_clarity_simplicity.md), [결정 적용 상태](DECISIONS/README.md).
2. [UX/UI 방향과 토스 공식 출처](PLANNING/UX_UI_DIRECTION.md), [문구 기준](PLANNING/UX_WRITING_GUIDE.md).
3. [현재 Goal 계획](../../TODO/TOSS_UXUI_PLAN/README.md)과 [최종 사용자 검수 인계](../../TODO/TOSS_UXUI_PLAN/TG42.md)와 [G84 후속 결과](../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G84.md#g84-product-ux-review-20261210). 이전 완료·현재 잔여는 실제 코드와 대조한다.
4. [Bonsai 자료의 역할](PLANNING/BONSAI_BENCHMARK_RESEARCH.md), [분석 색인](../../bonsai_analysis/README.md), 해당 flows의 분석과 원본.
5. [화면 지도](PLANNING/USER_FLOW_AND_SCREENS.md), [첫 사용](PLANNING/FIRST_USE_FLOW.md), [홈·탐색](PLANNING/WORKSPACE_HOME_UX.md), [목록·상세](PLANNING/RECORD_LIST_DETAIL_UX.md), [상호작용](PLANNING/CRM_CORE_INTERACTION_MODEL.md).
6. [FRONT_AGENT](../SOFTWARE_AGENT/FRONT_AGENT/README.md), [엔지니어링 검토](../SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md), [UX 검토](UX_REVIEW_CHECKLIST.md).

## 판단 기준

| 구분 | 현재 역할 |
| --- | --- |
| 사용자 결정 | 깔끔함·단순함의 UX/UI 전환 + 한국어·일본어·영어, 기본 한국어 |
| 토스 공개 웹 6곳과 사용자 이미지 | [확인한 화면](PLANNING/UX_UI_DIRECTION.md#toss-reference-register)의 정보 위계·구성. 채용 웹은 로그인 후 탐색·목록의 주 참고 |
| design·ux-writing | [학습 자료의 적용 기준](PLANNING/UX_UI_DIRECTION.md#toss-design-writing)에 따라 토큰의 역할, 조작성, 상태와 문구 원칙 참고 |
| Bonsai 분석·원본 | 기존 기능·필드·상태·업무 연결의 근거 |
| 실제 FE + 최신 TODO | 현재 동작·완료 근거·미확인·잔여 확인 |
| OneHand 적용 판단 | PC 업무에 맞는 표·탐색·정보 그룹화와 상세 표현 |

필수 정보를 읽기 어렵게 숨기거나 기능을 없애는 방식으로 단순함을 만들지 않는다. 과도한 장식·중복 설명·불필요한 조작을 줄이고 핵심 정보와 다음 행동을 분명히 한다.

Bonsai 캡처는 이미 확보되어 있다. 로컬에는 134개 flow 분석과 순서별 원본 PNG 754개가 있다. 수집·분석 이력은 [분석 안내](../../bonsai_analysis/README.md)에서 확인하며, 이 수치를 모든 기능·시각·정책의 완료로 확대하지 않는다.

## 현재 범위와 후속 작업

- 현재 문서가 다루는 전환 대상은 FE/user-web이다. 공개·인증·내부 업무·공유 화면과 해당 상태를 함께 고려한다. 고객 화면과 운영자용 Admin Web은 구분한다.
- 인증·업무의 목 동작과 목록·상세·검색·관련 화면의 데이터 연결을 보존한다. 실제 API·서버·외부 연동, Admin Web·Backend 변경은 포함하지 않는다.
- 한국어·일본어·영어를 각 Goal에서 함께 지원하고 기본 언어는 한국어다. 기존 TG02 언어/목 수명 기반을 재사용했다. 현재 자체 토큰·시스템 폰트·로고와 참고 자료의 역할은 [적용 현황](PLANNING/UX_UI_DIRECTION.md#current-reference-application)에서 구분한다.
- 기존 종료 발견, VoiceOver 제외, 미확인 정책·G06 Office·추가 범위는 [026의 보존 기준](DECISIONS/026_uxui_toss_clarity_simplicity.md)을 따른다.
- [6단계·43개 Goal](../../TODO/TOSS_UXUI_PLAN/GOAL-WORK-ORDER.md)은 착수 기준 → TG01 대표 방향 확인 → 공통 UI/다국어 호환 → 담당 화면 전체 적용 → 통합 검증 → 사용자 웹 검수 인계로 이어진다. 새 기준의 재작업 묶음 1~12·별도 TG18·최종 TG40~42까지 결과를 기록했다. 사용자 직접 검수 후 요구사항·기능 명세·DB/API 설계는 별도 요청이다.

## 문서 사용 시 주의

025의 단일 Bonsai 재현 기준은 026으로 대체됐다. Kit 선택·생성 패널 고정·모바일 표 일괄 금지 등 과거 결정은 부활시키지 않는다. 이 폴더 밖 PM·FRONT_AGENT·FE README에는 과거 진행 상태와 UX 표현이 남아 있으므로 최신 사용자 결정·TODO·소스를 대조한다. 기술 규칙은 유지하고 시각 방향 충돌만 026에 따른다.

관련 문서 목록: [PLANNING](PLANNING/README.md), [DECISIONS](DECISIONS/README.md).
