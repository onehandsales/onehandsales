# OneHand CRM 서비스 구현 계획

**[7-B06 별도 검토·보완 완료](EXECUTION_PLAN.md#stage7-b06-review)** · [진행표](COMMON/GOAL-WORK-ORDER.md#batches) · 6/70묶음 최종 완료. [7-B05 별도 검토](EXECUTION_PLAN.md#stage7-b05-review) · [기존 FE 회귀 잔여](EXECUTION_PLAN.md#stage7-b04-regression) · [7-B05 격리 이행 계약 확정](EXECUTION_PLAN.md#stage7-b05-confirmation) · [7-B05 격리 구현 기록](EXECUTION_PLAN.md#stage7-b05-implementation).

**[7-B07 작업공간 접근 · 격리 내부 계약 한정 확정](EXECUTION_PLAN.md#stage7-b07-confirmation)** · [B07-D1 A안 승인](OPEN_QUESTIONS.md#b07-decisions) · [수용 기준 K01~20](COMMON/PLANNING-REVIEW.md#b07-gate) · 7-10·11 미착수.

**[7-B06 격리 계약 최종 확정](EXECUTION_PLAN.md#stage7-b06-confirmation)** · AUTH-08 격리만 confirmed · [B06-D1 승인·D2 미결](OPEN_QUESTIONS.md#b06-decisions) · [A8-U 사용자 검수 6/6 통과](EXECUTION_PLAN.md#stage7-b06-a8-user) · [7단계 공통 필수 대조](COMMON/PLANNING-REVIEW.md#stage7-proof) · [표준 요청문](COMMON/GOAL-WORK-ORDER.md#requests)

> 6단계 5차 당시 기록 · 2026-12-30 KST · **6단계 5차 종합 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 6단계 전체 설계 검토 완료 / 7단계 착수 가능 범위 확정·미착수 / 후속 미결·검증 잔여 유지** · [종합 근거](EXECUTION_PLAN.md#stage6-round5) · [40건 재판정](EXECUTION_PLAN.md#stage6-round5-prior) · [완료와 인계](EXECUTION_PLAN.md#stage6-round5-result) · [7단계 70묶음](COMMON/GOAL-WORK-ORDER.md#batches) · [132개 세부 작업](COMMON/GOAL-WORK-ORDER.md#schedule) · [결정 순서](OPEN_QUESTIONS.md#owner-choices). 요구 125·API 143·16영역·설계 29단위·Q 28개. 요구↔API 338·요구↔단위 282·요구↔미결 604·API↔단위 143쌍. 계약 draft. 실제 착수는 별도 요청이 필요하다.

> 4차 당시 기록 · 2026-12-30 KST · **6단계 4차 전체 업무 연결·보안·동시성·복구·성능·구현 가능성 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [5회 계획](EXECUTION_PLAN.md#stage6-plan) · [발견과 보완](EXECUTION_PLAN.md#stage6-round4) · [29단위](EXECUTION_PLAN.md#stage6-round4-units) · [선행 30건](EXECUTION_PLAN.md#stage6-round4-prior) · [거래와 경합](EXECUTION_PLAN.md#stage6-round4-scenarios) · [비용](EXECUTION_PLAN.md#stage6-round4-cost) · [판정·인계](EXECUTION_PLAN.md#stage6-round4-result). 125개 요구·143개 API·16영역·29단위·28묶음. 요구↔API 338쌍, 요구↔단위 282쌍, 요구↔미결 600쌍, API↔단위 143쌍. 계약 draft. 5차 착수 가능·미착수. 6단계 전체 완료와 구현 승인은 보류.

> 3차 당시 기록 · 2026-12-29 KST · **6단계 3차 기능명세·API·DB·FE 소비 계약 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [5회 계획](EXECUTION_PLAN.md#stage6-plan) · [발견·보완](EXECUTION_PLAN.md#stage6-round3) · [143개 계약](EXECUTION_PLAN.md#stage6-round3-items) · [125개 요구](EXECUTION_PLAN.md#stage6-round3-req) · [검산·인계](EXECUTION_PLAN.md#stage6-round3-result). 16영역·29단위·28묶음. 요구↔API 338쌍, 요구↔단위 282쌍, 요구↔미결 597쌍, API↔단위 143쌍. 계약 draft. 4차 착수 가능·미착수, 구현 승인과 전체 완료 판정은 보류.

> 2차 당시 기록 · 2026-12-29 KST · **6단계 2차 기능명세·데이터 관계·DB 설계 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [5회 계획](EXECUTION_PLAN.md#stage6-plan) · [2차 발견](EXECUTION_PLAN.md#stage6-round2) · [23개 DB 정본](EXECUTION_PLAN.md#stage6-round2-models) · [125개 판정](EXECUTION_PLAN.md#stage6-round2-items) · [검산·인계](EXECUTION_PLAN.md#stage6-round2-result). 요구 125개·API 143개(16영역)·29단위·28묶음. 요구↔API 338쌍, 요구↔단위 282쌍, 요구↔미결 593쌍, API↔단위 143쌍. 계약 draft. 3차 착수 가능·미착수, 구현 승인과 전체 완료 판정은 보류.

1차 당시 · 2026-12-29 KST · **6단계 1차 요구사항·FE·기능명세 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [5회 계획](EXECUTION_PLAN.md#stage6-plan) · [1차 발견](EXECUTION_PLAN.md#stage6-round1) · [125개 판정](EXECUTION_PLAN.md#stage6-round1-items) · [검산·인계](EXECUTION_PLAN.md#stage6-round1-result). 요구 125개·API 143개(16영역)·29단위·28묶음. 요구↔API 338쌍, 요구↔단위 282쌍, 요구↔미결 590쌍, API↔단위 143쌍. 계약 draft. 2차 착수 가능·미착수, 구현 승인과 전체 완료 판정은 보류.

5단계 종료 당시 · 2026-12-29 KST · **5단계 재검토 5차 종합 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 5단계 상세 설계 완료 / 6단계 착수 가능·미착수 / 후속 미결·검증 잔여 유지** · [종합 근거](EXECUTION_PLAN.md#stage5-recheck-5) · [29개 단위](EXECUTION_PLAN.md#stage5-recheck-5-units) · [88건 판정](EXECUTION_PLAN.md#stage5-recheck-5-evidence) · [차단 조건](OPEN_QUESTIONS.md#stage5-recheck-5-open) · [인계](EXECUTION_PLAN.md#stage5-recheck-5-gate). 요구 125개·API 143개(16영역)·29단위·28묶음. 요구↔API 338쌍, 요구↔단위 282쌍, 요구↔미결 589쌍, API↔단위 143쌍. 계약 draft. 6단계는 별도 요청 후 진행하며 구현 승인은 별개다.

4차 당시 기록 · 2026-12-29 KST · **5단계 재검토 4차(5-25~5-29) 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [검토 기록](EXECUTION_PLAN.md#stage5-recheck-4) · [미결](OPEN_QUESTIONS.md#stage5-recheck-4-open) · draft. 요구↔API 338쌍, 요구↔단위 282쌍, 요구↔미결 588쌍. 다음은 별도 요청 시 5차 종합 재검토. 6단계·구현 미착수.

직전 기록 · 2026-12-29 KST · **5-29 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [D15](COMMON/DB-SCHEMA/READ_MODELS.md) · [NAV-02·03](COMMON/API-SPEC/NAV_API.md#nav-common) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-29-write) · [잔여](OPEN_QUESTIONS.md#stage5-29-open) · [검토·보완](EXECUTION_PLAN.md#stage5-29-review) · [5단계 인계](EXECUTION_PLAN.md#stage5-handoff) · draft. 29개 단위 작성·별도 검토 완료, 6단계·구현 미착수.

직전 기록 · 2026-12-28 KST · **5-28 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [제품 구독·구매·해지·의견](DETAILED_DESIGN_PLAN.md#unit-5-28) · [DB](COMMON/DB-SCHEMA/SUBSCRIPTION.md) · [API 01~08](COMMON/API-SPEC/SUBSCRIPTION_API.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-28-write) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-28-review) · [결정·잔여](OPEN_QUESTIONS.md#stage5-28-open) · draft. 5-29·6단계·구현 미착수.

직전 기록 · 2026-12-28 KST · **5-27 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · 비용 CSV 내보내기·반입 · [DB](COMMON/DB-SCHEMA/EXPENSE_IMPORT_EXPORT.md) · [API 09~12](COMMON/API-SPEC/LEDGER_API.md#csv-contract) · [01 결과](COMMON/API-SPEC/LEDGER_API.md#csv-result) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-27-write) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-27-review) · [결정·잔여](OPEN_QUESTIONS.md#stage5-27-open) · draft. 5-28 이후·6단계·구현 미착수.

직전 기록 · 2026-12-28 KST · **5-26 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · 비용·분류·일괄 변경 · [DB](COMMON/DB-SCHEMA/EXPENSE.md) · [API 05~08](COMMON/API-SPEC/LEDGER_API.md#expense-write) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-26-write) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-26-review) · [결정·잔여](OPEN_QUESTIONS.md#stage5-26-open) · draft. 5-27 이후·6단계·구현 미착수.

직전 기록 · 2026-12-28 KST · **5-25 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · 장부 조회·수동 수입·입금 투영 · [DB](COMMON/DB-SCHEMA/LEDGER.md) · [API 01~04](COMMON/API-SPEC/LEDGER_API.md#api-ledger-01) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-25-write) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-25-review) · [결정·잔여](OPEN_QUESTIONS.md#stage5-25-open) · draft. 5-26 이후·6단계·구현 미착수.

직전 기록 · 2026-12-28 KST · **5-24 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · 예약 유형·가용 시간·공개 슬롯 · [DB](COMMON/DB-SCHEMA/SCHEDULING.md#event-source) · [API 04~07](COMMON/API-SPEC/SCHEDULING_API.md#event-wire) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-24-write) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-24-review) · [결정·잔여](OPEN_QUESTIONS.md#q524-review) · draft. 5-25 이후 상세 설계·6단계·구현 미착수.

직전 기록 · 2026-12-28 KST · **5-23 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · 캘린더 연결·선택 · [DB](COMMON/DB-SCHEMA/SCHEDULING.md#calendar-source) · [API 01~03·08](COMMON/API-SPEC/SCHEDULING_API.md#calendar-wire) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-23-draft-20261228) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-23-review-20261228) · [결정·잔여](OPEN_QUESTIONS.md#calendar-open) · draft. 5-24 이후 상세 설계·6단계 전체 검토·구현 미착수.

직전 기록 · 2026-12-27 KST · **[5-22 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-22-review-20261227)** · 공개 폼 제출·접수 복구·응답 · [DB](COMMON/DB-SCHEMA/FORM.md#public-data) · [API 07~12](COMMON/API-SPEC/FORM_API.md#public-outline) · [결정·잔여](OPEN_QUESTIONS.md#submission-open) · draft. 5-23 이후 상세 설계·6단계 전체 검토·구현 미착수.

직전 기록 · **[5-21 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-21-review-20261227)** · 내부 폼 작성·게시·공유 · [DB](COMMON/DB-SCHEMA/FORM.md) · [API 01~06](COMMON/API-SPEC/FORM_API.md#internal) · [결정·잔여](OPEN_QUESTIONS.md#form-open) · [작성 이력](EXECUTION_PLAN.md#stage5-21-draft-20261227) · draft.

직전 이력 · 2026-12-27 KST · **[5-20 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-20-review-20261227)** · [5-20 작성·자체 점검](EXECUTION_PLAN.md#stage5-20-draft-20261227) · 온라인 수납 연결·카드 설정 · [DB](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md) · [API 13~16](COMMON/API-SPEC/INVOICE_API.md#payment-wire) · [결정·잔여](OPEN_QUESTIONS.md#payment-open) · draft.

직전 이력 · 2026-12-27 KST · **[5-19 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-19-review-20261227)** · [5-19 작성·자체 점검](EXECUTION_PLAN.md#stage5-19-draft-20261227) · 청구 전달·예약 취소·입금 · [DB](COMMON/DB-SCHEMA/INVOICE.md#invoice-fulfilment) · [INVOICE 10~12·02 결과](COMMON/API-SPEC/INVOICE_API.md#invoice-actions) · [결정·잔여](OPEN_QUESTIONS.md#stage5-19-open) · draft. 5-20 이후 상세 설계·6단계 전체 검토·실제 구현 미착수.

직전 이력 · 2026-12-27 KST · **[5-18 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-18-review-20261227)** · [작성·자체 점검](EXECUTION_PLAN.md#stage5-18-draft-20261227) · 청구 기본값·공간 표시 설정 · [DB](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md) · [INVOICE 07~09](COMMON/API-SPEC/INVOICE_API.md#invoice-settings-wire) · [결정·잔여](OPEN_QUESTIONS.md#stage5-18-open) · draft. 5-19 이후 상세 설계·6단계 전체 검토·실제 구현 미착수.

직전 이력 · 2026-12-27 KST · **[5-17 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-17-review-20261227)** · [작성·자체 점검](EXECUTION_PLAN.md#stage5-17-draft-20261227) · 청구 편집·서비스·시간 snapshot · [DB](COMMON/DB-SCHEMA/INVOICE.md) · [INVOICE 01~06](COMMON/API-SPEC/INVOICE_API.md#invoice-wire) · [결정·잔여](OPEN_QUESTIONS.md#stage5-17-open) · draft. 5-18 이후 상세 설계·6단계 전체 검토·실제 구현 미착수.

직전 이력 · 2026-12-27 KST · **[5-16 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-16-review-20261227)** · [작성·자체 점검](EXECUTION_PLAN.md#stage5-16-draft-20261227) · 계약 작성·전환·작성자 서명 · [DB](COMMON/DB-SCHEMA/CONTRACT.md) · [DOCUMENT 10~13](COMMON/API-SPEC/DOCUMENT_API.md#contract-transport) · [결정·잔여](OPEN_QUESTIONS.md#contract-5-16) · draft.

2026-12-27 KST · **[5-15 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-15-review-20261227)** · 제안 리마인더·후속 규칙 · [DB](COMMON/DB-SCHEMA/PROPOSAL.md#proposal-automation) · [DOCUMENT 07~09](COMMON/API-SPEC/DOCUMENT_API.md#automation-wire) · [잔여](OPEN_QUESTIONS.md#proposal-5-15) · draft.

2026-12-27 KST · **[5-14 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-14-review-20261227)** · [작성·자체 점검](EXECUTION_PLAN.md#stage5-14-draft-20261226) · 제안서 작성·표현·전달·상태 · [DB](COMMON/DB-SCHEMA/PROPOSAL.md#proposal-source) · [DOCUMENT 01~06](COMMON/API-SPEC/DOCUMENT_API.md#proposal-wire) · [잔여](OPEN_QUESTIONS.md#proposal-5-14) · draft.

2026-12-26 KST · **[5-13 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-13-review-20261226)** · 서비스·분류·카탈로그 복사 · [DB](COMMON/DB-SCHEMA/SERVICE.md#service-ownership) · [SERVICE 01~06](COMMON/API-SPEC/SERVICE_API.md#service-common) · [잔여](OPEN_QUESTIONS.md#service-5-13) · draft.

2026-12-26 KST · **[5-12 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-12-review-20261226)** · 시간 기록·타이머 저장·보고 · [DB](COMMON/DB-SCHEMA/TIME.md#time-ownership) · [TIME 01·02](COMMON/API-SPEC/TIME_API.md#time-wire) · [잔여](OPEN_QUESTIONS.md#time-5-12) · draft.

2026-12-26 KST · **[5-11 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-11-review-20261226)** · 할 일 상태·정리·템플릿 복사 · [DB 6~9절](COMMON/DB-SCHEMA/TASK.md#db-5-11) · [TASK 09~16](COMMON/API-SPEC/TASK_API.md#task-5-11) · [잔여](OPEN_QUESTIONS.md#tasks-5-11) · draft.

2026-12-24 KST · **[5-10 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-10-review-20261224)** · [작성·자체 점검](EXECUTION_PLAN.md#stage5-10-draft-20261224) · 할 일·하위 작업·댓글 · [DB](COMMON/DB-SCHEMA/TASK.md) · [TASK 01~08](COMMON/API-SPEC/TASK_API.md#task-http) · [잔여](OPEN_QUESTIONS.md#tasks-5-10) · draft. 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지.

2026-12-24 KST · **[5-9 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-9-review-20261224)** · 프로젝트·태그·업무 조건 · [DB](COMMON/DB-SCHEMA/PROJECT.md) · [PROJECT 01~07](COMMON/API-SPEC/PROJECT_API.md) · [잔여](OPEN_QUESTIONS.md#projects-5-9) · draft · [작성 당시 기록](EXECUTION_PLAN.md#stage5-9-draft-20261224)

갱신 · 2026-12-24 KST

**5-8 별도 검토·보완 완료** · [고객·담당자·사용자 필드](DETAILED_DESIGN_PLAN.md#unit-5-8) · [DB](COMMON/DB-SCHEMA/CLIENT.md) · [CLIENT 01~08](COMMON/API-SPEC/CLIENT_API.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-8-draft-20261224) · [미결](OPEN_QUESTIONS.md#clients-5-8). 계약은 draft다. [별도 검토·보완](EXECUTION_PLAN.md#stage5-8-review-20261224)에서 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지로 판정했다. 5-9 별도 검토·보완 완료. 5-10 별도 검토·보완 완료. 5-11 별도 검토·보완 완료. 5-12 별도 검토·보완 완료, 5-13 별도 검토·보완 완료, 5-14 별도 검토·보완 완료, 5-15 별도 검토·보완 완료, 5-16 별도 검토·보완 완료, 5-17 별도 검토·보완 완료, 5-18 별도 검토·보완 완료, 5-19 별도 검토·보완 완료, 5-20 별도 검토·보완 완료, 5-21 별도 검토·보완 완료, 5-22 별도 검토·보완 완료, 5-23 별도 검토·보완 완료, 5-24 별도 검토·보완 완료, 5-25 별도 검토·보완 완료, 5-26 별도 검토·보완 완료, 5-27 별도 검토·보완 완료, 5-28 별도 검토·보완 완료, 5-29 별도 검토·보완 완료, 6단계·구현은 미착수다.

**5-7 별도 검토·보완 완료** · [개인 표시 프로필·알림 선호](DETAILED_DESIGN_PLAN.md#unit-5-7) · [DB](COMMON/DB-SCHEMA/USER_SETTINGS.md) · [SETTINGS 08~11](COMMON/API-SPEC/SETTINGS_API.md#personal-contract) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-7-draft-20261224) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-7-review-20261224) · [미결](OPEN_QUESTIONS.md#personal-5-7). 계약은 draft다.

**5-6 별도 검토·보완 완료** · [회사·브랜드·포털·공개 프로필](DETAILED_DESIGN_PLAN.md#unit-5-6) · [DB](COMMON/DB-SCHEMA/COMPANY.md) · [SETTINGS 01~07](COMMON/API-SPEC/SETTINGS_API.md#company-contract) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-6-draft-20261223) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-6-review-20261224) · [미결](OPEN_QUESTIONS.md#company-5-6).

**5-5 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [파일 수명·인가된 바이트 접근](DETAILED_DESIGN_PLAN.md#unit-5-5) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-5-draft-20261223) · [별도 검토](EXECUTION_PLAN.md#stage5-5-review-20261223) · [확정 전 확인](OPEN_QUESTIONS.md#assets-5-5).

**공통 작성·검토 규칙 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [공통 규칙 별도 검토](EXECUTION_PLAN.md#design-rules-review-20261223) · [작성·자체 점검](EXECUTION_PLAN.md#design-rules-draft-20261223).

**5-4 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [검토 기록](EXECUTION_PLAN.md#stage5-4-review-20261218) · [DB 정본](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md) · [팀 01~05](COMMON/API-SPEC/TEAM_API.md) · [접근 문맥 01](COMMON/API-SPEC/NAV_API.md#api-nav-01) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-4-draft-20261218) · [미결](OPEN_QUESTIONS.md#workspace-5-4). 5-9 별도 검토·보완 완료. 5-10 별도 검토·보완 완료. 5-11 별도 검토·보완 완료. 5-12 별도 검토·보완 완료, 5-13 별도 검토·보완 완료, 5-14 별도 검토·보완 완료, 5-15 별도 검토·보완 완료, 5-16 별도 검토·보완 완료, 5-17 별도 검토·보완 완료, 5-18 별도 검토·보완 완료, 5-19 별도 검토·보완 완료, 5-20 별도 검토·보완 완료, 5-21 별도 검토·보완 완료, 5-22 별도 검토·보완 완료, 5-23 별도 검토·보완 완료, 5-24 별도 검토·보완 완료, 5-25 별도 검토·보완 완료, 5-26 별도 검토·보완 완료, 5-27 별도 검토·보완 완료, 5-28 별도 검토·보완 완료, 5-29 별도 검토·보완 완료, 6단계·제품 구현은 미착수이며 계약은 draft다.

**5-3 별도 검토·보완 완료** · [5-3 별도 검토·보완](EXECUTION_PLAN.md#stage5-3-review-20261218) · [인증 09~13](COMMON/API-SPEC/AUTH_API.md#challenge-wire) · [설정 12](COMMON/API-SPEC/SETTINGS_API.md#api-settings-12) · [인증 DB 5~6절](COMMON/DB-SCHEMA/AUTH.md#challenge-storage) · [확정 조건](OPEN_QUESTIONS.md#auth-5-3). 세부 계약은 draft다.

**5-2 별도 검토·보완 완료** · [검토 결과](EXECUTION_PLAN.md#stage5-2-review-20261218) · 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지. [계정·세션·Admin API 8개](COMMON/API-SPEC/AUTH_API.md)와 [인증 DB](COMMON/DB-SCHEMA/AUTH.md)는 draft다. [자체 점검](EXECUTION_PLAN.md#stage5-2-draft-20261218)과 [후속 미결](OPEN_QUESTIONS.md#auth-5-2)을 함께 확인한다.

5-1은 별도 검토·보완을 마쳤고 후속 미결·검증 잔여를 유지한다. [5단계 작업 단위29개와 대응표](DETAILED_DESIGN_PLAN.md), [공통 DB 기준](COMMON/DB-SCHEMA/COMMON.md), [공통 API 기준](COMMON/API-SPEC/COMMON.md)을 작성했다. 아래4단계 완료·검토 기록은 유지한다. [API 윤곽과125개 대응](API_OUTLINE.md), [공통 계약](COMMON/API-SPEC/COMMON.md)과16개 영역의142개 후보를 별도 전수 검토하고 보완·재검토했으며 모두draft다. [2차 별도 검토](EXECUTION_PLAN.md#stage4-second-review-20261217)에서 추가4묶음을 보완하고 수정 영향·전체 재대조 후 추가 발견 없음과 후속 미결을 구분했다. [1차 검토 이력](EXECUTION_PLAN.md#stage4-review-20261217)은 보존했다. 1~3단계 기록은 유지한다. [2차 검토](EXECUTION_PLAN.md#stage3-second-review-20261217)에서 계약 가이드의 사용자별 범위를 명확히 하고, 수정본 재대조에서 추가 누락·모순을 발견하지 않았다. [1차 검토](EXECUTION_PLAN.md#stage3-review-20261217)의 관계14개·기능명세7개 보완 이력도 유지한다. 1단계 요구 검토와 2단계 기능명세 3차 보완 이력을 유지한다. [FE 기준 결정](REQUIREMENTS.md#fe-baseline-20261216)에 따라 현재 FE의 기능·규칙을 다시 승인받지 않는다. 요구 125개와 참조/후속 확인 28묶음을 유지하며 일괄 정책 결정 대기는 해제했다. 개인 비용 전환의 동작 차이(Q-018), Admin 지연 응답의 소스상 위험(Q-028), 실제 외부 처리 조건은 해당 범위에서 추적한다. **5-17 별도 검토·보완 완료, 5-18 별도 검토·보완 완료, 5-19 별도 검토·보완 완료, 5-20 별도 검토·보완 완료, 5-21 별도 검토·보완 완료, 5-22 별도 검토·보완 완료, 5-23 별도 검토·보완 완료, 5-24 별도 검토·보완 완료, 5-25 별도 검토·보완 완료, 5-26 별도 검토·보완 완료, 5-27 별도 검토·보완 완료, 5-28 별도 검토·보완 완료, 5-29 별도 검토·보완 완료, 6단계 이후는 미착수**다. 작성 당시 자체 점검과 [5-1 별도 검토](EXECUTION_PLAN.md#stage5-1-review-20261217)를 구분한다. 시간 청구의 기존 명세 단정은 [3단계 작성 중 정정](EXECUTION_PLAN.md#stage3-draft-20261216)을 적용한다.

## 1단계 산출물

- [요구사항 정의서](REQUIREMENTS.md): 기능 요구 113개·공통 품질 12개. 요구 ID·사용자·목적·정책/목 경계·수용 기준·미결 질문.
- [FE 대응표](FE_COVERAGE.md): User Web feature 35개·페이지 단위 43개, 경로 패턴 664개, query/창 기반 주요 진입 16묶음, 원본 flow 134개와 개별 요구 연결. 요구 125개 역색인·Admin 앱·공통 기반·빈 폴더도 구분.
- [FE 기준·후속 확인](OPEN_QUESTIONS.md): 기존 28묶음을 FE 기준 채택·코드 차이·후속 연결·별도 확장으로 정리. 사용자가 지금 답할 질문 28개가 아니다.
- [기존 BE 대응](EXISTING_BACKEND.md): Auth/Workspace/범용 CRM 등 재사용 후보와 현재 FE 의미의 차이. 신규 DB/API 설계는 아님.

## 2단계 산출물

- [기능명세서](FUNCTIONAL_SPEC.md): 기존 요구 125개에 1:1 대응. 진입·접근, 입력 검증, 상태·저장·업무 연결, 취소·복귀, 오류·재시도, 확인 기준과 근거를 작성했다.
- [초안 작성](EXECUTION_PLAN.md#stage2-draft-20261216) → [1차 검토](EXECUTION_PLAN.md#stage2-review-20261216) → [2차 검토](EXECUTION_PLAN.md#stage2-second-review-20261216): 두 차례 모두20영역·125개를 검토했다. 1차11묶음에 이어 2차8묶음/13개 명세를 보완했다. 이는 앞선 두 회차의 기록이며 최신 상태는 [3차 검토](EXECUTION_PLAN.md#stage2-third-review-20261216)를 따른다. 문서 보완과 실제 검증 범위를 구분한다.

FE·기존 결정에 답이 있는 항목은 직접 반영하고, 동작 충돌이나 FE 밖의 실제 연결 조건만 필요한 시점에 확인한다. 3단계는 초안 작성 후 사용자 요청에 따라 2차 검토·보완을 마쳤다. 관계 초안의 검토 결과를 바탕으로 4단계 API 윤곽을 작성했으며, 5단계의 작업 단위 구분과 5-1 작성 뒤 해당 단위의 별도 검토·보완을 마쳤다. 5-2도 사용자 요청에 따른 별도 검토·보완과 수정 영향 및 단위 전체 재대조를 마쳤다. 데이터 관계 작성과 DB/API 상세 설계·실제 구현 완료를 구분한다. 5-3은 별도 검토 후 수정 영향과 단위 전체를 다시 대조했다. 공급자·정책 결정과 실제 실행 검증은 남아 있다.

## 3단계 산출물

- [데이터 관계 초안](DATA_RELATIONSHIPS.md): 125개 요구별 객체·관계/수량·소유권·저장/보존·복사/시점값·확정 단위·금액/시간·기존 모델 후보. 독립 객체가 필요 없는 조회/안내/품질 요구도 이유와 원본을 연결했다.
- [작성·자체 점검](EXECUTION_PLAN.md#stage3-draft-20261216): 기존32모델/75개 SQL 목록과 관련 제약, FE 저장 흐름을 대조. 이후 [1차 검토](EXECUTION_PLAN.md#stage3-review-20261217)와 [2차 검토](EXECUTION_PLAN.md#stage3-second-review-20261217)를 마쳤으며 Q-018/Q-028·실행 검증 잔여를 유지한다.

## 4단계 산출물

- [API 윤곽](API_OUTLINE.md): 요구125개 처리 경계/역색인, 기존 BE 재사용·변경·신규 후보, 규칙 적용·미결 영향·자체 점검.
- [공통 계약](COMMON/API-SPEC/COMMON.md) 및16개 영역 파일: 143개API후보의 책임·주요DTO·권한·오류·데이터/transaction·중복/외부 경계. 4단계 당시에는 모두 draft였다. 현재 [7-B04 공통부](COMMON/API-SPEC/COMMON.md#b04)와 [AUTH-08 격리 계약](COMMON/API-SPEC/AUTH_API.md#api-auth-08)을 각각 한정 확정했다. 나머지 142개 및 08의 실전환은 draft다.
- [작성·자체 점검 기록](EXECUTION_PLAN.md#stage4-draft-20261217): 의미 보완과 정적 검사, 실행/미실행 구분. 별도 검토와 반복 보완은 아래 최신 기록을 따른다.

## 목표와 기준

- 사용자 목표는 2027년 1월 9일 청소 사업 사용자에게 서비스를 제공하는 것이다. 현재 FE 전체 기능을 대상으로 작업량과 의존성을 정리하며 제공 가능 범위는 실제 구현·검증 결과로 확인한다.
- 한국어 기본, 일본어·영어를 지원한다. OneHand 브랜드와 기존에 검수한 업무 흐름을 기준으로 삼는다.
- 색상·여백·서체 등의 미세 디자인 조정은 병행한다. 입력·권한·저장·업무 흐름을 바꾸는 UX 결정은 요구사항과 기능명세에 반영한다.
- Kostolany의 요구사항 → 기능명세 → 데이터 관계 → API 윤곽 → 상세 설계·검토 → 구현·연결 순서를 참고했다. OneHand의 기존 FE·BE·Prisma 구조를 대조해 실제 설계를 정한다.

## 5단계 산출물

- 필수 선행 정본은 [TODO 기술 작성 기준](../../AGENT/PM_AGENT/CONVENTION/TODO_SOFTWARE_AGENT_REFERENCE.md)이다. [현행 규칙 적용표](DESIGN_WORK_RULES.md#sources)에서 산출물별 확인 위치를 찾는다.
- 5-5~5-29는 해당 단위의 번호·이름과 집중 항목을 바꿔 요청한다. [공통 작업 규칙](DESIGN_WORK_RULES.md)과 [작성 요청 예시](DESIGN_WORK_RULES.md#work-request)를 먼저 사용하고, 작성 완료 보고를 받은 뒤 [공통 검토 규칙](DESIGN_REVIEW_RULES.md)과 [별도 검토 요청 예시](DESIGN_REVIEW_RULES.md#review-request)를 사용한다.

- [상세 설계 작업 단위](DETAILED_DESIGN_PLAN.md): 요구125개/API143개를29개 단위에 연결. API별 단일 설계 소유자·의존성과 단위별 작성/별도 검토 기준.
- [API 공통 기준](COMMON/API-SPEC/COMMON.md): 기존 정본에서5-1 상세 보완. 5-2 인증 01~08은 당시 별도 검토·보완을 마친 draft였다. 09~13과 설정 12는 5-3에 해당한다.
- [DB 공통 기준](COMMON/DB-SCHEMA/COMMON.md): 식별자·값/타입·제약·보존·전환·한글 설명 기준. 실제 schema/SQL 변경 없음.
- [5-1 작성·자체 점검 기록](EXECUTION_PLAN.md#stage5-1-draft-20261217)과 [별도 검토·보완 기록](EXECUTION_PLAN.md#stage5-1-review-20261217).
- [5-2 작성·자체 점검 기록](EXECUTION_PLAN.md#stage5-2-draft-20261218)과 [별도 검토·보완 기록](EXECUTION_PLAN.md#stage5-2-review-20261218).
- [5-3 작성·자체 점검](EXECUTION_PLAN.md#stage5-3-draft-20261218)과 [별도 검토·보완](EXECUTION_PLAN.md#stage5-3-review-20261218)을 구분한다. 6개 신규 계약과 3개 신규 모델 후보는 draft다. [미결과 검증 조건](OPEN_QUESTIONS.md#auth-5-3)은 유지한다.
- [5-4 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-4-review-20261218). 6개 신규 HTTP 후보의 상세와 D02의 기존 기반·신규 4개 모델 후보를 작성했다. 업무 요구 12개와 공통 품질 12개를 대조했다. 후속 미결과 실행 검증은 남겨 두었다.
- 5-5 [수신·바이트 API 2개](COMMON/API-SPEC/ASSET_API.md)와 [파일 원본·업무 참조 모델 2개](COMMON/DB-SCHEMA/ASSET.md)는 draft다. 16개 용도와 공개·비공개 구분, 권한 회수·보존·외부 결과 확인을 설계했다. 저장소 선택·실제 연동·실행 검증은 남아 있다.

## 7단계는 어떻게 요청하나요?

[7-B01부터 7-B70까지](COMMON/GOAL-WORK-ORDER.md#batches) 한 번에 한 묶음씩 진행한다. 먼저 **구현과 자체 시험**, 다음 요청에서 **별도 검토·보완과 조건부 커밋**을 진행한다. [요청문](COMMON/GOAL-WORK-ORDER.md#requests)에서 묶음 번호만 바꾸면 된다. 초안인 API 계약은 구현에 앞서 별도로 확정한다. 모든 요청에서 [현행 규칙과 요구별 증거](COMMON/PLANNING-REVIEW.md#stage7-proof)를 기록한다. 필수 위반·미충족·미확인은 완료와 커밋을 차단한다.

첫 묶음은 [기존 트랜잭션 시험과 보호 문맥](COMMON/GOAL-WORK-ORDER.md#first)이다. 기존 132개 작업과 시험 기준은 유지한다. [변경 근거와 인계 방식](EXECUTION_PLAN.md#stage7-batches)을 확인한다.

## 현재까지의 진행

| 구간 | 확인한 상태 | 근거 |
| --- | --- | --- |
| Bonsai FE 목 구현 G00~G84 | 승인 범위 구현 완료, 당시 잔여 기록 보존 | [기존 계획](../BONSAI_FE_MOCK_PLAN/README.md) |
| 잔여 보완 B01~B14 | 승인 범위 보완·검증·잔여 판정 및 인계 완료 | [실행 기록](../BONSAI_PARITY/EXECUTION_PLAN.md#product-ux-review-20261210) |
| 토스 방향 TG00~TG42 | 6단계·43개 Goal 개발 검증·인계 완료 | [진행표](../TOSS_UXUI_PLAN/README.md#6단계43개-goal) |
| 사용자 직접 검수 | 안내한 업무 순서 1~9 확인 완료 | [사용자 결과](../TOSS_UXUI_PLAN/TG42.md#tg42-nine-result-20261215) |
| 최근 디자인 조정 | 홈·로그인/가입·공식 소셜 로고·언어 메뉴·옅은 스크롤바 반영, 시각 재확인 대기 | [최신 화면 인계](../TOSS_UXUI_PLAN/TG42.md#tg42-sync-5173-20261215) |
| 서비스 구현 계획 | 이 폴더의 현재 상태·단계·완료 기준 작성 | [실행 계획](EXECUTION_PLAN.md) |
| 현재 FE 전체의 실연동을 위한 요구사항 정의 | 작성·3차까지의 검토·보완 완료 · FE 기준 채택 | [요구사항](REQUIREMENTS.md), [3차 검토 결과](EXECUTION_PLAN.md#stage1-third-review-20261216) |
| 기능명세 | 3차 소스 대조·보완 / 실행 검증 한계 기록 | [기능명세](FUNCTIONAL_SPEC.md), [3차 검토 결과](EXECUTION_PLAN.md#stage2-third-review-20261216) |
| 데이터 관계 초안 | 125개 2차 검토·보완 완료 / 후속 잔여 추적 | [데이터 관계](DATA_RELATIONSHIPS.md), [작성 기록](EXECUTION_PLAN.md#stage3-draft-20261216) |
| API 윤곽 | 4단계 별도 검토·보완 완료 / 후속 잔여 유지 · AUTH-08 격리만 confirmed | [125개 대응·143개 후보](API_OUTLINE.md) |
| DB/API 상세 설계 | 29개 작업 단위 유지, 5-1 별도 검토·보완 완료, 5-2 별도 검토·보완 완료, 5-3 별도 검토·보완 완료, 5-4 별도 검토·보완 완료, 5-5 별도 검토·보완 완료, 5-6 별도 검토·보완 완료, 5-7 별도 검토·보완 완료, 5-8 별도 검토·보완 완료, 5-9 별도 검토·보완 완료, 5-10 별도 검토·보완 완료, 5-11 별도 검토·보완 완료, 5-12 별도 검토·보완 완료, 5-13 별도 검토·보완 완료, 5-14 별도 검토·보완 완료, 5-15 별도 검토·보완 완료, 5-16 별도 검토·보완 완료, 5-17 별도 검토·보완 완료, 5-18 별도 검토·보완 완료, 5-19 별도 검토·보완 완료, 5-20 별도 검토·보완 완료, 5-21 별도 검토·보완 완료, 5-22 별도 검토·보완 완료, 5-23 별도 검토·보완 완료, 5-24 별도 검토·보완 완료, 5-25 별도 검토·보완 완료, 5-26 별도 검토·보완 완료, 5-27 별도 검토·보완 완료, 5-28 별도 검토·보완 완료, 5-29 별도 검토·보완 완료, [5차 종합과 5단계 완료](EXECUTION_PLAN.md#stage5-recheck-5-gate) | [작업 단위](DETAILED_DESIGN_PLAN.md) |
| 5단계 공통 작업 방식 | 작성·자체 점검 및 별도 검토·보완 완료, 후속 미결·검증 잔여 유지 | [공통 규칙 별도 검토](EXECUTION_PLAN.md#design-rules-review-20261223) · [작성·자체 점검](EXECUTION_PLAN.md#design-rules-draft-20261223) |
| 전체 설계 검토 | [6단계 1~5차 완료](EXECUTION_PLAN.md#stage6-round5-result) · draft | [5회 계획과 인계](EXECUTION_PLAN.md#stage6-plan) |
| 현재 FE의 실제 인증·업무 저장 연결 | User의 목 업무와 Admin의 기존 인증 경로 유지. FE 연결 미착수 | [첫 묶음 7-B01](COMMON/GOAL-WORK-ORDER.md#first) · [요청문](COMMON/GOAL-WORK-ORDER.md#requests) · [기획 판정](COMMON/PLANNING-REVIEW.md#batch-review) · [세부 작업별 묶음](COMMON/GOAL-SPECS/STAGE7.md#batches-by-job) |

계획 최초 작성의 기준 코드 커밋은 `da66401bbb55bce81a1c3769a0516cfdcc8b8cd4`이며 당시 `main`의 작업 트리는 깨끗했다. 2단계 검토와 당시 3단계 별도 검토의 HEAD는 아래 문서 관리 기록의 `531bc1c4`다. 4단계 착수와 5-1의 HEAD는 `650ec7c65dec5fcf04ba10e7d42488a432216a10`이다. 4단계 착수 때는 이전 검토 문서가 커밋된 상태였고, 5-1에서는 4단계 문서 변경 27개를 보존하며 진행했다. 기존 BE와 DB 설계 자료의 재사용·보완 후보를 API 윤곽에 연결했다. 5-2 작성 시작 시점은 `main`의 `f09acf40486862151e456d904f46cdd20f615c74`이며 staged·unstaged·미추적 변경은 없었다. 별도 검토 시작 시에는 같은 HEAD에 계획 문서 수정 13개와 미추적 AUTH.md 1개가 있었다. 5-3 작성은 `main`의 `6d53ed6bc490cac06487176c3831c446d7e3b118`에서 기존 변경 없이 시작했다. 별도 검토 시작 시 같은 HEAD에서 작성분 Markdown 15개가 미커밋 상태였다. 5-4 작성은 `main`의 `382cbcb556d4fb1f4148758656bca29b890d24c7`에서 staged·미추적 포함 기존 변경 없이 시작했다. 5-4 별도 검토 시작 때는 같은 HEAD에 수정 문서 18개와 미추적 WORKSPACE_TEAM.md가 있었고 staged는 없었다. 5-5는 [시작 상태와 기존 공통 규칙 변경](EXECUTION_PLAN.md#stage5-5-draft-20261223)을 구분했다. 5-6은 [기존 계획 변경과 이번 작성분](EXECUTION_PLAN.md#stage5-6-draft-20261223)을 구분했다. 5-7은 [작성 시점](EXECUTION_PLAN.md#stage5-7-draft-20261224)과 [기존 작성분을 보존한 별도 검토](EXECUTION_PLAN.md#stage5-7-review-20261224)를 구분했다. 5-29는 [별도 검토·보완과 인계 판정](EXECUTION_PLAN.md#stage5-handoff)을 마쳤다. 그때까지 6단계는 미착수였다. 이번 1차는 `6a5f349f`에서 시작했다.

마지막 확인된 검수 주소는 `http://127.0.0.1:5173/`이다. 2026-12-15에5249의 최신 빌드를 반영한 기록이며 실행 시점의 서버·제공 파일을 다시 확인한다. 새 문서에서 목 계정·업무가 초기화될 수 있으므로 기존 검수 탭과 데이터를 보존한다.

## FE 기준과 후속 확인

- 청소 전용 추가 작업 승인 절차는 이번에 신설하지 않는다. [BP-052](../BONSAI_PARITY/BACKLOG.md#BP-052)의 기존 질문은 별도 확장 이력으로 보존하며 1단계 필수 결정으로 요구하지 않는다.
- FE의 입력·역할·저장/취소·금액 계산은 그대로 기준으로 삼는다. 실제 공급자·보존 기간·운영 환경처럼 FE로 알 수 없는 조건만 후속 설계/연결 때 확인한다.
- 고객 수락/서명·포털, 예약 확정/변경/취소 등 현재 없는 흐름은 추가하지 않는다. 자동화·반복 설정과 실제 실행도 구분하며 [결정·대기 목록](../TOSS_UXUI_PLAN/DECISIONS-AND-BLOCKERS.md)의 잔여를 완료로 바꾸지 않는다.
- G06 파일 수신/Office·원본 자료 대기를 추적하고 UWR-001/002 종료·VoiceOver 음성 검증 제외를 유지한다.

## 문서 관리

이 폴더는 후속 서비스 구현의 현재 위치와 작업 순서를 관리한다. 기존 G/B/TG 문서는 이전 구현·검수 근거로 연결한다. `TODO/README.md`는 이 폴더로 안내한다.

1단계 최초 작성 기준 HEAD는 `49bccee12d332114aa42bd322d86859e2a631d8f`이며 당시 착수 시 작업 트리는 깨끗했다. 당시에는 요구사항 초안과 대응·질문만 작성했다. 날짜가 오래된 문서의 사용자 검수 대기 표현은 2026-12-15 TG42 결과와 함께 읽는다.

별도 검토도 같은 HEAD에서 수행했다. 검토 착수 시 기존 1단계 문서 변경 7개(추적 파일 수정 3개·새 문서 4개)가 있었으며 그 초안을 보완했다. 기존 변경을 복원·삭제하거나 커밋하지 않았다.

2차 검토도 같은 HEAD/문서 범위에서 실제 조작·저장 제한을 다시 대조했다. 보완한 현재 동작과 미결 정책을 구분하며, 개인 비용 연결의 경로별 차이를 해결 완료로 표시하지 않았다.

이후 사용자가 현재 FE 그대로 요구사항을 정의하라고 기준을 재확인했다. 기존 동작의 일괄 재승인과 청소 전용 정책의 선행 결정을 요구하던 안내를 정정했다. 이 기준 정리 시점에는 제품 코드·기능 범위·후속 단계를 변경하지 않았다.

직전 작성 요청에서는 `49bccee` 기준 기존 문서 변경 7개를 보존한 채 요구를 추가 검토하고 기능명세 초안을 더했다. 그 후 사용자 요청으로 커밋된 문서가 이번 검토의 기준이다.

1차 별도 검토는 `main`, HEAD `531bc1c4f2e14b6834f4fc7d3ac7e69accb55158`, 깨끗한 작업 트리에서 시작했다. 기존 문서 8개만 보완했고 상세 결과는 [2단계 검토 결과](EXECUTION_PLAN.md#stage2-review-20261216)에 남겼다. 현재 제품 코드·서버·캐시·목 데이터 변경, 3단계 설계, 커밋·push는 수행하지 않았다.

이번 2차 검토는 같은 HEAD/main의 기존 미커밋 Markdown 8개를 보존해 시작했다. 추가8묶음의 누락/일반화를 보완했고 [2차 기록](EXECUTION_PLAN.md#stage2-second-review-20261216)에 검증/미실행을 분리했다. 기존 Q-018/Q-028 및 외부 조건 대기를 유지하며 3단계는 시작하지 않았다.

3차 재검토에서는 같은 HEAD와 기존8개 문서 변경을 보존하고 요구별 조건/근거를 기록했다. [최신 결과](EXECUTION_PLAN.md#stage2-third-review-20261216)는 문서 보완, 기존 User Web 테스트, 미실행 검증을 분리한다. 이전의 “검토 완료”는 회차 종료 이력이며 전체 예외의 무결성·브라우저 재검수·Admin/서버 동작 보장이 아니다.

실행 검증 잔여: 기본5초 조건의 User Web 전체2,140테스트는2,056통과·84실패였다. 실패19파일130테스트는15초 조건에서 통과했지만, 기본 조건 전체 재통과를 확인한 것은 아니다. [실행 결과와 남은 검증](EXECUTION_PLAN.md#stage2-third-review-20261216)을 함께 따른다.

3단계 작성은 같은 HEAD/main의 기존 Markdown 8개 변경을 보존해 진행했다. 현재 FE에서 시간 snapshot 저장이 원본 billingStatus를 바꾸거나 다른 청구서를 검사하지 않음을 확인해 이전 요구/기능명세를 정정했다. 이는 제품 결함 수정·테스트 재통과가 아닌 문서 정정이다. 125개 대응과 관련 자료/코드의 양방향 자체 점검을 기록했고 다음은 사용자 요청에 따른 별도 검토다.

2026-12-17에는 같은 HEAD/main의 기존9개 Markdown 변경을 보존해 3단계 별도 검토를 수행했다. 관계14개·기능명세7개의 식별자/가입 경계·소속 회수 후 표시·브랜드/로고 공동 저장·공개 주소 유일성·템플릿 출처 수명·언어 선호 저장을 보완하고, 오래된 단계 상태를 정리했다. [3단계 별도 검토](EXECUTION_PLAN.md#stage3-review-20261217)에 125개 전수 대조 범위와 새로 읽은/재사용한 근거·미실행을 남겼다. 다음은 별도 요청 시4단계이며 아직 착수하지 않았다.

2026-12-17 2차 별도 검토도 같은 HEAD/main과 기존9개 Markdown 변경을 보존했다. CON-003의 계약 가이드를 작업공간·사용자·계약별 UI 상태로 명확히 했으며, 수정 후 현재 관계 초안 범위에서 추가 누락·모순을 발견하지 않았다. [2차 검토와 단계 전환 판정](EXECUTION_PLAN.md#stage3-second-review-20261217)에 새로 대조한 근거·재사용 근거·실행/미실행을 구분했다. 4단계 이후는 여전히 미착수다.

2026-12-17 4단계는 사용자 요청으로 `main`/`650ec7c65dec5fcf04ba10e7d42488a432216a10`의 깨끗한 작업 트리에서 시작했다. 직전 검토 문서가 커밋된 상태이며 기존 미커밋 변경은0개였다. API 윤곽 작성과 자체 점검을 마쳤고 **별도 검토 대기**, 모든 계약은draft다. 5단계/제품·Prisma·SQL/DB·외부 호출/커밋·push는 진행하지 않았다. 이전 문단의 미착수 표현은 해당 회차 이력이다.

2026-12-17 4단계 별도 검토는 같은 `main`/`650ec7c65dec5fcf04ba10e7d42488a432216a10`의 기존 미커밋 Markdown27개(추적 수정9·미추적18)를 보존한 상태에서 수행했다. 요구125개와 API142개를 전수 대조하고14개 보완 묶음을 반영한 뒤 최종 전체 대조에서 추가 발견이 없었다. [별도 검토·반복 보완 기록](EXECUTION_PLAN.md#stage4-review-20261217). 138개는 작성 당시 수이며 기존 동작을 연결할 조회/독립 저장4개를 추가했다. 계약draft·5단계미착수·Q-018/Q-028·기존 테스트 잔여를 유지한다.

2026-12-17 4단계 2차 별도 검토도 같은 main/HEAD와 기존27개 Markdown 변경을 보존했다. 시간 조회에 필요한 표시값·클라이언트 타이머와 서버 검증의 책임·연결별 캘린더 선택·추가 후보4개의 목차를 보완했다. 요구125개/API142개는 유지하고 수정 영향과 최종 전체 대조에서 추가 문제를 발견하지 않았다. [2차 기록](EXECUTION_PLAN.md#stage4-second-review-20261217)에 실제 재열람·이전 근거 재사용·정적 검사·미실행을 구분했다. 계약draft·5단계미착수·기존 미결/검증 잔여 유지.

2026-12-17 5-1 별도 검토에서 공통 기준·작업 단위의 보완과 영향 재검토를 수행했다. [회차별 결과·근거·미실행](EXECUTION_PLAN.md#stage5-1-review-20261217)을 따른다. 요구 125개/API 142개/작업 단위 29개와 draft 상태를 유지하며, 당시 5-2 이후와 6단계·실제 구현은 시작하지 않았다.
