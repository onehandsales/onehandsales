# UX 문구 기준

상태: 한국어 기본·일본어·영어 문구 적용/개발 검증 결과 보존 / 사용자 직접 검수·원어민 감수와 구분
기준 갱신 · 2026-12-13

현재 적용 결과는 [TG40](../../../TODO/TOSS_UXUI_PLAN/TG40.md)·[TG41](../../../TODO/TOSS_UXUI_PLAN/TG41.md)·[TG42 인계](../../../TODO/TOSS_UXUI_PLAN/TG42.md)를 따른다. 아래는 후속 변경에도 적용할 문구 원칙이며 이번 문서 검토에서 번역 품질·외부 원문을 새로 검증한 것은 아니다.

[026](../DECISIONS/026_uxui_toss_clarity_simplicity.md)과 후속 사용자 결정에 따라 한국어·일본어·영어에서 사용자가 행동과 결과를 쉽게 이해하도록 표현한다. 토스의 [공식 라이팅 원칙](https://toss.tech/article/8-writing-principles-of-toss)을 참고하되 한국어 해요체나 원문 표현을 모든 화면에 일괄 적용하지 않는다.

## 이번 UX 전환의 문구 원칙

[하네스 ux-writing 원문](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/ux-writing/SKILL.md)의 사용자 관점, 결과가 보이는 버튼, 오류 이후 행동, 긴 조건 분리 원칙을 참고한다. [OneHand 학습 기록](UX_UI_DIRECTION.md#toss-design-writing)의 CRM 예시를 실제 상태와 대조해 사용한다.

- 다음 행동과 실제 결과를 예상할 수 있는 이름을 사용한다.
- 중복 제목·설명과 불필요한 기술 용어를 줄인다. 중요한 비용·기한·제약은 남긴다.
- 생성·저장·발송·서명·입금의 상태를 구분한다. 실제 외부 동작을 수행했다고 오인시키지 않는다.
- 오류는 문제와 가능한 해결 행동을 함께 안내한다. 빈 목록과 검색 결과 없음, 조회 실패를 구분한다.
- 닫기·입력 취소·삭제·보관·연결 해제는 실제 결과에 맞게 표현한다. 모든 왼쪽 버튼을 같은 단어로 바꾸는 규칙을 적용하지 않는다.
- 개발용 Local/Mock/Preview 설명·내부 ID·검증 링크·시나리오 제어를 다시 노출하지 않는다. 업무용 미리보기·정상 도움말·오류는 유지한다.
- 제품명은 OneHand CRM을 유지하고 미구현 기능을 제공 중이라고 소개하지 않는다.

고객을 만드는 버튼에는 `고객 추가`처럼 동작을 쓰고, 조회 중에는 `고객 정보를 불러오고 있어요`처럼 기다리는 대상을 쓴다. 제목 아래 설명은 다음 행동이나 실제 조건을 전달할 때 사용한다. 오류에서 재시도를 안내할 때는 제공되는 조작과 초안 보존 여부를 확인한다. 원인을 확인할 수 없는 실패는 확인된 결과까지만 설명한다.

## 업무 의미를 보존할 대응표

아래는 기존 분석을 읽기 위한 개념 대응이다. 최종 3개 언어 용어집은 각 Goal에서 실제 업무 의미를 확인해 정리한다.

| 기존 개념 | 구분할 업무 의미 |
| --- | --- |
| Client / Company / Contact | 고객 주체·회사·담당자, 계정 회사와 구분 |
| Deal / Pipeline | 거래와 영업 단계 |
| Estimate / Document / Agreement | 견적 계산과 고객에게 전달하는 문서·합의 |
| Project / Task | 프로젝트와 수행 작업 |
| Time entry / Timesheet | 개별 시간 기록과 모아 보는 시간 내역 |
| Invoice / Payment | 청구와 결제·입금 |
| Budget / Expense | 예산과 비용 |
| Retainer | 주기·포함 업무 등 정책 확인이 필요한 과금 개념 |
| Client Portal | 고객 공개 영역, 내부 설정·Admin과 구분 |

지원 언어는 한국어·일본어·영어이며 기본값은 한국어다. 각 Goal에서 버튼·메뉴·오류·빈 상태·접근 가능한 이름과 해당 정적 본문을 함께 번역한다. 언어를 바꿔도 사용자 원문·초안·세션·통화·시간대·업무 데이터는 보존한다. 긴 일본어/영어와 한글·일본어 IME, 번역 key 누락·혼용도 확인한다. 세부 범위는 [다국어 경계](../../../TODO/TOSS_UXUI_PLAN/I18N-BOUNDARY.md)를 따른다. 이번 문서 작성에서 번역 구현이나 제품 검증을 수행한 것은 아니다.

관련 문서: [UI 방향](UX_UI_DIRECTION.md), [상호작용](CRM_CORE_INTERACTION_MODEL.md), [과거 문체 결정](../DECISIONS/016_uxui_writing_tone.md), [과거 폰트 제안](../DECISIONS/018_uxui_multilingual_font_stack.md).
