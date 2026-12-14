# TODO

갱신 · 2026-12-13 KST · 현재 UX 방향은 **토스 공개 웹의 여백·정렬·정보 위계** · 언어는 **한국어 기본 / 일본어 / 영어**

**현재 계획은 [토스 방향 UX/UI·3개 언어 전환](TOSS_UXUI_PLAN/README.md)이다.** TG00~TG42의 준비·디자인·개발 검증·인계를 마쳤으며 **사용자 직접 웹 검수 대기**다. [최종 추가 검토·접속 기록](TOSS_UXUI_PLAN/TG42.md#final-front-agent-followup), [직접 검수 순서](TOSS_UXUI_PLAN/TG42.md#사용자-웹-검수-순서), [6단계 진행표](../AGENT/PM_AGENT/PLANNING/IMPLEMENTATION_STATUS.md#current-stage-progress)를 확인한다. 첫 시안 검증은 이력으로 보존한다. [TG01 새 대표 시안](TOSS_UXUI_PLAN/TG01.md#tg01-design-approved)의 **디자인 방향을 확정했다**. 확정한 방향의 [재작업 묶음 1~12·별도 TG18·최종 묶음](TOSS_UXUI_PLAN/GOAL-WORK-ORDER.md#redesign-sequence)의 결과를 각 Goal에 보존한다. 인증·업무는 계속 목으로 유지한다.

새 계획은 6단계·43개 TG로 나누고 각 Goal에서 세 언어·업무 보존·개발 검증을 함께 다룬다. Bonsai 자료는 기능·필드·상태·연결의 근거로 보존하며 새 시각의 픽셀 기준으로 사용하지 않는다. 전체 개발 검증 후 사용자 웹 검수를 거쳐 별도 요청에서 요구사항 명세 → 기능 명세 → DB/API 설계를 진행한다.

## 시작 위치

- [현재 Goal 순서](TOSS_UXUI_PLAN/GOAL-WORK-ORDER.md), [공통 검토](TOSS_UXUI_PLAN/COMMON-REVIEW.md), [다국어 경계](TOSS_UXUI_PLAN/I18N-BOUNDARY.md).
- [기존 코드·G/BP/R 대응](TOSS_UXUI_PLAN/COVERAGE.md), [결정·대기](TOSS_UXUI_PLAN/DECISIONS-AND-BLOCKERS.md), [계획 검토 결과](TOSS_UXUI_PLAN/PLANNING-REVIEW.md).

## 이전 구현·검증 근거

- [Bonsai FE 목 계획](BONSAI_FE_MOCK_PLAN/README.md): G00~G84 구현과 당시 기준 보존.
- [Bonsai 잔여 보완·당시 인계](BONSAI_PARITY/EXECUTION_PLAN.md): B01~B14 판정·웹 검수·제품형 UX 보완. 과거 미착수 문구보다 최신 결과 우선.
- [사용자 흐름](BONSAI_FE_MOCK_PLAN/COMMON/USER-FLOW.md): 방문자·멤버·외부 고객의 진입과 복귀.
- [로그인 전 화면](BONSAI_FE_MOCK_PLAN/COMMON/PUBLIC-WEB.md): 랜딩·제품 소개·가격·템플릿·도움말과 인증 연결.
- [Goal 실행 순서](BONSAI_FE_MOCK_PLAN/COMMON/GOAL-WORK-ORDER.md): 공통·구현·검증 85개와 추가 분석 22개.
- [추가 분석 목록](BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/README.md): 해당 기능 착수 전 확인할 질문과 산출물.
- [기획 검토](BONSAI_FE_MOCK_PLAN/COMMON/PLANNING-REVIEW.md): 실행 가능한 범위와 보류 조건.

## 운영 규칙

1. 사용자 요청 범위와 현재 Git 변경을 먼저 확인한다. 현재 문서 재정비와 이전 구현/커밋 이력을 구분한다. 문서 갱신은 후속 제품 재작업의 실행 승인이 아니다.
2. [현재 UX 기준 026](../AGENT/UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md), [FRONT_AGENT](../AGENT/SOFTWARE_AGENT/FRONT_AGENT/README.md), [ENGINEERING_REVIEW_CHECKLIST](../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md)를 읽는다. 옛 Bonsai 단일 시각 문구와 충돌하면 최신 방향을 우선하며 기술 규칙은 유지한다. Backend 계약은 이번 FE 착수 조건이 아니다.
3. [현재 진행 순서](TOSS_UXUI_PLAN/GOAL-WORK-ORDER.md)에 따라 사용자 요청 범위의 Goal을 실행하고 직접 선행 결과를 확인한다. 기존 G/B/R을 새 미착수 작업으로 바꾸지 않는다.
4. 관찰·문서 근거·목 가정·실제 계정 검증을 구분한다. 정적 화면이나 목 검증만으로 Bonsai 전체 기능·실서버 연동 완료를 선언하지 않는다.
5. 구현 중 새 결정은 해당 AGENT 정본과 TODO 명세에 함께 남긴다. 새 기능은 명세·순서·선행 조건·검증 담당을 배정한다.
6. 실제 API 구현은 계약 확정 후 별도 단계로 진행한다. 현재 계획에서 BE·DB·환경을 변경하거나 기존 테이블을 삭제하지 않는다.
7. 완료는 요구 범위·검증·검토 결과가 기록됐을 때만 표시한다. 개발 완료와 사용자 검수를 구분한다. UWR-001/002 종료·VoiceOver 제외·원본 미수록 정책·G06 Office·별도 확장 대기를 보존한다.

새 계획은 TOSS_UXUI_PLAN 폴더 한 개의 공통 문서와 TG별 문서로 관리한다. 결과는 해당 TG와 계획 검토 문서에 남긴다. 기존 문서·증거를 덮어쓰거나 불필요한 보고서를 추가하지 않고, 별도 제외 경로인 TODO_LOG는 접근하지 않는다. 이전 문서화 이력은 [기존 기록](BONSAI_FE_MOCK_PLAN/COMMON/DOCUMENTATION-WORK-LOG.md)에 보존한다.
