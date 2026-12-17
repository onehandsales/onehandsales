# TODO

갱신 · 2026-12-17 KST · 현재 UX 방향은 **토스 공개 웹의 여백·정렬·정보 위계** · 언어는 **한국어 기본 / 일본어 / 영어**

**현재 시작점은 [서비스 구현 계획](SERVICE_IMPLEMENTATION_PLAN/README.md)이다.** 1단계 요구 125개의 **작성·3차까지의 검토·보완을 마쳤고 현재 FE를 요구 기준으로 채택했다.** [2단계 기능명세](SERVICE_IMPLEMENTATION_PLAN/FUNCTIONAL_SPEC.md)는 **125개 재대조·3차 보완 / 검증 한계 기록**다. [최신 검토 결과](SERVICE_IMPLEMENTATION_PLAN/EXECUTION_PLAN.md#stage2-third-review-20261216)에 개인 비용 연결 차이(Q-018)와 Admin 지연 응답의 소스상 위험(Q-028)을 남겼다. 기존28묶음은 일괄 사용자 결정 대기가 아니다. **[3단계 데이터 관계 초안](SERVICE_IMPLEMENTATION_PLAN/DATA_RELATIONSHIPS.md)은 125개 2차 검토·보완 완료 / 후속 잔여 추적** 상태다. [최신 검토](SERVICE_IMPLEMENTATION_PLAN/EXECUTION_PLAN.md#stage3-second-review-20261217)에서 계약 가이드의 사용자별 범위를 명확히 하고 수정 후 추가 누락·모순 미발견을 기록했다. 앞선 검토 이력과 Q-018/Q-028·테스트 잔여는 유지한다. [작성 결과](SERVICE_IMPLEMENTATION_PLAN/EXECUTION_PLAN.md#stage3-draft-20261216)에 시간 청구의 기존 명세 오류 정정도 기록했다. 현재 [4단계 API 윤곽](SERVICE_IMPLEMENTATION_PLAN/API_OUTLINE.md)은125개 대응/142개후보의 **별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**다. [최신 2차 별도 검토](SERVICE_IMPLEMENTATION_PLAN/EXECUTION_PLAN.md#stage4-second-review-20261217)에 추가4묶음 보완·수정 후 전체 재대조와 미실행을 기록했으며 계약은draft다. [5단계 작업 단위29개](SERVICE_IMPLEMENTATION_PLAN/DETAILED_DESIGN_PLAN.md)를 구분하고 **5-1 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**로 기록했다. 나머지 단위와6단계·실제 구현은 미착수다.

[토스 방향 UX/UI·3개 언어 전환](TOSS_UXUI_PLAN/README.md)의 TG00~TG42 개발 검증·인계를 마쳤고, [사용자 업무 순서1~9의 안내 범위 확인](TOSS_UXUI_PLAN/TG42.md#tg42-nine-result-20261215)을 완료했다. 최근 공개·인증 디자인 변경과5173 반영은 [최신 화면 인계](TOSS_UXUI_PLAN/TG42.md#tg42-sync-5173-20261215)에 기록했다. 인증·업무는 현재 목이며 실제 서비스 연결은 새 계획에서 진행한다. 기존 G/B/TG의 완료·대기 기록을 연결 근거로 사용한다.

## 시작 위치

- [현재 상태·목표](SERVICE_IMPLEMENTATION_PLAN/README.md), [서비스 구현 순서](SERVICE_IMPLEMENTATION_PLAN/EXECUTION_PLAN.md).
- [기존 FE Goal 순서](TOSS_UXUI_PLAN/GOAL-WORK-ORDER.md), [공통 검토](TOSS_UXUI_PLAN/COMMON-REVIEW.md), [다국어 경계](TOSS_UXUI_PLAN/I18N-BOUNDARY.md).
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
2. [현재 UX 기준 026](../AGENT/UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md), [FRONT_AGENT](../AGENT/SOFTWARE_AGENT/FRONT_AGENT/README.md), [ENGINEERING_REVIEW_CHECKLIST](../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md)를 읽는다. 옛 Bonsai 단일 시각 문구와 충돌하면 최신 방향을 우선하며 기술 규칙은 유지한다. 기존 목 FE 구현과 후속 실제 API 계약·연동 단계를 구분한다.
3. [서비스 구현 순서](SERVICE_IMPLEMENTATION_PLAN/EXECUTION_PLAN.md)에 따라 요청 범위의 작업과 직접 선행 결과를 확인한다. FE 디자인 보완은 [기존 TG 순서](TOSS_UXUI_PLAN/GOAL-WORK-ORDER.md)와 해당 결과에 연결한다.
4. 관찰·문서 근거·목 가정·실제 계정 검증을 구분한다. 정적 화면이나 목 검증만으로 Bonsai 전체 기능·실서버 연동 완료를 선언하지 않는다.
5. 구현 중 새 결정은 해당 AGENT 정본과 TODO 명세에 함께 남긴다. 새 기능은 명세·순서·선행 조건·검증 담당을 배정한다.
6. 실제 API 구현은 계약을 구체화한 뒤 서비스 구현 단계에서 진행한다. 기존 BE·DB와 데이터의 재사용·전환 영향을 설계에 포함한다.
7. 완료는 요구 범위·검증·검토 결과가 기록됐을 때만 표시한다. 개발 완료와 사용자 검수를 구분한다. UWR-001/002 종료·VoiceOver 제외·원본 미수록 정책·G06 Office·별도 확장 대기를 보존한다.

후속 서비스 작업은 `SERVICE_IMPLEMENTATION_PLAN`에서 관리하고, 기존 FE 디자인·검수 결과는 해당 TG에 기록한다. 기존 근거와 후속 진행표를 연결하며 별도 제외 경로인 TODO_LOG는 접근하지 않는다. 이전 문서화 이력은 [기존 기록](BONSAI_FE_MOCK_PLAN/COMMON/DOCUMENTATION-WORK-LOG.md)에 보존한다.
