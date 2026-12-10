# UX/UI Kit Selection Decision

참조 기준 갱신: 2026-12-10. 아래 과거 결정의 본문과 날짜는 당시 이력이다.

> **Historical / Superseded — 2026-11-15**
> 아래는 이전 방향의 기록이다. 기존 결정을 보존하기 위한 내용이며 새 작업의 요구사항·선행 조건으로 적용하지 않는다. 당시 [025](025_uxui_bonsai_reference.md)로 대체되었으며 현재 UX/UI 방향은 [026 — 토스의 깔끔함·단순함](026_uxui_toss_clarity_simplicity.md)을 따른다. 과거 Kit·패널·기능 제외 규칙을 새 작업에 승계하지 않는다.

## 이전 기록


Date: 2026-09-12

## 1. 결정

Kit 선택 UX는 템플릿 선택이 아니라 업무 유형 선택으로 설계한다.

사용자는 CRM 구조를 직접 고르는 것이 아니라, 자신이 하는 일을 선택한다.

## 2. Kit 카드 기준

Kit 카드에는 아래를 우선 표시한다.

- 직업/업무 이름
- 관리할 주요 대상
- 대표 관계 또는 흐름
- 첫 Record 후보

## 3. Kit 미리보기 기준

미리보기에는 아래를 포함한다.

- 관리 대상
- 핵심 관계
- 기본 보기
- 첫 행동

미리보기에는 아래를 노출하지 않는다.

- 전체 필드 설정
- schema editor
- 고급 권한
- 자동화 builder

## 4. 기타/직접 설명 기준

MVP에서 `기타/직접 설명`은 자유 CRM builder로 이어지면 안 된다.

사용자의 업무 설명을 수집하거나 후속 Kit 준비로 연결할 수 있지만, 즉시 완성된 CRM 생성을 과장하지 않는다.

## 5. 관련 문서

- `AGENT/PM_AGENT/PLANNING/KIT_STRATEGY.md`
- `AGENT/PM_AGENT/DECISIONS/034_first_kit_selection_policy.md`
- `AGENT/UXUI_AGENT/PLANNING/KIT_SELECTION_UX.md`
