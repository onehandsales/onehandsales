# UX/UI First Use Flow Decision

참조 기준 갱신: 2026-12-10. 아래 과거 결정의 본문과 날짜는 당시 이력이다.

> **Historical / Superseded — 2026-11-15**
> 아래는 이전 방향의 기록이다. 기존 결정을 보존하기 위한 내용이며 새 작업의 요구사항·선행 조건으로 적용하지 않는다. 당시 [025](025_uxui_bonsai_reference.md)로 대체되었으며 현재 UX/UI 방향은 [026 — 토스의 깔끔함·단순함](026_uxui_toss_clarity_simplicity.md)을 따른다. 과거 Kit·패널·기능 제외 규칙을 새 작업에 승계하지 않는다.

## 이전 기록


Date: 2026-09-12

## 1. 결정

OneHand CRM의 첫 사용 flow는 아래 순서를 기준으로 한다.

```text
로그인/가입
-> 업무 유형 선택
-> Kit 미리보기
-> Workspace 준비
-> 첫 Record 생성
-> 기본 보기 확인
-> 다음 행동 안내
```

## 2. 이유

제품의 첫 가치는 자유로운 설정이 아니라 "내 일에 맞는 CRM이 바로 준비된다"는 경험이다.

첫 사용자가 설정부터 배우면 OneHand CRM의 차별점이 약해진다.

## 3. UX 기준

- 업무 유형 선택은 CRM 설정이 아니라 업무 선택으로 보여야 한다.
- Kit 미리보기는 관리 대상과 관계를 짧게 보여준다.
- Workspace home은 첫 Record 생성으로 이어져야 한다.
- 첫 Record 생성 필드는 최소화한다.
- 저장 후 기본 보기에서 Record를 다시 확인할 수 있어야 한다.

## 4. 제외

- 첫 사용 중 Team 초대 강제
- 결제/구독 유도
- Object/Field/Relation builder
- 자동화 builder
- 대량 import

## 5. 관련 문서

- `AGENT/PM_AGENT/PLANNING/FIRST_USE_EXPERIENCE.md`
- `AGENT/UXUI_AGENT/PLANNING/FIRST_USE_FLOW.md`
- `AGENT/UXUI_AGENT/PLANNING/KIT_SELECTION_UX.md`
- `AGENT/UXUI_AGENT/PLANNING/WORKSPACE_HOME_UX.md`
