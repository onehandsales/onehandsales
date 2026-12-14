# AGENT

제품·UX·Software 문서의 진입점이다. User Web의 현재 기준은 [UX 026의 토스 공개 웹 결정](UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md#toss-web-direction-20261211)과 [TOSS_UXUI_PLAN](../TODO/TOSS_UXUI_PLAN/README.md)이다. Bonsai 자료는 업무 흐름·정보·상태의 보존에 사용하며 목 인증·업무와 한국어 기본/일본어/영어를 유지한다.

2026-12-13 기준 [TG01 새 대표 시안](../TODO/TOSS_UXUI_PLAN/TG01.md#tg01-design-approved)의 **디자인 방향을 확정했다**. TG42까지 개발 검증과 최종 인계를 마쳤고 전체 사용자 직접 검수는 대기다. [현재 단계](PM_AGENT/PLANNING/IMPLEMENTATION_STATUS.md#current-stage-progress)와 [TG42 인계](../TODO/TOSS_UXUI_PLAN/TG42.md#final-front-agent-followup)를 우선 확인한다. 첫 시안·기존 G/BP 결과와 BE/DB 설계 초안은 이력과 적용 범위를 구분한다.

## 시작 순서

1. 현재 사용자 요청과 실제 Git 상태. `AGENT_USAGE_RULES.md`는 현재 저장소에 없으므로 임의 복원하지 않는다.
2. [현재 확정 결정](PM_AGENT/DECISIONS/000_확정_결정.md), [Bonsai 전환 배경(이력)](PM_AGENT/DECISIONS/036_bonsai_benchmark_transition.md)
3. [제품 방향](PM_AGENT/PLANNING/PRODUCT_DIRECTION.md), [기능 대응표](PM_AGENT/PLANNING/BONSAI_FEATURE_PARITY_MATRIX.md)
4. [현재 구현](PM_AGENT/PLANNING/IMPLEMENTATION_STATUS.md)
5. [Gummble 조사 절차](UXUI_AGENT/PLANNING/GUMMBLE_RESEARCH_GUIDE.md), [현재 UX 기준](UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md), [화면·근거 조사](UXUI_AGENT/PLANNING/BONSAI_BENCHMARK_RESEARCH.md)
6. [Software 기준](SOFTWARE_AGENT/README.md), [전환 영향](SOFTWARE_AGENT/COMMON/BONSAI_TRANSITION_MATRIX.md), [DB 계획](SOFTWARE_AGENT/DB_SCHEMA/BONSAI_SCHEMA_PLAN.md)
7. 해당 작업의 아키텍처·컨벤션·검토 기준.

## 역할

| 영역 | 책임 |
| --- | --- |
| [PM_AGENT](PM_AGENT/README.md) | 기능 범위·우선순위·제품 개념·수용 기준·결정 |
| [UXUI_AGENT](UXUI_AGENT/README.md) | 원본 근거·화면·flow·상태·상호작용 |
| [SOFTWARE_AGENT](SOFTWARE_AGENT/README.md) | API·DB·FE/BE 경계·검증·배포 |

제품 범위와 UX, 기술 계약을 서로 연결한다. 모델 단순화가 제품 기능 삭제로 이어지거나, 화면만 닮고 데이터 의미가 달라지는 경우를 함께 검토한다.

## 문서 사용

- 현재 구현 사실은 IMPLEMENTATION_STATUS와 실제 소스로 확인한다.
- 목표 기능은 대응표, 미확인 사항은 조사 문서, DB 제안은 BONSAI_SCHEMA_PLAN으로 구분한다.
- Historical/Superseded 문서의 기존 금지·착수 조건은 현행 규칙이 아니다.
- “AGENT 학습” 요청은 모든 Markdown 문서를 대상으로 하되 사용자 제외 범위를 우선한다.
- 현재 요청은 TODO/TOSS_UXUI_PLAN과 관련 기존 TODO 열람·결과 갱신을 포함한다. 과거 2026-11-17의 TODO 제외 문구는 이번에 적용하지 않는다. TODO_LOG 제외는 유지한다.

[문서 작성 규칙](PM_AGENT/CONVENTION/DOCUMENTATION.md), [기획 검토 기준](PM_AGENT/CONVENTION/PLANNING_REVIEW_CHECKLIST.md)을 따른다. 사용자 요청이 이미 검토를 포함하면 확인을 반복하지 않고 검토 결과를 남긴다.

이번 반영과 정적 검증 기록: [문서 검토](SOFTWARE_AGENT/COMMON/DOCUMENTATION_REVIEW_20261117.md). 공개 API 참고: [Bonsai API](SOFTWARE_AGENT/COMMON/BONSAI_API_REFERENCE.md).
