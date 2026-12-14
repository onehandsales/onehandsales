# Software Next Feature Priorities

## 현재 다음 작업 — 2026-12-13

TG42 인계 뒤 사용자 직접 웹 검수가 남아 있다. 검수에서 발견한 사항을 기존 TG와 연결해 수정·재확인하고 결과를 확정한다. 이후 사용자 요청에 따라 요구사항 명세 → 기능 명세 → DB 설계 → API 설계를 진행한다. [현재 로드맵](../../PM_AGENT/PLANNING/ROADMAP.md)과 [결정·대기](../../../TODO/TOSS_UXUI_PLAN/DECISIONS-AND-BLOCKERS.md)를 따른다.

현재는 새로운 Goal·계약·실제 연동을 시작하지 않는다. 아래 우선순위는 2026-11-17 제안 이력이며 새 실행 순서가 아니다.

## 이전 제안

Updated: 2026-11-17

1. [Bonsai 근거](../../UXUI_AGENT/PLANNING/BONSAI_BENCHMARK_RESEARCH.md)와 [전체 대응표](../../PM_AGENT/PLANNING/BONSAI_FEATURE_PARITY_MATRIX.md)에서 조사 공백을 확인한다.
2. Gummble·실계정 화면과 공식 도움말/API를 대조한다.
3. 고객·거래·견적·문서·수행·청구 중심 흐름을 mock과 계약 초안으로 연결한다.
4. 첫 고객·거래 단위부터 API·DB·권한·오류를 확정하고 수직 구현한다.
5. 같은 고객의 견적·프로젝트·청구로 확장하면서 값·상태·재시도를 검증한다.
6. 포털·팀·인력·보고서·자동화·연동 등 전체 대응을 진행하고 기존 참조를 정리한다.

첫 Kit·업종 확정은 선행 조건이 아니다. 실제 결제 제공자·사업 과금 정책은 별도로 정하되 청구·수금 기능을 목표 범위에서 제외하지 않는다.

[전환 영향](BONSAI_TRANSITION_MATRIX.md), [DB 계획](../DB_SCHEMA/BONSAI_SCHEMA_PLAN.md), [로드맵](../../PM_AGENT/PLANNING/ROADMAP.md)을 따른다.
