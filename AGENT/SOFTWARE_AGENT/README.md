# SOFTWARE_AGENT

**최신 실행 승인 — 2026-12-11:** 재작업 묶음 1 TG00→TG01의 실제 대표 화면 구현·개발 검증이 승인됐다. 직전 문서 재정비분은 별도 커밋하고 TG00도 개별 커밋한다. TG01은 사용자 디자인 방향 확인 전까지 완료 처리·완료 커밋하지 않는다. TG02 이후는 시작하지 않는다. 아래 2026-12-10의 문서 전용 범위는 당시 이력이다.

현재 FE 전환 기준(2026-12-10): [UX 026](../UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md)과 [TOSS_UXUI_PLAN](../../TODO/TOSS_UXUI_PLAN/README.md)의 토스 방향·ko/ja/en·한국어 기본값을 우선한다. 이전 TG00~TG08 개발 결과를 보존하고 탐색·화면 구성·입력 경험까지 토스처럼 재구성하는 계획을 재정비한다. 현재는 문서 작업이며 새 FE 구현/검증/커밋은 미착수다. 목 인증/업무·다국어 기반·기존 데이터 연결은 재사용한다. 아래 Bonsai 전환·API/DB 제안은 이전 제품/장기 설계 자료이고 이번 FE의 설계 선행 조건이 아니다. 구조·책임·검증 기술 규칙은 유지한다.

참고 기준 갱신: 2026-11-17. 과거 구현·검증 날짜는 아래 기록을 따른다.

Bonsai 전환을 위한 API·DB·FE/BE 구조와 검증 기준을 관리한다. 현재 코드는 이미 Workspace와 범용 CRM 코어를 포함한다. [현재 구현](../PM_AGENT/PLANNING/IMPLEMENTATION_STATUS.md)을 기준으로 하고 목표를 완료 상태로 표현하지 않는다.

## 정본

- [현재/목표 경계](COMMON/IMPLEMENTATION_BOUNDARY.md)
- [전환 의존·순서](COMMON/BONSAI_TRANSITION_MATRIX.md)
- [DB 계획](DB_SCHEMA/BONSAI_SCHEMA_PLAN.md)
- [DB 문서 목록](DB_SCHEMA/README.md)
- [Backend](BACKEND_AGENT/README.md)
- [Frontend](FRONT_AGENT/README.md)
- [환경](COMMON/ENVIRONMENT.md), [API 목록](COMMON/API_SAMPLE.md), [QA](COMMON/QA_CHECKLIST.md)

## 기술 원칙

백엔드는 단일 NestJS modular monolith + Clean Architecture다. 다른 모듈의 Prisma repository를 직접 사용하지 않고 공개 application/query port로 협력한다. 트랜잭션 경계는 application이 소유한다.

프런트는 User Web/Admin Web의 독립 앱 구조와 feature 경계를 유지한다. mock 화면 검토는 가능하나 실제 연동 전에 API·오류·권한 계약을 정한다.

DB는 고객·거래·견적·문서·수행·청구의 명시적 업무 모델과 필요한 사용자 필드·보기 확장을 함께 검토한다. 모든 동적 기능을 없애거나 기존 모델 이름만 바꾸지 않는다. 실제 제거는 데이터·API·FE·테스트 의존을 함께 처리한다.

제품 범위는 [PM 036](../PM_AGENT/DECISIONS/036_bonsai_benchmark_transition.md), 화면 기준은 [UX 025](../UXUI_AGENT/DECISIONS/025_uxui_bonsai_reference.md)를 따른다.
