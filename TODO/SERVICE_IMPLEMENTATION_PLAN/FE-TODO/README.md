# 화면과 adapter 구현 경계

필수 선행 [기술 기준](../../../AGENT/PM_AGENT/CONVENTION/TODO_SOFTWARE_AGENT_REFERENCE.md) · [두 앱과 기존 검수 환경](../../../FE/README.md) · [실제 사용처](../FE_COVERAGE.md) · [행별 계약](../COMMON/GOAL-SPECS/STAGE7.md) · [수용 조건](../COMMON/GOAL-WORK-ORDER.md#schedule). [7-B01](../EXECUTION_PLAN.md#stage7-b01)은 BE 내부에 한정한다. 7단계 화면 연결은 미착수다.

| 7단계 화면·조합 | 실제 수정 출발점 | 확인할 인계 |
| --- | --- | --- |
| 06·16·20·24 | [User](../../../FE/user-web/ARCHITECTURE.md)의 src/app·pages·lib·features/auth·mock-auth·workspace·app-shell | 앱 조립 → client → 자격별 adapter → feature hook → page. 방문/요청 수명, 정상 회전·새 로그인, 초대·공개 복귀를 분리한다 |
| 09 | [Admin](../../../FE/admin-web/ARCHITECTURE.md)의 src/features/auth·lib·pages | admin-api-client와 자체 provider만 사용한다. 형식 검증·목적지 허용 목록·취소·logout·이전 finally를 검사한다 |
| 29·33·35 | User의 components·hooks와 company-setup·company-settings·document-branding·client-portal·account-settings | 사진·로고의 바이트 URL 해제, 최초 설정과 편집, 알림 선호와 실제 권한을 분리한다 |
| 40·46·49 | clients·team·invitations·projects | 선택지·낡은 접근판·고객 선저장, 직접 URL과 검색 조건 보존을 검사한다 |
| 55·58·64·67 | tasks·task-template·time-tracking·services | 담당 회수·상태·복사 실패와 경과 초·표시 금액·종료한 서비스 사본을 구분한다 |
| 75·79·82·85 | scheduling·schedule·proposals·follow-up-delivery·contracts | 현재 설정·공개 링크·사본·서명 이후 읽기, 외부 권한 거절과 진짜 빈 슬롯을 검사한다 |
| 88·93·97 | invoices와 연결 설정·시간 선택 화면 | 카드 연결, 청구 본문, 전달·입금·취소의 독립 성공과 재조회만 가능한 상태를 확인한다 |
| 102·105·107 | forms와 공개·내부 페이지 | 이전 게시본과 새 방문, 제출 자격·파일 세대, 최소 접수와 답변 권한을 분리한다 |
| 114·115·118 | bookkeeping·account-settings·projects | 원 결과와 현재 원본, 필터 전체와 선택, CSV 보기와 파일 입력을 구분한다 |
| 119~123 | clients·projects·global-search·dashboard·app-i18n·public-*·referral·perks | 후속 상세 인가, 읽기 조합과 정적 처리, 제한 개요와 메일 원문 폐기를 검사한다 |
| 128·131 | product-subscription·account-settings | 격리된 결제 입력·허가·영수증·해지·의견의 서로 다른 복귀를 확인한다 |

## 전환과 회귀

- 06에서 허용한 모드와 네트워크를 app/provider에서 결정한다. 같은 자격·업무 원본을 읽고 쓰는 경로를 한 묶음으로 전환한다. 새 adapter는 별도 환경에서 시험한다. 아직 목에 있는 다른 원본의 ID·세션·표본을 실서버에 넘기지 않는다. live 실패 시 목 대체·이중 저장 금지. 구 소비자가 모르는 필수 필드·헤더·판·오류는 전환 전 차단한다.
- 화면은 feature 공개 API로 조합한다. 로컬 초안·파일·선택과 조회 cache를 나눈다. 같은 URL의 다른 헤더·세대·복귀 조건을 병합하지 않는다. [원본별 무효화](../COMMON/API-SPEC/COMMON.md#stage6-cross-api)와 [같은 키 재생성](../COMMON/API-SPEC/COMMON.md#commit-guard)을 검사한다. 확정 후 GET 실패에는 읽기 Retry만 제공한다. 권한 상실 뒤 이전 방문의 민감 정보는 가린다.
- 각 화면에서 최초·직접·잘못된 경로, 이탈·뒤로·앞으로·동일 URL, 지연된 성공/오류/종료·알림, 취소·재조회·다중 탭을 시험한다. User 세 언어 변경 중 원문·초점·IME·키보드·터치·확대·좁은 화면·동작 축소를 검사한다. Admin에 User의 언어·도구를 강제하지 않는다. 사용자 검수 탭·목 자료·공유 캐시를 보존하고 기존 승인 화면과 차이를 남긴다.
