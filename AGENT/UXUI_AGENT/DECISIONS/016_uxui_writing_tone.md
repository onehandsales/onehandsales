# UX/UI Writing Tone Decision

참조 기준 갱신: 2026-12-10
상태: 과거 기록 / 현재 방향은 [026 — 토스의 깔끔함·단순함](026_uxui_toss_clarity_simplicity.md)

과거 문체·버튼 표현을 보존한다. 현재 문구는 [UX 문구 기준](../PLANNING/UX_WRITING_GUIDE.md)을 따른다. 현재는 한국어·일본어·영어를 지원하고 한국어를 기본값으로 한다. 해요체의 기계적 적용과 모든 왼쪽 버튼의 명칭 통일은 전환 규칙으로 사용하지 않는다.

## 이전 기록


참고 기준 갱신: 2026-11-17. 과거 구현·검증 날짜는 아래 기록을 따른다.

> 2026-11-17 보충: 기존 문구의 보조 기준이다. Bonsai 원문·맥락·locale 대응은 [025](025_uxui_bonsai_reference.md)와 [UX_WRITING_GUIDE](../PLANNING/UX_WRITING_GUIDE.md)를 우선하며 해요체를 모든 원문에 일괄 강제하지 않는다.

Date: 2026-09-12

## 1. 결정

OneHand CRM의 사용자 노출 문구는 해요체를 기본으로 한다.

문구는 친근하되 가볍지 않고, 사용자가 지금 해야 할 행동을 짧게 알려야 한다.

## 2. 원칙

- `입니다/습니다/합니다` 체를 쓰지 않는다.
- 결과 문구는 능동형으로 쓴다.
- empty state는 다음 행동을 포함한다.
- error state는 문제와 해결 행동을 함께 말한다.
- 내부 CRM Core 용어를 사용자 화면에 그대로 노출하지 않는다.

## 3. 예시

| 피하기 | 권장 |
| --- | --- |
| 저장되었습니다. | 저장했어요. |
| 불러오는 중입니다. | 불러오고 있어요. |
| 데이터가 없습니다. | 첫 기록을 추가하면 여기에서 볼 수 있어요. |
| Object를 생성하세요. | 관리할 항목을 추가해 보세요. |
| Relationship을 설정하세요. | 관련 기록을 연결해 보세요. |

## 4. 버튼 기준

- 주요 행동은 짧게 쓴다.
- dialog 왼쪽 버튼은 `닫기`로 통일한다.
- `취소`는 오해 가능성이 있으면 피한다.

## 5. 관련 문서

- `AGENT/UXUI_AGENT/PLANNING/UX_WRITING_GUIDE.md`
- `AGENT/UXUI_AGENT/DECISIONS/024_uxui_internal_terms_user_language.md`
- `AGENT/UXUI_AGENT/UX_REVIEW_CHECKLIST.md`
