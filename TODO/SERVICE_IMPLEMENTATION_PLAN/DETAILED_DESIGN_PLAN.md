# 5단계 DB/API 상세 설계 작업 단위

2026-12-30 KST · **6단계 5차 종합 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 6단계 전체 설계 검토 완료 / 7단계 착수 가능 범위 확정·미착수 / 후속 미결·검증 잔여 유지** · [종합 근거](EXECUTION_PLAN.md#stage6-round5) · [40건 재판정](EXECUTION_PLAN.md#stage6-round5-prior) · [완료와 인계](EXECUTION_PLAN.md#stage6-round5-result) · [7단계 132개 행](COMMON/GOAL-WORK-ORDER.md#schedule) · [결정 순서](OPEN_QUESTIONS.md#owner-choices). 요구 125·API 143·16영역·설계 29단위·Q 28개. 요구↔API 338·요구↔단위 282·요구↔미결 604·API↔단위 143쌍. 계약 draft. 실제 착수는 별도 요청이 필요하다.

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

2026-12-24 KST · **5-8 별도 검토·보완 완료** · [CLIENT 01~08](COMMON/API-SPEC/CLIENT_API.md) · [DB](COMMON/DB-SCHEMA/CLIENT.md) · [자체 점검](EXECUTION_PLAN.md#stage5-8-draft-20261224) · draft · [별도 검토·보완](EXECUTION_PLAN.md#stage5-8-review-20261224)

2026-12-24 KST · **[5-7 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-7-review-20261224)** · [SETTINGS 08~11](COMMON/API-SPEC/SETTINGS_API.md#personal-contract) · [DB](COMMON/DB-SCHEMA/USER_SETTINGS.md) · draft

2026-12-24 KST · **[5-6 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-6-review-20261224)** · [SETTINGS 01~07](COMMON/API-SPEC/SETTINGS_API.md#company-contract) · [DB](COMMON/DB-SCHEMA/COMPANY.md) · draft

2026-12-23 KST · **[5-5 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-5-review-20261223)** · [API](COMMON/API-SPEC/ASSET_API.md) · [DB](COMMON/DB-SCHEMA/ASSET.md) · draft

2026-12-23 KST · **공통 작성·검토 규칙 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [공통 규칙 별도 검토](EXECUTION_PLAN.md#design-rules-review-20261223) · [공통 규칙 작성·자체 점검](EXECUTION_PLAN.md#design-rules-draft-20261223)

2026-12-18 KST · 5-4 기준 `main` / HEAD `382cbcb556d4fb1f4148758656bca29b890d24c7` · 5-3 기준 `main` / HEAD `6d53ed6bc490cac06487176c3831c446d7e3b118` · 5-2 기준 `main` / HEAD `f09acf40486862151e456d904f46cdd20f615c74` · 5-1 기준 `650ec7c65dec5fcf04ba10e7d42488a432216a10`

**5-4 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [검토 기록](EXECUTION_PLAN.md#stage5-4-review-20261218) · [5-4 작성·자체 점검](EXECUTION_PLAN.md#stage5-4-draft-20261218). **5-3 별도 검토·보완 완료** · [5-3 별도 검토·보완](EXECUTION_PLAN.md#stage5-3-review-20261218). **5-2 별도 검토·보완 완료** · [별도 검토 결과](EXECUTION_PLAN.md#stage5-2-review-20261218) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-2-draft-20261218). [5-1 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-1-review-20261217)와 후속 미결·검증 잔여를 유지한다. 5-13 별도 검토·보완 완료, 5-14 별도 검토·보완 완료, 5-15 별도 검토·보완 완료, 5-16 별도 검토·보완 완료, 5-17 별도 검토·보완 완료, 5-18 별도 검토·보완 완료, 5-19 별도 검토·보완 완료, 5-20 별도 검토·보완 완료, 5-21 별도 검토·보완 완료, 5-22 별도 검토·보완 완료, 5-23 별도 검토·보완 완료, 5-24 별도 검토·보완 완료, 5-25 별도 검토·보완 완료, 5-26 별도 검토·보완 완료, 5-27 별도 검토·보완 완료, 5-28 별도 검토·보완 완료, 5-29 별도 검토·보완 완료. [5차 종합과 5단계 완료](EXECUTION_PLAN.md#stage5-recheck-5-gate). 6단계는 착수 가능·미착수다. 구현은 시작하지 않았고 모든 계약은 draft다.

<a id="workflow"></a>
## 진행·정본·의존성

5-5~5-29의 범위·의존성·소유권·산출물과 완료 기준은 아래 단위별 항목을 따른다. 현재 29개 단위와 소유권을 출발점으로 삼는다. 누락·중복이 확인되면 근거와 변경 전후의 소유·소비 관계를 남기고 아래 표와 관련 정본을 함께 정정한다.

- 작성할 때는 [공통 작업 규칙](DESIGN_WORK_RULES.md)과 해당 단위의 집중점·예외를 함께 적용한다. [작성 요청 예시](DESIGN_WORK_RULES.md#work-request)
- 사용자가 별도 검토를 요청하면 작성 기준 전체와 [공통 검토 규칙](DESIGN_REVIEW_RULES.md)을 적용한다. [검토 요청 예시](DESIGN_REVIEW_RULES.md#review-request) · [발견 기록 방법](DESIGN_REVIEW_RULES.md#findings) · [완료 판정](DESIGN_REVIEW_RULES.md#decision)
- 단위별 `작성·자체 점검 → 별도 검토 대기 → 사용자 요청에 따른 검토·보완·재검토 → 다음 작업 착수 가능 여부 보고` 순서를 따른다. 자체 점검을 별도 검토 완료로 기록하지 않는다. 다음 작업은 별도 요청으로 시작한다.
- 29개는 기존 기능의 상세 설계 작업 구분이다. 요구 125개에 현재 API 143개를 대응한다. 5-22의 제출 자격 분리로 HTTP 후보가 1개 늘었다. 단위별 전수 표가 커지면 ID/정본/의존성을 보존하며 추가 분리할 수 있다.
- 선행 단위는 필요한 기준/객체/port 계약의 검토 결과를 읽고 시작한다. 미결의 영향 밖 설계는 작성 가능하지만 영향받는 계약의 확정은 차단한다. 번호순으로 자동 실행하지 않는다.
- 선행 관계는 설계 순서다. 양방향 업무 의존을 숨기지 않는다. 가입의 초기 공간은5-2에서 소유 port의 입출력·공동 확정 요구만 적고 물리 소속은5-4가 소유한다.이번 5-4에서 5-2의 초기 공간·세션 인계를 재확인했다. 파일의 공개 제출 권한도 5-5와 5-22에서 대조했다.
- API 정본은 기존 `COMMON/API-SPEC/COMMON.md`와16개 영역 파일이다. 개별 API는 아래 한 단위가 상세 설계 소유권을 가지며 다른 단위는 링크/소비 조건만 적는다. 한 파일 안에 여러 단위가 있으면 API ID별 상태를 구분한다.
- DB 정본은 `COMMON/DB-SCHEMA/COMMON.md`와 후속 영역 파일이다. AUTH.md는 5-2와 5-3이 각 절을 소유한다. [WORKSPACE_TEAM.md](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md)는 5-4의 소속·초대와 Auth 소유 초대 가입 시도를 포함한다. ASSET.md는 5-5의 수신 원장·업무 참조를 소유한다. [COMPANY.md](COMMON/DB-SCHEMA/COMPANY.md)는 5-6의 회사와 브랜드·포털 설정·공통 명령 기록을 소유한다. [USER_SETTINGS.md](COMMON/DB-SCHEMA/USER_SETTINGS.md)는 5-7의 개인 표시·선호·결과, [CLIENT.md](COMMON/DB-SCHEMA/CLIENT.md)는 5-8의 고객과 명령 결과를 소유한다. [PROJECT.md](COMMON/DB-SCHEMA/PROJECT.md)는 5-9의 프로젝트·보드·태그·연결·명령을 소유한다. [TASK.md](COMMON/DB-SCHEMA/TASK.md)는 5-10 수행 작업과 5-11 표시·정리·템플릿의 공동 정본이다. [CONTRACT.md](COMMON/DB-SCHEMA/CONTRACT.md)는 5-16의 계약과 명령 결과를 소유한다. D09 중 청구서는 [INVOICE](COMMON/DB-SCHEMA/INVOICE.md), 수납 연결은 [PAYMENT_CONNECTION](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md), D14는 [INVOICE_SETTINGS](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md)를 따른다. D10의 [FORM.md](COMMON/DB-SCHEMA/FORM.md)는 5-21과 5-22가 구분 소유한다. D11은 [일정](COMMON/DB-SCHEMA/SCHEDULING.md), D12는 [장부](COMMON/DB-SCHEMA/LEDGER.md)·[비용](COMMON/DB-SCHEMA/EXPENSE.md)·[CSV](COMMON/DB-SCHEMA/EXPENSE_IMPORT_EXPORT.md), D13은 [구독](COMMON/DB-SCHEMA/SUBSCRIPTION.md), D15는 [읽기·정적·브라우저 경계](COMMON/DB-SCHEMA/READ_MODELS.md)에 인계한다. 같은 객체의 필드/DDL을 여러 파일에 중복 정의하지 않고 조회 투영·공동 확정은 소유 객체를 참조한다.
- 각 단위는 관련1~4단계를 소스와 양방향 대조하고 수정 시 근거·영향을 기존 EXECUTION_PLAN에 기록한다. 원래의 요구·수용 기준을 검토 통과를 위해 축소하지 않는다.
- 모든 단위 검토 후 기존 **6단계 전체 설계 검토**가 요구↔기능↔DB↔API 전체 연결, 남은 정책·구현 순서를 확인한다. 단위 검토는6단계를 대체하지 않는다.

<a id="criteria"></a>
## 각 단위의 산출물·완료 기준

**작성 완료:** 대상 요구/API 대응, 현재 소스와 새 설계 구분, 소유 DB 객체의 컬럼·타입·단위/null/기본값·관계·상태·제약/인덱스·설명, 소유 API의 요청/응답 필드·예시/status/권한/오류, 저장/경쟁/중복/외부 처리·FE 복구, 기존 소비자/전환 영향, 테스트 수용 시나리오와 미결 책임을 작성한다. 미확정 사업/공급자 항목은 확정 차단 범위를 표시한다. [자체 점검과 종료 기준](DESIGN_WORK_RULES.md#self-check)을 함께 적용한다. 5-1은 공통 기준이며 개별 테이블/전체DTO 작성은 제외한다.

**별도 검토 완료:** 위 산출물 전체를 현재 FE/BE·Prisma·관련 SQL·원본과 대조한다. 발견 사항을 보완한 뒤 [영향 범위와 단위 전체 재검토 절차](DESIGN_REVIEW_RULES.md#repeat)를 수행하고 [완료 기준](DESIGN_REVIEW_RULES.md#decision)을 충족해야 한다. 설계 검토를 막는 근거 부족과 후속 정책 결정·실행 검증을 구분한다. 한 API의 입력/응답만 보고 단위 전체를 검토 완료로 하지 않는다. 단위 완료로 계약을 자동 confirmed로 승격하지 않는다.

API 없는 요구는 원본·브라우저/정적/내부 처리 위치와 필요한 공통 검증을 적는다. 공통 품질11개는 독립 endpoint가 없어도 서버 검증·영속성·권한의 적용 대상이다. 현재 [API 윤곽](API_OUTLINE.md#requirement-map)의 직접 HTTP 95개와 독립 HTTP 없는 30개는 대조 기준이다. 분류가 바뀌면 이유와 실제 처리 위치, 연결 쌍과 집계를 함께 갱신한다.

<a id="units"></a>
## 작업 단위 목록

| 단위 | 범위 | 소유 API 수 | 선행 | 현재 상태 |
| --- | --- | ---: | --- | --- |
| [5-1](#unit-5-1) | 공통 설계 기준 | 0 | 1~4단계 기존 결과 | 별도 검토·보완 완료 / 후속 잔여 유지 |
| [5-2](#unit-5-2) | 계정·세션·Admin 자격 | 8 | [5-1](#unit-5-1) | 별도 검토·보완 완료 |
| [5-3](#unit-5-3) | 인증 challenge·계정 삭제 요청 | 6 | [5-1](#unit-5-1) · [5-2](#unit-5-2) | [5-3 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-3-review-20261218) |
| [5-4](#unit-5-4) | 작업공간·소속·초대·접근 문맥 | 6 | [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-3](#unit-5-3) | [5-4 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-4-review-20261218) |
| [5-5](#unit-5-5) | 파일 수명·인가된 바이트 접근 | 2 | [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-4](#unit-5-4) | [5-5 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-5-review-20261223) |
| [5-6](#unit-5-6) | 회사·브랜드·포털·공개 프로필 | 7 | [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-3](#unit-5-3) · [5-4](#unit-5-4) · [5-5](#unit-5-5) | 5-6 별도 검토·보완 완료 |
| [5-7](#unit-5-7) | 개인 표시 프로필·알림 선호 | 4 | [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-5](#unit-5-5) | 별도 검토·보완 완료 |
| [5-8](#unit-5-8) | 고객·담당자·사용자 필드 | 8 | [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) | 별도 검토·보완 완료 |
| [5-9](#unit-5-9) | 프로젝트·태그·업무 조건 | 7 | [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-8](#unit-5-8) | [5-9 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-9-review-20261224) |
| [5-10](#unit-5-10) | 할 일·하위 작업·댓글 | 8 | [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-9](#unit-5-9) | 5-10 별도 검토·보완 완료 |
| [5-11](#unit-5-11) | 할 일 상태·정리·템플릿 복사 | 8 | [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-9](#unit-5-9) · [5-10](#unit-5-10) | 5-11 별도 검토·보완 완료 |
| [5-12](#unit-5-12) | 시간 기록·타이머 저장·보고 | 2 | [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-9](#unit-5-9) · [5-10](#unit-5-10) · [5-11](#unit-5-11) | 5-12 별도 검토·보완 완료 |
| [5-13](#unit-5-13) | 서비스·분류·카탈로그 복사 | 6 | [5-1](#unit-5-1) · [5-4](#unit-5-4) | 5-13 별도 검토·보완 완료 |
| [5-14](#unit-5-14) | 제안서 작성·표현·전달·상태 | 6 | [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-13](#unit-5-13) | 5-14 별도 검토·보완 완료 |
| [5-15](#unit-5-15) | 제안 리마인더·후속 규칙 | 3 | [5-1](#unit-5-1) · [5-14](#unit-5-14) | 5-15 별도 검토·보완 완료 |
| [5-16](#unit-5-16) | 계약 작성·전환·작성자 서명 | 4 | [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) | 5-16 별도 검토·보완 완료 |
| [5-17](#unit-5-17) | 청구 편집·서비스·시간 snapshot | 6 | [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-12](#unit-5-12) · [5-13](#unit-5-13) | 5-17 별도 검토·보완 완료 |
| [5-18](#unit-5-18) | 청구 기본값·공간 표시 설정 | 3 | [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-3](#unit-5-3) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-17](#unit-5-17) | 5-18 별도 검토·보완 완료 |
| [5-19](#unit-5-19) | 청구 전달·예약 취소·입금 | 3 | [5-1](#unit-5-1) · [5-5](#unit-5-5) · [5-8](#unit-5-8) · [5-12](#unit-5-12) · [5-17](#unit-5-17) · [5-18](#unit-5-18) | [5-19 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-19-review-20261227) |
| [5-20](#unit-5-20) | 온라인 수납 연결·카드 설정 | 4 | [5-1](#unit-5-1) · [5-3](#unit-5-3) · [5-4](#unit-5-4) · [5-17](#unit-5-17) | [5-20 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-20-review-20261227) |
| [5-21](#unit-5-21) | 내부 폼 작성·게시·공유 | 6 | [5-1](#unit-5-1) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-8](#unit-5-8) · [5-9](#unit-5-9) | [5-21 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-21-review-20261227) |
| [5-22](#unit-5-22) | 공개 폼 제출·접수 복구·응답 | 6 | [5-1](#unit-5-1) · [5-3](#unit-5-3) · [5-5](#unit-5-5) · [5-21](#unit-5-21) | [5-22 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-22-review-20261227) |
| [5-23](#unit-5-23) | 캘린더 연결·선택 | 4 | [5-1](#unit-5-1) · [5-3](#unit-5-3) · [5-4](#unit-5-4) | [별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-23-draft-20261228) |
| [5-24](#unit-5-24) | 예약 유형·가용 시간·공개 슬롯 | 4 | [5-1](#unit-5-1) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-23](#unit-5-23) | [별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-24-review) |
| [5-25](#unit-5-25) | 장부 조회·수동 수입·입금 투영 | 4 | [5-1](#unit-5-1) · [5-5](#unit-5-5) · [5-9](#unit-5-9) · [5-19](#unit-5-19) | 5-25 별도 검토·보완 완료 |
| [5-26](#unit-5-26) | 비용·분류·일괄 변경 | 4 | [5-1](#unit-5-1) · [5-5](#unit-5-5) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-25](#unit-5-25) | 5-26 별도 검토·보완 완료 |
| [5-27](#unit-5-27) | 비용 CSV 내보내기·반입 | 4 | [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-25](#unit-5-25) · [5-26](#unit-5-26) | 5-27 별도 검토·보완 완료 |
| [5-28](#unit-5-28) | 제품 구독·구매·해지·의견 | 8 | [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-3](#unit-5-3) · [5-4](#unit-5-4) · [5-7](#unit-5-7) | 5-28 별도 검토·보완 완료 |
| [5-29](#unit-5-29) | 업무 검색·대시보드·독립 API 없는 요구 | 2 | [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-4](#unit-5-4) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-10](#unit-5-10) · [5-11](#unit-5-11) · [5-12](#unit-5-12) · [5-14](#unit-5-14) · [5-16](#unit-5-16) · [5-17](#unit-5-17) · [5-19](#unit-5-19) · [5-21](#unit-5-21) · [5-22](#unit-5-22) · [5-24](#unit-5-24) · [5-25](#unit-5-25) · [5-26](#unit-5-26) · [5-27](#unit-5-27) · [5-28](#unit-5-28) | 5-29 별도 검토·보완 완료 |

<a id="object-ownership"></a>
## 데이터 객체별 상세 설계 소유권

아래는 물리 테이블을 미리 생성하는 설계가 아니라, D01~D16을 여러 단위가 다룰 때 어느 단위가 원본 계약을 작성하는지 정한 표다. API의 조회 projection이나 소비 참조가 원본 객체의 새 소유권을 만들지는 않는다. 예정 DB 파일은 각 단위 본문의 경로를 따른다.

| 논리 묶음 | 하위 객체의 설계 담당 | 다른 단위의 소비·보존 경계 |
| --- | --- | --- |
| D01 인증·개인 | 5-2 계정/자격 연결·기기·세션·전이 근거, 5-3 challenge/삭제 확인 의도, 5-7 표시 프로필/알림 선호 | 기존 User 기반을 확장할 때 자격/표시 필드를 구분하고 User 공개 port로 협력. AUTH.md에 별도 User 원본을 다시 만들지 않음 |
| D02 작업공간·협업 | 5-4 Workspace/소속·초대/Actor·프로젝트 접근, Auth 소유 초대 전용 가입 시도와 협력, 5-6 자기 회사/온보딩, 5-11 적용 중 변경 비교 port | 가입의 공간 생성은 Workspace 소유 port, 회사 설정은 Company 책임. NAV가 초기 대상의 완료를 재확인. 5-9는 프로젝트 원본만 소유 |
| D03 고객 | [5-8](COMMON/DB-SCHEMA/CLIENT.md) 고객·기본 담당자·태그/연결·필드 정의/값·고객 명령 결과 | 다른 업무의 고객 선택은 query, 문서 당사자 snapshot은 각 문서 소유 |
| D04 프로젝트 | [5-9](#unit-5-9) 프로젝트·보드·태그·연결·명령, 단계와 조건은 프로젝트에 포함 | 접근 관계는 5-4, 업무 탭의 작업·시간·문서는 각 원본 query |
| D05 작업·양식 | 5-10 작업·하위 작업·활동·이미지 위치·명령, 5-11 상태 표시·템플릿/항목·하위/이미지·보관/삭제 전이·명령 추가 분기·적용 결과와 Workspace 소유 [변경 순번](COMMON/DB-SCHEMA/TASK.md#apply-generation) | [TASK.md](COMMON/DB-SCHEMA/TASK.md) 원본 정의는 공동 파일 안에서 객체별 소유 표시. 5-11이 작업 본문 전체를 중복 명세하지 않음 |
| D06 시간 | 5-12 [시간 원본·의도](COMMON/DB-SCHEMA/TIME.md#time-ownership)·현재/당시 표시·전체/제한 조회 | 실행 타이머는 기기 상태. 5-17/19는 원본 시간을 변경하지 않고 snapshot/충돌을 관리 |
| D07 서비스 | 5-13 서비스·선택 분류/카탈로그 복사 | ServiceCategory·Service·ServiceCommand와 표시 순번. 승인 정적 자료 검증, 5-14·17의 문서 사본과 분리 |
| D08 제안·계약 | 5-14 제안/항목·표현/전달·상태, 5-15 리마인더/규칙, 5-16 계약/본문·작성자 서명 | PROPOSAL.md의 본문/자동화 구역을 나눔. 작성자 계정 참조와 계약 snapshot은 구분. 5-14는 [제안·패키지·전달·시도·명령](COMMON/DB-SCHEMA/PROPOSAL.md)만 작성했다. [5-15](COMMON/DB-SCHEMA/PROPOSAL.md#proposal-automation)는 설정·규칙과 기존 명령 확장을 소유한다. [5-16](COMMON/DB-SCHEMA/CONTRACT.md)은 Contract(당사자·조건·본문·내부 서명)와 ContractCommand를 소유한다 |
| D09 청구·수납 | [5-17 문서·번호·항목·준비·시간 사본·저장 명령](COMMON/DB-SCHEMA/INVOICE.md), [5-19 전달/입금·확정 전이](COMMON/DB-SCHEMA/INVOICE.md#invoice-fulfilment), [5-20 연결·카드/시도/외부 작업·증거/명령](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md) | INVOICE.md의 원본과 상태 전이를 공동 검토. 실제 고객 결제 endpoint나 구독 청구 자동 수납을 추가하지 않음 |
| D10 폼 | [5-21 Form·Content(질문/선택지)·Settings·Publication·Share·ShareLease·ShareEvidence·Command](COMMON/DB-SCHEMA/FORM.md#model), [5-22 FormSubmission·FormSubmissionGeneration·FormResponse](COMMON/DB-SCHEMA/FORM.md#public-data) | FORM.md의 게시본은 5-21 소유, 응답 안의 시점값과 내부 Command의 삭제 분기는 5-22 소유. 응답은 불변 게시본 참조, D16 연결은 5-5, 5-29는 활동 범위 재확인 |
| D11 예약 | 5-23 연결 시도·연결/캘린더 선택, 5-24 유형/가용·제외/슬롯 투영 | [SCHEDULING.md](COMMON/DB-SCHEMA/SCHEDULING.md#calendar-schema)의 C/I/T/E/K는 5-23 소유, [EventType·EventTypeCalendar·EventTypeCommand](COMMON/DB-SCHEMA/SCHEDULING.md#event-schema)는 5-24 소유. 5-15 참조·5-5 로고 협력. 예약 확정 객체는 없음 |
| D12 장부 | 5-25 수동 수입/표시 선호·조회, 5-26 비용/분류·같은 장부 명령의 비용 확장과 대상 판, 5-27 준비본·당시 행·반입·원천, 공용 K의 CSV 결과 | receipt 원본은 5-19. 집계·반입의 비용 저장은 5-26 소유 port 사용 |
| D13 제품 구독 | [5-28 K·P·S·R·C·F](COMMON/DB-SCHEMA/SUBSCRIPTION.md) 명령·구매 견적/승인·구독·제품 영수증·해지 준비/예약·의견 | D09의 고객 청구·수납과 별개. 구매/해지/의견의 확정 범위도 별도 |
| D14 설정·공개 표시 | 5-6 WorkspaceCompany(로고 연결·브랜드·공개), PortalSettings, CompanyCommand, [5-18 InvoiceDefaults·InvoicePresentation·InvoiceSettingWrite](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md) | 회사 세부·브랜드는 저장 revision 두 개를 구분. 현재 설정 참조와 문서 복사본도 구분 |
| D15 콘텐츠·읽기 결과 | [5-29](COMMON/DB-SCHEMA/READ_MODELS.md) 검색/대시보드 조합과 독립 API 없는 요구의 경계, 개별 보고는 5-12/25 | 정적/브라우저 상태에 화면별 테이블을 추가하지 않음. 보고 원본은 각 소유 단위 |
| D16 기술 의미 | [5-5 AssetObject·AssetLink](COMMON/DB-SCHEMA/ASSET.md) 수신·바이트·참조·대사·정리. 업무별 의도·결과·이력·snapshot·revision은 해당 명령 소유 단위 | 5-1은 공통 규칙만 소유. 공통 outbox/의도 물리 저장소를 선택하면 최초 도입 단위가 정본/인프라 port 담당을 지정하고 이후 단위는 이를 참조. Assets에 모든 업무 이력·의도를 몰아넣지 않는다. 6단계 2차에서 독립 대조가 필요한 전이의 [공통 기술 저장 경계](COMMON/DB-SCHEMA/COMMON.md#transition-evidence)를 명시했다. 업무별 원장·전용 사건은 기존 소유 유지. |

<a id="cross-unit-review"></a>
## 후행 단위에서 다시 확인할 연결

선행 작성에서는 필요한 공개 port의 의미·입력/결과·원자성 조건을 적고, 후행 단위는 아래 연결을 실제 상세 모델과 재대조한다. 표의 책임은 후행 작성 시 결과를 기록할 책임이며 지금 완료됐다는 뜻이 아니다. 후행 계약에 의존하는 부분은 **연결 확인 대기**로 남겨 확정/구현 준비 완료로 판정하지 않는다. 단위 내부 검토와 남은 연결 조건을 구분하고, 누락된 핵심 경계를 단순 ‘후속’ 문구로 넘기지 않는다.

| 연결 | 재확인 담당·시점 | 닫아야 하는 조건 |
| --- | --- | --- |
| 5-2 계정 ↔ 5-3 challenge ↔ 5-4 소속 | [5-3](EXECUTION_PLAN.md#stage5-3-review-20261218)·[5-4](EXECUTION_PLAN.md#stage5-4-review-20261218) 별도 검토 결과 | 일반 가입 초기 공간·미확인 가입·초대 수락의 차이, 자격/소속 공동 확정, 제한 자격 소모와 정상 세션 인계, 가입 대사·주소 경합, 소속 회수·물리 삭제 영향 |
| 5-2·3 계정/삭제, 5-4 소속, 5-5 파일, 5-6 담당자 ↔ 5-7 | [5-7 작성 대조](EXECUTION_PLAN.md#stage5-7-draft-20261224), [별도 검토·보완](EXECUTION_PLAN.md#stage5-7-review-20261224) 완료 | 가입 원본·표시 분리, 회사와 회수 확인창의 표시권, 개인 사진의 계정 범위, 구 API 전환·세션과 보존 |
| 5-1~7 ↔ 5-8 ↔ 소비 단위 | [5-8 작성 대조](EXECUTION_PLAN.md#stage5-8-draft-20261224), [별도 검토·보완](EXECUTION_PLAN.md#stage5-8-review-20261224) 완료 | 5-9·14·16·17·19·21·22·26·27·29에서 [소유자별 연결](COMMON/DB-SCHEMA/CLIENT.md#ports)과 대상 재인가·현재 참조/선저장/시점값 재확인 |
| 5-4 접근·5-8 고객 ↔ 5-9 프로젝트 | 5-9 작성 대조, 별도 검토·보완 완료 | 고객 선저장, 초기 참여와 복합 FK·판본 공동 확정, 초대와 현재 J, 회수 후 이력. [협력 경계](COMMON/DB-SCHEMA/PROJECT.md#ports)를 후속 원본별로 재확인 |
| 5-5 파일 ↔ 모든 파일 소비 단위 | [파일 인계표](COMMON/API-SPEC/ASSET_API.md#consumers) 기준으로 각 소비 단위에서 확인하고 [제출 자격](COMMON/API-SPEC/ASSET_API.md#submission)은 5-22의 발급·교체 및 U 잠금에 연결 | A/업무/P/S의 전송 직전 인가, 참조 확정과 정리 경합, 복사·snapshot 보존, 제출 소모와 접수 조회권 분리 |
| 5-6 브랜드 ↔ 5-14/16/17 문서·5-18 표시 설정 | 5-14 별도 검토·보완 반영, 5-16 활성 관찰값·고정 참조 재대조, 5-17 생성 T1·T2 분리 반영, 5-18 표시와 생성 브랜드 분리 반영 | 저장 버전과 snapshot 출처, 로고 변경, 현재 표시값과 과거 문서 값 구분. [제안 선조회·계약 당사자·청구 최초 의도](COMMON/DB-SCHEMA/COMPANY.md#snapshot)와 실제 문서 확정을 따로 대조한다. |
| 5-6 초기 설정·공개·브랜드 ↔ 5-7~9·5-19·21·24·29 | 각 소비 단위의 작성과 별도 검토 | 담당 계정과 표시명·CRM 회사·공간명 구분, 기존 금액 유지, 발송 snapshot과 폼·예약 고유 로고, 대시보드의 회사 완료 표시와 상세 창·파일 권한. 5-7은 담당 계정 표시권, 5-29는 완료 요약과 팀 안내의 독립 실패를 대조했다. |
| 5-10 작업 ↔ 5-11 상태/삭제 ↔ 5-12 시간 | 5-10 별도 검토 반영, 5-11 별도 검토·보완 반영, 5-12 별도 검토·보완 반영 | 기존 목 전체 draft와 필드 PATCH, 신규 표시 정의, 실제 하위·댓글 변경 후 정리 판본, 복사 슬롯, 시간 합계·과거 작업명·미저장 타이머 |
| 5-12 시간 ↔ 5-17 청구 ↔ 5-19 발송 | 5-12 원본 협력 작성, 5-17 준비·사본 반영, 5-19 전달별 점유·취소 반영 | 시간 준비 취소·원본 불변, 같은 문서 중복과 다른 문서 발송 충돌의 구분 |
| [5-13 서비스](COMMON/API-SPEC/SERVICE_API.md#service-documents) ↔ 5-14 제안·5-17 청구·5-19 전달 | 5-13·5-14 별도 검토·보완 완료, 5-17 증표 검증·사본 반영, 5-19 당시 저장 항목 복사 반영 | 제안 판본 잠금과 항목 공동 확정, 청구 일반 행의 선택 증표·편집 후 저장·시간 행 차단, 행 키·검증키 수명과 원 결과 재확인, 큰 합의 표시 및 가격과 수량 상한, 원본 종료 후 전달본 보존 |
| 5-17 청구 ↔ 5-18 기본값 | 5-17 기본값·표시 인계, 5-18 원본 공급·T1 시점·02 현재 표현 반영, 5-19 조건부 표현 고정 반영, Q-027 잔여 | 생성 시 최초 기본값 snapshot 고정·동일 의도 복구와 기존 문서 표시 설정 |
| 5-19 전달/입금 ↔ 5-20 수납 연결 | [5-20 대조](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md#card-port)·[별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-20-review-20261227) | subscription 전달의 카드 활성 검사·설정 변경 경합, subscription 수동 입금의 미지원 분기. 실제 수납 실행으로 확대 금지 |
| 5-19 입금 ↔ 5-25 장부 ↔ 5-26 비용 ↔ 5-27 CSV | 5-25·5-26 검토, 5-27 별도 검토·보완 완료 | receipt 투영 중복 금지, 비용 포함 전체 집계, CSV 반입의 비용 원자 저장·결과 복구 |
| 5-21 게시/공유 ↔ 5-22 제출/응답 | [5-21 인계](COMMON/API-SPEC/FORM_API.md#lifetime)와 [5-22 상세](COMMON/API-SPEC/FORM_API.md#public-outline) | 최신 공개 게시본과 공유 당시 값·응답 snapshot, 제한 제출 문맥/접수 확인·삭제 후 재시도, 고객·프로젝트의 응답 집계와 5-29 활동 및 메일 보기의 별도 접근 |
| 5-15 후속 규칙 ↔ 5-23 연결 ↔ 5-24 예약 유형 | 5-15 유형 선택은 04, [5-23 연결·선택지](COMMON/DB-SCHEMA/SCHEDULING.md#calendar-port)는 01, [5-24의 04 proposal·05/06·07](COMMON/API-SPEC/SCHEDULING_API.md#event-wire)과 협력 | 규칙의 유형 복합 키·비가용 보존·저장 시 잠금·선택 투영, 연결별 선택·기존 유형 불변, 예약 확정 미지원 유지 |
| 5-28 구매 ↔ 해지/의견 | [5-28 별도 검토·보완](EXECUTION_PLAN.md#stage5-28-review) 반영 | 5-7 이름 초깃값과 카드 이름 입력 한도, 제품 영수증/사용권과 기간 말 해지, 별도 의견 저장, 외부 불명과 중복 결과 |
| 모든 원본 ↔ 5-29 검색/대시보드 | [5-29 작성](EXECUTION_PLAN.md#stage5-29-write) 및 [별도 검토·보완](EXECUTION_PLAN.md#stage5-29-review) 완료 | 소유 query port의 권한/누락·부분 실패·전체 집계. 6단계 전체 설계 검토와 별도 |

29개 구분은 유지한다. API를 최대 8개씩 같은 업무 책임 아래 묶었고, 5-14는 제안 본문/전달, 5-28은 구매/해지·의견을 내부 검토 구간으로 나눠 마지막에 연결을 재대조한다. 이는 추가 단위 착수나 부분 완료 허용이 아니다. 공급자 미결 때문에 실제 계약을 채울 수 없는 부분은 차단 범위를 남긴다. 5-29 배정은 업무 22개와 품질 11개로 33개다. 5-1·5-5에 배정된 QUA-009 수용 조건까지 34개를 확인했다. D15의 신규 물리 테이블은 없다. 다른 단위의 상세 계약을 5-29에서 다시 작성하지 않는다.

<a id="unit-5-1"></a>
### 5-1. 공통 설계 기준

- **관련 요구:** [REQ-QUA-001](API_OUTLINE.md#api-req-qua-001), [REQ-QUA-002](API_OUTLINE.md#api-req-qua-002), [REQ-QUA-003](API_OUTLINE.md#api-req-qua-003), [REQ-QUA-004](API_OUTLINE.md#api-req-qua-004), [REQ-QUA-005](API_OUTLINE.md#api-req-qua-005), [REQ-QUA-006](API_OUTLINE.md#api-req-qua-006), [REQ-QUA-007](API_OUTLINE.md#api-req-qua-007), [REQ-QUA-008](API_OUTLINE.md#api-req-qua-008), [REQ-QUA-009](API_OUTLINE.md#api-req-qua-009), [REQ-QUA-010](API_OUTLINE.md#api-req-qua-010), [REQ-QUA-011](API_OUTLINE.md#api-req-qua-011), [REQ-QUA-012](API_OUTLINE.md#api-req-qua-012). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** 독립 endpoint 없음. 공통 C01~C14는 모든 API에 적용.
- **객체·경계:** D01~D16의 공통 의미; 독립 업무 테이블 없음. 독립 증거가 필요한 경로는 DB 공통의 TransitionEvidence 규격을 따른다.
- **선행·연결:** 기존1~4단계. Q-018/Q-028·공급자·보존·실행 잔여를 단위에 배정.
- **산출물 정본:** [공통 API](COMMON/API-SPEC/COMMON.md); DB `COMMON/DB-SCHEMA/COMMON.md` (이번 작성). API별 상태와 관련 객체의 소유 단위를 표시한다.
- **작성 완료 기준:** 공통 타입·권한·저장·복구·관측·DB 설명과 호환 기준. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** C01~C14/DB01~DB08의 근거·예외·후속 책임. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** Q-018/Q-028·공급자·보존·실행 잔여를 단위에 배정. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다.

<a id="unit-5-2"></a>
### 5-2. 계정·세션·Admin 자격

- **관련 요구:** [REQ-AUTH-001](API_OUTLINE.md#api-req-auth-001), [REQ-AUTH-002](API_OUTLINE.md#api-req-auth-002), [REQ-AUTH-003](API_OUTLINE.md#api-req-auth-003), [REQ-NAV-001](API_OUTLINE.md#api-req-nav-001), [REQ-ADM-001](API_OUTLINE.md#api-req-adm-001), [REQ-ADM-002](API_OUTLINE.md#api-req-adm-002), [REQ-AUTH-004](API_OUTLINE.md#api-req-auth-004). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-AUTH-01](COMMON/API-SPEC/AUTH_API.md#api-auth-01), [API-AUTH-02](COMMON/API-SPEC/AUTH_API.md#api-auth-02), [API-AUTH-03](COMMON/API-SPEC/AUTH_API.md#api-auth-03), [API-AUTH-04](COMMON/API-SPEC/AUTH_API.md#api-auth-04), [API-AUTH-05](COMMON/API-SPEC/AUTH_API.md#api-auth-05), [API-AUTH-06](COMMON/API-SPEC/AUTH_API.md#api-auth-06), [API-AUTH-07](COMMON/API-SPEC/AUTH_API.md#api-auth-07), [API-AUTH-08](COMMON/API-SPEC/AUTH_API.md#api-auth-08).
- **객체·경계:** D01 계정·이메일 자격 연결·OAuth·일반 가입 시도·기기·세션 및 [AuthSessionEvent](COMMON/DB-SCHEMA/AUTH.md#session-event). D02 초기 공간/소속 공동 확정은 공개 port 경계까지다. AUTH-004는 확인 성공 후 일반 가입 완료 T에 한정한다. 신규 W의 [D14 공급](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md#initialization)까지 같은 context를 넘긴다.
- **선행·연결:** [5-1](#unit-5-1). 제한 자격은 5-3, 초기 소속·초대·접근은 5-4, 파일·대상별 권한은 5-5, 회사 설정은 5-6, 표시 프로필은 5-7에서 재대조한다.
- **산출물 정본:** [API 01~08](COMMON/API-SPEC/AUTH_API.md#transport) · [인증 DB](COMMON/DB-SCHEMA/AUTH.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-2-draft-20261218). 공유 문서의 09~13과 challenge 상세는 5-2 작성·검토 범위에서 제외했다. [별도 검토·영향 재대조](EXECUTION_PLAN.md#stage5-2-review-20261218)를 완료했다. 5-3 연결 보완은 아래 작성 기록에 남겼다.
- **작성 완료 기준:** 가입/로그인/교환/refresh/logout/me와 Admin 응답, 기존 세션 재사용. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 자격 검증·회전·비밀 응답 복구, Admin 세션 이탈/느린 응답, 공통 HTTP의 request ID 응답 헤더 노출·CORS 수용 조건. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** [Q-004/005/027·Q-028](OPEN_QUESTIONS.md#auth-5-2). 공급자·이행·제한 문맥·저장 조건의 확정 및 Admin 경합의 실제 수정과 검증은 남아 있다.

<a id="unit-5-3"></a>
### 5-3. 인증 challenge·계정 삭제 요청

- **관련 요구:** [REQ-AUTH-004](API_OUTLINE.md#api-req-auth-004), [REQ-AUTH-005](API_OUTLINE.md#api-req-auth-005), [REQ-AUTH-006](API_OUTLINE.md#api-req-auth-006), [REQ-SET-007](API_OUTLINE.md#api-req-set-007). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-AUTH-09](COMMON/API-SPEC/AUTH_API.md#api-auth-09), [API-AUTH-10](COMMON/API-SPEC/AUTH_API.md#api-auth-10), [API-AUTH-11](COMMON/API-SPEC/AUTH_API.md#api-auth-11), [API-AUTH-12](COMMON/API-SPEC/AUTH_API.md#api-auth-12), [API-AUTH-13](COMMON/API-SPEC/AUTH_API.md#api-auth-13), [API-SETTINGS-12](COMMON/API-SPEC/SETTINGS_API.md#api-settings-12).
- **객체·경계:** D01 확인/복구/추가 인증/삭제 의도. 5-2의 가입·이메일 자격·기기·세션을 참조하고 AuthChallenge·AuthChallengeOperation·AccountDeletionConfirmation을 신규 제안한다.
- **선행·연결:** [5-1](#unit-5-1) · [5-2](#unit-5-2). 5-4는 초기 공간·Owner 공동 확정과 본인 소속 문맥, 5-5는 제한 자격의 파일 접근 차단, 5-6은 설정 완료 판정, 5-7은 표시 주소와 로그인 자격 분리를 재확인한다. 5-20 수납 연결·5-22 공개 폼·5-23 캘린더·5-28 구독은 제한 문맥/외부 대사 원칙만 참고하고 인증 proof를 공유·외부 연결 권한으로 전용하지 않는다. 5-4의 공개 port는 confirm의 소속 확인에 같은 transaction으로 참여한다. 과거 결과 recover에는 이전 소속을 복원할 필요가 없다. 이후 모든 업무 API는 정상 세션과 현재 대상 권한을 각각 재검사한다.
- **산출물 정본:** [인증 09~13](COMMON/API-SPEC/AUTH_API.md#challenge-wire) · [설정 12](COMMON/API-SPEC/SETTINGS_API.md#api-settings-12) · [인증 DB 5~6절](COMMON/DB-SCHEMA/AUTH.md#challenge-storage) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-3-draft-20261218) · [5-3 별도 검토·보완](EXECUTION_PLAN.md#stage5-3-review-20261218). **5-3 별도 검토·보완 완료**.
- **작성 완료 기준:** 제한 proof·소모/취소·재발급과 탈퇴 확인 기록; 계정 파괴와 분리. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 복구 응답/일반 cache 분리, 만료·재시도·계정 열거 방지. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다. 외부 성공 후 내부 실패, 결과 조회권과 증명 소모, 재발급·회전·정지 경합, 삭제 요청 원세대만 회수하는 조건을 집중 확인한다.
- **미결·차단:** [확정 조건](OPEN_QUESTIONS.md#auth-5-3). Q-003/004/005/027은 소속·공급자·세션·보존 및 실연동 확정을 제한한다. Q-018/028과 검증 잔여를 유지한다.

<a id="unit-5-4"></a>
### 5-4. 작업공간·소속·초대·접근 문맥

- **관련 요구:** [REQ-AUTH-007](API_OUTLINE.md#api-req-auth-007), [REQ-NAV-001](API_OUTLINE.md#api-req-nav-001), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-PRJ-001](API_OUTLINE.md#api-req-prj-001), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-TSK-001](API_OUTLINE.md#api-req-tsk-001), [REQ-TSK-003](API_OUTLINE.md#api-req-tsk-003), [REQ-TSK-004](API_OUTLINE.md#api-req-tsk-004), [REQ-TIM-001](API_OUTLINE.md#api-req-tim-001), [REQ-TEAM-001](API_OUTLINE.md#api-req-team-001), [REQ-TEAM-002](API_OUTLINE.md#api-req-team-002), [REQ-TEAM-003](API_OUTLINE.md#api-req-team-003), [REQ-TEAM-004](API_OUTLINE.md#api-req-team-004), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001), [REQ-AUTH-001](API_OUTLINE.md#api-req-auth-001), [REQ-AUTH-002](API_OUTLINE.md#api-req-auth-002), [REQ-AUTH-004](API_OUTLINE.md#api-req-auth-004). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-TEAM-01](COMMON/API-SPEC/TEAM_API.md#api-team-01), [API-TEAM-02](COMMON/API-SPEC/TEAM_API.md#api-team-02), [API-TEAM-03](COMMON/API-SPEC/TEAM_API.md#api-team-03), [API-TEAM-04](COMMON/API-SPEC/TEAM_API.md#api-team-04), [API-TEAM-05](COMMON/API-SPEC/TEAM_API.md#api-team-05), [API-NAV-01](COMMON/API-SPEC/NAV_API.md#api-nav-01).
- **객체·경계:** D02 공간/멤버/초대/Actor/프로젝트 접근 관계. 기존 9개 요구에 초기 팀/프로젝트 팀 탭 소비(PRJ-001·006)를 연결했다. 별도 검토에서 대시보드의 팀 단계(NAV-003)도 확인해 당시 12개 업무 요구를 추적했다. 이후 AUTH-007의 초기 진입과 5-9 검토의 PRO-001을 합쳐 14개였다. 5-18에서 일반 가입 완료의 AUTH-001·002·004가 InitializeOwner에 의존함을 반영해 17개다. PRJ-001·PRO-001의 새 프로젝트 확정 후 문맥 조회는 NAV-01에 연결한다. 5-29는 팀 조회의 요약만 소비하고 TEAM-004는 제거 대상의 최신 확인값을 TEAM-01에서 받는다. 초대용 프로젝트 선택지는 5-9의 PROJECT-01을 참조하며 여기서 상세화하지 않는다.
- **선행·연결:** [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-3](#unit-5-3). 역할 및 프로젝트 참조는 5-9와 연결해 확인한다. 사용자당 Owner 공간1개 제약 신설 금지.
- **산출물 정본:** [NAV_API.md](COMMON/API-SPEC/NAV_API.md) · [TEAM_API.md](COMMON/API-SPEC/TEAM_API.md) · DB [WORKSPACE_TEAM.md](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md). API별 상태와 관련 객체의 소유 단위를 표시한다.
- **작성 완료 기준:** 계정·초대 팀 행·Actor 대응, 초기 소속·회수·work-context. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 새 쓰기 권한과 과거 참조 분리, 초대 기존/신규 계정 연결. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다. 주소·초대 점유, 외부 대사, 과거 FK와 재가입, 다중 소속·협업 탭의 정보 범위를 포함한다.
- **미결·차단:** 역할 이행과 프로젝트 FK, 실전달·증명·보존 조건을 확인한다. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다. [단계별 확정 조건](OPEN_QUESTIONS.md#workspace-5-4).

<a id="unit-5-5"></a>
### 5-5. 파일 수명·인가된 바이트 접근

- **관련 요구:** [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-CLI-005](API_OUTLINE.md#api-req-cli-005), [REQ-CLI-006](API_OUTLINE.md#api-req-cli-006), [REQ-TSK-009](API_OUTLINE.md#api-req-tsk-009), [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010), [REQ-PRO-003](API_OUTLINE.md#api-req-pro-003), [REQ-CON-001](API_OUTLINE.md#api-req-con-001), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-INV-006](API_OUTLINE.md#api-req-inv-006), [REQ-FRM-002](API_OUTLINE.md#api-req-frm-002), [REQ-FRM-003](API_OUTLINE.md#api-req-frm-003), [REQ-FRM-004](API_OUTLINE.md#api-req-frm-004), [REQ-FRM-006](API_OUTLINE.md#api-req-frm-006), [REQ-FRM-007](API_OUTLINE.md#api-req-frm-007), [REQ-SCH-004](API_OUTLINE.md#api-req-sch-004), [REQ-SCH-005](API_OUTLINE.md#api-req-sch-005), [REQ-LED-003](API_OUTLINE.md#api-req-led-003), [REQ-SET-001](API_OUTLINE.md#api-req-set-001), [REQ-SET-002](API_OUTLINE.md#api-req-set-002), [REQ-SET-003](API_OUTLINE.md#api-req-set-003), [REQ-SET-004](API_OUTLINE.md#api-req-set-004), [REQ-QUA-009](API_OUTLINE.md#api-req-qua-009), [REQ-CLI-002](API_OUTLINE.md#api-req-cli-002), [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-TSK-002](API_OUTLINE.md#api-req-tsk-002), [REQ-TSK-008](API_OUTLINE.md#api-req-tsk-008), [REQ-PRO-004](API_OUTLINE.md#api-req-pro-004), [REQ-CON-003](API_OUTLINE.md#api-req-con-003), [REQ-INV-001](API_OUTLINE.md#api-req-inv-001). HTTP 외 포트 협력은 [REQ-CON-004](API_OUTLINE.md#api-req-con-004)(계약 본인 서명 시 불변 참조 검사), [REQ-TSK-007](API_OUTLINE.md#api-req-tsk-007), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002), [REQ-INV-007](API_OUTLINE.md#api-req-inv-007), [REQ-FRM-008](API_OUTLINE.md#api-req-frm-008). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-ASSET-01](COMMON/API-SPEC/ASSET_API.md#api-asset-01), [API-ASSET-02](COMMON/API-SPEC/ASSET_API.md#api-asset-02).
- **객체·경계:** D16 중 AssetObject·AssetLink. 저장소 작업과 참조 수명을 소유한다. 업무의 판본·슬롯·공개/보존 판단과 제한 제출 의도는 소비 단위가 소유한다.
- **선행·연결:** [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-4](#unit-5-4). [소비표](COMMON/API-SPEC/ASSET_API.md#consumers)의 공개 폼 인계는 [5-22](#unit-5-22)의 U/G와 연결했다. 나머지 소비 단위의 인계는 해당 단위에서 확인한다.
- **산출물 정본:** [ASSET_API.md](COMMON/API-SPEC/ASSET_API.md) · [ASSET.md](COMMON/DB-SCHEMA/ASSET.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-5-draft-20261223) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-5-review-20261223).
- **작성 완료 기준:** 업로드 문맥·검증·저장소 port·연결·공개 접근·미사용 정리. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 타인 자산 연결·공개 파일과 비공개 응답 격리·snapshot 참조 보존·저장소 지연 쓰기·회수 직후 바이트 접근. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** [파일 인계](OPEN_QUESTIONS.md#assets-5-5). 공급자·검사·정리·제출 자격의 확정, G06/Office 별도 대기.

<a id="unit-5-6"></a>
### 5-6. 회사·브랜드·포털·공개 프로필

- **관련 요구:** [REQ-AUTH-007](API_OUTLINE.md#api-req-auth-007), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-CLI-006](API_OUTLINE.md#api-req-cli-006), [REQ-SET-001](API_OUTLINE.md#api-req-set-001), [REQ-SET-002](API_OUTLINE.md#api-req-set-002), [REQ-SET-003](API_OUTLINE.md#api-req-set-003), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001)(회사·로고 선관찰 협력), [REQ-CON-001](API_OUTLINE.md#api-req-con-001)(계약 회사·로고), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-SETTINGS-01](COMMON/API-SPEC/SETTINGS_API.md#api-settings-01), [API-SETTINGS-02](COMMON/API-SPEC/SETTINGS_API.md#api-settings-02), [API-SETTINGS-03](COMMON/API-SPEC/SETTINGS_API.md#api-settings-03), [API-SETTINGS-04](COMMON/API-SPEC/SETTINGS_API.md#api-settings-04), [API-SETTINGS-05](COMMON/API-SPEC/SETTINGS_API.md#api-settings-05), [API-SETTINGS-06](COMMON/API-SPEC/SETTINGS_API.md#api-settings-06), [API-SETTINGS-07](COMMON/API-SPEC/SETTINGS_API.md#api-settings-07).
- **객체·경계:** D14 WorkspaceCompany·PortalSettings·CompanyCommand. D01 계정, D02 초기 공간·소속, D16 파일 원본은 각 소유 port로 연결한다. 고객별 포털 인증이나 유료 기능은 포함하지 않는다.
- **선행·연결:** [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-3](#unit-5-3) · [5-4](#unit-5-4) · [5-5](#unit-5-5). 초기 Owner·가입 확인·초대 복귀·제한 자격과 실제 업무 권한을 나눈다. 대시보드 상세와 회사 설정은 같은 01/03 및 ASSET 경로다.
- **산출물 정본:** [SETTINGS 01~07](COMMON/API-SPEC/SETTINGS_API.md#company-contract) · [회사 DB](COMMON/DB-SCHEMA/COMPANY.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-6-draft-20261223) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-6-review-20261224). 설정 08~11은 5-7 소유, 12는 5-3 소유다.
- **작성 완료 기준:** 회사 설정·온보딩과 브랜드/로고 revision, 포털 필드 저장·공개 투영. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 브랜드만/로고 동반 변경, 공개 slug·표시 필드·선저장. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다. 초기 대상과 초대 복귀, 포털 저장 후 재조회, 주소 변경·비활성 후 바이트 권한, 교차 저장·명령 복구와 문서 보존을 포함한다.
- **미결·차단:** [5-6 영향](OPEN_QUESTIONS.md#company-5-6). 기존 공간 이행·초기 공개와 주소 재사용·보존 기한·실저장소 검증은 조건부다.

<a id="unit-5-7"></a>
### 5-7. 개인 표시 프로필·알림 선호

- **관련 요구:** [REQ-SET-004](API_OUTLINE.md#api-req-set-004), [REQ-SET-005](API_OUTLINE.md#api-req-set-005), [REQ-NAV-001](API_OUTLINE.md#api-req-nav-001), [REQ-SUB-001](API_OUTLINE.md#api-req-sub-001)(NAV·SUB는 본인 이름 소비), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001)(목 이름 대체 경계·표시 이메일 분리 협력), [REQ-CON-001](API_OUTLINE.md#api-req-con-001)(작성자 표시·주소), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-SETTINGS-08](COMMON/API-SPEC/SETTINGS_API.md#api-settings-08), [API-SETTINGS-09](COMMON/API-SPEC/SETTINGS_API.md#api-settings-09), [API-SETTINGS-10](COMMON/API-SPEC/SETTINGS_API.md#api-settings-10), [API-SETTINGS-11](COMMON/API-SPEC/SETTINGS_API.md#api-settings-11).
- **객체·경계:** D01 User, UserDisplayProfile·UserNotificationPreference·UserSettingsCommand 후보. 사진은 5-5 참조, 회사·소속은 허용 표시만 읽는다.
- **선행·연결:** [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-5](#unit-5-5). 5-3 삭제 요청, 5-4 원 소속·회수 확인, 5-6 담당 계정과 연결한다. 5-9/10/12 및 문서·구독/검색의 표시 범위는 각 소비 단위에서 재확인한다.
- **산출물 정본:** [SETTINGS 08~11](COMMON/API-SPEC/SETTINGS_API.md#personal-contract) · [개인 설정 DB](COMMON/DB-SCHEMA/USER_SETTINGS.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-7-draft-20261224) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-7-review-20261224).
- **작성 완료 기준:** profile 변경·호환, 사진 참조와 선호 다섯 값·정수 분 저장, 독립 판본과 결과 확인 및 위 공통 필수 칸을 충족한다.
- **별도 검토 집중점:** 구 name/전역값 이행·인증과 표시 주소 분리, 담당자/팀 표시·사진 실인가, 최초·동일 값·경합·유실 결과, desktop 모의 상태와 프로필 복귀. 네 계약과 저장·취소·소비자를 다시 대조한다.
- **미결·차단:** [개인 설정 영향](OPEN_QUESTIONS.md#personal-5-7). 구 소비자 이행, 허용 표시 주소, 보존·결과 기한·저장소 검증을 남긴다. 실제 전송·권한 요청은 범위 밖이다.

<a id="unit-5-8"></a>
### 5-8. 고객·담당자·사용자 필드

- **관련 요구:** [REQ-CLI-001](API_OUTLINE.md#api-req-cli-001), [REQ-CLI-002](API_OUTLINE.md#api-req-cli-002), [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-CLI-004](API_OUTLINE.md#api-req-cli-004), [REQ-CLI-005](API_OUTLINE.md#api-req-cli-005), [REQ-PRJ-001](API_OUTLINE.md#api-req-prj-001), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001), [REQ-FRM-005](API_OUTLINE.md#api-req-frm-005), [REQ-CON-001](API_OUTLINE.md#api-req-con-001), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002), [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-LED-005](API_OUTLINE.md#api-req-led-005), [REQ-INV-007](API_OUTLINE.md#api-req-inv-007). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-CLIENT-01](COMMON/API-SPEC/CLIENT_API.md#api-client-01), [API-CLIENT-02](COMMON/API-SPEC/CLIENT_API.md#api-client-02), [API-CLIENT-03](COMMON/API-SPEC/CLIENT_API.md#api-client-03), [API-CLIENT-04](COMMON/API-SPEC/CLIENT_API.md#api-client-04), [API-CLIENT-05](COMMON/API-SPEC/CLIENT_API.md#api-client-05), [API-CLIENT-06](COMMON/API-SPEC/CLIENT_API.md#api-client-06), [API-CLIENT-07](COMMON/API-SPEC/CLIENT_API.md#api-client-07), [API-CLIENT-08](COMMON/API-SPEC/CLIENT_API.md#api-client-08).
- **객체·경계:** D03 고객·기본 담당자·태그와 연결·공간 필드 정의와 개별 단일 값·명령 결과. 이미지 슬롯은 고객, 실제 파일과 참조는 D16.
- **선행·연결:** [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5). 5-2·3 세션/삭제와 5-6·7 회사·본인 표시 경계를 함께 대조했다. 5-9 선택지 보정은 직접 소비 대응만 포함한다.
- **산출물 정본:** [CLIENT_API.md](COMMON/API-SPEC/CLIENT_API.md) · [CLIENT.md](COMMON/DB-SCHEMA/CLIENT.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-8-draft-20261224) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-8-review-20261224). 5-8 별도 검토·보완 완료, draft.
- **작성 완료 기준:** 고객 생성·조회·공간 필드와 개별 값·이미지. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 필드 정의 삭제의 전체 값 영향, 원본 고객 선저장·취소. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다. 고객 0명인 설정·목적별 노출·명령 결과·이미지와 값의 독립 판본·태그 집계도 포함한다. [별도 검토 기록](EXECUTION_PLAN.md#stage5-8-review-20261224)에 회수와 읽기 판정, 교체·삭제·의도 재시도 및 후속 탭별 대조를 남겼다.
- **미결·차단:** 전용 모델 제안과 구 범용 원본 이행, 사전 초기 공급·비교 규격, 삭제·키 보존·권한과 운영 검증은 [Q 항목](OPEN_QUESTIONS.md#clients-5-8). 추가 담당자 CRUD를 포함하지 않는다.

<a id="unit-5-9"></a>
### 5-9. 프로젝트·태그·업무 조건

- **관련 요구:** [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-PRJ-001](API_OUTLINE.md#api-req-prj-001), [REQ-PRJ-002](API_OUTLINE.md#api-req-prj-002), [REQ-PRJ-003](API_OUTLINE.md#api-req-prj-003), [REQ-PRJ-004](API_OUTLINE.md#api-req-prj-004), [REQ-PRJ-005](API_OUTLINE.md#api-req-prj-005), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-TIM-001](API_OUTLINE.md#api-req-tim-001), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001), [REQ-FRM-005](API_OUTLINE.md#api-req-frm-005), [REQ-TEAM-002](API_OUTLINE.md#api-req-team-002), [REQ-CON-001](API_OUTLINE.md#api-req-con-001), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002), [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-LED-005](API_OUTLINE.md#api-req-led-005), [REQ-TSK-001](API_OUTLINE.md#api-req-tsk-001), [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010), [REQ-TIM-002](API_OUTLINE.md#api-req-tim-002), [REQ-LED-003](API_OUTLINE.md#api-req-led-003). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-PROJECT-01](COMMON/API-SPEC/PROJECT_API.md#api-project-01), [API-PROJECT-02](COMMON/API-SPEC/PROJECT_API.md#api-project-02), [API-PROJECT-03](COMMON/API-SPEC/PROJECT_API.md#api-project-03), [API-PROJECT-04](COMMON/API-SPEC/PROJECT_API.md#api-project-04), [API-PROJECT-05](COMMON/API-SPEC/PROJECT_API.md#api-project-05), [API-PROJECT-06](COMMON/API-SPEC/PROJECT_API.md#api-project-06), [API-PROJECT-07](COMMON/API-SPEC/PROJECT_API.md#api-project-07).
- **객체·경계:** D04 Project·ProjectBoard·ProjectTag·ProjectTagAssignment·ProjectCommand. D02 접근 관계와 D03 고객은 소유 port에 위임한다.
- **선행·연결:** [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-8](#unit-5-8). 5-4 프로젝트 접근 참조를 실제 원본 복합 UNIQUE와 대조하고 초기 Owner DIRECT의 생성·기대값 검증, SELECTED와의 구분 및 판본 공동 확정을 확인한다. 연결 탭은 각 소유 API 소비.
- **산출물 정본:** [PROJECT_API.md](COMMON/API-SPEC/PROJECT_API.md) · [PROJECT.md](COMMON/DB-SCHEMA/PROJECT.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-9-draft-20261224). [5-9 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-9-review-20261224) · draft.
- **작성 완료 기준:** 고객 필수 참조, 목록/단계/태그·과금 조건. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 전체 순서와 필터·이동, 태그 공간 공유와 개명 경합, 초기 Owner 기대값·직접 참여, 접근 판본과 결과 유실, 동일 이름을 쓰는 설정과 제목 편집, 시점 요율과 각 패널의 인가·부분 실패·복귀.
- **미결·차단:** [5-9 잔여](OPEN_QUESTIONS.md#projects-5-9). 역할 이행과 부분 접근, 보존·성능·운영 검증을 분리한다. 후행 업무의 상세 계약은 각 단위에서 확인한다.

<a id="unit-5-10"></a>
### 5-10. 할 일·하위 작업·댓글

- **관련 요구:** [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-TSK-001](API_OUTLINE.md#api-req-tsk-001), [REQ-TSK-002](API_OUTLINE.md#api-req-tsk-002), [REQ-TSK-003](API_OUTLINE.md#api-req-tsk-003), [REQ-TSK-004](API_OUTLINE.md#api-req-tsk-004), [REQ-TSK-005](API_OUTLINE.md#api-req-tsk-005), [REQ-TSK-007](API_OUTLINE.md#api-req-tsk-007), [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010), [REQ-TIM-001](API_OUTLINE.md#api-req-tim-001), [REQ-TIM-002](API_OUTLINE.md#api-req-tim-002). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-TASK-01](COMMON/API-SPEC/TASK_API.md#api-task-01), [API-TASK-02](COMMON/API-SPEC/TASK_API.md#api-task-02), [API-TASK-03](COMMON/API-SPEC/TASK_API.md#api-task-03), [API-TASK-04](COMMON/API-SPEC/TASK_API.md#api-task-04), [API-TASK-05](COMMON/API-SPEC/TASK_API.md#api-task-05), [API-TASK-06](COMMON/API-SPEC/TASK_API.md#api-task-06), [API-TASK-07](COMMON/API-SPEC/TASK_API.md#api-task-07), [API-TASK-08](COMMON/API-SPEC/TASK_API.md#api-task-08).
- **객체·경계:** D05 Task·TaskSubtask(각각 선택 담당 M)·TaskActivity(댓글 포함)·TaskImage·TaskCommand.
- **선행·연결:** [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-9](#unit-5-9). 적용 작업 첨부의 읽기 권한, 조회/쓰기 권한과 UI 상태; 활동 보존·행위자 의미. 기한 버킷·현재 담당 후보와 시점 표시, 결과 확인과 업무별 판본을 정정했다. 상태 정의와 두 판본은 5-11 작성·별도 검토에서 대조했고 상세 시간 합계는 5-12의 task-detail에서 대조. 대시보드의 Owner 정리도 같은 두 판본을 사용한다. 작업 상세 시간과 정리 명령의 직접 호출을 구분한다.
- **산출물 정본:** [TASK 01~08](COMMON/API-SPEC/TASK_API.md#task-http) · [TASK.md](COMMON/DB-SCHEMA/TASK.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-10-draft-20261224). [5-10 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-10-review-20261224) · draft.
- **작성 완료 기준:** 필드별 즉시 저장·완료·하위·댓글과 활동 원자성. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** blur/선택 저장·이미 저장한 변경의 닫기·언어 전환·과거 소속. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** 조회/쓰기 권한과 UI 상태; 활동 보존·행위자 의미. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다.

<a id="unit-5-11"></a>
### 5-11. 할 일 상태·정리·템플릿 복사

- **관련 요구:** [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-TSK-001](API_OUTLINE.md#api-req-tsk-001), [REQ-TSK-006](API_OUTLINE.md#api-req-tsk-006), [REQ-TSK-007](API_OUTLINE.md#api-req-tsk-007), [REQ-TSK-008](API_OUTLINE.md#api-req-tsk-008), [REQ-TSK-009](API_OUTLINE.md#api-req-tsk-009), [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-TASK-09](COMMON/API-SPEC/TASK_API.md#api-task-09), [API-TASK-10](COMMON/API-SPEC/TASK_API.md#api-task-10), [API-TASK-11](COMMON/API-SPEC/TASK_API.md#api-task-11), [API-TASK-12](COMMON/API-SPEC/TASK_API.md#api-task-12), [API-TASK-13](COMMON/API-SPEC/TASK_API.md#api-task-13), [API-TASK-14](COMMON/API-SPEC/TASK_API.md#api-task-14), [API-TASK-15](COMMON/API-SPEC/TASK_API.md#api-task-15), [API-TASK-16](COMMON/API-SPEC/TASK_API.md#api-task-16).
- **객체·경계:** D05 상태 정의/작업 lifecycle/템플릿 항목. 독립 복사 결과·정리 판본과 적용 중 원본 변경 감지를 포함한다.
- **선행·연결:** [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-9](#unit-5-9) · [5-10](#unit-5-10). 5-4 O·J, 5-5 CURRENT/COPY, PROJECT-01의 template 판본과 TaskCommand를 사용한다. 5-12에서 시간 결과 대사·미저장 실행 종료·[시간 최초 추가의 변경 순번 참여](COMMON/DB-SCHEMA/TASK.md#apply-generation)를 대조했다.
- **산출물 정본:** [TASK 09~16](COMMON/API-SPEC/TASK_API.md#task-5-11) · [TASK.md 6~9절](COMMON/DB-SCHEMA/TASK.md#db-5-11) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-11-draft-20261225) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-11-review-20261226). 5-11 별도 검토·보완 완료. 5-10의 02는 11 결과 확인 분기만 추가했다.
- **작성 완료 기준:** 고정 상태ID·표시, 보관/삭제, 템플릿 전체 저장·일괄 복사. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 초대 사용자의 링크·목 직접 적용·서버 권한 차이, 초기 표시·동시 편집, 비활성 원 결과와 두 판본, 항목 취소·파일 독립성·복사 전체 원자성·시간 과거 참조. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** [기존 질문별 시점과 Q-003 적용 권한 충돌](OPEN_QUESTIONS.md#tasks-5-11). 5-12 시간 저장과 정리는 실행 경합 검증 잔여, 5-29에서 현재 ACTIVE 작업의 활동만 대조했다. 사본에서 원본을 가리키는 필수 FK와 자동 파기 강제 금지.

<a id="unit-5-12"></a>
### 5-12. 시간 기록·타이머 저장·보고

- **관련 요구:** [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-TSK-002](API_OUTLINE.md#api-req-tsk-002), [REQ-TSK-007](API_OUTLINE.md#api-req-tsk-007), [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010), [REQ-TIM-001](API_OUTLINE.md#api-req-tim-001), [REQ-TIM-002](API_OUTLINE.md#api-req-tim-002), [REQ-TIM-003](API_OUTLINE.md#api-req-tim-003) 및 협력 [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-INV-004](API_OUTLINE.md#api-req-inv-004), [REQ-SET-007](API_OUTLINE.md#api-req-set-007), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-TIME-01](COMMON/API-SPEC/TIME_API.md#api-time-01), [API-TIME-02](COMMON/API-SPEC/TIME_API.md#api-time-02).
- **객체·경계:** D06 TimeEntry·TimeSaveCommand와 DB 정렬 시퀀스. 기기 실행·보고·청구 snapshot 분리. NAV-003은 기간 합계, TIM-004·INV-004는 시간 원본 선택·검사 port, SET-007은 동일 계정·공간 실행 복귀만 참여한다.
- **선행·연결:** [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-9](#unit-5-9) · [5-10](#unit-5-10) · [5-11](#unit-5-11). 5-17/5-19의 청구·발송 연결; 서버 타이머 추적 기능 없음. TSK-007은 과거 시간 보존·작업 접근 종료 협력이다. 정리 전 TIME-01 직접 조회가 아니다. TSK-010은 [원본 변경 순번](COMMON/DB-SCHEMA/TASK.md#apply-generation)에 프로젝트 시간 최초 추가가 같은 T로 참여한다. 템플릿 적용에서 TIME HTTP를 호출하지 않는다.
- **산출물 정본:** [TIME 01·02](COMMON/API-SPEC/TIME_API.md#time-wire) · [TIME.md](COMMON/DB-SCHEMA/TIME.md#time-ownership) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-12-draft-20261226) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-12-review-20261226). 5-12 별도 검토·보완 완료. 계약 draft.
- **작성 완료 기준:** 수동/타이머 확정·초/요율/금액·청구 필터·historicalSummary. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 미입력 요율/0, taskName/taskTitle/링크 가능, 원본 불변, 다른 제출 키의 동일 실행, 현재 권한과 과거 결과, 미확정 실행 보존, 날짜 경계·보고·협업 최소 투영, 작업 정리·템플릿 적용 순번과의 경합. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** 5-17/5-19의 청구·발송 연결; 서버 타이머 추적 기능 없음. 구체 미결은 [시간 미결](OPEN_QUESTIONS.md#time-5-12)을 참조하며 임의로 해소하지 않는다.

<a id="unit-5-13"></a>
### 5-13. 서비스·분류·카탈로그 복사

- **관련 요구:** [REQ-SVC-001](API_OUTLINE.md#api-req-svc-001), [REQ-SVC-002](API_OUTLINE.md#api-req-svc-002), [REQ-SVC-003](API_OUTLINE.md#api-req-svc-003), [REQ-PRO-002](API_OUTLINE.md#api-req-pro-002), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-SERVICE-01](COMMON/API-SPEC/SERVICE_API.md#api-service-01), [API-SERVICE-02](COMMON/API-SPEC/SERVICE_API.md#api-service-02), [API-SERVICE-03](COMMON/API-SPEC/SERVICE_API.md#api-service-03), [API-SERVICE-04](COMMON/API-SPEC/SERVICE_API.md#api-service-04), [API-SERVICE-05](COMMON/API-SPEC/SERVICE_API.md#api-service-05), [API-SERVICE-06](COMMON/API-SPEC/SERVICE_API.md#api-service-06).
- **객체·경계:** D07 공간 서비스·선택 분류·정적 자료·의도 결과. 선택 시점·문서 확정·전달 snapshot을 구분한다.
- **선행·연결:** [5-1](#unit-5-1) · [5-4](#unit-5-4). 5-6~12의 결과 복구·정밀도 경계 적용. [5-14](#unit-5-14)·[5-17](#unit-5-17)에서 문서 권한·사본·상한 재확인.
- **산출물 정본:** [SERVICE_API.md](COMMON/API-SPEC/SERVICE_API.md) · [SERVICE.md](COMMON/DB-SCHEMA/SERVICE.md). [5-13 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-13-review-20261226) · draft.
- **작성 완료 기준:** 재사용 단가·서비스 수정/삭제·독립 복사. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 출처 분류의 동시 최초 생성, 승인 판본 전환과 반복 복사, 삭제 뒤 원 결과, 제안 현재값·청구 초안의 출처 검증과 금액 상한, 타 공간·다른 행·옛 소속·복귀 경합.
- **미결·차단:** [적용 시점](OPEN_QUESTIONS.md#service-5-13). Q-010 현행 채택 유지. 제거된 Product를 자동 이행하지 않는다.

<a id="unit-5-14"></a>
### 5-14. 제안서 작성·표현·전달·상태

- **관련 요구:** [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001), [REQ-PRO-002](API_OUTLINE.md#api-req-pro-002), [REQ-PRO-003](API_OUTLINE.md#api-req-pro-003), [REQ-PRO-004](API_OUTLINE.md#api-req-pro-004), [REQ-PRO-005](API_OUTLINE.md#api-req-pro-005). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-DOCUMENT-01](COMMON/API-SPEC/DOCUMENT_API.md#api-document-01), [API-DOCUMENT-02](COMMON/API-SPEC/DOCUMENT_API.md#api-document-02), [API-DOCUMENT-03](COMMON/API-SPEC/DOCUMENT_API.md#api-document-03), [API-DOCUMENT-04](COMMON/API-SPEC/DOCUMENT_API.md#api-document-04), [API-DOCUMENT-05](COMMON/API-SPEC/DOCUMENT_API.md#api-document-05), [API-DOCUMENT-06](COMMON/API-SPEC/DOCUMENT_API.md#api-document-06).
- **객체·경계:** D08 Proposal·ProposalPackage·ProposalDelivery·ProposalDeliveryAttempt·ProposalCommand. 본문/표현과 전달/상태의 접점을 같은 판본과 전달별 불변 자료로 대조했다.
- **선행·연결:** [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-13](#unit-5-13). 5-2·3 인증·회수, 5-10~12 정밀도와 복구 기준도 적용한다. 5-15·16·17·19·29의 독립 책임은 유지한다.
- **산출물 정본:** [DOCUMENT_API.md 01~06](COMMON/API-SPEC/DOCUMENT_API.md#proposal-wire) · [PROPOSAL.md](COMMON/DB-SCHEMA/PROPOSAL.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-14-draft-20261226) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-14-review-20261227). 5-14 별도 검토·보완 완료 · draft. 07~09와 설정 DB는 [5-15](#unit-5-15)에서 구분한다.
- **작성 완료 기준:** 선저장·패키지·표지·전달 의도·수락/만료/보관. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 항목별 저장 범위·외부 전달 결과·원본 가격/브랜드 복사. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** [5-14 결정·검증 시점](OPEN_QUESTIONS.md#proposal-5-14). Q-011 현재 동작 유지, Q-027 메일 공급자·실행 조건 미확정. 내부 수락을 고객 서명으로 확대하지 않는다.

<a id="unit-5-15"></a>
### 5-15. 제안 리마인더·후속 규칙

- **관련 요구:** [REQ-PRO-006](API_OUTLINE.md#api-req-pro-006). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-DOCUMENT-07](COMMON/API-SPEC/DOCUMENT_API.md#api-document-07), [API-DOCUMENT-08](COMMON/API-SPEC/DOCUMENT_API.md#api-document-08), [API-DOCUMENT-09](COMMON/API-SPEC/DOCUMENT_API.md#api-document-09).
- **객체·경계:** D08 ProposalAutomationSettings·ProposalAutomationRule 신규, ProposalCommand 설정 분기 확장. Proposal 본문·발신 판본과 독립. D11 유형 원본은 5-24 소유.
- **선행·연결:** [5-1](#unit-5-1) · [5-14](#unit-5-14). 5-2~4 계정·소속과 5-9 프로젝트 접근, 기존 결과 복구 적용. [5-24](#unit-5-24)는 유형 선택지·유형 키 보존과 같은 T의 가용성 검사를 재확인한다.
- **산출물 정본:** [DOCUMENT_API.md 07~09](COMMON/API-SPEC/DOCUMENT_API.md#automation-wire) · [PROPOSAL.md 7~9절과 4절 확장](COMMON/DB-SCHEMA/PROPOSAL.md#proposal-automation) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-15-draft-20261227) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-15-review-20261227). **5-15 별도 검토·보완 완료** · draft.
- **작성 완료 기준:** 독립 저장·설정 판본·유형 재검사·원 결과 복구와 공통 기준, 정본·대응표 대조. 5-16 상세는 포함하지 않는다.
- **별도 검토 집중점:** 일반 멤버 읽기·보관과 미결 전달, 원문 175자, 동시 최초 저장, 입력 수정과 이전 결합 종료, 201 소실·재조회 실패 후 취소, 유형 가용성과 삭제 경합. 원 키의 단순 마감과 교체 종료, 두 조회의 시점 차이와 취소, Actor 불명과 보관 후 원 결과를 포함한다.
- **미결·차단:** [결정과 검증 시점](OPEN_QUESTIONS.md#proposal-5-15). 설정 자체는 실제 발송·예약·자동화 경로를 요구하지 않는다.

<a id="unit-5-16"></a>
### 5-16. 계약 작성·전환·작성자 서명

- **관련 요구:** [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-CON-001](API_OUTLINE.md#api-req-con-001), [REQ-CON-002](API_OUTLINE.md#api-req-con-002), [REQ-CON-003](API_OUTLINE.md#api-req-con-003), [REQ-CON-004](API_OUTLINE.md#api-req-con-004). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-DOCUMENT-10](COMMON/API-SPEC/DOCUMENT_API.md#api-document-10), [API-DOCUMENT-11](COMMON/API-SPEC/DOCUMENT_API.md#api-document-11), [API-DOCUMENT-12](COMMON/API-SPEC/DOCUMENT_API.md#api-document-12), [API-DOCUMENT-13](COMMON/API-SPEC/DOCUMENT_API.md#api-document-13).
- **객체·경계:** D08 Contract와 ContractCommand. 서명 0..1과 원문·조건은 단일 계약 소유, SOW·BRAND는 5-5의 독립 참조다.
- **선행·연결:** [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9). 외부 고객 전자서명·실제 법적 효력 확대 금지; 보존 조건.
- **산출물 정본:** [DOCUMENT_API.md 10~13](COMMON/API-SPEC/DOCUMENT_API.md#contract-transport) · [CONTRACT.md](COMMON/DB-SCHEMA/CONTRACT.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-16-draft-20261227). **[5-16 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-16-review-20261227)** · draft.
- **작성 완료 기준:** 작성 조건·유형 전환·본인 서명 기록. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 사용자별 가이드·읽기/편집·서명 시점과 자격 보호. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** 외부 고객 전자서명·실제 법적 효력 확대 금지; 보존 조건. 구체 미결은 [적용 기준](OPEN_QUESTIONS.md#contract-5-16)을 참조하며 임의로 해소하지 않는다.

<a id="unit-5-17"></a>
### 5-17. 청구 편집·서비스·시간 snapshot

- **관련 요구:** [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-INV-001](API_OUTLINE.md#api-req-inv-001), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-INV-004](API_OUTLINE.md#api-req-inv-004), [REQ-INV-005](API_OUTLINE.md#api-req-inv-005), [REQ-INV-006](API_OUTLINE.md#api-req-inv-006), [REQ-INV-007](API_OUTLINE.md#api-req-inv-007), [REQ-INV-008](API_OUTLINE.md#api-req-inv-008), [REQ-PRJ-002](API_OUTLINE.md#api-req-prj-002), 협력 [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-INVOICE-01](COMMON/API-SPEC/INVOICE_API.md#api-invoice-01), [API-INVOICE-02](COMMON/API-SPEC/INVOICE_API.md#api-invoice-02), [API-INVOICE-03](COMMON/API-SPEC/INVOICE_API.md#api-invoice-03), [API-INVOICE-04](COMMON/API-SPEC/INVOICE_API.md#api-invoice-04), [API-INVOICE-05](COMMON/API-SPEC/INVOICE_API.md#api-invoice-05), [API-INVOICE-06](COMMON/API-SPEC/INVOICE_API.md#api-invoice-06).
- **객체·경계:** D09 Invoice·InvoiceNumberCounter·InvoiceItem·InvoiceTimeSnapshot·InvoiceTimePreparation·InvoiceCommand. D06 읽기, D14 기본값/표시, D16 자산·의도 협력. 전달·입금 상세는 5-19 소유.
- **선행·연결:** [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-12](#unit-5-12) · [5-13](#unit-5-13). 5-18 기본값 공급 반영, 5-19 발송·입금과 재대조, 외부 결과 조건 잔여. 원본 billed 변경 금지.
- **산출물 정본:** [INVOICE_API.md 01~06](COMMON/API-SPEC/INVOICE_API.md#invoice-wire) · [INVOICE.md](COMMON/DB-SCHEMA/INVOICE.md) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-17-draft-20261227) · [5-17 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-17-review-20261227) · draft.
- **작성 완료 기준:** 생성·전체 편집·시간 선택 준비·금액/revision. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 준비는 저장 아님·취소·동일 문서 중복·원시 초/금액. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** 5-18 기본값 공급 반영, 5-19 발송·입금과 재대조, 외부 결과 조건 잔여. 원본 billed 변경 금지. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다.

<a id="unit-5-18"></a>
### 5-18. 청구 기본값·공간 표시 설정

- **관련 요구:** [REQ-INV-005](API_OUTLINE.md#api-req-inv-005), [REQ-INV-006](API_OUTLINE.md#api-req-inv-006), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002), [REQ-INV-001](API_OUTLINE.md#api-req-inv-001), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-AUTH-001](API_OUTLINE.md#api-req-auth-001), [REQ-AUTH-002](API_OUTLINE.md#api-req-auth-002), [REQ-AUTH-004](API_OUTLINE.md#api-req-auth-004). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-INVOICE-07](COMMON/API-SPEC/INVOICE_API.md#api-invoice-07), [API-INVOICE-08](COMMON/API-SPEC/INVOICE_API.md#api-invoice-08), [API-INVOICE-09](COMMON/API-SPEC/INVOICE_API.md#api-invoice-09).
- **객체·경계** D14 InvoiceDefaults·InvoicePresentation·InvoiceSettingWrite. D09의 03 T1 사본·02 현재 표현과 5-19 전달 시점 인계. 5-18 별도 검토·보완 완료.
- **선행·연결** [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-3](#unit-5-3) · [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-17](#unit-5-17). 청구 5개 외 AUTH 3개는 일반 가입(02·04 signup·09 확인 완료)의 W 초기 공급에만 배정한다. 조회·저장용 HTTP를 가입에 추가하지 않는다. 실제 징수·첨부 인가 변경 없음.
- **산출물 정본** [INVOICE_API 07~09](COMMON/API-SPEC/INVOICE_API.md#invoice-settings-wire) · [INVOICE_SETTINGS](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md) · [작성·점검](EXECUTION_PLAN.md#stage5-18-draft-20261227) · [별도 검토](EXECUTION_PLAN.md#stage5-18-review-20261227). 10~12는 5-19, 13~16은 [5-20](#unit-5-20) 소유다.
- **작성 완료 기준:** 새 청구에 복사할 기본값과 기존 미리보기도 읽는 표시 설정. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 별도 revision·null/공란/0·현재 설정/시점값 구분. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단** [초기 공급 근거·역할 대응·보존·실행 조건](OPEN_QUESTIONS.md#stage5-18-open). 기존 채택 범위는 유지한다.

<a id="unit-5-19"></a>
### 5-19. 청구 전달·예약 취소·입금

- **관련 요구:** [REQ-INV-007](API_OUTLINE.md#api-req-inv-007), [REQ-INV-008](API_OUTLINE.md#api-req-inv-008), [REQ-LED-002](API_OUTLINE.md#api-req-led-002), [REQ-INV-004](API_OUTLINE.md#api-req-inv-004), 협력 [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-PRJ-002](API_OUTLINE.md#api-req-prj-002), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-INV-001](API_OUTLINE.md#api-req-inv-001), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-INVOICE-10](COMMON/API-SPEC/INVOICE_API.md#api-invoice-10), [API-INVOICE-11](COMMON/API-SPEC/INVOICE_API.md#api-invoice-11), [API-INVOICE-12](COMMON/API-SPEC/INVOICE_API.md#api-invoice-12).
- **객체·경계:** D09 InvoiceDelivery·InvoiceDeliveryTime·InvoiceDeliveryAttempt·InvoiceReceipt와 Invoice·InvoiceCommand 확장. 02 결과는 5-17 소유 유지. 고객·프로젝트·문서 잔액과 편집 가능 상태, 대시보드 활동은 내부 협력이다. 제안과 청구가 사용하는 DELIVERY 소유 ID는 5-5 공통 선점 규칙을 적용한다.
- **선행·연결:** [5-1](#unit-5-1) · [5-5](#unit-5-5) · [5-8](#unit-5-8) · [5-12](#unit-5-12) · [5-17](#unit-5-17) · [5-18](#unit-5-18). 발송본 파일 선택·보존 및 Q-027 메일·예약 실행 조건, [5-20 카드 검사](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md#card-port)와 변경 경합 대조, 장부 5-25 투영은 후행 재확인. 현행 전달은 표시 설정 미소비라 INV-007의 5-18 배정 없음. Q-027에서 실제 사용 확정 시 02 preview 확인·T2 동결과 5-18 배정을 함께 재확인한다.
- **산출물 정본:** [10~12·02 결과](COMMON/API-SPEC/INVOICE_API.md#invoice-actions) · [D09 9~12절](COMMON/DB-SCHEMA/INVOICE.md#invoice-fulfilment) · [5-19 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-19-review-20261227) · draft.
- **작성 완료 기준:** 동시 발송의 시간 충돌·취소 범위·입금 원자 확정. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 응답 소실 중복 발송/입금·원본시간 불변·잔액 일치. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** Q-027 메일·예약 실행 조건, 5-20 카드 설정·5-25 장부 투영 연결은 별도 검토를 거쳤고 실제 연동·계약 확정은 대기한다. subscription 수동 입금은 현행 미지원이며 새로운 결제 API를 추가하지 않는다.

<a id="unit-5-20"></a>
### 5-20. 온라인 수납 연결·카드 설정

- **관련 요구:** [REQ-INV-006](API_OUTLINE.md#api-req-inv-006), [REQ-INV-009](API_OUTLINE.md#api-req-inv-009), [REQ-INV-001](API_OUTLINE.md#api-req-inv-001), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-INV-007](API_OUTLINE.md#api-req-inv-007), [REQ-INV-008](API_OUTLINE.md#api-req-inv-008). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-INVOICE-13](COMMON/API-SPEC/INVOICE_API.md#api-invoice-13), [API-INVOICE-14](COMMON/API-SPEC/INVOICE_API.md#api-invoice-14), [API-INVOICE-15](COMMON/API-SPEC/INVOICE_API.md#api-invoice-15), [API-INVOICE-16](COMMON/API-SPEC/INVOICE_API.md#api-invoice-16).
- **객체·경계:** D09 수납 연결/시도/카드 활성 설정.
- **선행·연결** [5-1](#unit-5-1) · [5-3](#unit-5-3) · [5-4](#unit-5-4) · [5-17](#unit-5-17). 5-2 세션 세대, 5-18 표시 분리, 5-19의 구독형 카드 검사와 변경 순서를 대조했다. [실제 경로](OPEN_QUESTIONS.md#payment-open)는 조건부다.
- **산출물 정본** [INVOICE_API 13~16](COMMON/API-SPEC/INVOICE_API.md#payment-wire) · [PAYMENT_CONNECTION](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md) · [5-20 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](EXECUTION_PLAN.md#stage5-20-review-20261227) · draft.
- **작성 완료 기준:** 제공자 연결 시도·진행/취소·설정. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 실행/실패/결과 불명·비밀자료 최소화·공간 권한. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** 실제 공급자·KYC/카드 취급 확정 전 조건부; 현재 없는 고객 결제 API 추가 금지. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다.

<a id="unit-5-21"></a>
### 5-21. 내부 폼 작성·게시·공유

- **관련 요구:** [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-FRM-001](API_OUTLINE.md#api-req-frm-001), [REQ-FRM-002](API_OUTLINE.md#api-req-frm-002), [REQ-FRM-003](API_OUTLINE.md#api-req-frm-003), [REQ-FRM-004](API_OUTLINE.md#api-req-frm-004), [REQ-FRM-005](API_OUTLINE.md#api-req-frm-005), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-FORM-01](COMMON/API-SPEC/FORM_API.md#api-form-01), [API-FORM-02](COMMON/API-SPEC/FORM_API.md#api-form-02), [API-FORM-03](COMMON/API-SPEC/FORM_API.md#api-form-03), [API-FORM-04](COMMON/API-SPEC/FORM_API.md#api-form-04), [API-FORM-05](COMMON/API-SPEC/FORM_API.md#api-form-05), [API-FORM-06](COMMON/API-SPEC/FORM_API.md#api-form-06).
- **객체·경계:** D10 Form·FormContent(질문·선택지)·FormSettings·FormPublication·FormShare·FormShareLease·FormShareEvidence·FormCommand. 파일 객체/참조는 5-5, 응답 원본은 5-22.
- **선행·연결:** [5-1](#unit-5-1) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-8](#unit-5-8) · [5-9](#unit-5-9). 5-2~4 자격·소속, 5-14~20 편집·접수·복구 기준을 대조했다. 5-22의 공개 제출·응답과 대조했다. 5-29에서 폼 생성과 공유 사건의 홈/지정 프로젝트 범위를 대조했다.
- **산출물 정본:** [FORM_API.md](COMMON/API-SPEC/FORM_API.md); DB [FORM.md](COMMON/DB-SCHEMA/FORM.md) (5-21 내부 영역 01~06 별도 검토·보완 완료, 07~12는 5-22 별도 검토·보완 완료). API별 상태와 관련 객체의 소유 단위를 표시한다.
- **작성 완료 기준:** 내용·설정 독립 저장과 게시 snapshot·메일 공유. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 게시 시 저장본 결합·버전·공유 선저장과 고객/프로젝트 관계. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** [Q-016·027 등](OPEN_QUESTIONS.md#form-open)의 실제 파일·봇 검증과 공유 공급자 조건, 5-22의 제한 자격·저장소와 공급자 실검증. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다.

<a id="unit-5-22"></a>
### 5-22. 공개 폼 제출·접수 복구·응답

- **관련 요구:** [REQ-FRM-004](API_OUTLINE.md#api-req-frm-004), [REQ-FRM-006](API_OUTLINE.md#api-req-frm-006), [REQ-FRM-007](API_OUTLINE.md#api-req-frm-007), [REQ-FRM-008](API_OUTLINE.md#api-req-frm-008), [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-FORM-07](COMMON/API-SPEC/FORM_API.md#api-form-07), [API-FORM-08](COMMON/API-SPEC/FORM_API.md#api-form-08), [API-FORM-09](COMMON/API-SPEC/FORM_API.md#api-form-09), [API-FORM-10](COMMON/API-SPEC/FORM_API.md#api-form-10), [API-FORM-11](COMMON/API-SPEC/FORM_API.md#api-form-11), [API-FORM-12](COMMON/API-SPEC/FORM_API.md#api-form-12).
- **객체·경계:** D10 5-21 게시 P·공유 H 참조, 5-22 원 의도 U·세대 G·응답 R과 최소 접수, 5-21 K의 DELETE_RESPONSE 최초 결합·결과 확장. D16은 5-5의 FORM_ANSWER/ANSWER 협력이다.
- **선행·연결:** [5-1](#unit-5-1) · [5-3](#unit-5-3) · [5-5](#unit-5-5) · [5-21](#unit-5-21). 제출 proof/보존·captcha 실제 조건; 공개 입력 이메일은 신원 증명 아님.
- **산출물 정본:** [FORM_API.md 07~12](COMMON/API-SPEC/FORM_API.md#public-outline) · [FORM.md 7~8절](COMMON/DB-SCHEMA/FORM.md#public-data) · [작성·자체 점검](EXECUTION_PLAN.md#stage5-22-draft-20261227) · [별도 검토](EXECUTION_PLAN.md#stage5-22-review-20261227). 5-22 별도 검토·보완 완료. draft.
- **작성 완료 기준:** 공개 읽기·proof 문맥·응답 snapshot·내부 조회/삭제·접수 확인. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 재제출/응답 소실·타인 접수 조회·삭제 후 재시도 부활 방지. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다. 12의 이전 세대 종료·발급 응답 유실, 실제 CAPTCHA 일회성, 09 출처 인가와 10/11의 결과 분리를 특히 확인한다.
- **미결·차단:** [결정과 잔여](OPEN_QUESTIONS.md#submission-open). 5-29는 현재 권한의 미삭제 응답 활동만 포함한다.

<a id="unit-5-23"></a>
### 5-23. 캘린더 연결·선택

- **관련 요구:** [REQ-SCH-001](API_OUTLINE.md#api-req-sch-001), [REQ-SCH-002](API_OUTLINE.md#api-req-sch-002), [REQ-SCH-003](API_OUTLINE.md#api-req-sch-003). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-SCHEDULING-01](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-01), [API-SCHEDULING-02](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-02), [API-SCHEDULING-03](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-03), [API-SCHEDULING-08](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-08).
- **객체·경계:** D11 연결 시도/복수 연결/캘린더 선택. SCH-002 신규 기본값과 SCH-003 포함 달력 후보 공급까지. 유형 저장은 5-24.
- **선행·연결:** [5-1](#unit-5-1) · [5-3](#unit-5-3) · [5-4](#unit-5-4). [작성·자체 점검](EXECUTION_PLAN.md#stage5-23-draft-20261228) 및 [별도 검토·보완](EXECUTION_PLAN.md#stage5-23-review-20261228) 완료. [공급자·보존 조건](OPEN_QUESTIONS.md#calendar-open) 유지.
- **산출물 정본:** [SCHEDULING_API.md](COMMON/API-SPEC/SCHEDULING_API.md) · [DB](COMMON/DB-SCHEMA/SCHEDULING.md) (5-23 연결 검토 완료, 5-24 유형 별도 검토·보완 완료). API별 상태와 관련 객체의 소유 단위를 표시한다.
- **작성 완료 기준:** 공급자 연결·취소·연결별 선택 독립 저장. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** connectionId 범위·같은 선택 no-op·다른 연결 불변. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** 공급자/토큰 보존 조건;5-24 신규 유형 기본값과 연결. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다.

<a id="unit-5-24"></a>
### 5-24. 예약 유형·가용 시간·공개 슬롯

**5-24 별도 검토·보완 완료** · [D11](COMMON/DB-SCHEMA/SCHEDULING.md#event-source) · [조회·편집·공개](COMMON/API-SPEC/SCHEDULING_API.md#event-wire) · [자체 점검](EXECUTION_PLAN.md#stage5-24-write). [별도 검토·보완](EXECUTION_PLAN.md#stage5-24-review)에서 제안 참조·위임·공개 표시·전체 교체·명령 복구와 DST를 재대조했다. 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지. 계약은 draft다.

- **관련 요구:** [REQ-PRO-006](API_OUTLINE.md#api-req-pro-006), [REQ-SCH-002](API_OUTLINE.md#api-req-sch-002), [REQ-SCH-003](API_OUTLINE.md#api-req-sch-003), [REQ-SCH-004](API_OUTLINE.md#api-req-sch-004), [REQ-SCH-005](API_OUTLINE.md#api-req-sch-005). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-SCHEDULING-04](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-04), [API-SCHEDULING-05](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-05), [API-SCHEDULING-06](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-06), [API-SCHEDULING-07](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-07).
- **객체·경계:** D11 EventType·EventTypeCalendar·EventTypeCommand. 요일/제외/고급/브랜드는 유형 단위, 로고는 D16의 현재 참조, 공개 슬롯은 계산 투영이다.
- **선행·연결:** [5-1](#unit-5-1) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-23](#unit-5-23) 및 [5-15](#unit-5-15) 제안 선택지와 규칙 참조. 01·08의 기본값과 04~07의 명시한 유형 값을 분리한다.
- **산출물 정본:** [SCHEDULING_API.md](COMMON/API-SPEC/SCHEDULING_API.md) · [DB](COMMON/DB-SCHEMA/SCHEDULING.md) (5-23 연결 검토 완료, 5-24 유형 별도 검토·보완 완료). API별 상태와 관련 객체의 소유 단위를 표시한다.
- **작성 완료 기준:** wall-time/IANA·단위·비활성 입력·포함 캘린더 보존. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 첫 연결 기본값·기존유형 불변·DST/공개 투영. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **미결·차단:** 예약 확정은 범위 밖이다. [현행 한계](OPEN_QUESTIONS.md#q524)의 위임·실제 busy, 보존과 파기, 시간대·실환경·부하 검증을 유지한다.

<a id="unit-5-25"></a>
### 5-25. 장부 조회·수동 수입·입금 투영

**5-25 별도 검토·보완 완료** · [D12](COMMON/DB-SCHEMA/LEDGER.md) · [조회·설정·추가·삭제](COMMON/API-SPEC/LEDGER_API.md#api-ledger-01) · [자체 점검](EXECUTION_PLAN.md#stage5-25-write) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-25-review). 5-26의 분류 생성과 5-25의 기존 분류 조회를 함께 배정했다. draft.

- **관련 요구:** [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-LED-001](API_OUTLINE.md#api-req-led-001), [REQ-LED-002](API_OUTLINE.md#api-req-led-002), [REQ-LED-003](API_OUTLINE.md#api-req-led-003), [REQ-LED-004](API_OUTLINE.md#api-req-led-004), [REQ-LED-005](API_OUTLINE.md#api-req-led-005), [REQ-LED-006](API_OUTLINE.md#api-req-led-006), [REQ-LED-007](API_OUTLINE.md#api-req-led-007), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-INV-008](API_OUTLINE.md#api-req-inv-008). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-LEDGER-01](COMMON/API-SPEC/LEDGER_API.md#api-ledger-01), [API-LEDGER-02](COMMON/API-SPEC/LEDGER_API.md#api-ledger-02), [API-LEDGER-03](COMMON/API-SPEC/LEDGER_API.md#api-ledger-03), [API-LEDGER-04](COMMON/API-SPEC/LEDGER_API.md#api-ledger-04).
- **객체·경계:** D12의 ManualIncome·LedgerDisplaySetting·LedgerCommand 소유. 입금은 5-19 조회 투영, 비용·분류·증빙 조회는 5-26·5-5와 협력. CSV는 [5-27](#unit-5-27)이 K와 01 result에 추가한 두 작업을 참조한다.
- **선행·연결:** [5-1](#unit-5-1) · [5-5](#unit-5-5) · [5-9](#unit-5-9) · [5-19](#unit-5-19). 5-26 비용 상세 영수증과 집계와 재대조; 조회가 기존 표본을 실거래로 합성하지 않음.
- **산출물 정본:** [LEDGER_API.md](COMMON/API-SPEC/LEDGER_API.md) 01~04 · [LEDGER.md](COMMON/DB-SCHEMA/LEDGER.md). 작성 당시 윤곽으로 남긴 05~08은 [5-26](#unit-5-26), 09~12는 [5-27](#unit-5-27)에서 각각 상세화·별도 검토했다.
- **작성 완료 기준:** 전체 집계·개인 비용 표시·수동 수입 생성/삭제. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** receipt 수입 중복 생성 금지·필터/페이지/통화·잠금. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다. 수입은 단일 표에서 연속 조회하며 전체 합계와 분리한다. 5-19는 LED-002에 원본을 공급하고 12의 직접 호출은 INV-008에 귀속한다.
- **미결·차단:** 5-26 비용 집계와 재대조; 조회가 기존 표본을 실거래로 합성하지 않음. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다.

<a id="unit-5-26"></a>
### 5-26. 비용·분류·일괄 변경

**5-26 별도 검토·보완 완료** · [작성·자체 점검](EXECUTION_PLAN.md#stage5-26-write) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-26-review) · [차단 범위](OPEN_QUESTIONS.md#stage5-26-open) · draft.

- **관련 요구:** [REQ-LED-003](API_OUTLINE.md#api-req-led-003), [REQ-LED-004](API_OUTLINE.md#api-req-led-004), [REQ-LED-005](API_OUTLINE.md#api-req-led-005). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-LEDGER-05](COMMON/API-SPEC/LEDGER_API.md#api-ledger-05), [API-LEDGER-06](COMMON/API-SPEC/LEDGER_API.md#api-ledger-06), [API-LEDGER-07](COMMON/API-SPEC/LEDGER_API.md#api-ledger-07), [API-LEDGER-08](COMMON/API-SPEC/LEDGER_API.md#api-ledger-08).
- **객체·경계:** D12 비용/분류/참조/첨부. Expense·ExpenseCategory·ExpenseCommandTarget, 5-25 LedgerCommand 확장과 01 result 연계, 5-5의 현행 참조 재사용.
- **선행·연결:** [5-1](#unit-5-1) · [5-5](#unit-5-5) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-25](#unit-5-25). Q-018은 개별 해제·일괄 유지를 적용한다. 공통 CHECK로 통합하지 않는다. 통일을 요청할 때만 정책을 결정한다.
- **산출물 정본:** [LEDGER_API.md 05~08](COMMON/API-SPEC/LEDGER_API.md#expense-write) · [EXPENSE.md](COMMON/DB-SCHEMA/EXPENSE.md). 09~12는 [5-27](#unit-5-27)에서 별도 검토·보완했다.
- **작성 완료 기준:** 개별 저장·개인 전환·분류·전체 대상 일괄 확정. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** Q-018 개별/일괄 관계 차이·billed/reimbursed 잠금·각 revision. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다. 전체 편집 원본·숨은 연결 해제, 수신 후 프로젝트 변경, 분류 0건, 겹친 08의 전원 판·최초 결과·지연 재개와 01 최종 검사를 확인한다.
- **미결·차단:** Q-018은 개별 해제·일괄 유지를 적용한다. 공통 CHECK로 통합하지 않는다. 통일을 요청할 때만 정책을 결정한다. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다. 초기 잠금 사전 공급·일반 소속 재무 승인·실제 파일 저장소·보존·대량 처리 검증을 별도로 남긴다.

<a id="unit-5-27"></a>
### 5-27. 비용 CSV 내보내기·반입

**5-27 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [작성·자체 점검](EXECUTION_PLAN.md#stage5-27-write) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-27-review) · draft.

- **관련 요구:** [REQ-LED-006](API_OUTLINE.md#api-req-led-006), [REQ-LED-007](API_OUTLINE.md#api-req-led-007). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-LEDGER-09](COMMON/API-SPEC/LEDGER_API.md#api-ledger-09), [API-LEDGER-10](COMMON/API-SPEC/LEDGER_API.md#api-ledger-10), [API-LEDGER-11](COMMON/API-SPEC/LEDGER_API.md#api-ledger-11), [API-LEDGER-12](COMMON/API-SPEC/LEDGER_API.md#api-ledger-12).
- **객체·경계:** D12 ExpenseExport·ExpenseExportRow·ExpenseImport·ExpenseImportRow. 5-25 LedgerCommand·01 result 확장, 5-26 Expense의 IMPORT 판 0과 1대1. 5-25의 API 소유권은 유지한다.
- **선행·연결:** [5-1](#unit-5-1) · [5-4](#unit-5-4) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-25](#unit-5-25) · [5-26](#unit-5-26). 5-5 수신/자료 G06와 분리, 5-29에는 표시·기간·통화별 현재 권한과 갱신만 인계한다.
- **산출물 정본:** [LEDGER_API.md 09~12](COMMON/API-SPEC/LEDGER_API.md#csv-contract) · [결과](COMMON/API-SPEC/LEDGER_API.md#csv-result) · [EXPENSE_IMPORT_EXPORT.md](COMMON/DB-SCHEMA/EXPENSE_IMPORT_EXPORT.md).
- **작성 완료 기준:** 조건 고정 내보내기와 전체 검증·반입 결과 복구. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 행 오류·중복 의도·부분 저장 방지·파일 형식/보안. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다. 0건 증거, 두 시점의 접근, 여러 줄 이름 보존, 지연 T2와 실제 전집합·순번 대사, 대용량 재검사 비용을 집중 확인한다.
- **미결·차단:** [정책·보존·실행 증거](OPEN_QUESTIONS.md#stage5-27-open). 보기와 반입만, 파일 다운로드·외부 전달 없음.

<a id="unit-5-28"></a>
### 5-28. 제품 구독·구매·해지·의견

**5-28 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [작성·자체 점검](EXECUTION_PLAN.md#stage5-28-write) · [별도 검토·보완](EXECUTION_PLAN.md#stage5-28-review) · [미결](OPEN_QUESTIONS.md#stage5-28-open) · draft.

- **관련 요구:** [REQ-SUB-001](API_OUTLINE.md#api-req-sub-001), [REQ-SUB-002](API_OUTLINE.md#api-req-sub-002), [REQ-SUB-003](API_OUTLINE.md#api-req-sub-003), [REQ-SUB-004](API_OUTLINE.md#api-req-sub-004). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-SUBSCRIPTION-01](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-01), [API-SUBSCRIPTION-02](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-02), [API-SUBSCRIPTION-03](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-03), [API-SUBSCRIPTION-04](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-04), [API-SUBSCRIPTION-05](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-05), [API-SUBSCRIPTION-06](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-06), [API-SUBSCRIPTION-07](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-07), [API-SUBSCRIPTION-08](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-08).
- **객체·경계:** D13 제품 구독/구매/영수증/해지/의견.
- **선행·연결:** [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-3](#unit-5-3) · [5-4](#unit-5-4) · [5-7](#unit-5-7). Q-021/027 실제 가격/결제 공급자. 구매/조회와 해지/의견을 각각 대조한 뒤 한 단위로 다시 연결했다. 5-2 로그인 세대, 5-17~20 청구 분리, 5-21~27 외부 효과·복구 조건을 참조한다.
- **산출물 정본:** [SUBSCRIPTION_API.md](COMMON/API-SPEC/SUBSCRIPTION_API.md); DB [SUBSCRIPTION.md](COMMON/DB-SCHEMA/SUBSCRIPTION.md). API별 상태와 관련 객체의 소유 단위를 표시한다.
- **작성 완료 기준:** 구매 의도/외부 승인·확정·해지 예약·의견 별도 저장. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 중복 결제·결과 불명·기간 말 해지와 현재 사용권·의견 실패. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다. 두 Owner의 구매 선점·외부 허가 직후 장애·주문 폐쇄 증거·세대 상실·답변 파기·예약 기한을 다시 대입한다.
- **미결·차단:** Q-021/027 실제 가격/결제 공급자. [판매·인가·대사·보존](OPEN_QUESTIONS.md#stage5-28-open)의 확인 전 실연동 차단. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다.

<a id="unit-5-29"></a>
### 5-29. 업무 검색·대시보드·독립 API 없는 요구

- **관련 요구:** [REQ-PUB-001](API_OUTLINE.md#api-req-pub-001), [REQ-PUB-002](API_OUTLINE.md#api-req-pub-002), [REQ-PUB-003](API_OUTLINE.md#api-req-pub-003), [REQ-PUB-004](API_OUTLINE.md#api-req-pub-004), [REQ-PUB-005](API_OUTLINE.md#api-req-pub-005), [REQ-PUB-006](API_OUTLINE.md#api-req-pub-006), [REQ-PUB-007](API_OUTLINE.md#api-req-pub-007), [REQ-PUB-008](API_OUTLINE.md#api-req-pub-008), [REQ-PUB-009](API_OUTLINE.md#api-req-pub-009), [REQ-PUB-010](API_OUTLINE.md#api-req-pub-010), [REQ-PUB-011](API_OUTLINE.md#api-req-pub-011), [REQ-PUB-012](API_OUTLINE.md#api-req-pub-012), [REQ-NAV-002](API_OUTLINE.md#api-req-nav-002), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-NAV-004](API_OUTLINE.md#api-req-nav-004), [REQ-LED-008](API_OUTLINE.md#api-req-led-008), [REQ-SET-006](API_OUTLINE.md#api-req-set-006), [REQ-SET-008](API_OUTLINE.md#api-req-set-008), [REQ-BEN-001](API_OUTLINE.md#api-req-ben-001), [REQ-BEN-002](API_OUTLINE.md#api-req-ben-002), [REQ-BEN-003](API_OUTLINE.md#api-req-ben-003), [REQ-QUA-001](API_OUTLINE.md#api-req-qua-001), [REQ-QUA-002](API_OUTLINE.md#api-req-qua-002), [REQ-QUA-003](API_OUTLINE.md#api-req-qua-003), [REQ-QUA-004](API_OUTLINE.md#api-req-qua-004), [REQ-QUA-005](API_OUTLINE.md#api-req-qua-005), [REQ-QUA-006](API_OUTLINE.md#api-req-qua-006), [REQ-QUA-007](API_OUTLINE.md#api-req-qua-007), [REQ-QUA-008](API_OUTLINE.md#api-req-qua-008), [REQ-QUA-010](API_OUTLINE.md#api-req-qua-010), [REQ-QUA-011](API_OUTLINE.md#api-req-qua-011), [REQ-QUA-012](API_OUTLINE.md#api-req-qua-012), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006). 공통 품질 QUA-001~012는 해당되는 모든 단위의 수용 기준에 적용한다.
- **소유 API:** [API-NAV-02](COMMON/API-SPEC/NAV_API.md#api-nav-02), [API-NAV-03](COMMON/API-SPEC/NAV_API.md#api-nav-03).
- **객체·경계:** D15 읽기 투영/정적 자료/브라우저 상태.
- **선행·연결:** [5-1](#unit-5-1) · [5-2](#unit-5-2) · [5-4](#unit-5-4) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-10](#unit-5-10) · [5-11](#unit-5-11) · [5-12](#unit-5-12) · [5-14](#unit-5-14) · [5-16](#unit-5-16) · [5-17](#unit-5-17) · [5-19](#unit-5-19) · [5-21](#unit-5-21) · [5-22](#unit-5-22) · [5-24](#unit-5-24) · [5-25](#unit-5-25) · [5-26](#unit-5-26) · [5-27](#unit-5-27) · [5-28](#unit-5-28). User Web 한국어·일본어·영어 전환과 복귀를 확인한다. 음성 검증 제외는 아래 미결·차단을 따른다.
- **산출물 정본:** [NAV_API.md](COMMON/API-SPEC/NAV_API.md); DB [READ_MODELS.md](COMMON/DB-SCHEMA/READ_MODELS.md). API별 상태와 관련 객체의 소유 단위를 표시한다.
- **작성 완료 기준:** 허용 검색·전체 집계와 공개 콘텐츠·언어·복귀·추천/안내의 비API 경계. 위 공통 필수 칸과 기존/신규·전환 구분을 충족한다.
- **별도 검토 집중점:** 각 원본 소유 port·지연/권한·부분 실패·표본/실제 값 구분. 관련 입력·응답·권한·저장·취소·복귀와 연결 업무까지 재대조한다.
- **진행:** 5-29 별도 검토·보완 완료. [판단·검산](EXECUTION_PLAN.md#stage5-29-write) · [19개 업무와 공통 품질 적용](EXECUTION_PLAN.md#local-529). QUA-009는 5-1·5-5 배정 유지, 여기서는 로고·정적 파일·공개 초안 수용 조건으로 적용한다. 5-3 세션·5-6 회사·5-15 제안 전달·5-18 청구 표시도 해당 소유 정본을 따른다. [별도 검토 결과](EXECUTION_PLAN.md#stage5-29-review) · [5단계 인계](EXECUTION_PLAN.md#stage5-handoff).
- **미결·차단:** G06/Office·기존 자료와 정책 대기, VoiceOver 음성 검증 제외 유지. CMS·은행 연동·실적 수집을 신설하지 않는다. 구체 미결은 기존 OPEN_QUESTIONS를 참조하며 임의로 해소하지 않는다.

<a id="requirement-map"></a>
## 요구 125개 → 작업 단위

현재1~4단계의 대응을 유지한 배정이다. 소유 API가 여러 단위에 있으면 관련 단위를 모두 연결한다. 이 표는 전체 요구의 상세 설계 완료를 의미하지 않는다. API 불필요 이유·원본 정본은 각 요구의 API_OUTLINE 행이다.

| 요구·업무 | 작업 단위 | 처리·근거 |
| --- | --- | --- |
| [REQ-PUB-001](API_OUTLINE.md#api-req-pub-001) · 방문자: 제품 이해·진입 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: 정적 홈/메뉴·이메일 인계·스크롤·locale. public-web/hero-story와 가입 의도는 브라우저; 가입 시에만 AUTH 사용. |
| [REQ-PUB-002](API_OUTLINE.md#api-req-pub-002) · 방문자: 업무별 적합성 판단 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: introduction-data/FAQ 카탈로그 읽기·열림 상태. 조회 CMS/기능 실행 API 없음. |
| [REQ-PUB-003](API_OUTLINE.md#api-req-pub-003) · 방문자: 요금 비교 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: commercial-data 가격 참고/선택 의도. 명시 구매 때 SUBSCRIPTION 사용; 표본 가격을 서버 판매 계약으로 복사하지 않음. |
| [REQ-PUB-004](API_OUTLINE.md#api-req-pub-004) · 방문자: 후기 출처 확인 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: reviews 원문/출처 카탈로그. 영상 미제공을 실제 재생/후기 수집 API로 만들지 않음. |
| [REQ-PUB-005](API_OUTLINE.md#api-req-pub-005) · 방문자: 자료 탐색 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: article-catalog 정적 검색/분류/본문. 서버 게시판/수집 API 없음. |
| [REQ-PUB-006](API_OUTLINE.md#api-req-pub-006) · 방문자/멤버: 도움말 찾기 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: public-help 카탈로그와 기사·목차/복귀 상태. 업무 원본 변경 없음. |
| [REQ-PUB-007](API_OUTLINE.md#api-req-pub-007) · 도움말 독자: 유용성 피드백 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: help-context 기사별 반응은 방문 문서 메모리. 취소/재시도 상태만 있으며 서버 피드백 수집은 현행 요구 아님. |
| [REQ-PUB-008](API_OUTLINE.md#api-req-pub-008) · 방문자: 지원 방법 찾기 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: support 목적지/이메일/도움말 안내. 기존 BE contact/support endpoint가 있어도 현행 접수 폼 없음. |
| [REQ-PUB-009](API_OUTLINE.md#api-req-pub-009) · 방문자: 회사·약관·외부 안내 확인 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: company-destinations 정적 안내/참고 문서·허용 링크. 자동 신청/동의/메일 전송 없음. |
| [REQ-PUB-010](API_OUTLINE.md#api-req-pub-010) · 방문자: 문서 양식 찾기 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: template-catalog/reader 목록·내용·선택 의도. 실제 업무 문서는 명시 생성 시 각 업무 API 사용. |
| [REQ-PUB-011](API_OUTLINE.md#api-req-pub-011) · 방문자: 양식 자료 받기 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: 정적 양식 파일 링크와 수신 안내. G06·Office 실제 수신·열기 대기 유지. 업무 API 추가 없음. |
| [REQ-PUB-012](API_OUTLINE.md#api-req-pub-012) · 방문자: 가입 전 청구 초안 작성 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: invoice-generator 로컬 초안·계산·미리보기·가입 인계. 앱 청구 자동 생성/서버 저장 없음. |
| [REQ-AUTH-001](API_OUTLINE.md#api-req-auth-001) · 가입자: 계정 생성 | [5-2](#unit-5-2) · [5-4](#unit-5-4) · [5-18](#unit-5-18) | H·I·B·E(조건부) · API 1개, 신규 일반 가입 완료 T에서만 초기 W·M·A와 청구 설정 공급 |
| [REQ-AUTH-002](API_OUTLINE.md#api-req-auth-002) · 가입자: 소셜 계정 이용 | [5-2](#unit-5-2) · [5-4](#unit-5-4) · [5-18](#unit-5-18) | H·I·B·E(조건부) · API 2개, 신규 일반 가입 완료 T에서만 초기 W·M·A와 청구 설정 공급 |
| [REQ-AUTH-003](API_OUTLINE.md#api-req-auth-003) · 멤버: 로그인·로그아웃·복귀 | [5-2](#unit-5-2) | H·I·B·E(조건부) · API 5개, 정본은 아래 API 소유표 |
| [REQ-AUTH-004](API_OUTLINE.md#api-req-auth-004) · 가입자: 이메일 소유 확인 | [5-3](#unit-5-3) · [5-2](#unit-5-2) · [5-4](#unit-5-4) · [5-18](#unit-5-18) | H·I·B·E(조건부) · API 2개, 신규 일반 가입 완료 T에서만 초기 W·M·A와 청구 설정 공급 |
| [REQ-AUTH-005](API_OUTLINE.md#api-req-auth-005) · 멤버: 비밀번호 복구 | [5-3](#unit-5-3) | H·I·B·E(조건부) · API 3개, 정본은 아래 API 소유표 |
| [REQ-AUTH-006](API_OUTLINE.md#api-req-auth-006) · 멤버: 추가 인증 | [5-3](#unit-5-3) | H·I·B·E(조건부) · API 2개, 정본은 아래 API 소유표 |
| [REQ-AUTH-007](API_OUTLINE.md#api-req-auth-007) · 가입자: 업무 공간 준비 | [5-4](#unit-5-4) · [5-6](#unit-5-6) | H·I·B · API 3개, 정본은 아래 API 소유표 |
| [REQ-NAV-001](API_OUTLINE.md#api-req-nav-001) · 멤버: 자기 공간의 업무 이동 | [5-2](#unit-5-2) · [5-4](#unit-5-4) · [5-7](#unit-5-7) | H·I·B · API 3개, 정본은 아래 API 소유표 |
| [REQ-NAV-002](API_OUTLINE.md#api-req-nav-002) · 멤버: 연결된 자료 찾기 | [5-29](#unit-5-29) | H·I·B · API 1개, 정본은 아래 API 소유표 |
| [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003) · 운영자: 업무·재무 현황 파악 | [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-10](#unit-5-10) · [5-11](#unit-5-11) · [5-12](#unit-5-12) · [5-25](#unit-5-25) · [5-29](#unit-5-29) · [5-19](#unit-5-19) · [5-17](#unit-5-17) · [5-21](#unit-5-21) · [5-22](#unit-5-22) | H·I·B·E(조건부) · API 11개, 정본은 아래 API 소유표 |
| [REQ-NAV-004](API_OUTLINE.md#api-req-nav-004) · 모든 사용자: 직접 진입·오류 복귀 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: router/route-boundaries 직접 주소·별칭·복귀/오류 렌더. 대상 존재/권한은 해당 업무 GET이 담당하며 라우터 전용 API 없음. |
| [REQ-CLI-001](API_OUTLINE.md#api-req-cli-001) · 운영자: 고객 등록 | [5-8](#unit-5-8) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-CLI-002](API_OUTLINE.md#api-req-cli-002) · 멤버: 고객 찾기 | [5-5](#unit-5-5) · [5-8](#unit-5-8) | H·I·B·E(storage 조건부) · API 2개, 정본은 아래 API 소유표 |
| [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003) · 멤버: 고객별 업무 확인 | [5-5](#unit-5-5) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-17](#unit-5-17) · [5-21](#unit-5-21) · [5-19](#unit-5-19) · [5-22](#unit-5-22) | H·I·B·E(storage 조건부) · API 6개, 정본은 아래 API 소유표 |
| [REQ-CLI-004](API_OUTLINE.md#api-req-cli-004) · 운영자: 필요한 고객 정보 관리 | [5-8](#unit-5-8) | H·I·B · API 6개, 정본은 아래 API 소유표 |
| [REQ-CLI-005](API_OUTLINE.md#api-req-cli-005) · 운영자: 고객 이미지 관리 | [5-5](#unit-5-5) · [5-8](#unit-5-8) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-CLI-006](API_OUTLINE.md#api-req-cli-006) · 운영자: 고객 포털 표시 설정 | [5-5](#unit-5-5) · [5-6](#unit-5-6) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-PRJ-001](API_OUTLINE.md#api-req-prj-001) · 운영자: 고객의 수행 업무 만들기 | [5-4](#unit-5-4) · [5-8](#unit-5-8) · [5-9](#unit-5-9) | H·I·B · API 6개, 정본은 아래 API 소유표 |
| [REQ-PRJ-002](API_OUTLINE.md#api-req-prj-002) · 멤버: 진행 업무 탐색 | [5-9](#unit-5-9) · [5-17](#unit-5-17) · [5-19](#unit-5-19) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-PRJ-003](API_OUTLINE.md#api-req-prj-003) · 운영자: 프로젝트 상태 관리 | [5-9](#unit-5-9) | H·I·B · API 3개, 정본은 아래 API 소유표 |
| [REQ-PRJ-004](API_OUTLINE.md#api-req-prj-004) · 운영자: 프로젝트 분류 | [5-9](#unit-5-9) | H·I·B · API 5개, 정본은 아래 API 소유표 |
| [REQ-PRJ-005](API_OUTLINE.md#api-req-prj-005) · 운영자: 업무 조건 설정 | [5-9](#unit-5-9) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006) · 멤버: 연결 업무 이어가기 | [5-4](#unit-5-4) · [5-9](#unit-5-9) · [5-10](#unit-5-10) · [5-12](#unit-5-12) · [5-14](#unit-5-14) · [5-16](#unit-5-16) · [5-17](#unit-5-17) · [5-21](#unit-5-21) · [5-25](#unit-5-25) · [5-29](#unit-5-29) · [5-19](#unit-5-19) · [5-22](#unit-5-22) | H·I·B · API 10개, 정본은 아래 API 소유표 |
| [REQ-TSK-001](API_OUTLINE.md#api-req-tsk-001) · 멤버: 수행할 일 생성 | [5-4](#unit-5-4) · [5-9](#unit-5-9) · [5-10](#unit-5-10) · [5-11](#unit-5-11) | H·I·B · API 5개, 정본은 아래 API 소유표 |
| [REQ-TSK-002](API_OUTLINE.md#api-req-tsk-002) · 멤버: 할 일 조회·완료 | [5-5](#unit-5-5) · [5-10](#unit-5-10) · [5-12](#unit-5-12) | H·I·B·E(storage 조건부) · API 5개, 정본은 아래 API 소유표 |
| [REQ-TSK-003](API_OUTLINE.md#api-req-tsk-003) · 멤버: 할 일 수정 | [5-4](#unit-5-4) · [5-10](#unit-5-10) | H·I·B · API 3개, 정본은 아래 API 소유표 |
| [REQ-TSK-004](API_OUTLINE.md#api-req-tsk-004) · 멤버: 하위 작업 관리 | [5-4](#unit-5-4) · [5-10](#unit-5-10) | H·I·B · API 4개, 정본은 아래 API 소유표 |
| [REQ-TSK-005](API_OUTLINE.md#api-req-tsk-005) · 멤버: 의견과 변경 이력 확인 | [5-10](#unit-5-10) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-TSK-006](API_OUTLINE.md#api-req-tsk-006) · 운영자: 상태 표시 관리 | [5-11](#unit-5-11) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-TSK-007](API_OUTLINE.md#api-req-tsk-007) · 운영자: 업무 정리 | [5-5](#unit-5-5) · [5-10](#unit-5-10) · [5-11](#unit-5-11) · [5-12](#unit-5-12) | H·I·B · API 3개, 정본은 아래 API 소유표 |
| [REQ-TSK-008](API_OUTLINE.md#api-req-tsk-008) · 운영자: 반복 사용할 작업 묶음 만들기 | [5-5](#unit-5-5) · [5-11](#unit-5-11) | H·I·B·E(storage 조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-TSK-009](API_OUTLINE.md#api-req-tsk-009) · 운영자: 템플릿 항목 편집 | [5-5](#unit-5-5) · [5-11](#unit-5-11) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010) · 운영자: 템플릿을 프로젝트에 적용 | [5-5](#unit-5-5) · [5-9](#unit-5-9) · [5-10](#unit-5-10) · [5-11](#unit-5-11) · [5-12](#unit-5-12) | H·I·B·E(storage 조건부) · API 5개, 5-12는 시간 추가 시 내부 협력, 정본은 아래 API 소유표 |
| [REQ-TIM-001](API_OUTLINE.md#api-req-tim-001) · 멤버: 수행 시간 직접 기록 | [5-4](#unit-5-4) · [5-9](#unit-5-9) · [5-10](#unit-5-10) · [5-12](#unit-5-12) | H·I·B · API 5개, 정본은 아래 API 소유표 |
| [REQ-TIM-002](API_OUTLINE.md#api-req-tim-002) · 멤버: 실제 수행 시간 재기 | [5-9](#unit-5-9) · [5-10](#unit-5-10) · [5-12](#unit-5-12) | H·I·B · API 4개, 정본은 아래 API 소유표 |
| [REQ-TIM-003](API_OUTLINE.md#api-req-tim-003) · 멤버: 시간·청구 현황 조회 | [5-12](#unit-5-12) | H·I·B · API 1개, 정본은 아래 API 소유표 |
| [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004) · 운영자: 미청구 시간을 청구로 연결 | [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-12](#unit-5-12) · [5-17](#unit-5-17) | H·I·B · API 8개, 정본은 아래 API 소유표 |
| [REQ-SVC-001](API_OUTLINE.md#api-req-svc-001) · 운영자: 재사용 단가 찾기 | [5-13](#unit-5-13) | H·I·B·S · API 2개, 정본은 아래 API 소유표 |
| [REQ-SVC-002](API_OUTLINE.md#api-req-svc-002) · 운영자: 서비스 단가 관리 | [5-13](#unit-5-13) | H·I·B · API 5개, 정본은 아래 API 소유표 |
| [REQ-SVC-003](API_OUTLINE.md#api-req-svc-003) · 운영자: 원본 서비스 양식 재사용 | [5-13](#unit-5-13) | H·I·B·S · API 3개, 정본은 아래 API 소유표 |
| [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001) · 운영자: 고객에게 제안 준비 | [5-4](#unit-5-4) · [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-14](#unit-5-14) | H·I·B · API 7개, 정본은 아래 API 소유표 |
| [REQ-PRO-002](API_OUTLINE.md#api-req-pro-002) · 운영자: 제안 항목 구성 | [5-13](#unit-5-13) · [5-14](#unit-5-14) | H·I·B · API 3개, 정본은 아래 API 소유표 |
| [REQ-PRO-003](API_OUTLINE.md#api-req-pro-003) · 운영자: 문서 표현 확인 | [5-5](#unit-5-5) · [5-14](#unit-5-14) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-PRO-004](API_OUTLINE.md#api-req-pro-004) · 운영자: 제안 전달 | [5-5](#unit-5-5) · [5-14](#unit-5-14) | H·I·B·E(조건부) · API 3개, 정본은 아래 API 소유표 |
| [REQ-PRO-005](API_OUTLINE.md#api-req-pro-005) · 운영자: 유효기간·합의 상태 정리 | [5-14](#unit-5-14) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-PRO-006](API_OUTLINE.md#api-req-pro-006) · 운영자: 후속 업무 규칙 준비 | [5-15](#unit-5-15) · [5-24](#unit-5-24) | H·I·B · API 4개, 정본은 아래 API 소유표 |
| [REQ-CON-001](API_OUTLINE.md#api-req-con-001) · 운영자: 합의 문서 준비 | [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-16](#unit-5-16) | H·I·B·S·E(조건부) · API 5개, 정본은 아래 API 소유표 |
| [REQ-CON-002](API_OUTLINE.md#api-req-con-002) · 운영자: 수행·지급 조건 기록 | [5-16](#unit-5-16) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-CON-003](API_OUTLINE.md#api-req-con-003) · 운영자: 계약 읽기·편집 모드 전환 | [5-5](#unit-5-5) · [5-16](#unit-5-16) | H·I·B·E(storage 조건부) · API 3개, 정본은 아래 API 소유표 |
| [REQ-CON-004](API_OUTLINE.md#api-req-con-004) · 작성자: 본인 서명 단계 기록 | [5-5](#unit-5-5) · [5-16](#unit-5-16) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-INV-001](API_OUTLINE.md#api-req-inv-001) · 운영자: 고객 청구 조회 | [5-17](#unit-5-17) · [5-20](#unit-5-20) · [5-5](#unit-5-5) · [5-18](#unit-5-18) · [5-19](#unit-5-19) | H·I·B·E(storage 조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-INV-002](API_OUTLINE.md#api-req-inv-002) · 운영자: 청구 초안 생성 | [5-5](#unit-5-5) · [5-6](#unit-5-6) · [5-7](#unit-5-7) · [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-17](#unit-5-17) · [5-18](#unit-5-18) | H·I·B · API 4개, 정본은 아래 API 소유표 |
| [REQ-INV-003](API_OUTLINE.md#api-req-inv-003) · 운영자: 청구 내용 수정 | [5-5](#unit-5-5) · [5-12](#unit-5-12) · [5-13](#unit-5-13) · [5-17](#unit-5-17) · [5-20](#unit-5-20) · [5-18](#unit-5-18) · [5-19](#unit-5-19) | H·I·B·E(조건부) · API 9개, 정본은 아래 API 소유표 |
| [REQ-INV-004](API_OUTLINE.md#api-req-inv-004) · 운영자: 시간 기반 청구 | [5-12](#unit-5-12) · [5-17](#unit-5-17) · [5-19](#unit-5-19) | H·I·B · API 5개, 정본은 아래 API 소유표 |
| [REQ-INV-005](API_OUTLINE.md#api-req-inv-005) · 운영자: 기본값·표현 설정 | [5-17](#unit-5-17) · [5-18](#unit-5-18) | H·I·B · API 4개, 정본은 아래 API 소유표 |
| [REQ-INV-006](API_OUTLINE.md#api-req-inv-006) · 운영자: 발송 전 확인 | [5-5](#unit-5-5) · [5-17](#unit-5-17) · [5-18](#unit-5-18) · [5-20](#unit-5-20) | H·I·B·E(storage 조건부) · API 3개, 정본은 아래 API 소유표 |
| [REQ-INV-007](API_OUTLINE.md#api-req-inv-007) · 운영자: 청구 전달·예약 | [5-5](#unit-5-5) · [5-8](#unit-5-8) · [5-17](#unit-5-17) · [5-19](#unit-5-19) · [5-20](#unit-5-20) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-INV-008](API_OUTLINE.md#api-req-inv-008) · 운영자: 수납과 잔액 기록 | [5-17](#unit-5-17) · [5-19](#unit-5-19) · [5-20](#unit-5-20) · [5-25](#unit-5-25) | H·I·B · API 3개, 정본은 아래 API 소유표 |
| [REQ-INV-009](API_OUTLINE.md#api-req-inv-009) · 운영자: 온라인 수납 준비 | [5-20](#unit-5-20) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-FRM-001](API_OUTLINE.md#api-req-frm-001) · 운영자: 정보 수집 양식 생성 | [5-21](#unit-5-21) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-FRM-002](API_OUTLINE.md#api-req-frm-002) · 운영자: 질문 편집 | [5-5](#unit-5-5) · [5-21](#unit-5-21) | H·I·B·E(조건부) · API 3개, 정본은 아래 API 소유표 |
| [REQ-FRM-003](API_OUTLINE.md#api-req-frm-003) · 운영자: 폼 표현·제출 설정 | [5-5](#unit-5-5) · [5-21](#unit-5-21) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-FRM-004](API_OUTLINE.md#api-req-frm-004) · 운영자: 작성본 게시 | [5-5](#unit-5-5) · [5-21](#unit-5-21) · [5-22](#unit-5-22) | H·I·B·E(storage 조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-FRM-005](API_OUTLINE.md#api-req-frm-005) · 운영자: 고객에게 폼 공유 | [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-21](#unit-5-21) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-FRM-006](API_OUTLINE.md#api-req-frm-006) · 운영자: 제출 내용 확인 | [5-5](#unit-5-5) · [5-22](#unit-5-22) | H·I·B·E(storage 조건부) · API 2개, 정본은 아래 API 소유표 |
| [REQ-FRM-007](API_OUTLINE.md#api-req-frm-007) · 외부 응답자: 폼 제출 | [5-5](#unit-5-5) · [5-22](#unit-5-22) | H·I·B·E(조건부) · API 6개, 정본은 아래 API 소유표 |
| [REQ-FRM-008](API_OUTLINE.md#api-req-frm-008) · 운영자: 응답 삭제 | [5-5](#unit-5-5) · [5-22](#unit-5-22) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-SCH-001](API_OUTLINE.md#api-req-sch-001) · 운영자: 캘린더 연결 준비 | [5-23](#unit-5-23) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-SCH-002](API_OUTLINE.md#api-req-sch-002) · 운영자: 예약 유형 관리 | [5-23](#unit-5-23) · [5-24](#unit-5-24) | H·I·B · API 4개, 정본은 아래 API 소유표 |
| [REQ-SCH-003](API_OUTLINE.md#api-req-sch-003) · 운영자: 예약 가능 시간 정하기 | [5-23](#unit-5-23) · [5-24](#unit-5-24) | H·I·B · API 4개, 정본은 아래 API 소유표 |
| [REQ-SCH-004](API_OUTLINE.md#api-req-sch-004) · 운영자: 공개 예약 화면 안내 | [5-5](#unit-5-5) · [5-24](#unit-5-24) | H·I·B·E(조건부) · API 5개, 정본은 아래 API 소유표 |
| [REQ-SCH-005](API_OUTLINE.md#api-req-sch-005) · 외부 응답자: 가능한 시간 확인 | [5-5](#unit-5-5) · [5-24](#unit-5-24) | H·I·B·E(storage 조건부) · API 2개, 정본은 아래 API 소유표 |
| [REQ-LED-001](API_OUTLINE.md#api-req-led-001) · 운영자: 수입·지출 파악 | [5-25](#unit-5-25) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-LED-002](API_OUTLINE.md#api-req-led-002) · 운영자: 수입 관리 | [5-19](#unit-5-19) · [5-25](#unit-5-25) | H·I·B · API 3개, 정본은 아래 API 소유표 |
| [REQ-LED-003](API_OUTLINE.md#api-req-led-003) · 운영자: 비용 기록 | [5-5](#unit-5-5) · [5-9](#unit-5-9) · [5-25](#unit-5-25) · [5-26](#unit-5-26) | H·I·B·E(조건부) · API 6개, 정본은 아래 API 소유표 |
| [REQ-LED-004](API_OUTLINE.md#api-req-led-004) · 운영자: 비용 분류 | [5-25](#unit-5-25) · [5-26](#unit-5-26) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-LED-005](API_OUTLINE.md#api-req-led-005) · 운영자: 비용 탐색·일괄 변경 | [5-8](#unit-5-8) · [5-9](#unit-5-9) · [5-25](#unit-5-25) · [5-26](#unit-5-26) | H·I·B · API 4개, 정본은 아래 API 소유표 |
| [REQ-LED-006](API_OUTLINE.md#api-req-led-006) · 운영자: 비용 자료 내보내기 | [5-25](#unit-5-25) · [5-27](#unit-5-27) | H·I·B · API 3개, 정본은 아래 API 소유표 |
| [REQ-LED-007](API_OUTLINE.md#api-req-led-007) · 운영자: 기존 비용 일괄 반입 | [5-25](#unit-5-25) · [5-27](#unit-5-27) | H·I·B · API 3개, 정본은 아래 API 소유표 |
| [REQ-LED-008](API_OUTLINE.md#api-req-led-008) · 운영자: 은행 자료 연동 준비 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: bookkeeping 비초대 소속의 미연결 소개와 Owner 모의 진행/취소/실패. 실제 계좌·거래 동기화 API는 미확정 확장; 원장 불변. |
| [REQ-SET-001](API_OUTLINE.md#api-req-set-001) · 운영자: 회사 정보 관리 | [5-5](#unit-5-5) · [5-6](#unit-5-6) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-SET-002](API_OUTLINE.md#api-req-set-002) · 운영자: 문서 브랜드 기본값 | [5-5](#unit-5-5) · [5-6](#unit-5-6) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-SET-003](API_OUTLINE.md#api-req-set-003) · 운영자/방문자: 공개 회사 프로필 | [5-5](#unit-5-5) · [5-6](#unit-5-6) | H·I·B·E(storage 조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-SET-004](API_OUTLINE.md#api-req-set-004) · 멤버: 개인 정보 관리 | [5-5](#unit-5-5) · [5-7](#unit-5-7) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-SET-005](API_OUTLINE.md#api-req-set-005) · 멤버: 알림 선호 관리 | [5-7](#unit-5-7) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-SET-006](API_OUTLINE.md#api-req-set-006) · 멤버: 계정 사용 모드 이해 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: client-mode 현재 contractor 읽기 안내. 기존 인증 문맥으로 접근, 실제 모드 전환/권한 변환 API 없음. |
| [REQ-SET-007](API_OUTLINE.md#api-req-set-007) · 멤버: 계정 삭제 요청 | [5-3](#unit-5-3) · [5-12](#unit-5-12) | H·I·B·E(조건부) · API 1개, 정본은 아래 API 소유표 |
| [REQ-SET-008](API_OUTLINE.md#api-req-set-008) · 운영자: 가져오기·연동 찾기 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: integrations 안내와 장부 이동. 같은 화면의 비용 파일 선택·반입·결과 확인은 LED-007 소유. 다른 공급자 클릭으로 연결 생성 없음. |
| [REQ-TEAM-001](API_OUTLINE.md#api-req-team-001) · 운영자: 협업 관계 확인 | [5-4](#unit-5-4) | H·I·B · API 1개, 정본은 아래 API 소유표 |
| [REQ-TEAM-002](API_OUTLINE.md#api-req-team-002) · 운영자: 업무 참여 초대 | [5-4](#unit-5-4) · [5-9](#unit-5-9) | H·I·B·E(조건부) · API 3개, 정본은 아래 API 소유표 |
| [REQ-TEAM-003](API_OUTLINE.md#api-req-team-003) · 초대받은 사람: 참여 | [5-4](#unit-5-4) | H·I·B·E(조건부) · API 3개, 정본은 아래 API 소유표 |
| [REQ-TEAM-004](API_OUTLINE.md#api-req-team-004) · 운영자: 초대·멤버 접근 회수 | [5-4](#unit-5-4) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-SUB-001](API_OUTLINE.md#api-req-sub-001) · 제품 결제 담당자: 이용 구독 시작 | [5-7](#unit-5-7) · [5-28](#unit-5-28) | H·I·B·E(조건부) · API 5개, 정본은 아래 API 소유표 |
| [REQ-SUB-002](API_OUTLINE.md#api-req-sub-002) · 제품 결제 담당자: 구독 이력 확인 | [5-28](#unit-5-28) | H·I·B · API 1개, 정본은 아래 API 소유표 |
| [REQ-SUB-003](API_OUTLINE.md#api-req-sub-003) · 제품 결제 담당자: 기간 말 해지 요청 | [5-28](#unit-5-28) | H·I·B·E(조건부) · API 4개, 정본은 아래 API 소유표 |
| [REQ-SUB-004](API_OUTLINE.md#api-req-sub-004) · 제품 결제 담당자: 해지 의견 전달 | [5-28](#unit-5-28) | H·I·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-BEN-001](API_OUTLINE.md#api-req-ben-001) · 멤버: 추천 링크 확인·복사 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: referral-source의 현재 사용자/공간별 임의 code와0 표본은 브라우저 문서 내 안내 링크. 추천 귀속/원장·무료개월 API 신설 없음. |
| [REQ-BEN-002](API_OUTLINE.md#api-req-ben-002) · 방문자: 추천·제휴 안내 읽기 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: 추천 코드 형식 안내·홈 복귀와 별도 제휴 콘텐츠. 입력 code를 팀 초대 proof/할인권으로 취급하지 않음. |
| [REQ-BEN-003](API_OUTLINE.md#api-req-ben-003) · 멤버: 혜택 자료 보기 | [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: perks-source 참고 카드와 로컬 안내 창. 외부 자격 확인·쿠폰 발급·할인 API 없음. |
| [REQ-ADM-001](API_OUTLINE.md#api-req-adm-001) · 플랫폼 관리자: 자격 확인 | [5-2](#unit-5-2) | H·I·B · API 1개, 정본은 아래 API 소유표 |
| [REQ-ADM-002](API_OUTLINE.md#api-req-adm-002) · 플랫폼 관리자: 세션 정리 | [5-2](#unit-5-2) | H·I·B · API 1개, 정본은 아래 API 소유표 |
| [REQ-QUA-001](API_OUTLINE.md#api-req-qua-001) · User Web 사용자: 언어에 관계없이 같은 업무 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: User Web locale origin localStorage/문서 선택 유지, 사용자 원문 불변. COMMON C07/C08; 언어 변경 API 없음. |
| [REQ-QUA-002](API_OUTLINE.md#api-req-qua-002) · 모든 사용자: 저장 결과 신뢰 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | H(공통)·I·B · 독립 HTTP 없음: 모든 후보의 오류·확정 후 조회 복구·동일 의도. COMMON C05~C07; 품질 전용 endpoint 없음. |
| [REQ-QUA-003](API_OUTLINE.md#api-req-qua-003) · 멤버: 업무를 다시 이어가기 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | H(공통)·I · 독립 HTTP 없음: 업무 저장 API와 후속 서버 재조회/영속성. 미저장 초안/타이머는 복구 보장 없음. C06/C07. |
| [REQ-QUA-004](API_OUTLINE.md#api-req-qua-004) · 멤버/외부인: 허용된 정보만 접근 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | H(공통)·I·B · 독립 HTTP 없음: 각 API의 객체 접근/공개 투영/C02, FE 세대 분리/C07. 단순 로그인으로 권한 성립하지 않음. |
| [REQ-QUA-005](API_OUTLINE.md#api-req-qua-005) · 운영자: 중복·부분 저장 방지 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | H(공통)·I·B · 독립 HTTP 없음: 각 명령 T/U/E/H 및 idempotency/C06. 독립 선저장·atomic batch·snapshot 유지. |
| [REQ-QUA-006](API_OUTLINE.md#api-req-qua-006) · 운영자: 금액·날짜 의미 보존 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | I·B · 독립 HTTP 없음: C08과 각 금액·날짜 필드의 서버 검증/계산, 브라우저 표시. 별도 환전/세금 API 없음. |
| [REQ-QUA-007](API_OUTLINE.md#api-req-qua-007) · 모든 사용자: 기기·입력 방식에 따른 접근 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | B · 독립 HTTP 없음: 키보드/IME/반응형/초점/reduced motion. FRONT 리뷰 기준, VoiceOver 제외 유지. API 없음. |
| [REQ-QUA-008](API_OUTLINE.md#api-req-qua-008) · 모든 사용자: 민감 정보 보호 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | H(공통)·I·E(조건부)·B · 독립 HTTP 없음: 인증/파일/공개 제출/결제의 안전한 전달·최소 응답·C09 redaction. 제품별 API에 적용. |
| [REQ-QUA-009](API_OUTLINE.md#api-req-qua-009) · 멤버/응답자: 파일을 안전하게 사용 | [5-1](#unit-5-1) · [5-5](#unit-5-5) | H·I·E(조건부)·B · API 2개, 정본은 아래 API 소유표 |
| [REQ-QUA-010](API_OUTLINE.md#api-req-qua-010) · 운영자/운영 담당: 서비스 유지 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | I · 독립 HTTP 없음: 운영 관측/복구·C09. 기존 GET /api/health는 status/service/timestamp만 반환하며 DB readiness/SLA 증거 아님; 새 운영 화면 API 없음. |
| [REQ-QUA-011](API_OUTLINE.md#api-req-qua-011) · 멤버/수신자: 외부 실행 결과 신뢰 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | H(공통)·I·E(조건부)·B · 독립 HTTP 없음: E 후보의 의도/공급자 결과/대사·C06. 설정만 존재하는 반복·예약확정·은행은 실행 API 없음. |
| [REQ-QUA-012](API_OUTLINE.md#api-req-qua-012) · 방문자/멤버: 제품 안내 신뢰 | [5-1](#unit-5-1) · [5-29](#unit-5-29) | B·S · 독립 HTTP 없음: 브랜드/원본 출처/미지원·자료 대기 표시. 가상/표본을 실적·정책으로 승격하지 않음. |

<a id="api-map"></a>
## API 143개 → 단일 설계 소유 단위

각 API 본문이 계약 정본이다. 이 표에는 경로/필드/오류 계약을 복사하지 않는다. 관련 요구는 API_OUTLINE의 양방향 대응을 사용한다.

| API·목적 | 소유 단위 | 관련 요구 |
| --- | --- | --- |
| [API-ASSET-01](COMMON/API-SPEC/ASSET_API.md#api-asset-01) · 업무별 임시 파일 수신 | [5-5](#unit-5-5) | [REQ-CLI-005](API_OUTLINE.md#api-req-cli-005), [REQ-CLI-006](API_OUTLINE.md#api-req-cli-006), [REQ-TSK-009](API_OUTLINE.md#api-req-tsk-009), [REQ-PRO-003](API_OUTLINE.md#api-req-pro-003), [REQ-CON-001](API_OUTLINE.md#api-req-con-001), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-FRM-002](API_OUTLINE.md#api-req-frm-002), [REQ-FRM-003](API_OUTLINE.md#api-req-frm-003), [REQ-FRM-007](API_OUTLINE.md#api-req-frm-007), [REQ-SCH-004](API_OUTLINE.md#api-req-sch-004), [REQ-LED-003](API_OUTLINE.md#api-req-led-003), [REQ-SET-001](API_OUTLINE.md#api-req-set-001), [REQ-SET-002](API_OUTLINE.md#api-req-set-002), [REQ-SET-004](API_OUTLINE.md#api-req-set-004), [REQ-QUA-009](API_OUTLINE.md#api-req-qua-009), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003) |
| [API-ASSET-02](COMMON/API-SPEC/ASSET_API.md#api-asset-02) · 인가된 파일 내용·미리보기 접근 | [5-5](#unit-5-5) | [REQ-CLI-005](API_OUTLINE.md#api-req-cli-005), [REQ-CLI-006](API_OUTLINE.md#api-req-cli-006), [REQ-TSK-009](API_OUTLINE.md#api-req-tsk-009), [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010), [REQ-PRO-003](API_OUTLINE.md#api-req-pro-003), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-INV-006](API_OUTLINE.md#api-req-inv-006), [REQ-FRM-003](API_OUTLINE.md#api-req-frm-003), [REQ-FRM-004](API_OUTLINE.md#api-req-frm-004), [REQ-FRM-006](API_OUTLINE.md#api-req-frm-006), [REQ-FRM-007](API_OUTLINE.md#api-req-frm-007), [REQ-SCH-004](API_OUTLINE.md#api-req-sch-004), [REQ-SCH-005](API_OUTLINE.md#api-req-sch-005), [REQ-LED-003](API_OUTLINE.md#api-req-led-003), [REQ-SET-001](API_OUTLINE.md#api-req-set-001), [REQ-SET-002](API_OUTLINE.md#api-req-set-002), [REQ-SET-003](API_OUTLINE.md#api-req-set-003), [REQ-SET-004](API_OUTLINE.md#api-req-set-004), [REQ-QUA-009](API_OUTLINE.md#api-req-qua-009), [REQ-CLI-002](API_OUTLINE.md#api-req-cli-002), [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-TSK-002](API_OUTLINE.md#api-req-tsk-002), [REQ-TSK-008](API_OUTLINE.md#api-req-tsk-008), [REQ-PRO-004](API_OUTLINE.md#api-req-pro-004), [REQ-CON-003](API_OUTLINE.md#api-req-con-003), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-INV-001](API_OUTLINE.md#api-req-inv-001) |
| [API-AUTH-01](COMMON/API-SPEC/AUTH_API.md#api-auth-01) · 사용 가능한 인증 제공자 | [5-2](#unit-5-2) | [REQ-AUTH-002](API_OUTLINE.md#api-req-auth-002) |
| [API-AUTH-02](COMMON/API-SPEC/AUTH_API.md#api-auth-02) · 이메일 가입과 초기 공간 | [5-2](#unit-5-2) | [REQ-AUTH-001](API_OUTLINE.md#api-req-auth-001) |
| [API-AUTH-03](COMMON/API-SPEC/AUTH_API.md#api-auth-03) · 이메일 로그인 | [5-2](#unit-5-2) | [REQ-AUTH-003](API_OUTLINE.md#api-req-auth-003) |
| [API-AUTH-04](COMMON/API-SPEC/AUTH_API.md#api-auth-04) · 검증된 소셜 자격의 App 세션 교환 | [5-2](#unit-5-2) | [REQ-AUTH-002](API_OUTLINE.md#api-req-auth-002), [REQ-AUTH-003](API_OUTLINE.md#api-req-auth-003) |
| [API-AUTH-05](COMMON/API-SPEC/AUTH_API.md#api-auth-05) · App 세션 갱신 | [5-2](#unit-5-2) | [REQ-AUTH-003](API_OUTLINE.md#api-req-auth-003) |
| [API-AUTH-06](COMMON/API-SPEC/AUTH_API.md#api-auth-06) · 현재 사용자 세션 로그아웃 | [5-2](#unit-5-2) | [REQ-AUTH-003](API_OUTLINE.md#api-req-auth-003) |
| [API-AUTH-07](COMMON/API-SPEC/AUTH_API.md#api-auth-07) · 현재 사용자 확인 | [5-2](#unit-5-2) | [REQ-AUTH-003](API_OUTLINE.md#api-req-auth-003), [REQ-NAV-001](API_OUTLINE.md#api-req-nav-001) |
| [API-AUTH-08](COMMON/API-SPEC/AUTH_API.md#api-auth-08) · 관리자 자격 확인 | [5-2](#unit-5-2) | [REQ-ADM-001](API_OUTLINE.md#api-req-adm-001), [REQ-ADM-002](API_OUTLINE.md#api-req-adm-002) |
| [API-AUTH-09](COMMON/API-SPEC/AUTH_API.md#api-auth-09) · 메일 확인 challenge 처리 | [5-3](#unit-5-3) | [REQ-AUTH-004](API_OUTLINE.md#api-req-auth-004) |
| [API-AUTH-10](COMMON/API-SPEC/AUTH_API.md#api-auth-10) · 비밀번호 복구 요청 | [5-3](#unit-5-3) | [REQ-AUTH-005](API_OUTLINE.md#api-req-auth-005) |
| [API-AUTH-11](COMMON/API-SPEC/AUTH_API.md#api-auth-11) · 비밀번호 복구 확정·취소 | [5-3](#unit-5-3) | [REQ-AUTH-005](API_OUTLINE.md#api-req-auth-005) |
| [API-AUTH-12](COMMON/API-SPEC/AUTH_API.md#api-auth-12) · 추가 인증 challenge 확인·재요청·취소 | [5-3](#unit-5-3) | [REQ-AUTH-006](API_OUTLINE.md#api-req-auth-006) |
| [API-AUTH-13](COMMON/API-SPEC/AUTH_API.md#api-auth-13) · 제한된 인증 challenge 상태 확인 | [5-3](#unit-5-3) | [REQ-AUTH-004](API_OUTLINE.md#api-req-auth-004), [REQ-AUTH-005](API_OUTLINE.md#api-req-auth-005), [REQ-AUTH-006](API_OUTLINE.md#api-req-auth-006) |
| [API-CLIENT-01](COMMON/API-SPEC/CLIENT_API.md#api-client-01) · 고객 목록·선택지 | [5-8](#unit-5-8) | [REQ-CLI-002](API_OUTLINE.md#api-req-cli-002), [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-PRJ-001](API_OUTLINE.md#api-req-prj-001), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001), [REQ-FRM-005](API_OUTLINE.md#api-req-frm-005), [REQ-CLI-001](API_OUTLINE.md#api-req-cli-001), [REQ-CLI-004](API_OUTLINE.md#api-req-cli-004), [REQ-CON-001](API_OUTLINE.md#api-req-con-001), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002), [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-LED-005](API_OUTLINE.md#api-req-led-005), [REQ-INV-007](API_OUTLINE.md#api-req-inv-007) |
| [API-CLIENT-02](COMMON/API-SPEC/CLIENT_API.md#api-client-02) · 고객 상세·필드 | [5-8](#unit-5-8) | [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-CLI-004](API_OUTLINE.md#api-req-cli-004), [REQ-CLI-005](API_OUTLINE.md#api-req-cli-005) |
| [API-CLIENT-03](COMMON/API-SPEC/CLIENT_API.md#api-client-03) · 고객과 기본 담당자 생성 | [5-8](#unit-5-8) | [REQ-CLI-001](API_OUTLINE.md#api-req-cli-001), [REQ-PRJ-001](API_OUTLINE.md#api-req-prj-001), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001) |
| [API-CLIENT-04](COMMON/API-SPEC/CLIENT_API.md#api-client-04) · 공간 고객 필드 생성 | [5-8](#unit-5-8) | [REQ-CLI-004](API_OUTLINE.md#api-req-cli-004) |
| [API-CLIENT-05](COMMON/API-SPEC/CLIENT_API.md#api-client-05) · 공간 고객 필드 이름 변경 | [5-8](#unit-5-8) | [REQ-CLI-004](API_OUTLINE.md#api-req-cli-004) |
| [API-CLIENT-06](COMMON/API-SPEC/CLIENT_API.md#api-client-06) · 공간 고객 필드와 연결 값 제거 | [5-8](#unit-5-8) | [REQ-CLI-004](API_OUTLINE.md#api-req-cli-004) |
| [API-CLIENT-07](COMMON/API-SPEC/CLIENT_API.md#api-client-07) · 고객별 텍스트 값 저장 | [5-8](#unit-5-8) | [REQ-CLI-004](API_OUTLINE.md#api-req-cli-004) |
| [API-CLIENT-08](COMMON/API-SPEC/CLIENT_API.md#api-client-08) · 고객 이미지 연결·제거 | [5-8](#unit-5-8) | [REQ-CLI-005](API_OUTLINE.md#api-req-cli-005) |
| [API-DOCUMENT-01](COMMON/API-SPEC/DOCUMENT_API.md#api-document-01) · 제안 목록·상세 | [5-14](#unit-5-14) | [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001), [REQ-PRO-003](API_OUTLINE.md#api-req-pro-003), [REQ-PRO-005](API_OUTLINE.md#api-req-pro-005), [REQ-PRO-004](API_OUTLINE.md#api-req-pro-004), [REQ-PRO-002](API_OUTLINE.md#api-req-pro-002) |
| [API-DOCUMENT-02](COMMON/API-SPEC/DOCUMENT_API.md#api-document-02) · 제안서 생성 | [5-14](#unit-5-14) | [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001) |
| [API-DOCUMENT-03](COMMON/API-SPEC/DOCUMENT_API.md#api-document-03) · 제안 패키지 항목 명령 | [5-14](#unit-5-14) | [REQ-PRO-002](API_OUTLINE.md#api-req-pro-002) |
| [API-DOCUMENT-04](COMMON/API-SPEC/DOCUMENT_API.md#api-document-04) · 제안 스타일·표지 저장 | [5-14](#unit-5-14) | [REQ-PRO-003](API_OUTLINE.md#api-req-pro-003) |
| [API-DOCUMENT-05](COMMON/API-SPEC/DOCUMENT_API.md#api-document-05) · 제안 전달 의도 접수 | [5-14](#unit-5-14) | [REQ-PRO-004](API_OUTLINE.md#api-req-pro-004) |
| [API-DOCUMENT-06](COMMON/API-SPEC/DOCUMENT_API.md#api-document-06) · 제안 만료·내부 수락·보관 | [5-14](#unit-5-14) | [REQ-PRO-005](API_OUTLINE.md#api-req-pro-005) |
| [API-DOCUMENT-07](COMMON/API-SPEC/DOCUMENT_API.md#api-document-07) · 제안 리마인더·규칙 조회 | [5-15](#unit-5-15) | [REQ-PRO-006](API_OUTLINE.md#api-req-pro-006) |
| [API-DOCUMENT-08](COMMON/API-SPEC/DOCUMENT_API.md#api-document-08) · 제안 리마인더 저장 | [5-15](#unit-5-15) | [REQ-PRO-006](API_OUTLINE.md#api-req-pro-006) |
| [API-DOCUMENT-09](COMMON/API-SPEC/DOCUMENT_API.md#api-document-09) · 제안 후속 규칙 독립 저장 | [5-15](#unit-5-15) | [REQ-PRO-006](API_OUTLINE.md#api-req-pro-006) |
| [API-DOCUMENT-10](COMMON/API-SPEC/DOCUMENT_API.md#api-document-10) · 계약 목록·상세 | [5-16](#unit-5-16) | [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-CON-001](API_OUTLINE.md#api-req-con-001), [REQ-CON-002](API_OUTLINE.md#api-req-con-002), [REQ-CON-003](API_OUTLINE.md#api-req-con-003), [REQ-CON-004](API_OUTLINE.md#api-req-con-004) |
| [API-DOCUMENT-11](COMMON/API-SPEC/DOCUMENT_API.md#api-document-11) · 계약 기본·지급 조건 확정 | [5-16](#unit-5-16) | [REQ-CON-001](API_OUTLINE.md#api-req-con-001), [REQ-CON-002](API_OUTLINE.md#api-req-con-002) |
| [API-DOCUMENT-12](COMMON/API-SPEC/DOCUMENT_API.md#api-document-12) · 계약 유형 전환 | [5-16](#unit-5-16) | [REQ-CON-003](API_OUTLINE.md#api-req-con-003) |
| [API-DOCUMENT-13](COMMON/API-SPEC/DOCUMENT_API.md#api-document-13) · 작성자 본인 서명 기록 | [5-16](#unit-5-16) | [REQ-CON-004](API_OUTLINE.md#api-req-con-004) |
| [API-FORM-01](COMMON/API-SPEC/FORM_API.md#api-form-01) · 폼 목록·상세·공유 선택지 | [5-21](#unit-5-21) | [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-FRM-001](API_OUTLINE.md#api-req-frm-001), [REQ-FRM-002](API_OUTLINE.md#api-req-frm-002), [REQ-FRM-003](API_OUTLINE.md#api-req-frm-003), [REQ-FRM-004](API_OUTLINE.md#api-req-frm-004), [REQ-FRM-005](API_OUTLINE.md#api-req-frm-005) |
| [API-FORM-02](COMMON/API-SPEC/FORM_API.md#api-form-02) · 빈 폼·양식 복사 생성 | [5-21](#unit-5-21) | [REQ-FRM-001](API_OUTLINE.md#api-req-frm-001) |
| [API-FORM-03](COMMON/API-SPEC/FORM_API.md#api-form-03) · 폼 전체 질문 저장 | [5-21](#unit-5-21) | [REQ-FRM-002](API_OUTLINE.md#api-req-frm-002) |
| [API-FORM-04](COMMON/API-SPEC/FORM_API.md#api-form-04) · 폼 표현·captcha 설정 저장 | [5-21](#unit-5-21) | [REQ-FRM-003](API_OUTLINE.md#api-req-frm-003) |
| [API-FORM-05](COMMON/API-SPEC/FORM_API.md#api-form-05) · 저장 내용·설정 게시 | [5-21](#unit-5-21) | [REQ-FRM-004](API_OUTLINE.md#api-req-frm-004) |
| [API-FORM-06](COMMON/API-SPEC/FORM_API.md#api-form-06) · 폼 메일 공유 의도 | [5-21](#unit-5-21) | [REQ-FRM-005](API_OUTLINE.md#api-req-frm-005) |
| [API-FORM-07](COMMON/API-SPEC/FORM_API.md#api-form-07) · 공개 폼 게시본 조회 | [5-22](#unit-5-22) | [REQ-FRM-004](API_OUTLINE.md#api-req-frm-004), [REQ-FRM-007](API_OUTLINE.md#api-req-frm-007) |
| [API-FORM-08](COMMON/API-SPEC/FORM_API.md#api-form-08) · 공개 폼 응답 제출 | [5-22](#unit-5-22) | [REQ-FRM-007](API_OUTLINE.md#api-req-frm-007) |
| [API-FORM-09](COMMON/API-SPEC/FORM_API.md#api-form-09) · 내부 응답 목록·상세 | [5-22](#unit-5-22) | [REQ-FRM-006](API_OUTLINE.md#api-req-frm-006), [REQ-FRM-008](API_OUTLINE.md#api-req-frm-008) |
| [API-FORM-10](COMMON/API-SPEC/FORM_API.md#api-form-10) · 응답 한 건 삭제 | [5-22](#unit-5-22) | [REQ-FRM-008](API_OUTLINE.md#api-req-frm-008) |
| [API-FORM-11](COMMON/API-SPEC/FORM_API.md#api-form-11) · 동일 공개 제출 의도의 접수 확인 | [5-22](#unit-5-22) | [REQ-FRM-007](API_OUTLINE.md#api-req-frm-007) |
| [API-FORM-12](COMMON/API-SPEC/FORM_API.md#api-form-12) · 공개 제출 자격 발급·세대 교체 | [5-22](#unit-5-22) | [REQ-FRM-007](API_OUTLINE.md#api-req-frm-007) |
| [API-INVOICE-01](COMMON/API-SPEC/INVOICE_API.md#api-invoice-01) · 청구 목록·연결 탭 | [5-17](#unit-5-17) | [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-INV-001](API_OUTLINE.md#api-req-inv-001), [REQ-PRJ-002](API_OUTLINE.md#api-req-prj-002), [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-INV-004](API_OUTLINE.md#api-req-inv-004) |
| [API-INVOICE-02](COMMON/API-SPEC/INVOICE_API.md#api-invoice-02) · 청구 편집·미리보기·전달/입금 결과 | [5-17](#unit-5-17) | [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-INV-004](API_OUTLINE.md#api-req-inv-004), [REQ-INV-005](API_OUTLINE.md#api-req-inv-005), [REQ-INV-006](API_OUTLINE.md#api-req-inv-006), [REQ-INV-007](API_OUTLINE.md#api-req-inv-007), [REQ-INV-008](API_OUTLINE.md#api-req-inv-008), [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-INV-001](API_OUTLINE.md#api-req-inv-001) |
| [API-INVOICE-03](COMMON/API-SPEC/INVOICE_API.md#api-invoice-03) · 청구 초안 생성 | [5-17](#unit-5-17) | [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002) |
| [API-INVOICE-04](COMMON/API-SPEC/INVOICE_API.md#api-invoice-04) · 청구 전체 편집 확정 | [5-17](#unit-5-17) | [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-INV-004](API_OUTLINE.md#api-req-inv-004), [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004) |
| [API-INVOICE-05](COMMON/API-SPEC/INVOICE_API.md#api-invoice-05) · 편입 가능한 시간 조회 | [5-17](#unit-5-17) | [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-INV-004](API_OUTLINE.md#api-req-inv-004), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003) |
| [API-INVOICE-06](COMMON/API-SPEC/INVOICE_API.md#api-invoice-06) · 시간 선택을 검증된 편집 초안으로 준비 | [5-17](#unit-5-17) | [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-INV-004](API_OUTLINE.md#api-req-inv-004) |
| [API-INVOICE-07](COMMON/API-SPEC/INVOICE_API.md#api-invoice-07) · 청구 기본값·공간 표시 설정 조회 | [5-18](#unit-5-18) | [REQ-INV-005](API_OUTLINE.md#api-req-inv-005) |
| [API-INVOICE-08](COMMON/API-SPEC/INVOICE_API.md#api-invoice-08) · 신규 청구 기본값 저장 | [5-18](#unit-5-18) | [REQ-INV-005](API_OUTLINE.md#api-req-inv-005) |
| [API-INVOICE-09](COMMON/API-SPEC/INVOICE_API.md#api-invoice-09) · 공간 청구 표시 설정 저장 | [5-18](#unit-5-18) | [REQ-INV-005](API_OUTLINE.md#api-req-inv-005) |
| [API-INVOICE-10](COMMON/API-SPEC/INVOICE_API.md#api-invoice-10) · 청구 즉시 전달·예약 접수 | [5-19](#unit-5-19) | [REQ-INV-007](API_OUTLINE.md#api-req-inv-007) |
| [API-INVOICE-11](COMMON/API-SPEC/INVOICE_API.md#api-invoice-11) · 아직 실행되지 않은 청구 예약 취소 | [5-19](#unit-5-19) | [REQ-INV-007](API_OUTLINE.md#api-req-inv-007) |
| [API-INVOICE-12](COMMON/API-SPEC/INVOICE_API.md#api-invoice-12) · 입금 한 건 기록 | [5-19](#unit-5-19) | [REQ-INV-008](API_OUTLINE.md#api-req-inv-008) |
| [API-INVOICE-13](COMMON/API-SPEC/INVOICE_API.md#api-invoice-13) · 온라인 수납 연결·카드 설정 읽기 | [5-20](#unit-5-20) | [REQ-INV-006](API_OUTLINE.md#api-req-inv-006), [REQ-INV-009](API_OUTLINE.md#api-req-inv-009), [REQ-INV-001](API_OUTLINE.md#api-req-inv-001), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003), [REQ-INV-008](API_OUTLINE.md#api-req-inv-008) |
| [API-INVOICE-14](COMMON/API-SPEC/INVOICE_API.md#api-invoice-14) · 수납 연결 시도 시작 | [5-20](#unit-5-20) | [REQ-INV-009](API_OUTLINE.md#api-req-inv-009) |
| [API-INVOICE-15](COMMON/API-SPEC/INVOICE_API.md#api-invoice-15) · 수납 연결 진행·재요청·취소 | [5-20](#unit-5-20) | [REQ-INV-009](API_OUTLINE.md#api-req-inv-009) |
| [API-INVOICE-16](COMMON/API-SPEC/INVOICE_API.md#api-invoice-16) · 온라인 수납 카드 활성값 저장 | [5-20](#unit-5-20) | [REQ-INV-009](API_OUTLINE.md#api-req-inv-009) |
| [API-LEDGER-01](COMMON/API-SPEC/LEDGER_API.md#api-ledger-01) · 장부 요약·수입·비용 조회 | [5-25](#unit-5-25) | [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-LED-001](API_OUTLINE.md#api-req-led-001), [REQ-LED-002](API_OUTLINE.md#api-req-led-002), [REQ-LED-003](API_OUTLINE.md#api-req-led-003), [REQ-LED-004](API_OUTLINE.md#api-req-led-004), [REQ-LED-005](API_OUTLINE.md#api-req-led-005), [REQ-LED-006](API_OUTLINE.md#api-req-led-006), [REQ-LED-007](API_OUTLINE.md#api-req-led-007), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006) |
| [API-LEDGER-02](COMMON/API-SPEC/LEDGER_API.md#api-ledger-02) · 개인 비용 포함 표시 설정 | [5-25](#unit-5-25) | [REQ-LED-001](API_OUTLINE.md#api-req-led-001) |
| [API-LEDGER-03](COMMON/API-SPEC/LEDGER_API.md#api-ledger-03) · 수동 수입 추가 | [5-25](#unit-5-25) | [REQ-LED-002](API_OUTLINE.md#api-req-led-002) |
| [API-LEDGER-04](COMMON/API-SPEC/LEDGER_API.md#api-ledger-04) · 수동 수입 삭제 | [5-25](#unit-5-25) | [REQ-LED-002](API_OUTLINE.md#api-req-led-002) |
| [API-LEDGER-05](COMMON/API-SPEC/LEDGER_API.md#api-ledger-05) · 비용 생성 | [5-26](#unit-5-26) | [REQ-LED-003](API_OUTLINE.md#api-req-led-003) |
| [API-LEDGER-06](COMMON/API-SPEC/LEDGER_API.md#api-ledger-06) · 비용 개별 저장 | [5-26](#unit-5-26) | [REQ-LED-003](API_OUTLINE.md#api-req-led-003) |
| [API-LEDGER-07](COMMON/API-SPEC/LEDGER_API.md#api-ledger-07) · 비용 분류 생성 | [5-26](#unit-5-26) | [REQ-LED-004](API_OUTLINE.md#api-req-led-004) |
| [API-LEDGER-08](COMMON/API-SPEC/LEDGER_API.md#api-ledger-08) · 비용 개인 여부·분류 일괄 변경 | [5-26](#unit-5-26) | [REQ-LED-005](API_OUTLINE.md#api-req-led-005) |
| [API-LEDGER-09](COMMON/API-SPEC/LEDGER_API.md#api-ledger-09) · 비용 CSV 보기용 snapshot 준비 | [5-27](#unit-5-27) | [REQ-LED-006](API_OUTLINE.md#api-req-led-006) |
| [API-LEDGER-10](COMMON/API-SPEC/LEDGER_API.md#api-ledger-10) · 준비한 CSV 내용 조회 | [5-27](#unit-5-27) | [REQ-LED-006](API_OUTLINE.md#api-req-led-006) |
| [API-LEDGER-11](COMMON/API-SPEC/LEDGER_API.md#api-ledger-11) · CSV 비용 일괄 반입 확정 | [5-27](#unit-5-27) | [REQ-LED-007](API_OUTLINE.md#api-req-led-007) |
| [API-LEDGER-12](COMMON/API-SPEC/LEDGER_API.md#api-ledger-12) · 확정한 비용 반입 결과 조회 | [5-27](#unit-5-27) | [REQ-LED-007](API_OUTLINE.md#api-req-led-007) |
| [API-NAV-01](COMMON/API-SPEC/NAV_API.md#api-nav-01) · 현재 업무 접근 문맥 | [5-4](#unit-5-4) | [REQ-NAV-001](API_OUTLINE.md#api-req-nav-001) · [REQ-TEAM-003](API_OUTLINE.md#api-req-team-003) · [REQ-AUTH-007](API_OUTLINE.md#api-req-auth-007) · [REQ-PRJ-001](API_OUTLINE.md#api-req-prj-001) · [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001) |
| [API-NAV-02](COMMON/API-SPEC/NAV_API.md#api-nav-02) · 허용 업무 전역 검색 | [5-29](#unit-5-29) | [REQ-NAV-002](API_OUTLINE.md#api-req-nav-002) |
| [API-NAV-03](COMMON/API-SPEC/NAV_API.md#api-nav-03) · 업무·재무 요약 | [5-29](#unit-5-29) | [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006) |
| [API-PROJECT-01](COMMON/API-SPEC/PROJECT_API.md#api-project-01) · 프로젝트 목록·보드·선택지 | [5-9](#unit-5-9) | [REQ-CLI-003](API_OUTLINE.md#api-req-cli-003), [REQ-PRJ-002](API_OUTLINE.md#api-req-prj-002), [REQ-TIM-001](API_OUTLINE.md#api-req-tim-001), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001), [REQ-FRM-005](API_OUTLINE.md#api-req-frm-005) · [REQ-TEAM-002](API_OUTLINE.md#api-req-team-002), [REQ-CON-001](API_OUTLINE.md#api-req-con-001), [REQ-INV-002](API_OUTLINE.md#api-req-inv-002), [REQ-TIM-004](API_OUTLINE.md#api-req-tim-004), [REQ-LED-005](API_OUTLINE.md#api-req-led-005), [REQ-PRJ-001](API_OUTLINE.md#api-req-prj-001), [REQ-PRJ-003](API_OUTLINE.md#api-req-prj-003), [REQ-PRJ-004](API_OUTLINE.md#api-req-prj-004), [REQ-TSK-001](API_OUTLINE.md#api-req-tsk-001), [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010), [REQ-TIM-002](API_OUTLINE.md#api-req-tim-002), [REQ-LED-003](API_OUTLINE.md#api-req-led-003) |
| [API-PROJECT-02](COMMON/API-SPEC/PROJECT_API.md#api-project-02) · 프로젝트 상세·연결 업무 문맥 | [5-9](#unit-5-9) | [REQ-PRJ-005](API_OUTLINE.md#api-req-prj-005), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-PRJ-003](API_OUTLINE.md#api-req-prj-003), [REQ-PRJ-004](API_OUTLINE.md#api-req-prj-004) |
| [API-PROJECT-03](COMMON/API-SPEC/PROJECT_API.md#api-project-03) · 프로젝트 생성 | [5-9](#unit-5-9) | [REQ-PRJ-001](API_OUTLINE.md#api-req-prj-001), [REQ-PRO-001](API_OUTLINE.md#api-req-pro-001) |
| [API-PROJECT-04](COMMON/API-SPEC/PROJECT_API.md#api-project-04) · 프로젝트 이름·단계·태그 연결 | [5-9](#unit-5-9) | [REQ-PRJ-003](API_OUTLINE.md#api-req-prj-003), [REQ-PRJ-004](API_OUTLINE.md#api-req-prj-004) |
| [API-PROJECT-05](COMMON/API-SPEC/PROJECT_API.md#api-project-05) · 태그 생성 또는 재사용 후 연결 | [5-9](#unit-5-9) | [REQ-PRJ-004](API_OUTLINE.md#api-req-prj-004) |
| [API-PROJECT-06](COMMON/API-SPEC/PROJECT_API.md#api-project-06) · 공간 프로젝트 태그 이름 변경 | [5-9](#unit-5-9) | [REQ-PRJ-004](API_OUTLINE.md#api-req-prj-004) |
| [API-PROJECT-07](COMMON/API-SPEC/PROJECT_API.md#api-project-07) · 프로젝트 업무 조건 저장 | [5-9](#unit-5-9) | [REQ-PRJ-005](API_OUTLINE.md#api-req-prj-005) |
| [API-SCHEDULING-01](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-01) · 캘린더 연결·선택지 조회 | [5-23](#unit-5-23) | [REQ-SCH-001](API_OUTLINE.md#api-req-sch-001), [REQ-SCH-002](API_OUTLINE.md#api-req-sch-002), [REQ-SCH-003](API_OUTLINE.md#api-req-sch-003) |
| [API-SCHEDULING-02](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-02) · 캘린더 연결 시도 | [5-23](#unit-5-23) | [REQ-SCH-001](API_OUTLINE.md#api-req-sch-001) |
| [API-SCHEDULING-03](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-03) · 캘린더 연결 완료·취소 | [5-23](#unit-5-23) | [REQ-SCH-001](API_OUTLINE.md#api-req-sch-001) |
| [API-SCHEDULING-04](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-04) · 예약 유형 목록·상세 | [5-24](#unit-5-24) | [REQ-PRO-006](API_OUTLINE.md#api-req-pro-006), [REQ-SCH-002](API_OUTLINE.md#api-req-sch-002), [REQ-SCH-003](API_OUTLINE.md#api-req-sch-003), [REQ-SCH-004](API_OUTLINE.md#api-req-sch-004) |
| [API-SCHEDULING-05](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-05) · 예약 유형 생성 | [5-24](#unit-5-24) | [REQ-SCH-002](API_OUTLINE.md#api-req-sch-002), [REQ-SCH-003](API_OUTLINE.md#api-req-sch-003), [REQ-SCH-004](API_OUTLINE.md#api-req-sch-004) |
| [API-SCHEDULING-06](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-06) · 예약 유형 전체 저장 | [5-24](#unit-5-24) | [REQ-SCH-002](API_OUTLINE.md#api-req-sch-002), [REQ-SCH-003](API_OUTLINE.md#api-req-sch-003), [REQ-SCH-004](API_OUTLINE.md#api-req-sch-004) |
| [API-SCHEDULING-07](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-07) · 공개 예약 유형·슬롯 조회 | [5-24](#unit-5-24) | [REQ-SCH-005](API_OUTLINE.md#api-req-sch-005) |
| [API-SCHEDULING-08](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-08) · 연결 캘린더 선택 저장 | [5-23](#unit-5-23) | [REQ-SCH-001](API_OUTLINE.md#api-req-sch-001) |
| [API-SERVICE-01](COMMON/API-SPEC/SERVICE_API.md#api-service-01) · 서비스·분류 조회 | [5-13](#unit-5-13) | [REQ-SVC-001](API_OUTLINE.md#api-req-svc-001), [REQ-SVC-002](API_OUTLINE.md#api-req-svc-002), [REQ-SVC-003](API_OUTLINE.md#api-req-svc-003), [REQ-PRO-002](API_OUTLINE.md#api-req-pro-002), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003) |
| [API-SERVICE-02](COMMON/API-SPEC/SERVICE_API.md#api-service-02) · 서비스 상세 | [5-13](#unit-5-13) | [REQ-SVC-001](API_OUTLINE.md#api-req-svc-001), [REQ-SVC-002](API_OUTLINE.md#api-req-svc-002), [REQ-SVC-003](API_OUTLINE.md#api-req-svc-003), [REQ-INV-003](API_OUTLINE.md#api-req-inv-003) |
| [API-SERVICE-03](COMMON/API-SPEC/SERVICE_API.md#api-service-03) · 서비스 생성 | [5-13](#unit-5-13) | [REQ-SVC-002](API_OUTLINE.md#api-req-svc-002) |
| [API-SERVICE-04](COMMON/API-SPEC/SERVICE_API.md#api-service-04) · 서비스 수정 | [5-13](#unit-5-13) | [REQ-SVC-002](API_OUTLINE.md#api-req-svc-002) |
| [API-SERVICE-05](COMMON/API-SPEC/SERVICE_API.md#api-service-05) · 서비스 삭제 | [5-13](#unit-5-13) | [REQ-SVC-002](API_OUTLINE.md#api-req-svc-002) |
| [API-SERVICE-06](COMMON/API-SPEC/SERVICE_API.md#api-service-06) · 카탈로그 서비스 독립 복사 | [5-13](#unit-5-13) | [REQ-SVC-003](API_OUTLINE.md#api-req-svc-003) |
| [API-SETTINGS-01](COMMON/API-SPEC/SETTINGS_API.md#api-settings-01) · 회사·브랜딩 설정 읽기 | [5-6](#unit-5-6) | [REQ-AUTH-007](API_OUTLINE.md#api-req-auth-007), [REQ-SET-001](API_OUTLINE.md#api-req-set-001), [REQ-SET-002](API_OUTLINE.md#api-req-set-002), [REQ-SET-003](API_OUTLINE.md#api-req-set-003), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003) |
| [API-SETTINGS-02](COMMON/API-SPEC/SETTINGS_API.md#api-settings-02) · 회사 초기 설정 완료 | [5-6](#unit-5-6) | [REQ-AUTH-007](API_OUTLINE.md#api-req-auth-007) |
| [API-SETTINGS-03](COMMON/API-SPEC/SETTINGS_API.md#api-settings-03) · 회사 세부·로고·공개 주소 저장 | [5-6](#unit-5-6) | [REQ-SET-001](API_OUTLINE.md#api-req-set-001), [REQ-SET-003](API_OUTLINE.md#api-req-set-003), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003) |
| [API-SETTINGS-04](COMMON/API-SPEC/SETTINGS_API.md#api-settings-04) · 문서 브랜드 기본값·선택 로고 저장 | [5-6](#unit-5-6) | [REQ-SET-002](API_OUTLINE.md#api-req-set-002) |
| [API-SETTINGS-05](COMMON/API-SPEC/SETTINGS_API.md#api-settings-05) · 공개 회사 프로필 조회 | [5-6](#unit-5-6) | [REQ-SET-003](API_OUTLINE.md#api-req-set-003) |
| [API-SETTINGS-06](COMMON/API-SPEC/SETTINGS_API.md#api-settings-06) · 포털 표시 설정·미리보기 자료 | [5-6](#unit-5-6) | [REQ-CLI-006](API_OUTLINE.md#api-req-cli-006) |
| [API-SETTINGS-07](COMMON/API-SPEC/SETTINGS_API.md#api-settings-07) · 포털 한 필드 저장 | [5-6](#unit-5-6) | [REQ-CLI-006](API_OUTLINE.md#api-req-cli-006) |
| [API-SETTINGS-08](COMMON/API-SPEC/SETTINGS_API.md#api-settings-08) · 개인 표시 프로필 조회 | [5-7](#unit-5-7) | [REQ-SET-004](API_OUTLINE.md#api-req-set-004) · [REQ-NAV-001](API_OUTLINE.md#api-req-nav-001) · [REQ-SUB-001](API_OUTLINE.md#api-req-sub-001) |
| [API-SETTINGS-09](COMMON/API-SPEC/SETTINGS_API.md#api-settings-09) · 개인 표시 프로필 저장 | [5-7](#unit-5-7) | [REQ-SET-004](API_OUTLINE.md#api-req-set-004) |
| [API-SETTINGS-10](COMMON/API-SPEC/SETTINGS_API.md#api-settings-10) · 개인 알림 선호 조회 | [5-7](#unit-5-7) | [REQ-SET-005](API_OUTLINE.md#api-req-set-005) |
| [API-SETTINGS-11](COMMON/API-SPEC/SETTINGS_API.md#api-settings-11) · 개인 알림 선호 저장 | [5-7](#unit-5-7) | [REQ-SET-005](API_OUTLINE.md#api-req-set-005) |
| [API-SETTINGS-12](COMMON/API-SPEC/SETTINGS_API.md#api-settings-12) · 계정 삭제 요청 확인 기록 | [5-3](#unit-5-3) | [REQ-SET-007](API_OUTLINE.md#api-req-set-007) |
| [API-SUBSCRIPTION-01](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-01) · 제품 구독·영수증·해지 결과 | [5-28](#unit-5-28) | [REQ-SUB-001, REQ-SUB-002](API_OUTLINE.md#api-req-sub-002), [REQ-SUB-003](API_OUTLINE.md#api-req-sub-003), [REQ-SUB-004](API_OUTLINE.md#api-req-sub-004) |
| [API-SUBSCRIPTION-02](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-02) · 제품 구독 구매 견적·의도 | [5-28](#unit-5-28) | [REQ-SUB-001](API_OUTLINE.md#api-req-sub-001) |
| [API-SUBSCRIPTION-03](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-03) · 검증된 결제 결과로 구독 확정 | [5-28](#unit-5-28) | [REQ-SUB-001](API_OUTLINE.md#api-req-sub-001) |
| [API-SUBSCRIPTION-04](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-04) · 미확정 구매 의도 취소 | [5-28](#unit-5-28) | [REQ-SUB-001](API_OUTLINE.md#api-req-sub-001) |
| [API-SUBSCRIPTION-05](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-05) · 기간 말 해지 의도 준비 | [5-28](#unit-5-28) | [REQ-SUB-003](API_OUTLINE.md#api-req-sub-003) |
| [API-SUBSCRIPTION-06](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-06) · 기간 말 해지 예약 확정 | [5-28](#unit-5-28) | [REQ-SUB-003](API_OUTLINE.md#api-req-sub-003) |
| [API-SUBSCRIPTION-07](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-07) · 미확정 해지 의도 취소 | [5-28](#unit-5-28) | [REQ-SUB-003](API_OUTLINE.md#api-req-sub-003) |
| [API-SUBSCRIPTION-08](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-08) · 해지 의견 독립 제출 | [5-28](#unit-5-28) | [REQ-SUB-004](API_OUTLINE.md#api-req-sub-004) |
| [API-TASK-01](COMMON/API-SPEC/TASK_API.md#api-task-01) · 할 일 보드·목록 투영 | [5-10](#unit-5-10) | [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-TSK-002](API_OUTLINE.md#api-req-tsk-002), [REQ-TIM-001](API_OUTLINE.md#api-req-tim-001), [REQ-TIM-002](API_OUTLINE.md#api-req-tim-002), [REQ-TSK-001](API_OUTLINE.md#api-req-tsk-001), [REQ-TSK-007](API_OUTLINE.md#api-req-tsk-007) |
| [API-TASK-02](COMMON/API-SPEC/TASK_API.md#api-task-02) · 할 일 상세·하위·활동 | [5-10](#unit-5-10) | [REQ-TSK-003](API_OUTLINE.md#api-req-tsk-003), [REQ-TSK-004](API_OUTLINE.md#api-req-tsk-004), [REQ-TSK-005](API_OUTLINE.md#api-req-tsk-005), [REQ-TSK-007](API_OUTLINE.md#api-req-tsk-007), [REQ-TSK-002](API_OUTLINE.md#api-req-tsk-002), [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010), [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003) |
| [API-TASK-03](COMMON/API-SPEC/TASK_API.md#api-task-03) · 할 일 생성 | [5-10](#unit-5-10) | [REQ-TSK-001](API_OUTLINE.md#api-req-tsk-001) |
| [API-TASK-04](COMMON/API-SPEC/TASK_API.md#api-task-04) · 기존 할 일 필드 저장 | [5-10](#unit-5-10) | [REQ-TSK-003](API_OUTLINE.md#api-req-tsk-003) |
| [API-TASK-05](COMMON/API-SPEC/TASK_API.md#api-task-05) · 할 일 완료·해제 | [5-10](#unit-5-10) | [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-TSK-002](API_OUTLINE.md#api-req-tsk-002) |
| [API-TASK-06](COMMON/API-SPEC/TASK_API.md#api-task-06) · 하위 작업 추가 | [5-10](#unit-5-10) | [REQ-TSK-004](API_OUTLINE.md#api-req-tsk-004) |
| [API-TASK-07](COMMON/API-SPEC/TASK_API.md#api-task-07) · 하위 작업 필드 저장 | [5-10](#unit-5-10) | [REQ-TSK-004](API_OUTLINE.md#api-req-tsk-004) |
| [API-TASK-08](COMMON/API-SPEC/TASK_API.md#api-task-08) · 댓글 등록 | [5-10](#unit-5-10) | [REQ-TSK-005](API_OUTLINE.md#api-req-tsk-005) |
| [API-TASK-09](COMMON/API-SPEC/TASK_API.md#api-task-09) · 공간 할 일 상태 표시 설정 | [5-11](#unit-5-11) | [REQ-TSK-006](API_OUTLINE.md#api-req-tsk-006), [REQ-TSK-001](API_OUTLINE.md#api-req-tsk-001) |
| [API-TASK-10](COMMON/API-SPEC/TASK_API.md#api-task-10) · 상태 표시 설정 저장 | [5-11](#unit-5-11) | [REQ-TSK-006](API_OUTLINE.md#api-req-tsk-006) |
| [API-TASK-11](COMMON/API-SPEC/TASK_API.md#api-task-11) · 할 일 보관·삭제 | [5-11](#unit-5-11) | [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-TSK-007](API_OUTLINE.md#api-req-tsk-007) |
| [API-TASK-12](COMMON/API-SPEC/TASK_API.md#api-task-12) · 작업 템플릿 조회 | [5-11](#unit-5-11) | [REQ-TSK-008](API_OUTLINE.md#api-req-tsk-008), [REQ-TSK-009](API_OUTLINE.md#api-req-tsk-009), [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010) |
| [API-TASK-13](COMMON/API-SPEC/TASK_API.md#api-task-13) · 작업 템플릿 생성 | [5-11](#unit-5-11) | [REQ-TSK-008](API_OUTLINE.md#api-req-tsk-008) |
| [API-TASK-14](COMMON/API-SPEC/TASK_API.md#api-task-14) · 작업 템플릿 이름 저장 | [5-11](#unit-5-11) | [REQ-TSK-008](API_OUTLINE.md#api-req-tsk-008) |
| [API-TASK-15](COMMON/API-SPEC/TASK_API.md#api-task-15) · 템플릿 항목 편집 명령 | [5-11](#unit-5-11) | [REQ-TSK-009](API_OUTLINE.md#api-req-tsk-009) |
| [API-TASK-16](COMMON/API-SPEC/TASK_API.md#api-task-16) · 템플릿을 프로젝트에 일괄 복사 | [5-11](#unit-5-11) | [REQ-TSK-010](API_OUTLINE.md#api-req-tsk-010) |
| [API-TEAM-01](COMMON/API-SPEC/TEAM_API.md#api-team-01) · 팀 소속·초대·프로젝트 팀원 선택지 | [5-4](#unit-5-4) | [REQ-NAV-003](API_OUTLINE.md#api-req-nav-003), [REQ-TSK-001](API_OUTLINE.md#api-req-tsk-001), [REQ-TSK-003](API_OUTLINE.md#api-req-tsk-003), [REQ-TSK-004](API_OUTLINE.md#api-req-tsk-004), [REQ-TIM-001](API_OUTLINE.md#api-req-tim-001), [REQ-TEAM-001](API_OUTLINE.md#api-req-team-001), [REQ-TEAM-002](API_OUTLINE.md#api-req-team-002), [REQ-TEAM-004](API_OUTLINE.md#api-req-team-004) · [REQ-PRJ-001](API_OUTLINE.md#api-req-prj-001) · [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006) |
| [API-TEAM-02](COMMON/API-SPEC/TEAM_API.md#api-team-02) · 팀 초대 생성 | [5-4](#unit-5-4) | [REQ-TEAM-002](API_OUTLINE.md#api-req-team-002) |
| [API-TEAM-03](COMMON/API-SPEC/TEAM_API.md#api-team-03) · 초대 수락용 제한 정보 | [5-4](#unit-5-4) | [REQ-TEAM-003](API_OUTLINE.md#api-req-team-003) |
| [API-TEAM-04](COMMON/API-SPEC/TEAM_API.md#api-team-04) · 초대 수락과 기존·신규 계정 연결 | [5-4](#unit-5-4) | [REQ-TEAM-003](API_OUTLINE.md#api-req-team-003) |
| [API-TEAM-05](COMMON/API-SPEC/TEAM_API.md#api-team-05) · 초대·가입 소속 접근 회수 | [5-4](#unit-5-4) | [REQ-TEAM-004](API_OUTLINE.md#api-req-team-004) |
| [API-TIME-01](COMMON/API-SPEC/TIME_API.md#api-time-01) · 시간 목록·보고·연결 합계 | [5-12](#unit-5-12) | [REQ-PRJ-006](API_OUTLINE.md#api-req-prj-006), [REQ-TIM-003](API_OUTLINE.md#api-req-tim-003), [REQ-TIM-002](API_OUTLINE.md#api-req-tim-002), [REQ-TSK-002](API_OUTLINE.md#api-req-tsk-002), [REQ-TIM-001](API_OUTLINE.md#api-req-tim-001) |
| [API-TIME-02](COMMON/API-SPEC/TIME_API.md#api-time-02) · 수동 시간 또는 멈춘 타이머 기록 확정 | [5-12](#unit-5-12) | [REQ-TIM-001](API_OUTLINE.md#api-req-tim-001), [REQ-TIM-002](API_OUTLINE.md#api-req-tim-002) |

<a id="open-items"></a>
## 미결의 영향과 후속 확인

| 항목 | 5-1 처리 | 담당 단위·차단 시점 |
| --- | --- | --- |
| Q-018 개인 비용 전환 차이 | 개별/일괄을 보존하는 공통 DB 예외 | [5-26 전이표](COMMON/DB-SCHEMA/EXPENSE.md#personal-transitions). 동작 통일을 하려면 결정 필요; 현행 두 경로 기준의 설계는 가능 |
| Q-028 Admin 지연 응답 | C07의 문맥/세대 기준, 실제 수정 완료 아님 | 5-2의 FE 전환·구현 수용 시나리오,7단계 수정·8단계 경합 실행 검증 |
| Q-004/005 인증·탈퇴/보존 | 비밀 응답·일반 업무 복구 분리, 기간 임의 확정 안 함 | 5-2/3/4/5 및 기록 소유 단위의 해당 계약 확정 전 결정; 실제 인증/삭제 호출은 없음 |
| Q-021/027 실가격·공급자 | 접수·실행·불명 결과 구분 | 5-14/19/20/21/23/28. 실제 가격/자격/provider 상세 확정 전 영향 계약은 draft/보류 |
| 기존 테스트 잔여 | 설계 확인과 실행 검증 분리 | 기본5초2,140건 중2,056통과84실패, 실패19파일130건15초통과의 기존 이력. 이번 재실행 없음;7/8단계에서 관련 기본조건·통합 재검증 |
| UWR-001/002·VoiceOver | 종료/음성 제외 유지 | 재개·실행 통과로 바꾸지 않음 |
| G06/Office·기존 자료/정책 | 미제공/대기 유지 | 5-5/29와 자료 소비 단위, 제공 준비에서 실제 수신·열람 확인 전 완료 금지 |

<a id="rule-map"></a>
## 규칙의 적용 위치

아래 표와 [현행 정본별 적용 절차](DESIGN_WORK_RULES.md#sources)를 함께 확인한다. [기존 발견에 따른 확인 질문](DESIGN_REVIEW_RULES.md#lessons)은 해당 단위의 작성·검토 양쪽에서 사용한다.

| 현행 기준 | 적용 위치 | 확인 방법 |
| --- | --- | --- |
| AGENT/PM 결정·기획 검토·TODO Software Reference | 본 문서 진행·정본·125/143 대응, EXECUTION_PLAN | 사용자 범위·현재 상태·작성/별도 검토·미실행 구분 |
| BACKEND/MODULAR_MONOLITH/SHARED_PRESENTATION/BE AGENTS | API C01~C03/C12, DB01/04 | 실제 shared port/filter/main·소속 query와 새 계약 비교 |
| API_SPEC/API_CONTRACT | API C03~C05/C11~C14, 본 문서 소유표 | DTO/null/status/error/소비자/호환 필수 칸, 정본1개·draft 유지 |
| TRANSACTION | API C06/C13, DB04~06 | 원자 범위·같은 context·멱등 복구 순서·외부 불명·영역별 예외 |
| OBSERVABILITY/COMMENT_AND_LOGGING | API C09/C10, DB07 | request ID·안전로그·한국어 코드/Prisma/COMMENT 설명 분리 |
| DB_SCHEMA/TIME_AND_TIMEZONE | DB01~08, API C08 | schema/SQL·금액·날짜/시각·소속/과거 참조·전환 보존 |
| FRONT User/Admin·STATE_AND_DATA·검토 기준 | API C07/C12/C14 | PreviewScope·Admin provider·별도 client와 복구/늦은 응답 차이 |

규칙 학습·재사용 범위와 작성 당시 자체 점검은 [5-1 작성 기록](EXECUTION_PLAN.md#stage5-1-draft-20261217), 이번 직접 확인·보완·재검토·미실행은 [별도 검토 기록](EXECUTION_PLAN.md#stage5-1-review-20261217)에 남긴다. [5-2 기록](EXECUTION_PLAN.md#stage5-2-draft-20261218)과 [5-2 별도 검토·보완](EXECUTION_PLAN.md#stage5-2-review-20261218)을 구분한다. 대응표 등재만으로 각 단위의 별도 검토를 완료 처리하지 않는다. [5-3 별도 검토·보완](EXECUTION_PLAN.md#stage5-3-review-20261218)은 인증 09~13·설정 12와 선행 계약의 연결 범위에 한한다.
