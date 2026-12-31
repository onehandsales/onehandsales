# 2단계 기능명세서 — 현재 FE 기준

2026-12-30 KST · [6단계 종합 검토](EXECUTION_PLAN.md#stage6-round5) · 가입과 기존 계정 접속의 기본값 적용 시점, 제품 구매의 대사 실패를 구분했다. 계약 draft.

> 4차 당시 기록 · 2026-12-30 KST · [6단계 4차 교차 검토](EXECUTION_PLAN.md#stage6-round4) · 한 화면이 여러 원본을 소비할 때의 [채택·취소 기준](COMMON/API-SPEC/COMMON.md#stage6-cross-api)을 품질 002·004·010에 적용한다. 계약 draft.

2026-12-29 KST · [6단계 3차 소비 계약 대조](EXECUTION_PLAN.md#stage6-round3) · 고객·프로젝트의 잔액 원천과 폼·응답의 검색 전 존재, 방문별 입력과 복귀를 구분한다. 계약 draft.

2026-12-29 KST · [6단계 2차 데이터 대응](EXECUTION_PLAN.md#stage6-round2-items) · QUA-005·010·011의 중복·복원·외부 대사에 필요한 최소 근거의 보존 조건을 반영했다. 기존 요구 ID·제공 범위 유지, 계약 draft.

1차 당시 · 2026-12-29 KST · [6단계 1차 검토 결과](EXECUTION_PLAN.md#stage6-round1-result) · [125개별 근거](EXECUTION_PLAN.md#stage6-round1-items). 목·실제 소비와 운영 전환 시 필요한 보호 조건을 각 ID의 검증·복귀에 구분했다. 계약 draft.

4단계 연결: [요구125개→API 후보](API_OUTLINE.md#requirement-map)와 [계약 정본](COMMON/API-SPEC/COMMON.md)을 추가했다. 요구125개를 유지하고 시간 편입/발송의 수용 기준 및 INV-005/006의 잘못 연결된 설명을 실제 소스에 맞춰 동기화했다. 변경 근거는 S4-V05/V12다. API 윤곽은draft·별도 검토·보완 완료/후속 잔여 유지이다. 이후 [5-1 공통 설계](DETAILED_DESIGN_PLAN.md#unit-5-1)는 별도 검토·보완 완료 / 후속 미결·검증 잔여 유지이고 [5-2](EXECUTION_PLAN.md#stage5-2-review-20261218) 별도 검토·보완 완료 상태다. [5-3 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-3-review-20261218). [5-4 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-4-review-20261218). 5-5 별도 검토·보완 완료. 5-6 별도 검토·보완 완료. 5-7 별도 검토·보완 완료. 5-8 별도 검토·보완 완료. 5-9 별도 검토·보완 완료. 5-10 별도 검토·보완 완료. 5-11 별도 검토·보완 완료. 5-12 별도 검토·보완 완료, 5-13 별도 검토·보완 완료, 5-14 별도 검토·보완 완료, 5-15 별도 검토·보완 완료, 5-16 별도 검토·보완 완료, 5-17 별도 검토·보완 완료, 5-18 별도 검토·보완 완료, 5-19 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지, 5-20 별도 검토·보완 완료, 5-21 별도 검토·보완 완료, 5-22 별도 검토·보완 완료, 5-23 별도 검토·보완 완료, 5-24 별도 검토·보완 완료, 5-25 별도 검토·보완 완료, 5-26 별도 검토·보완 완료, 5-27 별도 검토·보완 완료, 5-28 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지, 5-29 별도 검토·보완 완료, 실제 구현은 미착수다.

작성·검토일: 2026-12-16 KST · 검토 기준 HEAD `531bc1c4f2e14b6834f4fc7d3ac7e69accb55158` · **3차 소스 대조·보완 / 실행 검증 한계 기록**

3단계 연결 점검에서 TIM-004/INV-004의 원본 billed 전환·문서 간 중복 차단을 구현 사실로 적은 오류를 정정했다. [S3-R01 근거/영향](EXECUTION_PLAN.md#stage3-draft-20261216)과 [데이터 관계](DATA_RELATIONSHIPS.md#data-req-inv-004)를 따른다. 이는 이전 검토 이력의 삭제나 제품 동작 변경이 아니다.

2026-12-17 [3단계 별도 검토](EXECUTION_PLAN.md#stage3-review-20261217)에서 AUTH-001·TSK-010·TIM-003·SET-002/003·TEAM-004·QUA-001의 관계/저장 조건을 현재 코드로 구체화했다. 이후 [3단계 2차 검토](EXECUTION_PLAN.md#stage3-second-review-20261217)에서 CON-003 가이드의 사용자별 소유 범위를 명확히 했다. 기존 확인 기준125개와 제품 동작은 유지하며, 2단계3차 기록과 이번 보완을 구분한다.

사용자가 1단계를 한 번 더 검토한 뒤 기능명세를 시작하도록 요청했다. [FE 기준 결정](REQUIREMENTS.md#fe-baseline-20261216)과 [1단계 3차 검토](EXECUTION_PLAN.md#stage1-third-review-20261216)를 따른다. 현재 FE의 화면·입력·권한·상태·저장/취소·오류·연결 결과를 상세화한다. 새로운 기능·DB 테이블·API 계약·공급자를 정하지 않는다.

기능 요구 113개와 공통 품질 요구 12개, 합계 **125개 기존 요구 ID에 1:1 대응**한다. 새 개발 묶음이나 별도 Goal 번호가 아니다. 전체 125개 명세를 다시 읽고 1·2차 근거와 대조했으며, 이번에는 13개 명세의 조건·실행 근거를 보완했다. [3차 검토 기록](EXECUTION_PLAN.md#stage2-third-review-20261216)에 요구별 확인 조건·근거의 재사용 여부·기존 테스트 실행 결과를 구분한다. 기존 검토 회차 완료는 모든 예외/브라우저/실서비스의 검증 완료를 뜻하지 않는다. Q-018/Q-028은 남아 있다.

## 적용 방법

- 본문은 **현재 FE에서 확인한 동작**이다. `REQ-QUA`와 각 항목의 후속 연결 설명은 실서비스 전환의 수용 목표이며 현재 달성 증거와 구분한다.
- 진입은 사용자 경로/메뉴를 적었다. 카탈로그의 모든 별칭과 실제 664개 경로는 [FE 대응표](FE_COVERAGE.md)에 보존한다. 화면 밖 query/창 진입은 [기존 16묶음](FE_COVERAGE.md#query-entries)을 함께 따른다.
- 아래 상세의 ‘저장’은 별도 표시가 없으면 현재 앱 문서 수명의 메모리 저장이다. 새 탭/새로고침/브라우저 종료 후 계정·업무·File·타이머 보존을 보장하지 않는다. 서버 영속성은 REQ-QUA-003의 후속 목표다.
- 표본 이름·날짜·예시 가격·가상 인증 코드·결제 결과는 실제 운영 값을 뜻하지 않는다. 화면의 필수 조건·상태·계산 방식은 현재 기준으로 보존하고 테스트 대체 동작과 분리한다.
- Q는 후속 확인 연결이다. 현재 FE 동작을 유지할지 재결정받지 않는다. Q-018 비용 연결 차이·Q-028 Admin 지연 응답 위험·FE에 없는 외부 조건은 해당 범위에 남기며 28개 질문의 일괄 답변을 전제하지 않는다.
- 원본 F의 관찰과 현재 FE 구현은 [요구 역색인](FE_COVERAGE.md#requirement-evidence)으로 되짚는다. 원본 이미지나 실제 Bonsai/Toss를 이번에 실행 검증한 것은 아니다.

<a id="common-behavior"></a>
## 공통 상태·권한·취소 기준

### 접근 문맥

| 영역 | 현재 경계 |
| --- | --- |
| 공개 홈/자료/인증/프로필/공개 폼·예약 | 각 공개 경로의 대상/게시 여부 확인. 공개 제출자의 이름·이메일이나 공유 링크만으로 내부 고객/멤버 권한을 부여하지 않음 |
| 고객 | 현재 공간/actor와 초대 소속의 접근 제한을 확인. 고객 store의 쓰기에는 별도 Owner 전용 검사가 없으므로 다른 도메인의 제한을 일괄 적용하지 않음 |
| 서비스·제안·계약·청구·폼·예약 설정·장부·팀/제품 구독 | 도메인별 초대 접근 제한과 Owner 쓰기 검사 적용. ‘멤버’ 표기는 모든 초대 역할의 전역 접근을 뜻하지 않음 |
| 프로젝트·할 일·시간 | 프로젝트 조회는 초대의 전체/선택 프로젝트 범위, 프로젝트 생성/단계/태그/설정 쓰기는 초대 소속 차단(별도 Owner 전용 검사 아님). 할 일·시간은 접근 가능한 프로젝트 범위, 상태 정의/작업 보관·삭제는 Owner, 타 팀원 수동 시간 기록은 Owner만 허용 |
| 개인 프로필/알림 | 본인 사용자 단위 기록. 회사별 다른 프로필이나 타인의 설정으로 저장하지 않음 |
| 회사/브랜딩·팀 변경·구독 구매/해지 | 해당 공간 Owner 변경 기준. 팀의 Owner 제거/임의 이전 기능 없음 |
| Admin Web | 기존 Backend가 확인하는 플랫폼 ADMIN. 업무 공간 Owner와 동일시하지 않음 |

User Web의 해당 store/hook에서 확인한 actor/workspace/접근 차수 검증을 보존한다. 이를 별도 Admin Web까지 일괄 보장하지 않으며 REQ-ADM-002의 지연 응답 위험은 남아 있다. 오래된 요청이 새 계정/공간/대상에 반영되지 않아야 한다는 수용 목표와 실제 구현 증거를 구분한다. User Web의 실제 서버 권한 검증은 후속 설계/구현이다.

### 저장·취소의 범위

| 유형 | 적용 |
| --- | --- |
| 조회/검색/필터·미리보기 | 원본 업무 생성/수정 없음. 빈 결과·권한 없음·대상 없음·실패를 구분 |
| 명시 저장 | 확정 전 입력은 초안. 취소는 초안/진행 요청만 폐기. 성공 후 닫기는 저장 취소가 아님 |
| 자동 저장 | 일반 작업 제목/설명 확정과 선택형 변경, 포털 스위치 등 실제 확정 이벤트에서 저장. 창 닫기만으로 이미 저장된 필드가 복원되지 않음 |
| 다단계/독립 저장 | 프로젝트 생성 중 신규 고객, 제안 생성 중 고객·프로젝트의 선저장은 부모 취소/실패로 복원되지 않음. 자동화의 리마인더와 하위 규칙은 독립 저장이며 하위 저장 성공은 창을 닫고 상위 미저장 초안을 버림. 확정 후 조회 실패는 해당 ID 확인으로 복구 |
| 연결 삭제 | 할 일 보관/삭제는 저장 시간을 유지하지만 해당 미저장 타이머는 종료. 폼 응답 삭제는 고객·다른 응답·제출 중복 방지 기록을 유지 |
| 설정/가상 외부 처리 | 알림·자동화·반복 설정과 실제 발송/실행 구분. 시도 취소와 이미 성립한 외부 결과의 철회는 같지 않음 |

실패/충돌 시 원본과 초안을 구분한다. 같은 의도 재시도와 새로운 생성/적용은 다르다. 의미 있는 변경 없이 같은 요청을 중복 처리하지 않는다. revision 충돌을 무음 덮어쓰기로 해결하지 않는다. 도메인별 안내/재조회 경계는 아래 상세를 따른다.

### 입력 규칙을 임의로 통일하지 않는 경우

| 항목 | 현재 차이 |
| --- | --- |
| 이름/이메일 | 가입 이름100/이메일256, 고객 담당자200/이메일254, 개인 이름120/이메일254 등 각 검증 함수를 기준으로 함 |
| 금액 | 공개 청구 수량 소수3자리, 내부 일반 항목 수량4자리·단가2자리. 시간 항목은 수량3자리 표시와 원본 minor 금액 합계를 분리. 할인 후 세금·센트 반올림 유지 |
| 통화 | 회사·서비스/장부·업무 문서·공개 생성기의 지원 통화가 다름. 저장값을 자동 환전하지 않음 |
| 시간 | 시/분/초와 원시 초·요율 미입력을 구분. 요율 공란을 실제0으로 확정하지 않음 |
| 파일 | 템플릿 이미지2MB, 예약 로고5MB 등 영역별 제한 유지. File/Blob의 로컬 유효성이 실제 업로드 증거는 아님 |
| 날짜 | 유효 달력 날짜·끝≥시작·발송 예약의 기준 시계 등 각 기능 규칙 유지. 표본 고정 날짜를 운영 ‘오늘’로 쓰지 않음 |

<a id="function-index"></a>
## 요구↔기능명세 색인

| 영역 | 요구 수 | 상세 |
| --- | ---: | --- |
| 공개 웹 | 12 | [REQ-PUB-001 ~ REQ-PUB-012](#domain-pub) |
| 인증·초기 설정 | 7 | [REQ-AUTH-001 ~ REQ-AUTH-007](#domain-auth) |
| 탐색·대시보드 | 4 | [REQ-NAV-001 ~ REQ-NAV-004](#domain-nav) |
| 고객 | 6 | [REQ-CLI-001 ~ REQ-CLI-006](#domain-cli) |
| 프로젝트 | 6 | [REQ-PRJ-001 ~ REQ-PRJ-006](#domain-prj) |
| 할 일·템플릿 | 10 | [REQ-TSK-001 ~ REQ-TSK-010](#domain-tsk) |
| 시간 기록 | 4 | [REQ-TIM-001 ~ REQ-TIM-004](#domain-tim) |
| 서비스 | 3 | [REQ-SVC-001 ~ REQ-SVC-003](#domain-svc) |
| 제안서 | 6 | [REQ-PRO-001 ~ REQ-PRO-006](#domain-pro) |
| 계약서 | 4 | [REQ-CON-001 ~ REQ-CON-004](#domain-con) |
| 청구서·입금 | 9 | [REQ-INV-001 ~ REQ-INV-009](#domain-inv) |
| 폼·응답 | 8 | [REQ-FRM-001 ~ REQ-FRM-008](#domain-frm) |
| 예약 설정·공개 슬롯 | 5 | [REQ-SCH-001 ~ REQ-SCH-005](#domain-sch) |
| 장부 | 8 | [REQ-LED-001 ~ REQ-LED-008](#domain-led) |
| 회사·개인 설정 | 8 | [REQ-SET-001 ~ REQ-SET-008](#domain-set) |
| 팀·초대 | 4 | [REQ-TEAM-001 ~ REQ-TEAM-004](#domain-team) |
| 제품 구독 | 4 | [REQ-SUB-001 ~ REQ-SUB-004](#domain-sub) |
| 추천·혜택 | 3 | [REQ-BEN-001 ~ REQ-BEN-003](#domain-ben) |
| 관리자 접점 | 2 | [REQ-ADM-001 ~ REQ-ADM-002](#domain-adm) |
| 공통 품질·실연동 수용 기준 | 12 | [REQ-QUA-001 ~ REQ-QUA-012](#domain-qua) |

<a id="domain-pub"></a>
## 공개 웹

영역의 입력·명령 근거: [invoice-draft.ts](<../../FE/user-web/src/features/public-invoice/model/invoice-draft.ts>) · [template-reader.ts](<../../FE/user-web/src/features/public-template/data/template-reader.ts>) · [help-feedback.tsx](<../../FE/user-web/src/features/public-help/components/help-feedback.tsx>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-pub-001"></a>
### REQ-PUB-001 — 방문자: 제품 이해·진입

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 비로그인 `/`, 공개 헤더/푸터·메뉴 |
| 입력·검증 | 언어 ko/ja/en, 메뉴·홈 이메일/CTA, 스크롤·동작 줄이기 설정 |
| 처리·상태·저장/연결 | 스크롤 위치에 따른 홈 연출과 헤더 동작; 메뉴/CTA는 기존 목적지로 이동하고 가입 의도를 전달 |
| 취소·복귀 | 메뉴 닫기·홈 복귀는 업무 데이터를 만들지 않음; 언어 전환은 입력과 원문 유지 |
| 오류·재시도 | 잘못된 이메일은 가입 인계 전 해당 경로 검증; 연출 불가/동작 줄이기에도 CTA·본문 사용 가능 |
| 확인 기준 | 메뉴 목적지가 열리고 위/아래 스크롤·동작 줄이기 환경에서도 본문과 CTA 이용 가능 |
| 코드/기준 근거 | [index.tsx](<../../FE/user-web/src/pages/public/index.tsx>) · [hero-story.ts](<../../FE/user-web/src/features/public-web/model/hero-story.ts>) |
| 원본·후속 연결 | F082 / Q-023 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-002"></a>
### REQ-PUB-002 — 방문자: 업무별 적합성 판단

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 비로그인 CRM·소규모 사업·컨설팅 소개, 카탈로그 경로 |
| 입력·검증 | 소개 항목·FAQ 펼침·관련 콘텐츠 선택 |
| 처리·상태·저장/연결 | 등록된 소개 내용과 FAQ를 읽고 제품/가입/관련 문서로 이동; 안내 목적지는 안내 상태로 표시 |
| 취소·복귀 | 이전 소개/메뉴로 복귀; 펼침 상태는 업무 저장이 아님 |
| 오류·재시도 | 미지원 목적지·없는 주소는 안내/없음으로 구분하고 허위 기능 실행 없음 |
| 확인 기준 | 소개에서 관련 기능/가입으로 이동·복귀하며 없는 기능을 사용 가능으로 안내하지 않음 |
| 코드/기준 근거 | [introduction-data.ts](<../../FE/user-web/src/features/public-introduction/data/introduction-data.ts>) |
| 원본·후속 연결 | F064, F067, F091 / Q-023·Q-025 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-003"></a>
### REQ-PUB-003 — 방문자: 요금 비교

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 공개 `/pricing`, 비로그인 방문자와 로그인 멤버 모두 접근 |
| 입력·검증 | 월/연 주기·플랜 선택 |
| 처리·상태·저장/연결 | 표시 가격·월 환산과 주기 총액 구분. 선택 플랜/주기를 public intent로 고정하고 비로그인은 `/signup`, 로그인 상태는 `/preview/subscription` 인계 화면으로 이동; 이 선택만으로 실제 판매/결제 또는 목 구독 생성 없음 |
| 취소·복귀 | 선택 변경은 표시/의도만 변경; 가입 중단으로 구독 생성 없음 |
| 오류·재시도 | 지원되지 않는 플랜의 실제 결제 성공을 만들지 않음; 값이 없는 가격을 임의 계산하지 않음 |
| 확인 기준 | 월 환산액과 주기 총액을 구분하고 선택 플랜·주기가 비로그인 가입/로그인 인계 경로에서 유지; 선택만으로 구독 생성 없음 |
| 코드/기준 근거 | [commercial-data.ts](<../../FE/user-web/src/features/public-commercial/data/commercial-data.ts>) · [pricing-plans.tsx](<../../FE/user-web/src/features/public-commercial/components/pricing-plans.tsx>) · [index.tsx](<../../FE/user-web/src/pages/public-pending/index.tsx>) |
| 원본·후속 연결 | F089 / Q-002·Q-021 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-004"></a>
### REQ-PUB-004 — 방문자: 후기 출처 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 비로그인 `/reviews`, 홈 후기 영역 |
| 입력·검증 | 후기 선택·출처/영상 안내 |
| 처리·상태·저장/연결 | 선택 인물의 후기 원문·출처 표시; 실제 재생 자료가 없으면 미제공 안내 |
| 취소·복귀 | 후기 선택/닫기·이전 화면 복귀만 수행 |
| 오류·재시도 | 후기 자료를 OneHand 실사용 증거로 표시하지 않으며 영상 미제공을 재생 완료로 처리하지 않음 |
| 확인 기준 | 선택한 후기·출처를 확인하며 미제공 영상에 허위 재생/성공 없음 |
| 코드/기준 근거 | [index.tsx](<../../FE/user-web/src/pages/reviews/index.tsx>) |
| 원본·후속 연결 | F082, F110 / Q-023 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-005"></a>
### REQ-PUB-005 — 방문자: 자료 탐색

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 비로그인 `/blog`, `/blog/:slug` |
| 입력·검증 | 검색어·카테고리·글/관련 글 선택. 목의 q는 처음 256 UTF-16 단위다. General은 전체, 나머지는 선택 분류에서 ko·ja·en 중 한 언어의 제목+공백+요약을 trim한 검색어로 대소문자 무시 부분 비교한다. 6개씩 표시한다 |
| 처리·상태·저장/연결 | 검색/분류에 맞는 목록을 보여주고 정확한 slug의 본문과 관련 글로 이동 |
| 취소·복귀 | 글에서 목록 복귀 시 진입 문맥 사용; 글 열기는 업무 생성 없음. 조합 중 확정을 미루고 변경한 검색은 200ms 후 현재 방문에서만 replace하며 page를 해제한다. 마지막 범위로 보정한 페이지와 미수록 글을 구별한다 |
| 오류·재시도 | 검색 0건과 없는 글을 구분; 알 수 없는 slug에 다른 글을 대신 표시하지 않음 |
| 확인 기준 | 직접 글 주소·검색 결과·빈 결과·목록 복귀가 연결되고 잘못된 글은 없는 상태 표시 |
| 코드/기준 근거 | [article-catalog.ts](<../../FE/user-web/src/features/public-content/data/article-catalog.ts>). 추가 근거 [use-blog-search.ts](../../FE/user-web/src/features/public-content/hooks/use-blog-search.ts) |
| 원본·후속 연결 | F005, F006, F007 / Q-023 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-006"></a>
### REQ-PUB-006 — 방문자/멤버: 도움말 찾기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/help`, `/help/collections/:collectionId`, `/help/articles/:articleId` |
| 입력·검증 | 검색어·컬렉션·기사·목차 항목. 도움말은 명시 제출이다. q의 앞 256 UTF-16 단위를 trim하고 컬렉션 안에서 aliases와 한·일 제목을 부분 비교한다. 2521928에는 기사 4409019도 포함한다. 기사 주소는 첫 하이픈 앞 ID로 찾아 예전 slug를 허용한다 |
| 처리·상태·저장/연결 | 검색→컬렉션/기사, 목차→해당 본문 위치; 표시 기사의 읽기 위치와 돌아갈 문맥 유지 |
| 취소·복귀 | 닫기/뒤로 가기는 도움말 진입 화면으로 복귀; 업무 원본 불변. 목록·기사에서 검색하면 /help, 컬렉션이면 현재 경로를 유지한다. 조합 중 제출을 차단한다. 허용된 도움말·지원·고객 포털 출처만 내부 복귀에 사용한다 |
| 오류·재시도 | 없는 기사/분류·빈 검색을 구분하고 잘못된 외부 복귀 주소 사용 금지. 주소 lang이 없거나 첫 값이 en일 때 본문·검색을 제공한다. 다른 값은 언어 미제공 안내에서 lang만 제거하고 같은 경로와 나머지 query·hash·state를 유지한다. 앱의 표시 언어 전환과 별개다 |
| 확인 기준 | 검색·분류에서 같은 기사로 진입하고 목차·뒤로 가기가 맞는 위치로 연결 |
| 코드/기준 근거 | [index.tsx](<../../FE/user-web/src/pages/help/index.tsx>) · [help-context.ts](<../../FE/user-web/src/features/public-help/data/help-context.ts>). 추가 근거 [use-help-search-form.ts](../../FE/user-web/src/features/public-help/hooks/use-help-search-form.ts) · [help-catalog.ts](../../FE/user-web/src/features/public-help/data/help-catalog.ts) · [help-index.tsx](../../FE/user-web/src/features/public-help/components/help-index.tsx) · [help-navigation.ts](../../FE/user-web/src/features/public-help/data/help-navigation.ts) |
| 원본·후속 연결 | F065, F066 / Q-023 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-007"></a>
### REQ-PUB-007 — 도움말 독자: 유용성 피드백

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 도움말 기사 하단 평가, 해당 기사 ID |
| 입력·검증 | negative/neutral/positive 반응 중 하나 |
| 처리·상태·저장/연결 | 선택→저장 중→저장/오류; 기사별 반응을 로컬 저장하고 다른 기사 평가는 유지. 도움말 Provider가 살아 있는 동안의 기사별 메모리다. 저장 시 현재 방문 키와 목 판본을 확인한다. 새 문서·도움말 재마운트 이후 복원이나 외부 전송을 약속하지 않는다 |
| 취소·복귀 | 취소 버튼은 저장 진행 중 요청을 중단; 저장된 평가 전체 삭제 기능을 의미하지 않음 |
| 오류·재시도 | 실패 시 같은 기사·선택으로 재시도; 취소된 지연 결과를 성공 상태로 덮지 않음 |
| 확인 기준 | 성공 시 해당 기사의 선택만 반영, 진행 중 취소/실패 시 성공 표시나 타 기사 변경 없음 |
| 코드/기준 근거 | [index.tsx](<../../FE/user-web/src/pages/help/index.tsx>) · [help-context.ts](<../../FE/user-web/src/features/public-help/data/help-context.ts>) · [help-feedback.tsx](<../../FE/user-web/src/features/public-help/components/help-feedback.tsx>). 추가 근거 [help-provider.tsx](../../FE/user-web/src/features/public-help/components/help-provider.tsx) · [use-help-feedback.ts](../../FE/user-web/src/features/public-help/hooks/use-help-feedback.ts) |
| 원본·후속 연결 | F066 / Q-005·Q-023 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-008"></a>
### REQ-PUB-008 — 방문자: 지원 방법 찾기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/support`, 공개/앱 지원 진입 |
| 입력·검증 | 도움말·FAQ·이메일/지원 경로 선택, 복귀 문맥 |
| 처리·상태·저장/연결 | 지원 방법과 목적지를 안내; 현재 입력 문의 폼·실제 접수 데이터는 없음 |
| 취소·복귀 | 원래 화면으로 복귀; 지원 안내 열기/닫기와 접수 취소를 혼동하지 않음 |
| 오류·재시도 | 연결 불가·미제공은 안내하고 문의 접수/메일 발송 성공을 만들지 않음 |
| 확인 기준 | 선택한 지원 경로와 복귀가 연결되며 안내 열기를 실제 문의 접수/메일 발송으로 표시하지 않음 |
| 코드/기준 근거 | [index.tsx](<../../FE/user-web/src/pages/support/index.tsx>) |
| 원본·후속 연결 | F024, F082 / Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-009"></a>
### REQ-PUB-009 — 방문자: 회사·약관·외부 안내 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 공개 헤더/푸터의 회사·채용·제휴·약관·개인정보·외부 목적지 |
| 입력·검증 | 문서/목적지 선택, 내부 복귀 경로 |
| 처리·상태·저장/연결 | 등록된 콘텐츠/참고 출처 또는 외부 이동 안내 표시; 사용자가 선택한 목적지만 연결 |
| 취소·복귀 | 안내 닫기/이전 화면 복귀; 외부 가입/제출을 자동 실행하지 않음 |
| 오류·재시도 | 자료 없음·링크 없음은 명시; 참고 약관을 확정된 OneHand 정책으로 승격하지 않음 |
| 확인 기준 | 각 링크에서 출처·제공 여부·복귀를 알 수 있고 임의 외부 가입/전송을 일으키지 않음 |
| 코드/기준 근거 | [company-destinations.ts](<../../FE/user-web/src/features/public-company/data/company-destinations.ts>) |
| 원본·후속 연결 | F004, F018, F090, F132 / Q-023 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-010"></a>
### REQ-PUB-010 — 방문자: 문서 양식 찾기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 공개 템플릿 목록/유형/상세; 실제 주소는 카탈로그 참조 |
| 입력·검증 | 유형·검색·업종/분류·템플릿 선택. 유형은 type 우선, 없으면 주소의 유형을 쓴다. 업종과 교집합에서 세 언어 제목을 부분 비교하고 24개씩 표시한다. 목 q는 앞 256 UTF-16 단위, 조합 중에는 대기하고 변경 후 200ms에 page를 지워 현재 이력을 교체한다 |
| 처리·상태·저장/연결 | 목록 조건→상세→사용/맞춤 CTA→해당 양식 선택 의도를 가입에 인계 |
| 취소·복귀 | 상세에서 기존 목록 문맥으로 복귀; 탐색만으로 계정 문서 생성 없음. 검색 지우기와 유형·업종 초기화를 구별한다. 목록은 catalog, 관찰 별칭은 상세 경로에도 쓰이며 검색 결과에 자동 추가되지 않는다 |
| 오류·재시도 | 없는 템플릿·본문 미수록·사용 불가를 구분하고 다른 양식을 대체 생성하지 않음 |
| 확인 기준 | 필터와 상세의 양식이 일치하고 가입 인계에서 선택 의도 보존 |
| 코드/기준 근거 | [template-catalog.ts](<../../FE/user-web/src/features/public-template/data/template-catalog.ts>) · [template-reader.ts](<../../FE/user-web/src/features/public-template/data/template-reader.ts>). 추가 근거 [use-template-search.ts](../../FE/user-web/src/features/public-template/hooks/use-template-search.ts) |
| 원본·후속 연결 | F055, F056, F069 / Q-023·Q-025 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-011"></a>
### REQ-PUB-011 — 방문자: 양식 자료 받기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 템플릿 상세의 형식별 수신/다운로드 안내 |
| 입력·검증 | 선택 템플릿·제공 형식 |
| 처리·상태·저장/연결 | InvoiceDownloads는 file 있는 형식만 정적 링크로 연다. 나머지는 로컬 안내, 사용/가입 CTA는 별도 인계다 |
| 취소·복귀 | 안내 닫기는 미저장 선택만 종료 |
| 오류·재시도 | G06 실제 파일 수신·Office 대기 유지; 링크 열기만으로 파일 정상 수신/열람 성공 처리하지 않음 |
| 확인 기준 | 파일이 있으면 다운로드 링크, 없으면 안내만 제공한다. 클릭만으로 실제 수신 성공을 표시하지 않는다. 현재 5개 자료 카드에서 카드당 Excel·Word·PDF 링크와 Google Sheets·Docs 안내를 구별한다. 수신·열기 판정은 별도다 |
| 코드/기준 근거 | [template-catalog.ts](<../../FE/user-web/src/features/public-template/data/template-catalog.ts>) · [template-reader.ts](<../../FE/user-web/src/features/public-template/data/template-reader.ts>). 추가 근거 [invoice-downloads.tsx](../../FE/user-web/src/features/public-template/components/invoice-downloads.tsx) |
| 원본·후속 연결 | F069 / Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pub-012"></a>
### REQ-PUB-012 — 방문자: 가입 전 청구 초안 작성

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 비로그인 `/invoice-generator` |
| 입력·검증 | 발신/고객 이름·주소는 선택, 기한은1900년 이후 유효 YYYY-MM-DD; UI 항목 최대100행, 활성 행 설명 필수·수량/단가 각각0~1000000(0 허용), 완전 빈 행 제외. 통화 KRW/JPY/USD/EUR·할인/세금0~100 소수2자리·로고. 로고는 목에서 PNG·JPEG·WebP·GIF MIME, 최대 2,097,152바이트와 실제 이미지 판독을 검사한다. 0바이트를 크기만으로 거르지 않아도 실제 decode 실패로 반영을 막는다. 공개 방문의 File 한 개이며 회사 로고 수신이 아니다 |
| 처리·상태·저장/연결 | 수량 최대 소수3자리·단가2자리, 할인 후 세금·센트 반올림으로 미리보기; 완성 초안을 가입 의도로 전달. 초기 기한 2024-02-15·기본 세율 15와 할인율 0은 표본이다. 수량·단가는 trim 후 정수부 1~7자리이며 끝 소수점도 허용한다. 이 공개 계산기는 네 통화 모두 1/100 표시 단위로 행마다 절반 올림한 뒤 합산하고 할인·세금도 각각 절반 올림한다 |
| 취소·복귀 | 편집/행 제거는 독립 공개 초안만 변경; 앱 청구서 자동 생성 없음; 새 문서의 초안 영속성 보장 없음 |
| 오류·재시도 | 활성 항목 최소1개·설명 필수·수량/단가 범위/소수·비율·유효 날짜 검사. 지수/음수/과도한 숫자를 거절하고 오류 항목을 안내; 인계 성공을 만들지 않음. 다른 이미지 선택·제거로 늦은 성공을 무효화하고 임시 URL을 해제한다. 읽는 중 제출·이탈 뒤 완료를 막고 인계 실패 시 현재 초안으로 재시도한다 |
| 확인 기준 | 항목/합계가 일치하고 언어 전환·인계에서 값 보존; 로그인 업무 청구서가 임의 생성되지 않음 |
| 코드/기준 근거 | [use-invoice-generator.ts](<../../FE/user-web/src/features/public-invoice/hooks/use-invoice-generator.ts>) · [index.tsx](<../../FE/user-web/src/pages/auth-boundary/index.tsx>); [invoice-draft](../../FE/user-web/src/features/public-invoice/model/invoice-draft.ts) |
| 원본·후속 연결 | F134 / Q-002·Q-013·Q-023 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-auth"></a>
## 인증·초기 설정

영역의 입력·명령 근거: [auth-validation.ts](<../../FE/user-web/src/features/mock-auth/model/auth-validation.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [company-types.ts](<../../FE/user-web/src/features/company-setup/model/company-types.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-auth-001"></a>
### REQ-AUTH-001 — 가입자: 계정 생성

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 비로그인 `/signup`, 공개 선택 의도 포함 가능 |
| 입력·검증 | 이름1~100자, 이메일 형식/최대256자, 비밀번호10~128자·대소문자/숫자/기호 중3종, 로컬 captcha 확인. 목은 이름·이메일의 원문 길이를 먼저 제한하는 조건과 trim 결과의 필수·형식 조건을 함께 쓴다. 비밀번호 분류는 ASCII 소문자·대문자·숫자·그 외다. 공백이나 비ASCII도 마지막 부류라는 사실은 운영 보안 강도의 증거가 아니다 |
| 처리·상태·저장/연결 | 검증→중복 계정 확인→목 가입→회사 초기 설정/인계; 동일 가입 의도의 중복 생성 방지. 일반 가입은 계정 결과에 초기 공간 ID와 Owner 문맥도 함께 만들며 회사 정보는 온보딩에서 별도 저장. 기존 공간의 초대 수락과 구분 live 일반 가입이 새 공간을 확정할 때만 [청구 설정 초기화](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md#initialization)도 포함한다. |
| 취소·복귀 | 제출 전 이탈은 미생성, 확인 시나리오의 미확인 초안만 해당 취소 경로에서 정리. 확정 후 온보딩 이탈은 계정 삭제가 아니며 요청 중 이탈만으로 서버 실패를 단정하지 않음 |
| 오류·재시도 | 필드 오류/중복/저장 실패 구분; captcha는 실제 봇 검증 아님; 예시 자격을 기존 계정으로 안내하지 않음 |
| 확인 기준 | 정상 가입은 하나의 계정에 연결되고 실패/중복 제출은 별도 계정을 만들지 않음; 후속 영속성 필요 · 기본 국가·통화는 이메일 즉시 가입 중 User를 처음 확정할 때만 승인 기준으로 정한다. 기존 계정·거래·회사 설정을 바꾸지 않는다 |
| 코드/기준 근거 | [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). 추가 근거 [auth-validation.ts](../../FE/user-web/src/features/mock-auth/model/auth-validation.ts) · [use-signup.ts](../../FE/user-web/src/features/mock-auth/hooks/use-signup.ts) |
| 원본·후속 연결 | F002, F086, F134 / Q-002·Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-auth-002"></a>
### REQ-AUTH-002 — 가입자: 소셜 계정 이용

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 가입 Google, 로그인 Google·Apple 버튼. 현재는 해당 화면의 미지원 안내 |
| 입력·검증 | 선택 제공자·현재 가입/로그인 의도 |
| 처리·상태·저장/연결 | 현재 버튼은 안내 대화상자만 연다. store의 소셜 fixture 분기는 정상 화면에 연결되지 않는다. 후속 실제 인증은 검증된 제공자 결과와 가입/기존 로그인 의도를 구분한다 live 일반 가입이 새 공간을 확정할 때만 [청구 설정 초기화](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md#initialization)도 포함한다. |
| 취소·복귀 | 안내를 닫으면 원래 입력과 초점으로 복귀한다. 실제 연동 시 검증 전 취소는 새 세션을 발급하지 않고 서버 확정 후 창 닫기는 회수가 아니다 |
| 오류·재시도 | 현재 안내를 성공으로 처리하지 않는다. 후속 공급자 실패/취소·주체 충돌을 구분하고 동일 이메일만으로 자동 연결하지 않는다 |
| 확인 기준 | 실제 인증 결과로만 세션 성립; 취소/실패 시 계정·업무 공간이 임의 생성되지 않음 · 기본 국가·통화는 신규 소셜 가입 중 User를 처음 확정할 때만 승인 기준으로 정한다. 기존 계정·거래·회사 설정을 바꾸지 않는다 |
| 코드/기준 근거 | [가입 화면](../../FE/user-web/src/pages/signup/index.tsx) · [로그인 화면](../../FE/user-web/src/pages/login/index.tsx) · [목 store](../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts) |
| 원본·후속 연결 | [F086](<../../bonsai_analysis/flows/Onboarding/ANALYSIS.md>)은 Google 가입 대안 노출까지만 뒷받침한다. 실제 제공자 연동의 직접 근거는 없다. [01](COMMON/API-SPEC/AUTH_API.md#api-auth-01)·[04](COMMON/API-SPEC/AUTH_API.md#api-auth-04) / Q-002·Q-003·Q-004·Q-005·Q-027 |

<a id="fn-req-auth-003"></a>
### REQ-AUTH-003 — 멤버: 로그인·로그아웃·복귀

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/login`, 보호 경로의 로그인 이동, 계정 메뉴 로그아웃 |
| 입력·검증 | 이메일 형식/최대256자·비어 있지 않은 비밀번호 최대128자·로컬 captcha 확인·허용된 내부 returnTo; 가입/복구의 강도 규칙을 로그인에 다시 적용하지 않음 |
| 처리·상태·저장/연결 | 인증 성공 후 본인·소속·초기 설정과 공개 선택을 확인해 허용 경로로 복귀한다. live 후보는 갱신과 재로그인을 구분하고 로그아웃 즉시 이전 문맥을 차단한다. 서버 회수 확인과 전송 실패를 구분하며 다른 기기의 세션은 회수하지 않는다 |
| 취소·복귀 | 로그인 취소 시 보호 업무 생성 없음; 로그아웃은 저장 업무 삭제와 다르고 새 문서에서는 목 계정 자체가 초기화될 수 있음 |
| 오류·재시도 | 미등록 이메일과 잘못된 비밀번호는 같은 credentials 오류; 미확인 계정·세션 만료 안내와 구분. 외부 임의 returnTo 거절, 실패 후 입력 재검토/재시도 |
| 확인 기준 | 등록한 계정으로 본인 공간에 진입; 로그아웃 후 보호 데이터 접근 차단; 외부 임의 주소로 복귀하지 않음 |
| 코드/기준 근거 | [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>)
| 원본·후속 연결 | F002, F083, F085, F117 / Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-auth-004"></a>
### REQ-AUTH-004 — 가입자: 이메일 소유 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/verify-email`, 요청 주소는 별도 안내; 현재 시나리오 경계 |
| 입력·검증 | 목 challenge 대상·유효성·사용/만료 상태 |
| 처리·상태·저장/연결 | 목의 유효 대상 확인 → verified와 세션 진입 → 공개 선택·허용 복귀 의도를 유지해 온보딩으로 이동. 정상 가입의 보편 필수 단계가 아님 live 일반 가입이 새 공간을 확정할 때만 [청구 설정 초기화](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md#initialization)도 포함한다. |
| 취소·복귀 | 진행 요청 중단과 가입 복귀를 구분. 목 경로 이탈 시 해당 challenge와 아직 미확인인 가입 초안만 폐기하고 지연 확인으로 되살리지 않는다. 확인된 계정·다른 계정 보존 |
| 오류·재시도 | 만료·재사용·대상 불일치 차단; 실제 메일 발송은 후속 연결이며 안내 주소 방문을 발송 성공으로 처리하지 않음 |
| 확인 기준 | 실서비스에서 요구하기로 정한 확인만 유효 대상에 반영하고 다른 계정·만료·재사용은 차단; 실제 메일 발송 결과 별도 · 기본 국가·통화는 확인 후 가입 완료 중 User를 처음 확정할 때만 승인 기준으로 정한다. 기존 계정·거래·회사 설정을 바꾸지 않는다 |
| 코드/기준 근거 | [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>)
| 원본·후속 연결 | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-002·Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-auth-005"></a>
### REQ-AUTH-005 — 멤버: 비밀번호 복구

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/password/reset` → `/password/new` |
| 입력·검증 | 복구 이메일 형식/최대256자·로컬 captcha·해당 challenge·새 비밀번호 한 칸(확인 재입력 칸 없음); 새 비밀번호10~128자 및 대문자/소문자/숫자/기호 중3종류 이상의 현재 Strong 판정 |
| 처리·상태·저장/연결 | 목에서 유효한 새 요청은 비동기 처리 전 이전 challenge를 폐기한다. 미등록/미확인에도 일반 안내하나 검증된 목 계정에만 계속 링크가 있다. live는 [공개 접수](COMMON/API-SPEC/AUTH_API.md#api-auth-10)에서 동일 안내를 유지한다. 새 화면에서 이전 초안을 폐기해도 공개 요청만으로 유효 링크를 취소하지 않는다. 별도 본인 증명 후 변경한다. 완료 시 현재 목 세션 해제·used → 로그인 안내, 자동 로그인 없음 |
| 취소·복귀 | 진행 요청 중단은 같은 방문의 입력을 유지한다. 명시적 재시작·복구 경로 이탈은 미사용 목 challenge를 정리하고 링크 변경은 비밀 초안을 지운다. 변경 전 취소는 기존 암호 유지. 폐기한 링크는 실패·취소로 복원하지 않는다 |
| 오류·재시도 | 약한 암호는 지우고 초점 복원, 재시도 오류는 현재 입력 유지. 없는/만료/사용된 challenge와 입력 오류 구분. 다른 계정 변경 금지, 실제 전달·이전 세션 정책 미확정 |
| 확인 기준 | 유효 본인 복구만 비밀번호 변경, 만료/재사용 차단, 취소는 기존 자격 유지 |
| 코드/기준 근거 | [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [새 비밀번호 입력](../../FE/user-web/src/features/mock-auth/hooks/use-new-password.ts) |
| 원본·후속 연결 | F084 / Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-auth-006"></a>
### REQ-AUTH-006 — 멤버: 추가 인증

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/two-factor`, 추가 인증 목 시나리오 |
| 입력·검증 | 현재 제한 문맥과 문자열 코드. 숫자 외 제거·선행 0 보존·최대 6자. IME 조합/중복 제출 차단 |
| 처리·상태·저장/연결 | 미완료 문맥은 보호 경로 차단 → 확인 → 설정 필요 시 온보딩, 그 외 공개 의도 또는 검증한 목적지 복귀. 일반 사용자용 2FA 등록 화면은 없음. live 재요청 결과를 잃으면 같은 계열의 상태를 먼저 읽고 현재 id만 사용 |
| 취소·복귀 | 대기 중단은 같은 방문의 입력을 보존한다. 새 도전은 코드·오류 폐기, 로그인 복귀/이탈은 미완료 목 문맥 종료. 서버에서 이미 확정한 상태는 Abort만으로 취소되지 않는다 |
| 오류·재시도 | 현재 목 코드는 오입력3회에 challenge 만료; 새 코드 요청은 새 challenge ID/시도0으로 교체하고 실제 메시지는 보내지 않음. 만료/다른 세션·지연 응답 거절. 실제 2FA 공급자의 코드/횟수/등록 정책으로 확정하지 않음 |
| 확인 기준 | 추가 인증이 요구되는 세션은 미완료 시 보호 화면에 진입하지 못하고 정상 확인 후 원래 목적지로 복귀; 적용 대상·방식은 Q-004 결정 |
| 코드/기준 근거 | [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>)
| 원본·후속 연결 | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-auth-007"></a>
### REQ-AUTH-007 — 가입자: 업무 공간 준비

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 가입 후 `/onboarding`, 해당 Owner와 공간 |
| 입력·검증 | 업종·회사명 최대120자·국가 Malaysia, 사업형태/통화 MYR/매출 RM0 - RM50,000, 최대 세 명의 팀 이메일 제안, 목적; 이메일 공란 허용·중복/형식 검사·목적1개 이상 |
| 처리·상태·저장/연결 | 0→1→3→4(2는 건너뜀) 단계에서 같은 계정·초기 공간의 방문 초안 유지. 최종 제출에서 회사를 저장한다. 목은 포털 초기값을 읽을 때 제공하며 5-6 설계는 완료 시 함께 준비한다. 이후 같은 공간의 접근 문맥을 확인해 검증한 목적지로 돌아간다. 대시보드에서 같은 인증 세대의 공개 선택을 직접 이어간다. 이미 설정을 마친 상태의 로그인과 구분한다. 초대 수락 공간은 일반 설정을 생성하지 않는다 |
| 취소·복귀 | 뒤로 가기는 이전 단계 초안 유지; 완료 전 이탈과 이미 생성한 계정 삭제를 구분 |
| 오류·재시도 | 필수 입력·제안 이메일 형식/중복·권한/저장 실패 시 현재 단계 보존; 팀 이메일 제안을 실제 초대 발송으로 간주하지 않음 |
| 확인 기준 | 일반 가입의 초기 공간에서 단계 전후 입력 보존, 완료 전/후 분기와 재진입이 일관되고 회사 설정·대시보드가 같은 공간을 참조; 이메일 제안과 실제 초대 발송은 구분 |
| 코드/기준 근거 | [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [index.tsx](<../../FE/user-web/src/pages/auth-boundary/index.tsx>) |
| 원본·후속 연결 | F087 / Q-002·Q-003·Q-005·Q-025 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-nav"></a>
## 탐색·대시보드

영역의 입력·명령 근거: [router.tsx](<../../FE/user-web/src/app/router/router.tsx>) · [preview-types.ts](<../../FE/user-web/src/features/preview/model/preview-types.ts>) · [search-types.ts](<../../FE/user-web/src/features/global-search/model/search-types.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-nav-001"></a>
### REQ-NAV-001 — 멤버: 자기 공간의 업무 이동

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 인증된 AppShell, 사이드 메뉴·좁은 화면 메뉴·전역 생성·계정 메뉴 |
| 입력·검증 | 현재 공간 표시·목적지/생성 항목 선택; 일반 공간 선택기는 없음 |
| 처리·상태·저장/연결 | 허용 메뉴→해당 업무·현재 위치 표시; 계정/접근 문맥 변경 시 이전 조회/초안/지연 요청 분리. 무소속이면 계정 메뉴·본인 초대 진입만 유지하고 지정 공간 거절과 조회 실패를 구분한다. 계정 버튼은 본인 표시 이름과 이니셜을 쓰며 팝오버의 회사·공간 제목과 구분한다 |
| 취소·복귀 | 메뉴 닫기·앱 안 복귀는 업무 삭제/타이머 종료 아님 |
| 오류·재시도 | 권한 거절/미지원 목적지는 명시; 검증 도구의 공간 전환·Reset·오류 주입을 제품 기능으로 노출하지 않음 |
| 확인 기준 | 메뉴에서 같은 공간의 업무로 이동·복귀하고 계정/초대 등으로 접근 문맥이 바뀌면 이전 목록·초안·지연 응답이 섞이지 않음. 공간 전환 UI 추가는 Q-003 |
| 코드/기준 근거 | [app-shell.tsx](<../../FE/user-web/src/app/layouts/app-shell.tsx>) · [account-menu.tsx](<../../FE/user-web/src/features/mock-auth/components/account-menu.tsx>) |
| 원본·후속 연결 | F003, F053 / Q-003·Q-004·Q-005 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-nav-002"></a>
### REQ-NAV-002 — 멤버: 연결된 자료 찾기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 앱 전역 검색, 로그인·공간 및 대상 접근 필요 |
| 입력·검증 | 검색어로 고객/프로젝트/할 일/청구/계약/제안 6종을 함께 찾는다. 빈 값은 현재 허용된 최근 방문 최대 20쌍이다 |
| 처리·상태·저장/연결 | 허용된 검색 결과를 종류+ID로 식별→정확한 상세로 이동한다. 동명 행도 종류와 ID로 구분한다. 초대는 허용된 프로젝트와 활성 작업만 검색하고 프로젝트 단계는 가린다. 원본 상세에 성공한 방문만 기록한다. 검색 자체와 바로가기는 분리한다. 목은 조합이 끝난 뒤 200ms에 확정한다. 공란이면 actor·공간별 최근 종류+ID를 현재 결과와 교차한다. contracts·계약서·契約書 중 하나가 비어 있지 않은 확정어를 포함하고 조회 오류가 없으면 계약 목록 바로가기를 앞에 둔다. 이 라벨 비교만으로 권한을 보장할 수 없다. 운영은 NAV-02가 계약 탐색을 허용할 때만 제공하며 행·총수·최근 방문에서 제외한다 |
| 취소·복귀 | 검색 닫기는 결과/최근 방문의 삭제 아님; 상세에서 진입 문맥 복귀 |
| 오류·재시도 | 접근 불가/삭제된 최근 대상은 열리지 않음; 빈 결과와 조회 실패 구분. 조건·방문이 바뀌면 이전 선택·Retry를 막고 현재 대상 권한을 다시 검사한다. 초대 범위에서 사라진 계약을 라벨, 최근 목록, 복귀 화면으로 열지 않는다 |
| 확인 기준 | 같은 제목의 다른 종류를 구분하며 권한 있는 결과만 정확한 상세로 이동 |
| 코드/기준 근거 | [create-search-store.ts](<../../FE/user-web/src/features/global-search/data/create-search-store.ts>). 추가 근거 [use-search-dialog.ts](../../FE/user-web/src/features/global-search/hooks/use-search-dialog.ts) · [search-sources.ts](../../FE/user-web/src/features/global-search/data/search-sources.ts) |
| 원본·후속 연결 | F113 / Q-002·Q-003·Q-004·Q-005·Q-011·Q-012·Q-013·Q-015·Q-025·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-nav-003"></a>
### REQ-NAV-003 — 운영자: 업무·재무 현황 파악

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app` 대시보드, 현재 접근 범위 |
| 입력·검증 | 기간/통화·요약 항목·초기 안내·업무 카드. 회사 상세 창은 SET-001의 주소·로고·이름 검증을 적용한다 |
| 처리·상태·저장/연결 | 원본 프로젝트/할 일/시간/장부에서 기간별 집계·활동 표시; 할 일 완료는 동일 작업으로 반영한다. 대시보드 작업 행의 Owner 메뉴에서 TSK-007과 같은 정리를 직접 실행한다. 팀 안내는 useTeam의 조회 성공 시 Owner 외에 미만료 대기 또는 가입 소속이 있으면 완료 표시한다. 조회 실패와 빈 명단을 구분하며 회사 설정의 팀 이메일 제안은 집계하지 않는다. 회사 상세 창은 SET-001과 같은 읽기·주소 하위 편집·로고 처리·명시 저장을 사용한다. 상위 회사 창의 저장 성공으로 회사 상세 단계를 갱신한다. 안내는 허용한 완료 요약을 읽고, 창을 열 때 회사 기준본과 판본을 새로 확인한다. 폼 활동은 N과 해당 J, 응답은 원본 열람 자격을 확인한다. 공유 메일 보기는 O와 해당 J에 당시 주소·메시지만 제공한다. DashboardTime의 날짜별 초·금액은 같은 권한과 기간의 시간 행으로만 계산한다. 전체 없음과 기간 내 없음은 다르다. 문서 일정과 활동은 NAV-03, 잔액은 발행일과 Sent, 실제 수입은 LEDGER-01의 입금일과 수동 거래일로 본다. |
| 취소·복귀 | 기간/카드 이동은 원본 상태 변경 없음; 할 일 완료·정리는 별도 작업 변경. 회사 상세 취소는 회사 설정 유지 |
| 오류·재시도 | 빈 업무/표본 과거 요약/조회 실패를 구분; 이종 통화나 없는 상세를 임의 합산/생성하지 않는다. 일부 영역 실패는 해당 표시만 보류한다. 부분 일정의 빈 줄은 문서 부재를 확정하지 않는다. 접근 상실 시 원문·이전 결과를 지운다. |
| 확인 기준 | 상세 창과 회사 설정의 저장본 및 완료 표시가 일치한다. 기간·통화가 같은 원본 목록과 집계가 일치하며 빈 데이터와 조회 실패를 구분 |
| 코드/기준 근거 | [index.tsx](<../../FE/user-web/src/pages/setup-dashboard/index.tsx>) · [dashboard-tasks.tsx](<../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>) · [회사 상세](../../FE/user-web/src/features/company-settings/components/company-details-dialog.tsx) · [회사 편집](../../FE/user-web/src/features/company-settings/hooks/use-company-editor.ts) |
| 원본·후속 연결 | F038, F039, F040, F041, F054 / Q-002·Q-003·Q-004·Q-005·Q-009·Q-011·Q-012·Q-013·Q-014·Q-015·Q-016·Q-018·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-nav-004"></a>
### REQ-NAV-004 — 모든 사용자: 직접 진입·오류 복귀

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 공개/보호 경로 직접 진입·별칭·없는 ID·렌더 오류 |
| 입력·검증 | 주소·허용 내부 복귀값·재시도. 초대 소속은 /app 및 /app/pending/projects에서 /app/projects로, /app/pending/tasks에서 /app/tasks로 교체한다. 프로젝트 ID 표기는 보존한다. 본인 프로필·알림·계정 모드와 프로젝트·할 일 경로만 허용하며 pending 별칭 진입이 실제 시간 화면의 열람권까지 부여하지 않는다 |
| 처리·상태·저장/연결 | 별칭은 정해진 경로로 연결; 없는 주소/대상·권한 거절·오류 화면은 각 경계에 맞춰 복귀 제공 |
| 취소·복귀 | 내부 뒤로/목록 복귀와 렌더 오류 복귀를 구분. RouteFailure의 홈 링크는 `<a href="/">` 전체 문서 이동이므로 목 계정·업무·미저장 타이머 보존을 보장하지 않음; 명시 Reset 버튼 호출 여부와 문서 재생성은 별개 |
| 오류·재시도 | 무한 리다이렉트·임의 대상 대체·보호 정보 노출 금지; 재시도는 현재 대상/접근 문맥으로 실행 |
| 확인 기준 | 잘못된 경로는 안전한 복귀를 제공하며 임의 대상 표시·무한 이동·민감 정보 노출 없음; 렌더 오류 홈 복귀의 새 문서 수명과 목 데이터 초기화 가능성을 구분 |
| 코드/기준 근거 | [router.tsx](<../../FE/user-web/src/app/router/router.tsx>) · [route-boundaries.tsx](<../../FE/user-web/src/app/router/route-boundaries.tsx>) |
| 원본·후속 연결 | F001 / Q-003·Q-004·Q-005·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-cli"></a>
## 고객

영역의 입력·명령 근거: [client-types.ts](<../../FE/user-web/src/features/clients/model/client-types.ts>) · [client-edits.ts](<../../FE/user-web/src/features/clients/model/client-edits.ts>) · [create-client-store.ts](<../../FE/user-web/src/features/clients/data/create-client-store.ts>) · [client-list.tsx](<../../FE/user-web/src/features/clients/components/client-list.tsx>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-cli-001"></a>
### REQ-CLI-001 — 운영자: 고객 등록

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/clients` 및 전역 신규 고객, 프로젝트 안의 신규 고객 창과 제안의 새 고객 선저장. 현재 actor/공간과 초대 소속 접근 제한을 확인. 고객 store는 별도의 Owner 전용 검사를 하지 않으므로 전역 Owner 쓰기 규칙으로 확대하지 않음 |
| 입력·검증 | trim 후 회사명 선택 최대200자, 담당자 이름 필수 최대200자, 이메일 필수·형식/최대254자. 기존 태그 선택은 중복 제거, 제안에서 새 고객은 회사명·태그 없이 생성 |
| 처리·상태·저장/연결 | 입력→명시 저장→고객과 기본 담당자/연결 ID 생성→기본 표시명은 회사명 또는 담당자 이름. 전역은 목록 조건과 상세, 프로젝트 창은 확정 ID 선택, 제안은 프로젝트 선저장으로 인계 |
| 취소·복귀 | 제출 전 취소는 둘 다 미생성, 제출 중 이탈은 원 키로 확인. 완료된 고객은 다른 문서 생성 취소로 삭제하지 않음 |
| 오류·재시도 | 필드 오류·권한/저장 실패 표시, 같은 생성 의도 재시도로 고객 중복 방지 |
| 확인 기준 | 유효 입력 저장 시 고객·기본 연락처가 일관되게 생긴다. 제출 전 취소는 미생성, 제출 후 이탈은 원 의도의 결과를 확인하며 확정 고객을 삭제하지 않는다. 현재 필수 조건을 기준으로 채택하고 미제공 중복 처리는 Q-006의 후속 범위 |
| 코드/기준 근거 | [create-client-store.ts](<../../FE/user-web/src/features/clients/data/create-client-store.ts>)
| 원본·후속 연결 | F003 / Q-003·Q-005·Q-006 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-cli-002"></a>
### REQ-CLI-002 — 멤버: 고객 찾기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 고객 목록, 해당 공간 고객 접근 가능 사용자 |
| 입력·검증 | 표시명/담당자 이름/이메일 검색·고객명/담당자 정렬; 현재 전체에서 FE가 부분 검색·오름/내림차순 정렬. 태그는 표시 |
| 처리·상태·저장/연결 | 조건 적용→목록→선택 ID 상세; 필터/CSV 버튼의 미지원 안내를 성공 조작과 구분. 저장된 대표 이미지 또는 이니셜로 목록을 표시한다 |
| 취소·복귀 | 검색 지우기/목록 복귀는 원본 불변. 검색 지우기는 정렬·다른 조건·복귀 상태를 보존하며 라이브에서 원문 이메일이 이력·로그로 새지 않게 한다; 행 다중 선택은 미제공 |
| 오류·재시도 | 0건/조회 실패 구분; 고급 태그 필터가 적용된 것처럼 표시하지 않음 |
| 확인 기준 | 검색/정렬 결과와 상세 대상이 일치하고 조건 해제/복귀 시 목록 회복; 안내 버튼을 실제 필터 적용으로 표시하지 않음 |
| 코드/기준 근거 | [create-client-store.ts](<../../FE/user-web/src/features/clients/data/create-client-store.ts>) · [client-list.tsx](<../../FE/user-web/src/features/clients/components/client-list.tsx>) |
| 원본·후속 연결 | F019 / Q-003·Q-006·Q-025·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-cli-003"></a>
### REQ-CLI-003 — 멤버: 고객별 업무 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 고객 상세·기본 정보/프로젝트/청구서/폼/정보 탭 |
| 입력·검증 | 고객 ID·탭·담당자 이메일 복사·연결 대상 선택 |
| 처리·상태·저장/연결 | 같은 고객의 허용 프로젝트·청구 행과 전체 잔액/입금액·명시 연결된 폼 응답(제출 시 제목·표시명)만 표시하고 동일 ID로 상세 이동. 보내기용 게시 폼 목록은 응답 유무와 분리; 이메일 복사는 클립보드 결과에 따라 표시. 상세도 같은 고객의 현재 이미지를 읽는다. Forms는 해당 고객의 미삭제 응답과 Owner용 게시 폼 선택 목록을 분리한다 |
| 취소·복귀 | 상세 닫기/고객 목록 복귀; 추가 연락처/노트/상태 안내는 저장 없음 |
| 오류·재시도 | 대상 없음/접근 거절/복사 실패를 표시; 동명이인 자료 자동 병합 금지 |
| 확인 기준 | 다른 고객의 자료가 섞이지 않고 연결 화면에서 동일 고객 ID 유지; 복사 실패를 성공으로 표시하지 않음. 탭별 실패는 분리하고 첫 페이지만 합산하거나 현재 편집한 제목을 과거 응답에 덮지 않는다 |
| 코드/기준 근거 | [client-detail.tsx](<../../FE/user-web/src/features/clients/components/client-detail.tsx>) |
| 원본·후속 연결 | F003, F021 / Q-002·Q-003·Q-005·Q-006·Q-013·Q-014·Q-016·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-cli-004"></a>
### REQ-CLI-004 — 운영자: 필요한 고객 정보 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 고객 설정(`/app/clients?tab=settings`)은 고객 0명이어도 공간 정의·기존 태그와 태그별 고객 수를 읽는다. 상세 info에서 값 편집과 설정 이동. 태그 조작은 안내만 한다 |
| 입력·검증 | 공간 공통 필드 생성/이름 변경/삭제·고객별 텍스트 값. 필드명 trim 후1~100자·대소문자 무관 중복 금지, 단일 문자열 값은 trim 없이 최대1000자. 공란 저장과 미생성은 판본으로 구별한다. 정의 ID와 고객 ID 구분 |
| 처리·상태·저장/연결 | 정의는 공간 공통, 값은 고객별 저장; 내장 라벨도 편집·삭제 가능. 이름 변경은 사용자 원명으로 전환하여 모든 참조에 반영한다. 정의 삭제는 연결 값도 제거 |
| 취소·복귀 | 삭제 확인 취소·편집 취소는 해당 미저장 변경만 폐기; 저장된 다른 고객 값 덮지 않음 |
| 오류·재시도 | 중복/빈 정의·오래된 수정/접근 오류를 모델 검증으로 거절; 삭제 범위는 한 고객에만 한정되지 않음 |
| 확인 기준 | 정의 이름 변경은 같은 공간의 모든 참조에 반영, 값 수정은 해당 고객만 변경. 정의 삭제는 확인 후 그 필드의 고객별 값도 제거하는 현재 범위를 명시; 취소·충돌은 원본 보존, 실제 보존/복구 정책은 미결 |
| 코드/기준 근거 | [client-edits.ts](<../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](../../FE/user-web/src/features/clients/data/create-client-store.ts) · [설정](../../FE/user-web/src/features/clients/components/client-tabs.tsx) · [값 편집](../../FE/user-web/src/features/clients/components/client-field-values.tsx) |
| 원본·후속 연결 | F019, F020 / Q-003·Q-005·Q-006·Q-025·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-cli-005"></a>
### REQ-CLI-005 — 운영자: 고객 이미지 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 고객 상세 이미지 편집 |
| 입력·검증 | 대상 고객·PNG/JPEG/WebP 이미지 선택/교체/제거, 0초과~2MB 로컬 파일·읽기/이미지 검증 |
| 처리·상태·저장/연결 | 선택→MIME·크기·실제 이미지 판독→미리보기→명시 저장 후 목록/상세 함께 갱신. 별도 제거 확인이 있어야 이니셜로 복귀하며 사진 없음 안내는 쓰지 않는다 |
| 취소·복귀 | 파일 선택 취소/제거 취소는 기존 이미지 유지; 다른 고객 이미지 불변 |
| 오류·재시도 | 지원하지 않는 파일·읽기 실패·대상 변경 시 기존 이미지 유지; 원격 업로드 완료 아님 |
| 확인 기준 | 유효 파일만 대상 고객에 반영, 선택 취소/읽기 실패 시 기존 이미지 유지 |
| 코드/기준 근거 | [client-edits.ts](<../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](../../FE/user-web/src/features/clients/data/create-client-store.ts) · [이미지 초안](../../FE/user-web/src/features/clients/hooks/use-client-image-draft.ts) · [저장/제거](../../FE/user-web/src/features/clients/components/client-image-control.tsx) |
| 원본·후속 연결 | F023 / Q-003·Q-005·Q-006·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-cli-006"></a>
### REQ-CLI-006 — 운영자: 고객 포털 표시 설정

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 현재 공간의 고객 포털 설정; 읽기 접근 검사와 별개로 변경은 Owner만 허용, 고객별 설정이 아닌 공간 공통 설정 |
| 입력·검증 | 활성 여부·OneHand 브랜딩 표시 스위치(저장 필드 `bonsaiBranding`)·별도 헤더 파일 초안·읽기 미리보기. 한 요청은 한 필드만 변경; 헤더는 PNG/JPEG/WebP, 0바이트 초과·2 MiB(2,097,152바이트) 이하, 설정 ID/revision 검사 |
| 처리·상태·저장/연결 | 스위치는 선택 즉시 필드별 저장, 헤더는 별도 창에서 명시 저장. 미리보기는 저장 포털 설정과 현재 회사 브랜드를 조합; 포털 헤더 변경이 회사 로고를 덮지 않음. 실제 고객 인증/업무 세션 생성 없음. 비활성도 설정을 유지한다. 미리보기와 복사 링크는 같은 공간 권한과 설정 ID를 다시 검사한다. 미리보기 링크 복사는 별도 브라우저 동작이며 실패해도 저장을 반복하지 않는다. |
| 취소·복귀 | 미저장 헤더 초안 취소는 저장 헤더 유지. 이미 확정된 스위치/헤더는 미리보기 닫기·후속 조회 취소로 롤백되지 않음 |
| 오류·재시도 | 저장 전 실패는 같은 의도 재시도, 저장 후 조회 실패는 같은 설정 ID 재조회만 수행. 재조회 취소도 확정값 유지; 미리보기를 실제 고객 공개 완료로 표시하지 않음. 응답 자체를 잃은 경우에는 06에서 원 명령을 읽기 전용으로 확인한다. 현재값만으로 성공을 추정하지 않는다. |
| 확인 기준 | 저장 설정과 미리보기 일치; 미리보기를 고객에게 실제 공개 완료로 표시하지 않음; 공간 공통 스위치 즉시 저장과 헤더 명시 저장/초안 취소를 구분하며 저장 후 조회 실패·취소에도 확정값 유지 |
| 코드/기준 근거 | [create-portal-store.ts](<../../FE/user-web/src/features/client-portal/data/create-portal-store.ts>) · [client-portal-tab.tsx](<../../FE/user-web/src/features/client-portal/components/client-portal-tab.tsx>) · [portal-header-dialog.tsx](<../../FE/user-web/src/features/client-portal/components/portal-header-dialog.tsx>) · [use-portal-settings.ts](<../../FE/user-web/src/features/client-portal/hooks/use-portal-settings.ts>) |
| 원본·후속 연결 | F019, F022 / Q-003·Q-005·Q-020·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-prj"></a>
## 프로젝트

영역의 입력·명령 근거: [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [create-project-store.ts](<../../FE/user-web/src/features/projects/data/create-project-store.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-prj-001"></a>
### REQ-PRJ-001 — 운영자: 고객의 수행 업무 만들기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 전역/고객/프로젝트 보드 열의 생성; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 |
| 입력·검증 | 이름 trim 후1~200자·유효 고객 ID 필수, 진입 origin·단계 |
| 처리·상태·저장/연결 | 명시 저장→한 프로젝트·고객 참조·초기 Owner 참여 동시 확정; 열 진입은 선택 단계, 전역/고객 진입은 New Lead→목록/고객 상세 반영. 고객 상세의 고객은 고정. 전역/열 고객 선택의 신규 고객 창은 고객을 먼저 독립 저장하고 그 ID를 프로젝트 초안에 선택. live는 새 프로젝트 확정 후 같은 공간의 접근 문맥을 다시 읽는다. 조회 실패 시 새 프로젝트를 반복 생성하지 않는다 |
| 취소·복귀 | 프로젝트 저장 전 취소는 프로젝트 미생성. 하위 고객 창의 미저장 취소는 고객도 미생성이나, 이미 저장한 신규 고객은 프로젝트 취소/실패로 삭제되지 않음 |
| 오류·재시도 | 없는/다른 공간 고객·이름 오류/접근 거절; 동일 생성 의도는 한 프로젝트만 생성. 고객 선저장 뒤 프로젝트 실패 시 그 고객 ID를 재사용하며 새 고객을 자동 재생성하지 않음 |
| 확인 기준 | 생성한 한 프로젝트가 고객·전체 목록에 같은 ID로 나타남; 제출 전 프로젝트 취소는 프로젝트 미생성이며 먼저 저장한 신규 고객은 유지 |
| 코드/기준 근거 | [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts); [new-project-dialog](../../FE/user-web/src/features/projects/components/new-project-dialog.tsx); [new-client-dialog](../../FE/user-web/src/features/clients/components/new-client-dialog.tsx) |
| 원본·후속 연결 | F021, F107 / Q-003·Q-004·Q-005·Q-007 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-prj-002"></a>
### REQ-PRJ-002 — 멤버: 진행 업무 탐색

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/projects` 보드/목록; 초대자는 허용 프로젝트만 |
| 입력·검증 | 검색·고객/단계 필터·정렬·보기 선택 |
| 처리·상태·저장/연결 | 동일 프로젝트 집합을 보드/목록으로 표시하고 ID 상세 이동. 일반 표의 청구 잔액은 허용된 전체 원본으로 계산하고 실패 표시는 0과 구분한다. 초대자는 별도 이름 검색·제한 목록 |
| 취소·복귀 | 보기/검색 해제·상세 복귀는 업무 상태 불변 |
| 오류·재시도 | 0건과 실패 구분, 필터/직접 주소로 프로젝트 접근 범위를 우회하지 않음 |
| 확인 기준 | 보기 전환 후 같은 조건/대상이 유지되고 프로젝트 접근 제한을 우회하지 않음 |
| 코드/기준 근거 | [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) |
| 원본·후속 연결 | F002, F105, F109 / Q-002·Q-003·Q-007·Q-013·Q-014·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-prj-003"></a>
### REQ-PRJ-003 — 운영자: 프로젝트 상태 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 프로젝트 보드/상세 단계 이동; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 |
| 입력·검증 | 현재 다섯 단계 New Lead/Proposal Sent/Contract Signed/In Progress/In Review·같은 열 포함 대상 순서. 필터가 숨긴 카드도 저장 순서에는 남긴다. 기준 카드 직전 또는 대상 열 전체의 끝 |
| 처리·상태·저장/연결 | 허용 단계로 이동→같은 프로젝트 ID/목록·상세 반영; 완료/보관 표본 활동과 분리 |
| 취소·복귀 | 미확정 이동 취소/실패 시 기존 상태 유지 |
| 오류·재시도 | 오래된 대상/권한 거절 시 재조회; 단계 이름으로 실제 계약 체결·결제 상태를 바꾸지 않음 |
| 확인 기준 | 허용된 단계 변경이 목록·상세·연결 표시에서 일치하고 단계 이름만으로 실제 계약 체결/입금 완료가 발생하지 않음 |
| 코드/기준 근거 | [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts) |
| 원본·후속 연결 | F104, F108 / Q-003·Q-005·Q-007·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-prj-004"></a>
### REQ-PRJ-004 — 운영자: 프로젝트 분류

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 상세 헤더 제목과 보드 카드의 태그 편집(표는 표시); 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 |
| 입력·검증 | 프로젝트명 trim 후1~200자. 기존 태그 연결·새 태그명1~60자(공백 정리/대소문자 무관 같은 이름 재사용)·태그 정의 이름 변경·현재 프로젝트 연결 해제. 태그 이름 변경은 중복 정의명 거절·태그 revision 확인 |
| 처리·상태·저장/연결 | 프로젝트 이름/태그 연결은 해당 프로젝트에 저장. 새 태그는 공간 공통 정의로 생성해 연결하고, 태그 이름 변경은 그 정의를 참조하는 모든 프로젝트 표시를 갱신. 연결 해제는 현재 프로젝트의 tagId만 제거하고 공통 정의·다른 프로젝트 연결은 유지; 현재 색상은 표시이며 임의 색 편집 기능 아님 |
| 취소·복귀 | 편집 취소는 미저장 값만 버리고 이미 저장된 태그는 유지 |
| 오류·재시도 | 잘못된 대상/태그·중복 정의명·충돌·쓰기 실패 시 원본을 보존하고 재조회/재시도. 정의 이름 변경의 공유 영향과 프로젝트 연결 해제의 개별 영향을 구분 |
| 확인 기준 | 해당 태그를 참조하는 프로젝트 표시가 일관되고 적용 취소는 기존 연결 유지 |
| 코드/기준 근거 | [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts) |
| 원본·후속 연결 | F102, F106 / Q-003·Q-005·Q-007 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-prj-005"></a>
### REQ-PRJ-005 — 운영자: 업무 조건 설정

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 프로젝트 설정; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 |
| 입력·검증 | 이름1~200자·고정 시간제/USD·요율0~9,999,999.99(소수2자리)·설명≤4000자·선택 시작일/종료일(1900~9999 유효 날짜, 둘 다 있으면 종료≥시작)·리마인더 boolean |
| 처리·상태·저장/연결 | 현재 신규 기본은 시간당 USD 20.00·리마인더 켬. 0과 공란을 구분한다. 명시 저장으로 이름·기간·업무 설정을 함께 갱신. 프로젝트 요율은 새 타이머의 초기값에 반영하되 수동 시간 추가의 요율은 공란에서 시작; 과거 저장 시간/청구 금액을 소급 수정하지 않음 |
| 취소·복귀 | 설정 취소는 저장본 복원 |
| 오류·재시도 | 잘못된 요율/날짜·권한/충돌은 거절; 설정 저장을 실제 자동 알림/청구 실행으로 표시하지 않음 |
| 확인 기준 | 저장/취소가 일관되고 날짜·요율 오류 시 기존 설정 유지; 기존 문서 금액을 소급 변경하지 않음 |
| 코드/기준 근거 | [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts) · [설정 입력](../../FE/user-web/src/features/projects/model/project-settings.ts) · [수동 시간 초기값](../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx) · [타이머 초기값](../../FE/user-web/src/features/time-tracking/data/create-time-store.ts) |
| 원본·후속 연결 | F092, F102, F103 / Q-002·Q-003·Q-005·Q-007 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-prj-006"></a>
### REQ-PRJ-006 — 멤버: 연결 업무 이어가기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 일반 개요·청구서·할 일·시간 기록·팀·설정. 제안·계약·폼은 개요에서 연결한다. 초대 소속은 허용 개요·할 일·시간 기록·팀 안내로 한정 |
| 입력·검증 | 프로젝트 ID·업무 탭·연결 항목/생성 진입 |
| 처리·상태·저장/연결 | 실제 연결된 할 일/시간/청구/제안/계약/폼은 같은 프로젝트 문맥으로 열고 생성 의도에 인계. 일반 팀 명단은 현재 참여 기준이고 초대는 팀 설정으로 이동한다. 프로젝트의 제안 카드에는 보관 표시를 유지하며 생성 취소와 상세 복귀는 원 방문을 구분한다. 폼은 해당 프로젝트의 명시 공유·미삭제 응답 합집합을 중복 제거하고 해당 응답만 센다 일반 활동·메일은 지정 프로젝트를 검증한 NAV-03에서만 읽는다. 초대 개요에는 없다. |
| 취소·복귀 | 각 업무에서 프로젝트로 복귀; 탭 이동만으로 새 문서 생성 없음 |
| 오류·재시도 | 파일·팀원 제거·예산 안내와 실제 명단 조회를 구분한다. 접근 불가나 없는 자료를 다른 프로젝트 것으로 대체하지 않음 |
| 확인 기준 | 같은 프로젝트 문맥을 인계하고 상세↔전체 메뉴에서 ID·상태·합계가 일치 |
| 코드/기준 근거 | [project-tabs.ts](<../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../FE/user-web/src/features/projects/components/project-detail.tsx>) |
| 원본·후속 연결 | F021, F092 / Q-001·Q-002·Q-003·Q-004·Q-005·Q-007·Q-009·Q-011·Q-012·Q-013·Q-014·Q-015·Q-016·Q-018·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-tsk"></a>
## 할 일·템플릿

영역의 입력·명령 근거: [task-values.ts](<../../FE/user-web/src/features/tasks/model/task-values.ts>) · [task-status-values.ts](<../../FE/user-web/src/features/tasks/model/task-status-values.ts>) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [template-values.ts](<../../FE/user-web/src/features/task-template/model/template-values.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-tsk-001"></a>
### REQ-TSK-001 — 멤버: 수행할 일 생성

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 전체/프로젝트 보드와 열, 프로젝트 개요, 대시보드 추가 링크에서 신규 패널. 접근 가능한 고정 프로젝트 또는 직접 선택 |
| 입력·검증 | 제목1~200자·프로젝트 필수, 설명≤4000, 상태3종·담당자·유효 마감일. 선택 프로젝트의 현재 후보를 이름·이메일로 로컬 검색한다. 실서비스에서 허용된 표시 주소만 쓰며 초대·로그인 주소로 보충하지 않는다 |
| 처리·상태·저장/연결 | 신규 타이핑·blur만으로 저장하지 않는다. 저장 버튼·제목 Enter 또는 제목과 프로젝트가 갖춰진 선택 확정(마지막 프로젝트 선택 포함)에서 첫 저장. 프로젝트가 실제 바뀌면 담당과 이전 후보를 지운다. 첫 전송은 초안과 키를 고정하고 불명 시 신규 저장 없이 원 결과를 확인한다. 같은 ID로 기존 상세에 인계하고 전체/프로젝트 보드에 반영한다 |
| 취소·복귀 | 창 열기와 첫 제출 전 취소는 미생성. 제출 뒤 닫기는 원 결과를 확인하며 이미 생성한 작업을 삭제하지 않는다 |
| 오류·재시도 | 프로젝트/담당자 관계·날짜·필수 오류, 저장 실패 시 초안 유지/재시도; 중복 제출은 한 작업 |
| 확인 기준 | 저장한 항목만 한 번 생성되며 프로젝트와 전체 할 일에서 같은 항목 확인 |
| 코드/기준 근거 | [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [선택과 blur](../../FE/user-web/src/features/tasks/components/task-panel.tsx) · [첫 저장](../../FE/user-web/src/features/tasks/hooks/use-task-editor.ts) |
| 원본·후속 연결 | F093 / Q-003·Q-005·Q-008 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tsk-002"></a>
### REQ-TSK-002 — 멤버: 할 일 조회·완료

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 전체/프로젝트 보드·대시보드/프로젝트 요약 |
| 입력·검증 | 제목·프로젝트명·현재 담당 표시명 검색, 상태·프로젝트·기한 조건. 개요는 완료 우선, 미완료 중 무기한도 예정에 합산. 대시보드 체크/해제 |
| 처리·상태·저장/연결 | 보드 필터는 조회만 변경; 완료 체크는 Done, 해제는 To Do로 동일 작업 전환; 별도 목록 보기 버튼은 미제공 안내. 상세에서 저장된 복사 이미지와 허용 시간 기록·누적 초를 읽는다. 시간 조회 실패는 0초와 구분한다. 첨부 추가는 안내만 제공한다 |
| 취소·복귀 | 상세 닫기/메뉴 복귀는 저장 상태 유지 |
| 오류·재시도 | 삭제/접근 변경 작업은 표시/변경 거절; 조회 실패를 0건으로 숨기지 않음 |
| 확인 기준 | 검색/조건 변경이 업무 상태를 바꾸지 않고 대시보드·프로젝트·전체 할 일의 완료/진행 전환이 같은 작업 ID에 반영 |
| 코드/기준 근거 | [dashboard-tasks.tsx](<../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>) · [task-board.tsx](<../../FE/user-web/src/features/tasks/components/task-board.tsx>) |
| 원본·후속 연결 | F002, F054, F128 / Q-003·Q-005·Q-008·Q-025·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tsk-003"></a>
### REQ-TSK-003 — 멤버: 할 일 수정

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 생성된 할 일 상세, 접근 가능한 프로젝트 |
| 입력·검증 | 제목/설명·상태·담당자·기한의 해당 필드 검증과 현재 프로젝트 후보의 이름·이메일 검색. 이미 생성한 할 일의 프로젝트는 읽기 전용이며 update에서도 다른 프로젝트로 이동을 거절; 신규 생성의 프로젝트 선택과 구분 |
| 처리·상태·저장/연결 | 기존 제목/설명 blur·제목 Enter, 선택 확정별로 저장. 목의 전체 draft 전달은 5-10 live에서 한 필드와 대상 ID·부모 판본으로 전환한다. 미변경 담당은 유지하며 명시 해제와 유효 후보 재지정을 구분한다. blur 다음 선택과 후행 입력을 따로 보존하고 성공한 편집 세대만 반영한다. 기준이 변경되면 비교 후 재확정한다. 날짜 입력 중간의 빈 표시를 명시 해제로 저장하지 않는다. |
| 취소·복귀 | 창 닫기는 완료된 자동 저장을 취소하지 않음; 미저장/실패 초안의 폐기는 저장본과 분리 |
| 오류·재시도 | 실패 시 원본 보존/동일 필드 재시도, 충돌은 저장값 재확인; 언어 전환 중 다른 대상 덮어쓰기 금지 |
| 확인 기준 | 저장 여부/실패를 알 수 있고 창 닫기가 이미 저장된 변경을 취소한 것으로 표시되지 않음 |
| 코드/기준 근거 | [task-panel.tsx](<../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [수정/이동 제한](../../FE/user-web/src/features/tasks/data/create-task-store.ts) |
| 원본·후속 연결 | F093 / Q-003·Q-005·Q-008 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tsk-004"></a>
### REQ-TSK-004 — 멤버: 하위 작업 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 같은 작업의 하위 작업 |
| 입력·검증 | 제목1~200자, 완료/담당자·하위 ID. 상위 프로젝트의 현재 후보 검색을 재사용한다 |
| 처리·상태·저장/연결 | 추가는 저장/Enter. 기존은 행 이탈·Enter로 이름 저장, 선택 때 dirty 이름과 한 선택을 함께 확정한다. 편집/표시 시점의 하위 판본을 고정하고 부모 본문·형제 판본·상태 보존 |
| 취소·복귀 | 추가 취소는 미생성; 창 재열기 시 저장 하위만 유지 |
| 오류·재시도 | 부모 없음/접근 불가·하위 충돌·빈 제목 거절; 같은 제출 중복 하위 생성 방지 |
| 확인 기준 | 하위 항목만 변경되고 부모 내용은 보존; 취소한 추가는 생성되지 않음 |
| 코드/기준 근거 | [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) |
| 원본·후속 연결 | F096, F100 / Q-003·Q-005·Q-008 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tsk-005"></a>
### REQ-TSK-005 — 멤버: 의견과 변경 이력 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 할 일 활동/댓글 |
| 입력·검증 | 대상 작업과 댓글 원문, trim 후1~4000자; 공백만 있는 댓글 거절 |
| 처리·상태·저장/연결 | 등록 댓글 자체가 활동 한 건이다. 실제 상태·담당 변경 활동은 당시 제목·수행자·표시명으로 고정한다. 자동 활동 역순 뒤 댓글 등록순, 사용자 원문 보존 |
| 취소·복귀 | 등록 전 언어 전환은 초안 유지, 창 닫기와 등록 완료 삭제는 다름 |
| 오류·재시도 | 부모 제거/권한 변경·저장 실패 시 성공 댓글을 만들지 않음; 동일 등록 의도로 재시도 |
| 확인 기준 | 재시도에 댓글 중복이 없고 언어 전환 중 미등록 댓글과 등록 원문이 보존 |
| 코드/기준 근거 | [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [댓글 저장](../../FE/user-web/src/features/tasks/data/create-task-store.ts) |
| 원본·후속 연결 | F094 / Q-003·Q-005·Q-008 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tsk-006"></a>
### REQ-TSK-006 — 운영자: 상태 표시 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 할 일 상태 설정, Owner만 변경 |
| 입력·검증 | 세 고정 상태의 표시 이름은 trim 후1~40자, 대소문자 무시 중복 금지. 색상은 코드의 8색 팔레트에서 선택, 앞의 두 상태만 순서 변경; Done 마지막 고정 |
| 처리·상태·저장/연결 | 이름 Enter·행 밖 blur, 색 선택, 미완료 순서 교환에서 화면값이 변경됐으면 전체 3종 저장. 원 표시와 같으면 요청 생략, 정규화 뒤 동일해도 명시 저장을 받은 서버는 새 의도마다 판본 증가. 상태 ID·완료 의미와 활동 당시 원명 유지 |
| 취소·복귀 | 편집 중 Escape는 미확정 세트를 저장값으로 복원한다. 이미 확정된 색/순서는 창 닫기로 취소되지 않는다 |
| 오류·재시도 | 빈/중복 상태 ID·중복/초과 이름·팔레트 밖 색·새 상태/삭제·Done 이동·비Owner·충돌 거절; 키보드 순서 변경도 같은 규칙 |
| 확인 기준 | 설정 후 기존 할 일의 상태 식별자·완료 의미·Done 마지막 위치를 유지하고 모든 보기에 새 표시 반영; 현재 권한은 채택하고 상태 확장은 별도 요청 |
| 코드/기준 근거 | [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [task-status-settings.tsx](<../../FE/user-web/src/features/tasks/components/task-status-settings.tsx>) · [task-status-values.ts](<../../FE/user-web/src/features/tasks/model/task-status-values.ts>) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) |
| 원본·후속 연결 | F101 / Q-003·Q-005·Q-008 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tsk-007"></a>
### REQ-TSK-007 — 운영자: 업무 정리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | Owner가 보드 카드·대시보드 작업 행 또는 상세에서 대상 메뉴를 연다. 보관 항목 선택과 별도 삭제 확인을 구분한다 |
| 입력·검증 | 대상 ID·revision·archive/delete와 대상 확인. 5-10은 하위/댓글 변경을 감지할 상세 판본도 제공한다. 메뉴를 열 때 고정한 확인 대상과 두 판본을 새 응답으로 교체하지 않는다. 11은 두 판본 모두 필수 |
| 처리·상태·저장/연결 | 보관은 숨김, 삭제는 작업 제거; 저장된 프로젝트 시간은 유지하고 해당 미저장 타이머는 종료/폐기. 작업 정리 전 시간 목록 조회는 필요하지 않다 |
| 취소·복귀 | 제출 전 취소는 불변. 전송 후 닫기는 결과 확인, 완료 후 원 보드/대시보드/프로젝트 복귀 |
| 오류·재시도 | 대상 변경/비Owner/쓰기 실패는 원본 보존; 미저장 타이머 영향 안내, 시간 원본 삭제로 확대하지 않음 |
| 확인 기준 | 확인한 대상만 처리하고 다른 할 일/저장 시간은 유지; 취소는 불변. 저장 시간의 연결 할 일이 없어져도 기록을 삭제하지 않으며, 미저장 타이머 종료 영향을 알림 |
| 코드/기준 근거 | [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) |
| 원본·후속 연결 | F097, F099 / Q-003·Q-005·Q-008·Q-009 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tsk-008"></a>
### REQ-TSK-008 — 운영자: 반복 사용할 작업 묶음 만들기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/tasks?tab=Templates`, 같은 작업공간의 템플릿 목록/상세. 생성·이름 변경은 Owner |
| 입력·검증 | 템플릿 이름 trim 후 1~120자·대상 ID. 동명 허용, 생성 판본 0, 개명은 표시한 부모 판본 확인 |
| 처리·상태·저장/연결 | 명시 생성/이름 변경→같은 템플릿 목록/상세 갱신; 삭제 템플릿 기능을 새로 가정하지 않음. 상세의 각 구성 작업은 기존 첨부 카드를 표시한다 |
| 취소·복귀 | 생성/편집 취소는 미저장 이름 폐기 |
| 오류·재시도 | 빈/길이 오류·권한/충돌/저장 실패 표시; 같은 생성 의도 중복 방지 |
| 확인 기준 | 저장 후 원본 템플릿을 다시 조회할 수 있고 취소는 원본 유지 |
| 코드/기준 근거 | [template-types.ts](<../../FE/user-web/src/features/task-template/model/template-types.ts>) · [create-template-store.ts](<../../FE/user-web/src/features/task-template/data/create-template-store.ts>) · [template-values.ts](<../../FE/user-web/src/features/task-template/model/template-values.ts>) |
| 원본·후속 연결 | F128, F130 / Q-003·Q-005·Q-008·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tsk-009"></a>
### REQ-TSK-009 — 운영자: 템플릿 항목 편집

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 템플릿 내부 할 일 생성/편집/삭제, 같은 작업공간 Owner |
| 입력·검증 | 제목1~200·설명≤4000·하위 제목1~200·PNG/JPEG/WebP 각 1~2,097,152바이트, 실제 이미지 판독. 하위와 첨부의 기존 ID·순서 및 신규 대상은 [15](COMMON/API-SPEC/TASK_API.md#api-task-15) 기준 |
| 처리·상태·저장/연결 | 하위 초안 입력·취소·추가와 체크는 로컬이다. 기존 하위 제목 수정·제거·재정렬 기능은 없다. 첨부 추가·제거와 함께 전체 항목 명시 저장. 항목 삭제는 별도 확인 후 원본에만 적용 |
| 취소·복귀 | 편집 취소는 제목/하위/파일 변경을 함께 폐기; 복사돼 나간 작업은 유지 |
| 오류·재시도 | 잘못된 파일/하위 ID·충돌·실패 시 원본과 편집본 분리 유지. 같은 의도는 동일 입력만 재시도, 미확정 결과 확인 후 수정 입력은 새 의도로 분리 |
| 확인 기준 | 편집 취소는 원본 불변, 저장 후 하위 작업·파일이 해당 템플릿에 유지 |
| 코드/기준 근거 | [template-types.ts](<../../FE/user-web/src/features/task-template/model/template-types.ts>) · [create-template-store.ts](<../../FE/user-web/src/features/task-template/data/create-template-store.ts>) · [template-values.ts](<../../FE/user-web/src/features/task-template/model/template-values.ts>) |
| 원본·후속 연결 | F131 / Q-003·Q-005·Q-008·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tsk-010"></a>
### REQ-TSK-010 — 운영자: 템플릿을 프로젝트에 적용

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 전체/프로젝트 할 일 보드와 프로젝트 개요의 적용 창. 현재 두 진입 링크는 초대 시 숨기고 비초대 일반 소속도 노출될 수 있다. 직접 query도 따로 검증한다. G31의 배정 P 목 직접 적용 허용과 차이가 있다. 서버 후보는 O+J, Q-003의 권한 대조 전 개방 보류 |
| 입력·검증 | 저장된 비어 있지 않은 템플릿·허용 프로젝트·표시한 두 판본·한 적용 의도. 적용 제출 중 다른 묶음/프로젝트 저장도 검사한다. 클라이언트 관찰과 [서버 결합 뒤의 확인](COMMON/DB-SCHEMA/TASK.md#apply-generation)을 구분한다. 같은 공간의 수동·타이머 기록 신규 확정도 프로젝트 시간 추가로 검출한다 |
| 처리·상태·저장/연결 | 명시 적용→제목/설명/하위/첨부가 있는 독립 작업들을 일괄 복사; 새 적용 의도는 새 작업을 추가할 수 있음. sourceId/sourceRevision은 현재 적용 명령·batches 재시도 signature에만 있고 생성 Task에는 저장되지 않음. 복사본은 To Do·기한/담당 없음·새 하위 미완료/무담당으로 초기화한다. 건수와 대상 프로젝트 이동 안내 후 작업 상세에서 다시 읽는다 |
| 취소·복귀 | 적용 전 취소는 프로젝트 불변. 대기 취소는 선택 유지, 닫기는 미제출 선택 폐기. 이미 전송했다면 결과 확인. 완료 후 필터로 가려져도 대상 프로젝트로 이동 가능하며 사본 수정은 원본과 독립이다 |
| 오류·재시도 | 목표/권한/템플릿 변경 시 거절; 동일 의도 재시도는 중복 복사 방지; 일반 할 일 첨부 직접 추가는 안내 |
| 확인 기준 | 한 적용 요청은 항목을 한 번 생성하고 복사된 하위 작업·첨부를 상세에서 확인; 복사본 수정이 원본에 역반영되지 않음. 새로운 재적용 의도는 구분 |
| 코드/기준 근거 | [template-types.ts](<../../FE/user-web/src/features/task-template/model/template-types.ts>) · [task-panel.tsx](<../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) |
| 원본·후속 연결 | F129 / Q-003·Q-005·Q-008·Q-009·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-tim"></a>
## 시간 기록

영역의 입력·명령 근거: [time-types.ts](<../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-tim-001"></a>
### REQ-TIM-001 — 멤버: 수행 시간 직접 기록

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/time-tracking` 시간 추가·프로젝트 시간 탭·저장된 작업의 시간 영역, 자기 팀원 자격; 대리 지정은 Owner. 선택한 프로젝트의 접근 가능한 작업만 표시 |
| 입력·검증 | 프로젝트·선택 작업·가입 팀원·실제 날짜1900~9999년·메모≤4000자·선택 요율0~9999999.99(소수≤2자리)·시0~9999/분·초0~59 정수, 합계1초 이상, withoutTimer 확인; 수동 추가와 프로젝트 재선택 시 요율 공란, 프로젝트 기본 요율 자동 확정 없음. 시분초는 각 trim 후 숫자 최대 4자리, 빈 칸은 0. P 변경 시 작업 해제·본인 복귀 |
| 처리·상태·저장/연결 | 명시 저장→프로젝트 시간 한 건→작업 합계/시간 목록/보고 반영; 요율 공란은 미입력으로 구분하고 실제0과 혼동하지 않음. 기준일과 수동 저장 결과 확인은 [TIME-01](COMMON/API-SPEC/TIME_API.md#api-time-01)이다 |
| 취소·복귀 | 저장 전 취소는 합계 불변. 내부 진입 취소는 이전 방문, 직접 진입 취소와 성공은 입력 키를 정리한다. 송신 후 닫아도 결과를 확인하며 별도 타이머는 변경하지 않는다 |
| 오류·재시도 | 없는 프로젝트/작업·허용되지 않은 팀원·시간/요율/날짜 오류 거절; 동일 의도로 같은 기록만 저장 |
| 확인 기준 | 저장 전 취소 시 합계 불변, 저장 후 상세/시간 목록에 동일 기록 한 건; 권한 밖 팀원/프로젝트 조합 거절. 요율 없음과 0을 구분 |
| 코드/기준 근거 | [time-types.ts](<../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [수동 초기값](../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx) · [프로젝트 변경/요율](../../FE/user-web/src/features/time-tracking/components/manual-time-form.tsx) · [project-settings.ts](<../../FE/user-web/src/features/projects/model/project-settings.ts>) |
| 원본·후속 연결 | F095 / Q-002·Q-003·Q-005·Q-009 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tim-002"></a>
### REQ-TIM-002 — 멤버: 실제 수행 시간 재기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 전역 타이머·작업 시간 영역, 가입한 자기 프로젝트 팀원. 대기 패널은 허용된 미청구 기록을 읽고 실행 중에는 선택 프로젝트의 작업 후보를 제공한다 |
| 입력·검증 | 프로젝트/작업·실제 날짜1900~9999년·선택 요율0~9999999.99(소수≤2자리)·메모≤4000자; 타이머에는 팀원 선택 없음. 프로젝트 선택 시 기본 요율을 초기값으로 사용하고 수정 가능; 프로젝트 없는 전역 시작과 프로젝트가 필요한 기록 저장을 구분. P 변경 시 작업 해제·요율 다시 초기화, 이미 명시한 입력을 조회 갱신으로 덮지 않는다 |
| 처리·상태·저장/연결 | 시작→증가→일시정지→재개; 실행 구간만 합산하고 저장 시 정수초·요율로 한 기록 생성; 현재 하나의 실행 문맥. 누적 ms를 합산 후 초 단위 내림, 창 닫기와 폐기는 다르다. 실패는 멈춘 값 보존, 불명은 동일 키로 결과 확인 |
| 취소·복귀 | 패널 닫기/메뉴/언어 전환은 타이머 종료 아님; 저장 대기 중에도 명시 폐기는 해당 실행만 제거하고 송신한 의도의 결과는 따로 확인; 작업 보관/삭제·접근 소멸 시 종료 |
| 오류·재시도 | 저장 실패는 재시도, 0초/연결 불가 저장 거절; 일반 로그아웃은 미저장 타이머 복구 보장 없음. 계정 삭제 확인의 특수 로컬 복귀와 구분 |
| 확인 기준 | 일시정지 중 증가하지 않고 최종 선택한 연결·요율·메모로 한 기록 저장; 창 닫기와 타이머 종료 구분. 동시 기기/세션 만료 정책은 미결 |
| 코드/기준 근거 | [timer-fields.tsx](<../../FE/user-web/src/features/time-tracking/components/timer-fields.tsx>) · [time-types.ts](<../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [project-settings.ts](<../../FE/user-web/src/features/projects/model/project-settings.ts>) |
| 원본·후속 연결 | F098, F125 / Q-002·Q-003·Q-004·Q-005·Q-009 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tim-003"></a>
### REQ-TIM-003 — 멤버: 시간·청구 현황 조회

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 시간 기록의 기록 목록/보고 |
| 입력·검증 | 기간·팀원·프로젝트·작업·청구 상태·검색/보기. 목록·보고의 같은 허용 원본에서 양끝 포함, 날짜·상태·ID와 허용 표시명/메모 검색을 함께 적용한다 |
| 처리·상태·저장/연결 | 같은 프로젝트 시간 원본으로 행·합계·보고를 계산; 날짜/멤버 변경은 조회만 변경. 작업 제목은 현재 조회값을 우선하고 보관/삭제와 시간 열람권 확인 후에만 저장 taskName으로 복귀. 수행자 이름은 joined 팀에서 조회하며 제거 후에는 Former member; 기존 시간 ID/memberId·초/금액은 보존. 연결 작업만 비공개면 시간 열람 범위 내에서 링크·제목·작업 ID를 함께 가리고 합계는 유지 |
| 취소·복귀 | 필터 해제/작업·프로젝트 복귀는 기록 보존 |
| 오류·재시도 | 0건/미입력 요율/과거 표본 합계/조회 실패를 구분; 삭제된 작업의 저장 시간도 별도 기록으로 유지 |
| 확인 기준 | 동일 조건의 상세 기록 합과 보고 값 일치; 날짜 변경으로 기록 자체는 변경되지 않음 |
| 코드/기준 근거 | [time-report.ts](<../../FE/user-web/src/features/time-tracking/model/time-report.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) |
| 원본·후속 연결 | F133 / Q-002·Q-003·Q-009·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-tim-004"></a>
### REQ-TIM-004 — 운영자: 미청구 시간을 청구로 연결

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 시간 목록에서 프로젝트 링크→프로젝트 시간 탭→청구서 생성 진입, 또는 기존 청구서의 미청구 시간 추가. 전체 시간 목록 자체에는 시간 선택 후 직접 청구하는 버튼이 없음 |
| 입력·검증 | 프로젝트 시간 탭의 청구 진입은 project ID만 전달하며 선택 시간 ID는 전달하지 않음. 청구 편집 안에서 같은 프로젝트의 청구 가능·미청구·요율 입력된 기록을 기간/ID로 선택; 명시한 요율0과 공란은 다름 |
| 처리·상태·저장/연결 | 프로젝트 문맥으로 청구서를 만들거나 기존 문서를 열고 시간 선택(한 선택의 중복 ID는 한 번)→초안 항목 준비→청구 변경 저장으로 문서에 시간 snapshot을 확정. 현재 저장 후에도 원본 시간의 billingStatus는 그대로이며 다른 청구서 편입 여부를 검사하지 않음(S3-R01 정정). 프로젝트만 인계하고 목록의 선택 ID는 넘기지 않는다. 발송·예약 시 충돌 확인은 별도다 |
| 취소·복귀 | 선택 창/청구 편집 취소는 원본 시간과 청구 상태 유지 |
| 오류·재시도 | 원본 billingStatus=billed·프로젝트 불일치·비청구 기록·요율 미입력은 선택 제외. 실제 다른 청구서의 snapshot 존재를 조회해 차단하지는 않음. 명시0요율 선택과 INV-007 양수 합계 발송 조건은 별개. 같은 청구서 내부 시간 ID 중복은 거절 |
| 확인 기준 | 원본 시간은 유지되고 청구 취소는 청구 상태 미변경; 저장 후 같은 청구서 안의 중복 편입 방지; 문서 간 초안 편입과 발송/예약 충돌은 REQ-INV-004/007에서 구분 |
| 코드/기준 근거 | [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>); [time-entries](../../FE/user-web/src/features/time-tracking/components/time-entries.tsx); [project-time-panel](../../FE/user-web/src/features/projects/components/project-time-panel.tsx); [invoice-time-adapter](../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts) |
| 원본·후속 연결 | F072, F133 / Q-002·Q-003·Q-004·Q-005·Q-009·Q-013·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-svc"></a>
## 서비스

영역의 입력·명령 근거: [service-values.ts](<../../FE/user-web/src/features/services/model/service-values.ts>) · [create-service-store.ts](<../../FE/user-web/src/features/services/data/create-service-store.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-svc-001"></a>
### REQ-SVC-001 — 운영자: 재사용 단가 찾기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/services`, 초대 소속은 영역 접근 차단. 일반 허용 소속은 목록과 정적 탐색, 편집·삭제 확인 화면은 Owner |
| 입력·검증 | 내 서비스·분류 탭, 이름/설명 검색·분류 ID 필터·이름/가격/분류 정렬, 별도 템플릿 탐색 창과 편집/삭제 대상 ID |
| 처리·상태·저장/연결 | 이름/설명으로 찾고 서비스명·통화별 단가·단위·분류를 표시한다. 미분류와 미사용 분류를 구분하고 동명도 ID로 편집·확인에 진입한다 |
| 취소·복귀 | 검색/탭 복귀는 원본 변경 없음. 기존 조건·방문·초점 유지, 오류 링크는 잘못된 화면 상태만 초기화 |
| 오류·재시도 | 빈 목록·검색0건·조회 실패·없는 서비스를 구분하고 다른 항목으로 대체하지 않음. 실제 서비스가 0건인 공간도 Owner의 미분류 등록·최초 복사가 가능해야 한다 |
| 확인 기준 | 조건에 맞는 서비스·통화·단위가 표시되고 선택 대상을 혼동하지 않음 |
| 코드/기준 근거 | [service-types.ts](<../../FE/user-web/src/features/services/model/service-types.ts>) |
| 원본·후속 연결 | F073, F114 / Q-003·Q-010·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-svc-002"></a>
### REQ-SVC-002 — 운영자: 서비스 단가 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 내 서비스 생성/편집/삭제, 쓰기는 Owner |
| 입력·검증 | 이름 trim 후1~200자·설명≤10000자·가격0~999999999.99(정수부1~9자리, 소수≤2자리)·USD/EUR/GBP·fixed/hour/day/item·분류 선택(미분류 허용). 0 허용, 공란 불가, 설명은 원문 보존 |
| 처리·상태·저장/연결 | 새 서비스 생성과 기존 여섯 필드 전체 저장을 구분한다. 같은 값 명시 저장도 판본 증가. 확인 삭제 후 원본만 목록에서 제외하고 분류·기존 문서 유지 |
| 취소·복귀 | 저장/삭제 확인 전 취소는 원본 유지 |
| 오류·재시도 | 유효하지 않은 금액/단위/분류·revision 충돌 거절; 삭제 후 문서 복사본 금액은 바뀌지 않음. 응답 소실은 원 의도 확인, 저장 확정 후 실패는 재조회만 |
| 확인 기준 | 저장 후 조회 일치, 취소는 불변, 원본 수정/삭제가 기존 문서 금액을 임의 변경하지 않음 |
| 코드/기준 근거 | [service-types.ts](<../../FE/user-web/src/features/services/model/service-types.ts>) · [service-values.ts](<../../FE/user-web/src/features/services/model/service-values.ts>) · [create-service-store.ts](<../../FE/user-web/src/features/services/data/create-service-store.ts>) |
| 원본·후속 연결 | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-002·Q-003·Q-005·Q-010 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-svc-003"></a>
### REQ-SVC-003 — 운영자: 원본 서비스 양식 재사용

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 서비스에서 허용 소속의 정적 탐색·항목 내용 확인 → Owner만 내 서비스에 추가 |
| 입력·검증 | 업종 단일 필터·이름/설명 검색, 표시 분류와 원본 키 구분. 원본 템플릿 ID와 승인 판본으로 서버 자료 확인 |
| 처리·상태·저장/연결 | 명시 복사 시 원본 sourceCategoryId에 해당하는 공간 분류를 재사용하거나 없으면 생성하고, 그 분류에 독립 서비스 한 건 생성. 분류/서비스는 같은 확정 구간에서 반영; 원본 템플릿 불변. 새 의도로 같은 양식을 다시 복사하면 분류만 공유 |
| 취소·복귀 | 복사 전 취소는 미생성; 생성 후 상세 닫기는 삭제 아님 |
| 오류·재시도 | 미제공 양식/없는 ID·실패를 명시하고 같은 의도 재시도 중복 생성 방지 |
| 확인 기준 | 선택 양식이 독립 서비스로 생성되며 해당 원본 분류는 공간 안에서 생성/재사용; 같은 요청 재시도는 서비스·분류 중복 생성 없음 |
| 코드/기준 근거 | [service-types.ts](<../../FE/user-web/src/features/services/model/service-types.ts>) · [create-service-store.ts](<../../FE/user-web/src/features/services/data/create-service-store.ts>) |
| 원본·후속 연결 | F115 / Q-003·Q-005·Q-010·Q-023 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-pro"></a>
## 제안서

영역의 입력·명령 근거: [proposal-values.ts](<../../FE/user-web/src/features/proposals/model/proposal-values.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [create-proposal-automation-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-automation-store.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-pro-001"></a>
### REQ-PRO-001 — 운영자: 고객에게 제안 준비

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 전체 목록과 허용 상세 N+해당 J, `/app/proposals`·프로젝트의 생성은 추가 O. 활성 목록은 원제 소문자 부분 검색과 프로젝트 필터, 개요는 보관 포함. 보관 건만 남은 경우와 해당 권한에서 첫 진입인 경우를 구분한다. |
| 입력·검증 | 유효 템플릿·기존/새 고객·기존/새 프로젝트; 새 고객 이름/이메일·새 프로젝트명 필수, 새 고객이면 새 프로젝트. 현재 승인 후보는 Blank Proposal·Creative Design Brief, 나머지 7개는 생성 불가 |
| 처리·상태·저장/연결 | 고객→프로젝트→제안 순서 생성; Drafted 제안에 같은 연결·브랜딩 저장본. 같은 고객 재선택은 초안 보존. 새 프로젝트 선저장 직후 NAV-01로 문맥 갱신 후 동일 고객·프로젝트 ID를 제안에 전달한다. live는 선저장 전 관찰한 회사/브랜드·로고·발신 조합을 보존한다. 신규 프로젝트의 NAV 갱신과 원 관찰값 대조를 분리한다. 의도·양식과 함께 고정한 관찰값으로 비교하고, 상위 입력이 바뀌어도 이미 확정한 자식은 임의 재생성하지 않는다. |
| 취소·복귀 | 시작 전 취소는 미생성; 중단 전 이미 저장된 고객/프로젝트는 남음. 목록/프로젝트로 복귀 |
| 오류·재시도 | 생성 실패는 남은 업무 범위를 구분; 같은 입력/제출 의도는 기존 생성 고객/프로젝트 재사용, 미제공 템플릿 생성 금지 |
| 확인 기준 | 제안서와 연결 고객/프로젝트가 일치하고 사용 불가 양식은 허위 생성하지 않음. 같은 입력/의도 재시도는 먼저 저장된 고객·프로젝트를 재사용하며 제안 취소를 전체 업무 롤백으로 표시하지 않음 |
| 코드/기준 근거 | [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) |
| 원본·후속 연결 | F030 / Q-003·Q-004·Q-005·Q-011·Q-020·Q-023·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pro-002"></a>
### REQ-PRO-002 — 운영자: 제안 항목 구성

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 제안 상세 항목/서비스 복사, Owner·미보관 Drafted |
| 입력·검증 | 항목명1~200·설명≤10000·비음수 가격 소수2자리, 동일 공간/통화 서비스. 제목 trim 전 ≤200·trim 후 비공백, 가격 trim 후 정수 1~9자리와 선택 소수 1~2자리. 한 패키지가 한 항목이다 |
| 처리·상태·저장/연결 | 명시 저장/복사→해당 제안 패키지/합계 갱신; 서비스 원본과 독립. 서비스 추가 시 현재 USD 원본 판본과 제안 판본을 함께 확인하고 새 패키지로 저장. 후보와 제안은 각각 재조회하며 제안 판본 변경·조회 오류 중에는 추가하지 않는다. live 전달 처리 중인 문서는 잠금 해제와 최신 판본 확인 전까지 추가·편집을 보류한다. |
| 취소·복귀 | 편집 취소는 해당 항목 저장본 유지, 이미 저장한 다른 항목은 보존 |
| 오류·재시도 | Sent/Accepted/보관·오래된 revision·다른 통화/공간 서비스 거절; 실패 시 초안 재시도. 이미 추가한 요청의 응답 소실은 원 제안 결과부터 확인한다 |
| 확인 기준 | 제안서 항목 변경은 원본 서비스와 독립이고 합계/통화가 일치; 발송/수락/보관된 문서의 항목 수정은 거절하고 원본 보존 |
| 코드/기준 근거 | [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) |
| 원본·후속 연결 | F030 / Q-002·Q-003·Q-004·Q-005·Q-010·Q-011·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pro-003"></a>
### REQ-PRO-003 — 운영자: 문서 표현 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 제안 스타일/표지/미리보기, Owner·미보관 Drafted의 변경. N+J의 문서 표시와 실제 변경 권한을 구분하고, live 전달 미결 중에는 변경을 중지한다. |
| 입력·검증 | 테마 Classic/Cover/Splash; 제목/헤더/본문/배경/테두리 색은 6자리 HEX(# 선택)·alpha0~100 유한수, 테두리 폭0~10 정수. 표지는 PNG/JPEG/WebP 0초과~2MB·제거 시 기본 그림도 숨김, 기존 브랜딩 저장본 |
| 처리·상태·저장/연결 | 스타일 편집→명시 저장→같은 문서 미리보기. HEX는 대문자로 정규화하며 테마 변경에도 직접 지정한 제목/헤더 색과 표지 파일 유지. 회사 브랜딩 원본과 문서 스타일 저장본 구분. 실제 Remove는 파일을 비우고 기본 그림도 숨긴다. 테마 전환이나 숨김만으로 기존 바이트를 삭제하지 않는다 |
| 취소·복귀 | 편집 취소는 저장 스타일 유지; 미리보기 닫기는 문서 삭제/되돌리기 아님 |
| 오류·재시도 | 발송/수락/보관 후 변경 거절, 미지원 옵션을 적용 성공으로 표시하지 않음 |
| 확인 기준 | 저장된 선택이 미리보기와 일치하고 읽기 전용 상태·미지원 옵션을 수정/적용 완료로 표시하지 않음 |
| 코드/기준 근거 | [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>); [proposal-style](../../FE/user-web/src/features/proposals/model/proposal-style.ts) |
| 원본·후속 연결 | F032, F034 / Q-003·Q-004·Q-005·Q-011·Q-020·Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pro-004"></a>
### REQ-PRO-004 — 운영자: 제안 전달

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 제안 발송 창, Owner·Accepted/보관 아님 |
| 입력·검증 | 수신자는 저장된 제안 수신 이메일로 고정(임의 변경 불가); 제목/본문은 trim 결과 비어 있지 않고 원문 길이 각각≤300/10000자. 만료 없음/직접 날짜/상대7·14·30·60·90일; 날짜1900~9998년. 발송창의 직접 날짜 선택지는 저장한 날짜가 있을 때만 보인다. 새 날짜는 별도 만료 설정에서 먼저 저장한다 |
| 처리·상태·저장/연결 | 상대 만료는 주입 시계의 UTC 날짜로 계산하고 선택 날짜 다음날 UTC0시부터 만료. 확정 시 목 발송 이력·시각/메시지 저장, 상태 Sent; 내부 발송 결과와 실제 수신을 구분. 메일 미리보기는 저장한 브랜드 색과 UI 표식을 쓰고, 그 안에서 여는 문서 미리보기는 같은 제안의 표지와 로고를 표시한다. live는 202 접수·공급자 접수·발송 확인·도달을 구별하고, 같은 요청 확인과 Sent의 새 알림을 분리한다. 허가된 호출 여부와 증거를 확인할 때까지 중복 발송과 경합하는 수정·수락·보관을 차단한다. |
| 취소·복귀 | 확정 전 취소는 상태/이력 불변; 이미 발송된 의도의 창 닫기는 발송 취소 아님 |
| 오류·재시도 | 수신자 변경·형식/제목/본문 오류·이미 지난 만료·판본 충돌을 구분해 처리한다. 같은 의도는 원 접수 결과부터 확인하고 미발송 종결 후 재요청은 새 의도로 확인한다. 실제 메일 전달 성공은 실연동 단계에서 별도 검증 |
| 확인 기준 | 실제 전달 서비스 결과와 접수 상태를 구분하고 실패/재시도에서 중복 발송 방지 |
| 코드/기준 근거 | [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>); [proposal-delivery](../../FE/user-web/src/features/proposals/model/proposal-delivery.ts) |
| 원본·후속 연결 | F036 / Q-002·Q-003·Q-004·Q-005·Q-011·Q-023·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pro-005"></a>
### REQ-PRO-005 — 운영자: 유효기간·합의 상태 정리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 제안의 만료·수락·보관 메뉴, Owner. live 미결 전달이 없을 때만 가능하다. |
| 입력·검증 | 만료 없음 또는 유효 YYYY-MM-DD(1900~9998), Sent 문서의 유효 패키지 ID 1개 이상(중복 제거), 보관 확인. 만료 설정 저장에는 과거 날짜 거절이 없고 발송 시의 만료 검사와 구분 |
| 처리·상태·저장/연결 | 내부 수락은 Accepted+행위자/시각/선택 패키지; 현행 수락은 Sent·유효 패키지·미보관을 검사하며 만료일 자체로 차단하지 않음. 보관은 별도 archivedAt로 상태와 분리. 미선택 항목과 전체 합을 유지하며 선택 합은 별도다. Accepted도 보관 가능하다 |
| 취소·복귀 | 확인 취소는 불변; 보관 완료를 거절/수락 취소로 처리하지 않음 |
| 오류·재시도 | 잘못된 패키지·미발송 수락·Accepted/보관 변경 제한·충돌 거절; 고객 동의/계약/청구 자동 생성 없음 |
| 확인 기준 | 선택 항목·행위자·시각과 상태를 보존하고 보관만으로 수락/거절이 바뀌지 않음; 읽기 전용 문서 변경은 거절. 현재 수정/내부 수락 제한을 채택하고 고객 수락 확장은 별도 |
| 코드/기준 근거 | [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>); [proposal-delivery](../../FE/user-web/src/features/proposals/model/proposal-delivery.ts); [proposal-actions](../../FE/user-web/src/features/proposals/components/proposal-actions.tsx) |
| 원본·후속 연결 | F031, F035, F037 / Q-001·Q-002·Q-003·Q-004·Q-005·Q-011 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-pro-006"></a>
### REQ-PRO-006 — 운영자: 후속 업무 규칙 준비

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 제안 상세의 설정은 허용 비초대 소속과 해당 프로젝트 접근으로 읽는다. 비Owner·보관은 읽기 전용. 미보관 Owner는 Accepted·기간 경과·전달 처리 중에도 설정 가능. 현재 소속의 사람 Actor가 유일해야 변경할 수 있다. |
| 입력·검증 | 상위 리마인더 boolean; 하위 규칙은 proposal-accepted→schedule-event 고정, 같은 공간의 유효 예약 유형 ID, 제목/메시지 각각 trim 결과는 비어 있지 않고 trim 전 원문은 Unicode 코드 포인트 1~175개(개행·공백 보존). 규칙 수정/삭제 UI는 없다. 저장 가능한 Unicode 원문만 허용하며 NUL·고립 surrogate를 차단한다. |
| 처리·상태·저장/연결 | 상위 저장은 리마인더만 확정하고 기존 규칙 유지. 하위 규칙 저장은 독립 규칙 ID를 확정·조회한 뒤 전체 설정 창을 닫으며 상위 미저장 리마인더 초안은 버림. 설정 저장은 실제 수락 후 발송/예약 실행이 아님. 최초 기본은 체크·판본 0·규칙 없음. 상위만 편집 시작 판본을 검사하며 각 확정은 설정 판본만 올린다 |
| 취소·복귀 | 하위 규칙 저장 전 취소는 상위 리마인더 초안을 유지해 상위 화면으로 복귀. 상위 취소는 미저장 리마인더만 폐기. 이미 확정된 규칙/리마인더는 후속 조회 오류 화면을 닫아도 되돌리지 않음 |
| 오류·재시도 | 없는 유형/공간·입력/권한·revision 충돌 거절. 미확정 실패는 고정한 원입력/의도로 재시도, 확정 후 검증 실패는 저장 ID/설정 조회만 재시도. 원입력 변경은 미확정 의도를 끝내고 새 의도로 처리; 외부 실행 완료로 표시하지 않음. 유형 비가용은 원문 보존·신규 선택 차단, 결과 불명은 원 키로 먼저 확인. 이전 규칙 추가가 실행 대기 중이면 확실한 실패 뒤의 수정 제출만 원 의도 종료와 새 결합을 함께 처리한다. 대체된 이전 키로 신규 등록을 결정하지 않는다. |
| 확인 기준 | 상위 리마인더와 하위 규칙의 저장/취소 결과·유형 접근이 일치; 하위 저장 성공은 창을 닫고 상위 미저장 변경은 버리며 실제 발송/예약 완료로 표시하지 않음 |
| 코드/기준 근거 | [proposal-automation.ts](<../../FE/user-web/src/features/proposals/model/proposal-automation.ts>); [proposal-automation-settings](../../FE/user-web/src/features/proposals/components/proposal-automation-settings.tsx); [use-proposal-automation](../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts) · [상세](COMMON/API-SPEC/DOCUMENT_API.md#automation-wire) · [검수](FE_COVERAGE.md#proposal-fe-5-15) |
| 원본·후속 연결 | F033 / Q-003·Q-004·Q-005·Q-011·Q-015·Q-017·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-con"></a>
## 계약서

영역의 입력·명령 근거: [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [contract-basics.ts](<../../FE/user-web/src/features/contracts/model/contract-basics.ts>) · [contract-payment.ts](<../../FE/user-web/src/features/contracts/model/contract-payment.ts>) · [create-contract-store.ts](<../../FE/user-web/src/features/contracts/data/create-contract-store.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-con-001"></a>
### REQ-CON-001 — 운영자: 합의 문서 준비

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/contracts` 및 프로젝트 문맥 생성, Owner |
| 입력·검증 | 현재 사용 가능한 Design 양식·같은 고객/프로젝트·미국(US)/캘리포니아(CA). 회사 경유 시 지원 사업체4종(limited liability company/corporation/sole proprietorship/partnership), 회사명 또는 개인 대표자명과 고객 당사자명 trim 후1~200자, 고객 유형company/individual, 회사 경유·개인사업자 외 직함≤200자. 업무 범위 원문 UTF-16 4000 이내·trim 후 비공백, 선택 SOW 첨부PDF/TXT/PNG/JPEG/WebP 0초과~2MB |
| 처리·상태·저장/연결 | 기존 C/P와 당사자·업무 범위→지급 조건→자동 발송 선택 후 한 번 확정 시 Drafted/Standardized 계약과 본문/브랜딩 저장본 생성. 선택 원본과 편집 입력을 분리하고 회사·개인 분기에서 숨긴 값은 초안에만 남긴다 |
| 취소·복귀 | 단계 뒤로 가기는 초안 유지, 최종 생성 전 취소는 계약 미생성 |
| 오류·재시도 | 필수/고객-프로젝트 관계·지원 양식/파일·권한 오류 거절; 원본 변경은 명시 재확인, 응답 불명은 원 결과부터 확인, 미수록 본문 창작 없음 |
| 확인 기준 | 단계 전후 이동에 입력 보존, 최종 생성 전 취소는 계약 미생성 |
| 코드/기준 근거 | [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [기본 조건/첨부](../../FE/user-web/src/features/contracts/model/contract-basics.ts) |
| 원본·후속 연결 | F026 / Q-001·Q-003·Q-004·Q-005·Q-012·Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-con-002"></a>
### REQ-CON-002 — 운영자: 수행·지급 조건 기록

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 계약 생성의 지급 조건 단계, Owner |
| 입력·검증 | hourly/USD/end만 지원. 요율>0·선금 명시(0허용), 각각 정수부1~9자리·소수≤2자리·상한999999999.99. 지급0~365일 정수·연체0~100%(소수≤2자리), 실제 날짜1900~9998년·시작≤종료 |
| 처리·상태·저장/연결 | 조건 검증→CON-001의 최종 생성과 함께 저장; 계획 표시액은 시급이고 총액·시간 집계와 독립. 본문·강조·서명본은 0.01% 단위까지 같은 값이어야 한다. 과거 한 자리 반올림 문서는 원문 보존 후 대조 |
| 취소·복귀 | 이전 단계/취소는 저장 계약 변경 없음; 초안 입력은 단계 이동 동안 유지 |
| 오류·재시도 | 빈 선금과0·잘못된 날짜/소수/기간을 구분; autoSend 선택을 실제 자동 청구/법적 효력으로 처리하지 않음 |
| 확인 기준 | 입력 조건과 작성 문서가 일치하고 목 선택값을 법적 효력·실제 자동 청구로 표시하지 않음 |
| 코드/기준 근거 | [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [contract-payment.ts](<../../FE/user-web/src/features/contracts/model/contract-payment.ts>) |
| 원본·후속 연결 | F026 / Q-002·Q-003·Q-004·Q-005·Q-012·Q-015 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-con-003"></a>
### REQ-CON-003 — 운영자: 계약 읽기·편집 모드 전환

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 계약 목록/상세·가이드는 각각의 계약 읽기 범위. 작성자 주소·서명명·지급 조건을 포함한 상세와 로고는 허용 역할만 접근한다. 계약 유형 변경은 Owner·Drafted이며, 개인 가이드 진행과 구분 |
| 입력·검증 | 계약 ID·가이드 단계·Fully Editable 전환 확인. 목 목록은 선택 프로젝트와 계약 제목+공백+계약 당시 상대명 조건의 교집합이다. 양쪽을 소문자로 바꿔 부분 비교하고 q를 trim하지 않는다. 고객의 현재 명칭·상태를 보충하지 않는다 |
| 처리·상태·저장/연결 | 전환 시 같은 계약 유형만 변경. 가이드의 다음/이전/닫기/완료는 작업공간+로그인 사용자+계약별 메모리 상태이며 다른 사용자와 공유하지 않음; 계약 revision·본문·서명 상태와 별개이고 새 문서 복구는 보장하지 않음. 작성본 로고를 표시하고 SOW는 이름만 노출한다. 고객용 파일 제공 기능을 추가하지 않는다 |
| 취소·복귀 | 전환 취소는 기존 유형 유지; 가이드 닫기는 문서 저장 아님 |
| 오류·재시도 | Finalized 변경/대상 충돌은 거절. 작성 중 이미 전환된 동일 유형은 기대 판본 0·1에서만 무변경; Fully Editable 표시가 실제 자유 조항 편집 지원을 뜻하지 않음 |
| 확인 기준 | 같은 계약을 유지하며 전환 취소는 기존 모드 보존; 확정 문서 모드 변경이나 실제 없는 편집 능력을 약속하지 않음 |
| 코드/기준 근거 | [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [create-contract-store.ts](<../../FE/user-web/src/features/contracts/data/create-contract-store.ts>). 추가 근거 [contract-list.tsx](../../FE/user-web/src/features/contracts/components/contract-list.tsx) · [use-contract-search.ts](../../FE/user-web/src/features/contracts/hooks/use-contract-search.ts) |
| 원본·후속 연결 | F026, F027, F028 / Q-003·Q-004·Q-005·Q-012·Q-025·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-con-004"></a>
### REQ-CON-004 — 작성자: 본인 서명 단계 기록

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 계약 작성자 본인의 서명 창, 현재 Owner·원 작성 계정과 소속·프로젝트 접근·Drafted |
| 입력·검증 | 서명 이름 trim 후 UTF-16 1~200자·대상 ID/revision |
| 처리·상태·저장/연결 | 명시 확정→작성자 서명·행위자/시각 저장→Finalized; 고객 서명/발송 정보는 그대로 미제공 |
| 취소·복귀 | 확정 전 취소는 Drafted 유지, 완료 후 닫기는 서명 취소 아님 |
| 오류·재시도 | 타 작성자·확정 후 다른 이름 덮어쓰기·충돌 거절; 같은 의도의 재시도는 서명 중복 없음. 다른 의도는 작성자가 확인한 서명 전 판본과 trim한 이름이 모두 같을 때만 기존 서명 확인을 허용한다. 표준에서 전환된 뒤 낡은 판본은 동명이어도 충돌이다 |
| 확인 기준 | 작성자/계약/시각을 구분하고 타인 서명·확정 후 다른 서명 덮어쓰기·재시도 중복 방지; 고객 서명·양측 체결로 오인시키지 않음 |
| 코드/기준 근거 | [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [create-contract-store.ts](<../../FE/user-web/src/features/contracts/data/create-contract-store.ts>) |
| 원본·후속 연결 | F029 / Q-003·Q-004·Q-005·Q-012·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-inv"></a>
## 청구서·입금

영역의 입력·명령 근거: [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [invoice-document.ts](<../../FE/user-web/src/features/invoices/model/invoice-document.ts>) · [invoice-content.ts](<../../FE/user-web/src/features/invoices/model/invoice-content.ts>) · [invoice-delivery.ts](<../../FE/user-web/src/features/invoices/model/invoice-delivery.ts>) · [invoice-receipt.ts](<../../FE/user-web/src/features/invoices/model/invoice-receipt.ts>) · [create-invoice-store.ts](<../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-inv-001"></a>
### REQ-INV-001 — 운영자: 고객 청구 조회

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/invoices`, 고객/프로젝트 청구서 탭; 초대 소속 차단 |
| 입력·검증 | 검색·프로젝트 ID·발행/기한/번호 정렬·문서 선택. 목 목록은 선택 프로젝트와 번호+공백+고객명+공백+프로젝트명 조건을 함께 적용한다. trim한 검색어를 en-US 소문자로 부분 비교하고 기본 발행일 내림차순, 번호는 수치 비교, 동률 ID도 같은 방향이다. 조회 조건 변경만으로 청구를 갱신하지 않는다 |
| 처리·상태·저장/연결 | 동일 청구 원본의 번호/고객/프로젝트/상태/금액을 표시하고 상세에 진입한다. 목록의 수납 연결 배너와 상세의 카드 표시는 연결 조회 결과가 필요하다. 실패와 미연결을 구분한다. 반복·구독은 목록의 반복 표시를 유지한다. 상세에서 허용된 헤더·로고만 별도로 읽는다. |
| 취소·복귀 | 상세에서 진입 목록/프로젝트로 복귀; 조건 해제는 원본 불변 |
| 오류·재시도 | 없는 청구/접근 거절·0건·조회 오류 구분, 다른 청구서로 자동 대체하지 않음 |
| 확인 기준 | 목록/상세/프로젝트가 동일 문서와 잔액을 표시 |
| 코드/기준 근거 | [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>). 추가 근거 [invoice-list.tsx](../../FE/user-web/src/features/invoices/components/invoice-list.tsx) · [invoice-values.ts](../../FE/user-web/src/features/invoices/model/invoice-values.ts) |
| 원본·후속 연결 | F070 / Q-002·Q-003·Q-005·Q-013·Q-014·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-inv-002"></a>
### REQ-INV-002 — 운영자: 청구 초안 생성

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 청구서 생성, Owner·같은 고객/프로젝트 |
| 입력·검증 | single/recurring/subscription·발행/기한은 실제 날짜1900~9998년, 반복1~99 weeks/months·수동/날짜 종료; 기한/종료일≥발행일 |
| 처리·상태·저장/연결 | 선택 기본값 저장본으로 Drafted 한 건 생성; single은 숨은 반복 설정 미저장, 반복/구독은 회차 설정만 저장 최초 제출 때 신규 기본값을 잡고 실제 생성 때 당시 회사·작성자·연락처·프로젝트와 브랜드를 복사한다. 브라우저 초기 기한과 실제 선택 날짜를 구분한다. |
| 취소·복귀 | 생성 전 취소는 청구 미생성; 생성 후 편집 취소는 생성 자체 삭제가 아님 |
| 오류·재시도 | 잘못된 날짜/기간·고객/프로젝트 불일치·중복 의도 검사; 실제 반복 발행/자동 결제는 없음 |
| 확인 기준 | 선택 종류와 연결이 보존되고 반복 설정만으로 실제 회차가 발행되었다고 표시하지 않음 |
| 코드/기준 근거 | [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [invoice-document.ts](<../../FE/user-web/src/features/invoices/model/invoice-document.ts>) |
| 원본·후속 연결 | F071 / Q-002·Q-003·Q-004·Q-005·Q-013·Q-015·Q-020·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-inv-003"></a>
### REQ-INV-003 — 운영자: 청구 내용 수정

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 청구 상세 편집, Owner·미입금 Drafted |
| 입력·검증 | 항목명1~200/설명≤5000·최대100항목·수량 소수4자리·단가2자리·단위·할인/세금0~100·노트≤5000/세금ID≤100·헤더·로고 각각 PNG/JPEG/WebP 한 개 이하, 첨부는 같은 이미지 또는 PDF/TXT 최대10개, 문서 내 파일 ID 중복 금지·파일별0초과~2MB; 일반 항목 수량/단가 정수부 최대9자리, 계산한 항목/소계/할인/세금/총액 각각99,999,999,999 minor 이하 |
| 처리·상태·저장/연결 | 편집 초안 계산→변경 사항 저장→문서 revision/목록/미리보기 갱신; 할인 후 세금·센트 half-up, 서비스는 독립 복사. 일반 행에서 현재 USD 서비스 선택 시 수량 1로 초안에 복사한다. 선택 뒤 원본이 바뀌어도 사본을 유지하고 설명 5000 초과는 자르지 않고 저장 전 수정한다. 일반 행의 출처 확인과 편집 금액 검증을 분리하고 행 순서 이동에도 같은 행의 출처를 유지한다 미청구 알림과 수납 표시를 구분한다. 서비스는 로컬 선택 후 전체 저장, 시간은 검증 준비 후 전체 저장한다. 항목이 없는 문서는 저장 가능하나 발송은 불가하다. live 전체 저장은 원본 판본과 명시한 제거 항목·첨부를 함께 대조하며 일부 조회나 누락으로 삭제하지 않는다. |
| 취소·복귀 | 변경 취소는 저장본 복원; 미저장 시간 추가/첨부도 폐기하되 원본 시간/서비스는 유지 |
| 오류·재시도 | Sent/Scheduled/수납 후 내용 변경·오래된 revision·잘못된 파일/수량 거절; 실패 시 동일 초안 재시도 |
| 확인 기준 | 저장/변경 취소가 분리되고 목록·미리보기 합계 일치; 발송/예약/수납 상태의 내용 덮어쓰기 거절. 현행 할인 후 계산·수정 제한을 기준으로 채택하며 실제 세무 적합성 확인과 구분 |
| 코드/기준 근거 | [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [create-invoice-store.ts](<../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>) · [금액/항목 검증](../../FE/user-web/src/features/invoices/model/invoice-content.ts) |
| 원본·후속 연결 | F073, F074 / Q-001·Q-002·Q-003·Q-004·Q-005·Q-010·Q-013·Q-014·Q-020·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-inv-004"></a>
### REQ-INV-004 — 운영자: 시간 기반 청구

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 청구의 미청구 시간 추가/시간 기록 편집, Owner·편집 가능 문서 |
| 입력·검증 | 같은 프로젝트의 양끝 포함 기간·선택 시간 ID 1개 이상·이전 시간 항목; 현재 시간 반올림 none만. billable이 false가 아니고 미청구이며 요율 미입력이 아닌 기록이 대상; 명시적 요율0을 공란과 혼동하지 않음. 청구 기간·시간 사본은 invoiceDay의 1900~9998년이다. 원본 허용 범위와 차이가 있어도 날짜를 고치지 않는다 |
| 처리·상태·저장/연결 | 같은 요율의 선택 시간 snapshot을 항목으로 준비하고 청구 저장 때 문서 내용/금액/revision을 갱신. 원본 시간 billingStatus는 변경하지 않음(S3-R01 정정). 시간 수량은 원시 초 합계/3600의 소수3자리 표시이며 금액은 원본 amountMinor 합계; 표시 수량×요율로 재계산하지 않음. 할인 후 세금은 문서 전체에 적용 확정 전 준비 응답을 잃으면 원 키와 선택으로 재전송하거나 원 키·문서 판본으로 발급 결과만 확인한다. |
| 취소·복귀 | 선택 취소/청구 변경 취소는 원본 시간/기존 청구 상태 유지 |
| 오류·재시도 | 원본 flag가 billed이거나 다른 공간/프로젝트·요율 미입력인 기록은 신규 선택에서 제외; 같은 문서 내부 중복 ID/시간 snapshot 변조를 거절. 다른 청구서의 편입을 차단하는 전역 유일성은 현재 없음 |
| 확인 기준 | 편입 취소는 기존 청구/시간 불변; 같은 청구서 안에서 동일 시간 ID 중복 편입 방지. 현재 문서 저장은 시간 snapshot만 보관하며 원본 billingStatus를 바꾸거나 다른 청구서 편입을 차단하지 않음. 원시 초·금액 유지, 임의 분 단위 올림 없음(S3-R01 정정). 같은 시간의 문서 간 초안 편입은 허용되지만, 발송/예약 시 다른 청구서의 취소되지 않은 delivery snapshot에 포함된 시간과 중복되면 거절한다. 원본 시간/billingStatus는 변경하지 않으며 예약 취소는 해당 delivery만 제외한다(S4-V05 정정). |
| 코드/기준 근거 | [invoice-time-editor.tsx](<../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [시간 수량/금액](../../FE/user-web/src/features/invoices/model/invoice-time.ts); [invoice-time-adapter](../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts) |
| 원본·후속 연결 | F072 / Q-002·Q-003·Q-004·Q-005·Q-009·Q-013·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-inv-005"></a>

별도 API 검토 보완: 같은 시간의 문서 간 초안 편입은 허용되지만, 발송/예약 시 다른 청구서의 취소되지 않은 delivery snapshot에 포함된 시간과 중복되면 거절한다. 원본 시간/billingStatus는 변경하지 않으며 예약 취소는 해당 delivery만 제외한다(S4-V05 정정). [근거](../../FE/user-web/src/features/invoices/data/invoice-delivery-adapter.ts).

### REQ-INV-005 — 운영자: 기본값·표현 설정

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 청구 기본값 탭·공간 표시 창을 유효 비초대 소속이 각각 읽는다. Owner만 변경, 실제 문서 미리보기는 해당 문서 읽기 권한 필요. 설정 표본은 문서 없이도 가능하다. |
| 입력·검증 | 고객 수수료 boolean, 연체율·세율은 trim 후 공란 또는 0~100 소수 최대 2자리, 기한은 공란 또는 0~3650 정수, 노트≤5000·세금 ID≤100 UTF-16(양끝 trim). Studio/Foundation/Classic, Side-By-Side/Single-Column, [표시값 8개](COMMON/API-SPEC/INVOICE_API.md#presentation-effects) 중 7개 체크박스. 기존 timesheet 값은 유지하고 표시 방식 선택기는 비활성이다. |
| 처리·상태·저장/연결 | 기본값·표시는 각각 원본 id·별도 revision으로 편집 가능 값 전체를 명시 저장한다. 03 최초 의도에 기본값 sourceId·sourceRevision을 고정한다. 공란 비율과 기한은 원본 null, 기한만 복사 시 30일, 명시 0 유지. 생성창의 확인한 기한 우선. 현재 표시는 02에서 기존 청구에도 반영한다. 내용·판본·시간·입금·잔액 불변. |
| 취소·복귀 | 기본값은 저장 후 탭 유지, 취소는 목록 복귀. 표시 저장·닫기는 창 종료. 해당 미저장 입력만 폐기하고 확정된 다른 설정은 보존한다. 회사 브랜딩은 별도 화면이다. 목에서 방문 key 교체로 배경 폼이 재생성되는 문제는 live 전환 시 미저장 기본값을 폐기하기 전 확인으로 보호한다. |
| 오류·재시도 | 07은 해당 종류만 재조회한다. 낡은 판본·권한·입력·저장 실패 구분. 응답 소실은 원 키로 결과 우선 확인, 성공 후 조회 실패는 GET만 재시도. 팁·수수료·연체 자동 부과·첨부 인가 변경 없음. [제출 결합](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md#result)과 설정 적용을 구분한다. 미관측은 취소가 아니다. |
| 확인 기준 | 기본값은 신규 문서에 복사하고 기존 내용 snapshot은 유지; 공통 표시 설정은 기존 문서 미리보기에도 적용하되 원시 금액/입금은 불변, 미지원 동작은 안내 |
| 코드/기준 근거 | [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>); [invoice-values](../../FE/user-web/src/features/invoices/model/invoice-values.ts); [invoice-workspace](../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx) |
| 원본·후속 연결 | F070, F080, F081 / Q-002·Q-003·Q-004·Q-005·Q-013·Q-014·Q-020 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-inv-006"></a>
### REQ-INV-006 — 운영자: 발송 전 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 청구 상세의 고객형 미리보기·시간표/첨부 표시·편집/프로젝트 복귀; 같은 문서 읽기 권한 |
| 입력·검증 | 문서 ID와 읽은 저장본·공간 현재 표시 설정을 사용. 미리보기 열기/닫기에는 새 업무 입력·저장 명령이 없다. |
| 처리·상태·저장/연결 | 저장 청구/시간 snapshot·원시 금액/입금·현재 표시 설정으로 미리보기를 구성한다. 청구서로 돌아가기와 프로젝트로 돌아가기는 같은 ID/진입 문맥을 복원한다. 신규 기본값 저장은 REQ-INV-005다. 현재 표현은 [상세 투영](COMMON/API-SPEC/INVOICE_API.md#api-invoice-02)에서 조합한다. 설정 화면과 카드 상태 조회는 별도다. 공유 복사는 인가가 필요한 내부 주소만 사용한다. |
| 취소·복귀 | 미리보기 닫기는 저장 내용 불변. 편집 취소의 효과는 INV-003/004를 따른다. |
| 오류·재시도 | 상세/파일 조회 실패는 기존 ID로 조회만 재시도. 없는 청구서를 다른 문서나 공개 생성기 초안으로 바꾸지 않는다. |
| 확인 기준 | 같은 청구서·합계·시간 내역으로 돌아오고 공개 생성기와 혼동하지 않음 |
| 코드/기준 근거 | [미리보기](../../FE/user-web/src/features/invoices/components/invoice-customer-preview.tsx) · [미리보기 이동](../../FE/user-web/src/features/invoices/hooks/use-invoice-preview-share.ts) · [청구 workspace](../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx) |
| 원본·후속 연결 | F076 / Q-002·Q-003·Q-005·Q-013·Q-014·Q-020·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-inv-007"></a>

보완 근거: [고객형 미리보기](../../FE/user-web/src/features/invoices/components/invoice-customer-preview.tsx) · [저장본 PDF 표시/시간표/내부 링크 패널](../../FE/user-web/src/features/invoices/components/invoice-preview-panels.tsx). PDF 표시는 실제 PDF 파일 발급 API가 아니며 공유 주소도 인증된 내부 주소다.

### REQ-INV-007 — 운영자: 청구 전달·예약

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 청구 발송/예약 창 및 예약 취소, Owner |
| 입력·검증 | 현 선택기는 한 명, 저장소는 같은 고객의 중복 없는 담당자 ID 배열(1개 이상). 확인한 이름·주소 재검사, 원문 제목 trim 비공백·200 이하/본문 5000 이하, 저장된 첨부 refId 중복 금지. 예약은 UTC 오늘 뒤의 저장 발행일 |
| 처리·상태·저장/연결 | 목은 즉시 Sent 또는 Scheduled와 당시 사본을 만든다. [5-19](COMMON/API-SPEC/INVOICE_API.md#invoice-actions)는 202 접수와 외부 발송 확인을 구분한다. 발송 모드 전환은 같은 문서·판본의 확인된 미적용 결합만 명시 대체한다. 구독형 카드 조건은 [내부 port](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md#card-port)로 T1·T2 및 실행 허가 전에 검사한다 |
| 취소·복귀 | 확인 전 닫기는 초안 폐기, 접수 후에는 해당 미착수 WAITING 예약만 취소하고 이전 Drafted/Sent 복귀. 응답 유실은 02 result 후 detail로 원 결과와 현 상태 구분 |
| 오류·재시도 | Scheduled는 취소 선행, 수납 후 재발송 거절, 빈 항목/비양수 합계·잘못된 첨부 거절; 같은 의도 중복 발송 방지 |
| 확인 기준 | 수신자/첨부/문서 버전이 발송 이력과 일치; 예약 취소와 전송 완료 구분, 실패/재시도 중복 전송 방지. 목의 고정 시계·UTC 판단을 최종 시간대 정책으로 확정하지 않음. 같은 시간의 문서 간 초안 편입은 허용되지만, 발송/예약 시 다른 청구서의 취소되지 않은 delivery snapshot에 포함된 시간과 중복되면 거절한다. 원본 시간/billingStatus는 변경하지 않으며 예약 취소는 해당 delivery만 제외한다(S4-V05 정정). |
| 코드/기준 근거 | [invoice-delivery.ts](<../../FE/user-web/src/features/invoices/model/invoice-delivery.ts>)
| 원본·후속 연결 | F075 / Q-002·Q-003·Q-004·Q-005·Q-009·Q-013·Q-014·Q-015·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

별도 API 검토 보완: 같은 시간의 문서 간 초안 편입은 허용되지만, 발송/예약 시 다른 청구서의 취소되지 않은 delivery snapshot에 포함된 시간과 중복되면 거절한다. 원본 시간/billingStatus는 변경하지 않으며 예약 취소는 해당 delivery만 제외한다(S4-V05 정정). [근거](../../FE/user-web/src/features/invoices/data/invoice-delivery-adapter.ts).

<a id="fn-req-inv-008"></a>

### REQ-INV-008 — 운영자: 수납과 잔액 기록

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 청구 입금 기록, Owner·잔액 있는 단일·반복 청구 |
| 입력·검증 | 금액>0≤잔액·정수부1~10자리/소수≤2자리·안전한 정수cent, bank/cash/check/other·실제 입금일1900~9998년이면서 UTC 오늘 이하·메모/메시지 각각≤5000자·알림 boolean |
| 처리·상태·저장/연결 | 명시 저장→receipt·paidMinor 증가→잔액0이면 Paid→장부에서 해당 receipt 수입 조회; 알림은 의도 저장만 한다. 당시 미입금액과 이후 현재 잔액은 구분한다. 숨은 메시지도 검증한 뒤 false이면 빈 문자열로 저장한다. 구독형에서는 카드 활성 여부를 읽어 안내만 나누고 어느 쪽도 수동 입금하지 않는다. |
| 취소·복귀 | 저장 전 취소/실패는 잔액 불변; 저장 후 닫기는 입금 취소 아님 |
| 오류·재시도 | Scheduled는 취소 선행, subscription 수동입금 거절, 초과/0/미래일/revision 오류 차단; 동일 의도 한 입금. [02 result](COMMON/API-SPEC/INVOICE_API.md#invoice-action-result)에서 해당 입금과 당시 잔액 확인 |
| 확인 기준 | 한 입금은 잔액과 장부에 한 번 반영; 취소/실패는 불변, 알림 선택을 실제 메일 발송으로 표시하지 않음. 현재 수동입금 허용/거절을 채택하고 실제 통지 연결·새 정정 업무와 구분 |
| 코드/기준 근거 | [invoice-receipt.ts](<../../FE/user-web/src/features/invoices/model/invoice-receipt.ts>) · [invoice-receipt-adapter.ts](<../../FE/user-web/src/features/invoices/data/invoice-receipt-adapter.ts>) · [invoice-document.ts](<../../FE/user-web/src/features/invoices/model/invoice-document.ts>) |
| 원본·후속 연결 | F077 / Q-002·Q-003·Q-004·Q-005·Q-013·Q-014·Q-018·Q-022·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-inv-009"></a>
### REQ-INV-009 — 운영자: 온라인 수납 준비

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 목록·문서·내부 미리보기와 구독형 입금 안내에서 N은 연결·카드 표시만 조회한다. 설정 관리는 현재 공간 N+O, 인증 진행은 원 시도와 로그인 세대까지 검사한다 |
| 입력·검증 | 고정된 연결 대상과 단계, 목 Bonsai/Stripe 6칸 확인·첫 단계 재전송, 현재 연결 ID·판본과 명시 On/Off. 목 코드·외부 계정 ID를 서버 입력으로 받지 않는다 |
| 처리·상태·저장/연결 | 목은 두 단계 뒤 returning→complete. [5-20](COMMON/API-SPEC/INVOICE_API.md#payment-wire)은 시작·단계 접수, 외부 확인, 연결 완료, 카드 저장을 구분한다. 최초 On. 연결 후에는 카드 변경과 안내만 보인다. 저장소의 재연결은 ID와 최신 선택을 유지하며 사용자가 계정을 교체하는 경로가 없다 |
| 취소·복귀 | 명시 취소는 해당 시도만 대상으로 한다. 이탈·Abort와 외부 중단을 구분하고 불명일 때 대사한다. 기존 연결·청구·제품 구독은 유지하고 문서에서 연 창은 편집 초안을 보존한다 |
| 오류·재시도 | 읽기 실패와 미연결, 만료·재요청 대기·복귀·저장 실패, 외부 불명을 구분한다. 13 result로 원 제출을 확인하고 확정 후에는 GET만 복구한다. 격리 시 연결 표시는 중지하고 권한이 남은 원 시도의 중단 여부만 확인한다. Dashboard는 기존 안내만 유지한다 |
| 확인 기준 | 연결 시도 취소는 기존 연결을 해제하지 않고, 카드 비활성도 연결/청구서/구독을 삭제하지 않음; 실제 확인 전 실연결/고객 결제 성공으로 표시하지 않음 |
| 코드/기준 근거 | [payment-types.ts](<../../FE/user-web/src/features/invoices/model/payment-types.ts>) · [create-invoice-payment-store.ts](<../../FE/user-web/src/features/invoices/data/create-invoice-payment-store.ts>) |
| 원본·후속 연결 | F078, F079 / Q-003·Q-004·Q-005·Q-014·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-frm"></a>
## 폼·응답

영역의 입력·명령 근거: [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [form-editing.ts](<../../FE/user-web/src/features/forms/model/form-editing.ts>) · [form-response.ts](<../../FE/user-web/src/features/forms/model/form-response.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-frm-001"></a>
### REQ-FRM-001 — 운영자: 정보 수집 양식 생성

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/forms` 목록/템플릿에서 Owner 생성. 프로젝트는 기존 연결 폼 진입·복귀 문맥 |
| 입력·검증 | 빈 폼 또는 내용 있는 템플릿·유형/업종 검색. 목록의 formSearch는 저장 제목, 카탈로그의 templateSearch는 양식 제목에서 trim 후 대소문자 무시 부분 검색한다. 운영 전환 시 제목 원문은 응답 검색과 분리한 방문 메모리에서만 유지하고 URL·이력에 남기지 않는다. 카탈로그는 유형·업종을 함께 적용해 11개씩 보여 준다. 탭·분류·양의 정수 페이지·미리보기 ID가 잘못되면 안내와 조건 복구를 제공한다 |
| 처리·상태·저장/연결 | 명시 생성→독립 폼 ID·초안/설정; 원본 질문/선택지 ID를 새 폼 소속으로 복사. 지원 내용이 있는 정적 판본만 새 질문·선택지 ID로 복사한다 |
| 취소·복귀 | 생성 전 취소는 미생성, 생성 후 편집 취소는 이미 생성된 폼 삭제 아님 |
| 오류·재시도 | 내용 미수록 템플릿은 안내/생성 거절; 같은 생성 의도 중복 없음 |
| 확인 기준 | 선택 템플릿을 독립 폼으로 만들고 미지원 템플릿 경계를 표시. 12개가 맞으면 두 번째 페이지에는 1개다. 현재 접근 범위에서 같은 시점의 검색 전 존재와 필터 후의 0건과 없는 양식·미수록 본문을 분리한다 |
| 코드/기준 근거 | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>). 추가 근거 [form-workspace.tsx](../../FE/user-web/src/features/forms/components/form-workspace.tsx) · [form-catalog.ts](../../FE/user-web/src/features/forms/model/form-catalog.ts) · [form-template-browser.tsx](../../FE/user-web/src/features/forms/components/form-template-browser.tsx) |
| 원본·후속 연결 | F049, F050, F051, F052, F057 / Q-003·Q-004·Q-005·Q-016·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-frm-002"></a>
### REQ-FRM-002 — 운영자: 질문 편집

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 폼 질문 편집, Owner |
| 입력·검증 | 폼 제목1~200자·설명≤4000자·최대100요소. 13타입(short/long/number/single/multiple/date/content/download/upload/dropdown/rating/website/phone), 질문 제목1~1000자·설명≤4000자. 선택형은1~50개 선택지/라벨1~500자·소속/고유 ID; 비선택형에는 선택지 금지. content/download는 필수 응답 불가, download는 파일 필수, 편집 첨부는 download만 허용(PDF/TXT/PNG/JPEG/WebP, 0초과~2MB) |
| 처리·상태·저장/연결 | 추가/삭제/이동은 초안→전체 내용 저장으로 확정; 타입에 맞는 선택지/첨부만 검증. 타입 변경·순서 이동과 삭제를 구분한다. download의 내부 편집 버튼은 파일명만 표시한다 |
| 취소·복귀 | 내용 편집 취소는 저장 초안 복원; 저장해도 재게시 전 공개 게시본은 그대로 |
| 오류·재시도 | 중복/다른 폼 질문 ID·빈 제목/선택지·잘못된 파일·revision 오류 거절; 실패 초안 유지 |
| 확인 기준 | 편집 후 저장/취소가 구분되고 질문 ID와 응답 해석이 순서 변경에도 유지 |
| 코드/기준 근거 | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [질문 타입/한도](../../FE/user-web/src/features/forms/model/form-editing.ts) |
| 원본·후속 연결 | F058, F062 / Q-003·Q-004·Q-005·Q-016·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-frm-003"></a>
### REQ-FRM-003 — 운영자: 폼 표현·제출 설정

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 폼 표시/설정 편집, Owner |
| 입력·검증 | 배경/로고는 PNG/JPEG/WebP 이미지만 0초과~2MB; 질문 첨부의 PDF/TXT 허용과 구분. 로고 표시·정렬left/center/right·Arial·HEX색상(#RGB/#RRGGBB/#RRGGBBAA)·로컬 captcha 선택 |
| 처리·상태·저장/연결 | 내용과 별도 설정 revision으로 명시 저장; 저장 설정과 편집 미리보기 반영. 로고 숨김과 제거를 구별하고 저장하지 않은 설정은 게시하지 않는다 |
| 취소·복귀 | 설정 취소는 기존 설정 복원, 게시본/응답 변경 없음 |
| 오류·재시도 | 색상/지원 형식/정렬·권한/충돌 오류 거절; captcha 체크를 실제 봇 검증으로 표시하지 않음 |
| 확인 기준 | 설정과 미리보기 일치; 체크 UI만으로 실제 봇 검증이 수행됐다고 표시하지 않음 |
| 코드/기준 근거 | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [설정/이미지 검증](../../FE/user-web/src/features/forms/model/form-settings.ts) |
| 원본·후속 연결 | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-003·Q-004·Q-005·Q-016·Q-020·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-frm-004"></a>
### REQ-FRM-004 — 운영자: 작성본 게시

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 내부 미리보기 N, 게시 확인·확정 O |
| 입력·검증 | 확인한 내용 revision·설정 revision·게시 의도 |
| 처리·상태·저장/연결 | 저장된 내용/설정 snapshot으로 게시하고 F의 마지막 게시 순번과 대조해 게시 버전을 조회 확인. 같은 두 저장 판본 재게시로 버전/응답을 늘리지 않으며 게시 성공과 이후 조회 성공을 구분 |
| 취소·복귀 | 게시 확정 전 취소는 기존 게시본 유지; 확정 후 조회 오류에서 닫아도 새 게시본 유지. 미리보기 방문만으로 응답 생성 없음 |
| 오류·재시도 | 저장본 변경/유효하지 않은 입력은 게시 거절, 미저장 편집은 게시하지 않음. 게시 확정 후 조회 실패는 게시됨을 안내하고 해당 ID의 게시 버전 조회만 재시도(저장 명령 반복 없음). [FORM-01](COMMON/API-SPEC/FORM_API.md#api-form-01) 원 결과 및 현재 표시를 구분한다 |
| 확인 기준 | 미게시 변경은 외부에 노출되지 않고 게시 버전으로만 응답 해석; 게시 확정 뒤 조회 실패/닫기로 게시본을 되돌리거나 재게시하지 않음 |
| 코드/기준 근거 | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>); [use-form-publication](../../FE/user-web/src/features/forms/hooks/use-form-publication.ts) |
| 원본·후속 연결 | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-003·Q-004·Q-005·Q-016·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-frm-005"></a>
### REQ-FRM-005 — 운영자: 고객에게 폼 공유

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 게시 폼 링크·임베드의 로컬 복사는 N, 메일 수신자 조회·공유는 O와 선택 프로젝트 접근 |
| 입력·검증 | 게시된 폼, 같은 고객의 유효 이메일 담당자·선택 프로젝트·메시지≤4000자. 다른 고객 선택 시 담당자/프로젝트/메시지 초기화, 프로젝트 변경·해제나 담당자 변경 시 메시지만 초기화; 같은 ID 재선택은 초안 유지 |
| 처리·상태·저장/연결 | 링크/임베드 복사는 새 공유 이력을 만들지 않음. 명시 목 메일 공유는 게시 버전을 담은 공유 이력 저장; 공개 링크는 최신 게시본 조회. [06](COMMON/API-SPEC/FORM_API.md#api-form-06)은 담당자 관찰값을 결합·접수 시 각각 재확인 후 접수하고 실제 전달 상태를 별도로 확인한다 |
| 취소·복귀 | 제출 전 취소는 새 이력 없음. 확정 뒤 닫기·조회 실패는 이력을 유지하고 해당 건만 재조회 |
| 오류·재시도 | 다른 고객 담당자/프로젝트·미게시 폼·복사/목 발송 실패 구분; 실제 메일/수신자 신원 보장 아님 |
| 확인 기준 | 선택 문맥과 공유 이력 일치, 다른 고객의 담당자/프로젝트 조합 거절; 복사 실패/목 발송·실제 전달 구분. 현재 최신 게시본 방식을 채택하고 링크별 고정은 별도 확장; 고객/프로젝트 변경에 따른 종속 초안 초기화와 같은 ID 재선택 보존을 확인; 복사 자체는 새 공유 이력 없음 |
| 코드/기준 근거 | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../FE/user-web/src/features/forms/model/form-sharing.ts>) |
| 원본·후속 연결 | F063 / Q-003·Q-004·Q-005·Q-016·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-frm-006"></a>
### REQ-FRM-006 — 운영자: 제출 내용 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 폼 응답 목록/상세·인쇄용 보기, 현재 N과 R·고객·필요 프로젝트 접근 검사 |
| 입력·검증 | 응답 ID·이전/다음·파일/연결 고객 선택. 허용 범위 내에서 표시명+공백+이메일을 trim한 검색어로 소문자 부분 비교한다. 생성 시각 asc/desc, 동률 ID 오름차순이다. 잘못된 정렬은 조건 초기화로 복귀한다 |
| 처리·상태·저장/연결 | 응답 당시 게시본·입력 원문으로 표시; 명시적 공유의 고객/프로젝트만 연결, 일반 응답은 미연결. 09는 인가된 고객/프로젝트 범위와 검색·정렬을 탐색 전체에 적용한다. 직접 지정한 ID는 접근 가능한 원본에서 확인한다. 검색만 벗어난 상세는 열되 양쪽 이동을 제공하지 않는다. 프로젝트 범위 밖이거나 삭제된 대상은 열지 않는다. 응답의 검색 전 존재와 조건 전체 건수는 같은 출처·열람 범위·시점에서 구한다. 현재 게시 링크 복사와 메일 공유 권한은 별개다. 목 URL의 responseSearch를 운영 URL·이력에 남기지 않는다 |
| 취소·복귀 | 응답 목록·폼/고객으로 복귀; 인쇄용 보기 열기는 데이터 변경/실제 인쇄 완료 아님 |
| 오류·재시도 | 다른 폼/공간 응답·없는 연결 고객 거절; 이름/이메일로 CRM 고객 자동 생성/매칭 없음 |
| 확인 기준 | 응답 당시 게시본·답변·명시적 연결만 보존하고 다른 폼/공간 자료를 노출하지 않음; 인쇄용 보기와 실제 인쇄 완료 구분 |
| 코드/기준 근거 | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>). 추가 근거 [form-responses.tsx](../../FE/user-web/src/features/forms/components/form-responses.tsx) · [use-form-response-navigation.ts](../../FE/user-web/src/features/forms/hooks/use-form-response-navigation.ts) |
| 원본·후속 연결 | F057, F059, F061 / Q-003·Q-004·Q-005·Q-016·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-frm-007"></a>
### REQ-FRM-007 — 외부 응답자: 폼 제출

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 로그인과 독립인 공개 경로 `/f/:workspaceId/:formId`, 선택 공유 ID |
| 입력·검증 | 이름/성 각1~200자·이메일≤254자·필수/captcha 및 게시 질문 타입별 검증. 일반 답변 문자열 trim 후 ≤4000 UTF-16 단위, 원문 보존, 숫자는0/음수 허용·유한한 일반 소수 표기와 안전 범위, 선택지 소속 ID, 평점1~5, http(s) URL, 전화 형식, 1900~9999 실제 날짜. 업로드는 질문당 한 파일, 공백만인 이름 금지·원 길이≤200, PDF/TXT/PNG/JPEG/WebP 1~2,097,152바이트; 표시 전용 요소의 비어 있지 않은 답변은 거절 |
| 처리·상태·저장/연결 | 읽은 게시 버전으로 제출한다. [제출 문맥](COMMON/API-SPEC/ASSET_API.md#submission)과 질문별 파일을 확인하고 응답 snapshot·비공개 참조·의도 소모·접수를 함께 확정한다. 같은 의도에 접수 하나만 허용한다. 기접수 후 08 중복은 거절하고 L로 11에서 원 결과만 확인한다. 같은 명령의 다른 입력은 충돌한다. [12](COMMON/API-SPEC/FORM_API.md#api-form-12)에서 변경·확인 자격을 분리한다. 보정은 같은 의도에서 이전 전송을 닫은 뒤 진행한다 |
| 취소·복귀 | 업무 미전송 이탈은 응답 없음. 임시 파일은 별도 만료 대상이다. 전송 후 취소·유실은 접수 확인이 우선이며 확인 실패를 미접수로 보지 않는다. 메뉴/언어 초안 수명은 현재 문서에 한정. 최초 접수 확인 실패 시 입력 대기, 201 후 조회 실패는 11만 재시도한다 |
| 오류·재시도 | 오래된 게시 버전·잘못된 공유/질문 ID·필수/파일 오류 거절; 링크 소지나 입력 이메일을 본인 확인으로 처리하지 않음 |
| 확인 기준 | 같은 제출 의도의 재시도는 응답을 늘리지 않고 버전 변경은 다시 확인하도록 안내; 입력 이메일만으로 수신자 신원/고객 소유를 확정하지 않음 |
| 코드/기준 근거 | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [타입별 제출 검증](../../FE/user-web/src/features/forms/model/form-response.ts) |
| 원본·후속 연결 | F060 / Q-005·Q-016·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-frm-008"></a>
### REQ-FRM-008 — 운영자: 응답 삭제

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 목록 메뉴·응답 대상 URL의 삭제 확인, Owner. 인쇄용 보기는 삭제 동작이 아니다 |
| 입력·검증 | 같은 폼/공간의 응답 ID·삭제 의도 |
| 처리·상태·저장/연결 | 명시 확인→원 키·대상 결합→그 응답만 숨김→목록/남은 응답 복귀; 고객·다른 응답·중복 방지 접수 기록 유지 |
| 취소·복귀 | 확인 취소는 응답 유지 |
| 오류·재시도 | 타 대상·다른 키의 기삭제는 거절. 204 소실은 현재 권한과 원 소속으로 09에서 확인한다. 동일 실행 세대에서만 결합한 대상 재개·204 재생. 공개 11은 삭제 화면에서 호출하지 않는다. 원 제출 재전송으로 복원되지 않는다 |
| 확인 기준 | 취소는 불변, 삭제 뒤 같은 제출 재시도로 응답이 복원되지 않음; 실제 보존/복구/파일 삭제 범위는 정책 필요 |
| 코드/기준 근거 | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) |
| 원본·후속 연결 | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-003·Q-004·Q-005·Q-016·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-sch"></a>
## 예약 설정·공개 슬롯

영역의 입력·명령 근거: [event-draft.ts](<../../FE/user-web/src/features/scheduling/model/event-draft.ts>) · [event-settings.ts](<../../FE/user-web/src/features/scheduling/model/event-settings.ts>) · [booking-time.ts](<../../FE/user-web/src/features/scheduling/model/booking-time.ts>) · [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-sch-001"></a>
### REQ-SCH-001 — 운영자: 캘린더 연결 준비

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/scheduling` Google 캘린더 연결·계정/캘린더 설정, Owner |
| 입력·검증 | Google 선택·동의·해당 연결의 캘린더. 화면은 첫 가상 계정 고정, 다른 표본 계정은 저장소 직접 호출만 |
| 처리·상태·저장/연결 | 가상 동의/콜백→mock-connected·복수 연결과 목록. 연결별 선택 독립, 같은 선택은 변경 이력·판본 증가 없음. [운영 초안](COMMON/API-SPEC/SCHEDULING_API.md#calendar-wire)에서 실제 승인과 분리. N은 존재만, O는 관리와 본인 시도 확인. 현재 접속과 원 승인 권한은 별도 검사 |
| 취소·복귀 | 완료 전 취소는 기존 연결/유형 유지. 창 종료와 서버 중단을 구분하고 202면 해당 시도의 종결을 따로 확인 |
| 오류·재시도 | 콜백·동의·권한·달력 관계 오류와 미연결을 구분. 재승인 뒤 선택만 비가용이면 사용자가 다시 선택. 성공 후 조회 실패는 조회만 재시도 |
| 확인 기준 | 확인된 계정/달력만 선택되고 실패/취소를 실제 연결 성공으로 표시하지 않음 |
| 코드/기준 근거 | [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) |
| 원본·후속 연결 | F042, F047 / Q-003·Q-004·Q-005·Q-017·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-sch-002"></a>
### REQ-SCH-002 — 운영자: 예약 유형 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 예약 메뉴·카드·공개 경로는 비초대 허용 소속 N, 편집 상세와 생성/저장은 현재 Owner. 다른 작성자의 동일 공간 유형도 포함 |
| 입력·검증 | 연결 계정 소속 캘린더·이름1~160자·slug1~100 소문자/숫자/단일하이픈·분/시간 입력을 정수1~1440분으로 환산·video/phone/in-person·video 외 장소 필수(≤500자)/설명≤4000자 |
| 처리·상태·저장/연결 | 신규 초안만 첫 연결의 선택을 복사한다. 이름과 slug는 독립 입력, 회의 방식 변경 때만 장소를 지운다. Finish/Save가 전체를 확정하고 [원 결과](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-04)와 현재 카드를 구분한다. 공개할 공간 이름을 확인하고 생성 시 고정한다. 확인 메일은 설정만 보존한다 |
| 취소·복귀 | 유형 생성/편집 취소는 미저장 값 폐기; 같은 캘린더 재선택은 초안 보존 |
| 오류·재시도 | 유효하지 않은 slug·미연결 캘린더·video 외 장소 없음·충돌 거절. 현재 유형 간 slug 중복 검사는 없고 유형 ID로 식별하므로 중복 slug 금지 정책을 추가하지 않음 |
| 확인 기준 | 저장/취소와 같은 유형 재조회가 일치하고 형식·접근 오류는 기존 값 유지 |
| 코드/기준 근거 | [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [유형/가용 시간 검증](../../FE/user-web/src/features/scheduling/model/event-draft.ts) |
| 원본·후속 연결 | F043, F045, F046, F111 / Q-003·Q-004·Q-005·Q-015·Q-017·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-sch-003"></a>
### REQ-SCH-003 — 운영자: 예약 가능 시간 정하기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 유형의 가용 시간·고급 설정, Owner |
| 입력·검증 | Asia/Kuala_Lumpur·Asia/Seoul·UTC·America/New_York·Europe/London, 고유한 일~토. 켜진 날의 가용은 최소 하나, 가용끼리·제외끼리 겹침 금지, 종료만 24:00 허용. [설정 규격](COMMON/DB-SCHEMA/SCHEDULING.md#event-values)의 포함 달력·0~365일·사전 시간 0~525600분·활성 버퍼 각 0~1440분·질문·리마인더 0~5개(각 0~525600분) |
| 처리·상태·저장/연결 | 01의 대상·포함 선택지를 구독한다. 다른 연결을 직접 선택하거나 마지막 개별 항목 제거 시 all로 돌아간다. 끈 요일·버퍼 원문 보존. 셀 병합·제외 분할과 개별 달력 해제는 이전 판의 유지·삭제 범위를 대조한다. 전체 저장 후 같은 ID와 증가한 판 확인, 08의 기본 선택은 그대로 둔다 |
| 취소·복귀 | 저장 전 취소는 기존 유형 유지; 요일/계정 변경의 종속 값은 현재 규칙대로 처리 |
| 오류·재시도 | 없는 시간대/캘린더·구간/버퍼/기간 한도·중복 리마인더 ID 거절; 같은 알림 간격 자체의 유일성으로 확대하지 않음. 확인 이메일/리마인더 저장은 실제 발송 아님 |
| 확인 기준 | 모순된 구간을 막고 공개 슬롯에 저장한 규칙을 반영; 알림 실행과 설정 구분 |
| 코드/기준 근거 | [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [유형/가용 시간 검증](../../FE/user-web/src/features/scheduling/model/event-draft.ts) · [고급 시간/알림 검증](../../FE/user-web/src/features/scheduling/model/event-settings.ts) |
| 원본·후속 연결 | F044, F047 / Q-002·Q-003·Q-004·Q-005·Q-015·Q-017·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-sch-004"></a>
### REQ-SCH-004 — 운영자: 공개 예약 화면 안내

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 브랜딩은 Owner, 카드의 공유·링크 열기·복사는 비초대 허용 소속 N. 삭제 버튼은 Owner 안내만 제공 |
| 입력·검증 | 지원 테마·Custom의6자리 hex 색·PNG/JPEG/WebP 로고0초과~5MB·공유 링크 |
| 처리·상태·저장/연결 | 테마 선택과 custom 값 보존, 유형별 로고 교체/제거와 OneHand 표시 스위치 저장. 로고 읽기 실패로 제거하지 않는다. 현재 공간/유형/slug 경로 복사는 브라우저 처리다. [공개 슬롯](COMMON/API-SPEC/SCHEDULING_API.md#api-scheduling-07)은 공개 화면 진입 후에만 읽는다 |
| 취소·복귀 | 편집 취소는 기존 표시, 공유 닫기는 유형 보존 |
| 오류·재시도 | 파일/색/클립보드 실패 표시, 로컬 이미지 저장을 원격 업로드 성공으로 간주하지 않음 |
| 확인 기준 | 현재 유형의 URL과 표시가 일치하고 복사 성공/실패를 구분 |
| 코드/기준 근거 | [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) |
| 원본·후속 연결 | F046, F112 / Q-003·Q-004·Q-005·Q-017·Q-020·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-sch-005"></a>
### REQ-SCH-005 — 외부 응답자: 가능한 시간 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 공개 `/book/:workspaceId/:eventTypeId/:slug?` |
| 입력·검증 | 공개 유형과 같은 판의 월·날짜(2000~2100 실제 달력일)·지원 표시 시간대. 저장된 기준 시간대와 분리한다 |
| 처리·상태·저장/연결 | 공간+유형 ID로 읽고 과거/누락 slug는 현재 주소로 replace한다. [30분 격자와 경과 분](COMMON/API-SPEC/SCHEDULING_API.md#booking-calculation)으로 가용 날짜와 선택 일 후보를 조회한다. DST 반복 시각은 UTC 시작과 offset으로 구별, 선택은 방문 안에서만 유지한다. 공개 화면은 스위치가 켜진 경우에만 OneHand 헤더를 표시한다. 전환 시 같은 슬롯인지 다시 확인하고 빈 달에서도 허용 월 방향으로 돌아갈 수 있다 |
| 취소·복귀 | 날짜/슬롯 선택 해제·뒤로 가기는 예약 취소 처리 아님(예약 자체 미생성) |
| 오류·재시도 | 없는 공간/유형·슬롯 없음/조회 실패 구분; slug 불일치만으로 대상 없음 처리하지 않음. 선택만으로 예약 확정·초대·외부 일정 성공을 표시하지 않음 |
| 확인 기준 | 시간대별 동일 시각을 일관되게 표시하고 선택만으로 확정/외부 일정 생성이라 안내하지 않음 |
| 코드/기준 근거 | [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [공개 주소 정규화](../../FE/user-web/src/features/scheduling/hooks/use-public-booking.ts) |
| 원본·후속 연결 | F048 / Q-002·Q-017·Q-020·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-led"></a>
## 장부

영역의 입력·명령 근거: [income-values.ts](<../../FE/user-web/src/features/bookkeeping/model/income-values.ts>) · [expense-values.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>) · [expense-csv.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-csv.ts>) · [bulk-expense-commands.ts](<../../FE/user-web/src/features/bookkeeping/data/bulk-expense-commands.ts>) · [use-expense-export.ts](<../../FE/user-web/src/features/bookkeeping/hooks/use-expense-export.ts>) · [expense-export-dialog.tsx](<../../FE/user-web/src/features/bookkeeping/components/expense-export-dialog.tsx>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-led-001"></a>
### REQ-LED-001 — 운영자: 수입·지출 파악

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/bookkeeping` 개요, 초대 소속 차단 |
| 입력·검증 | 기간·USD/EUR/GBP·개인 비용 포함·그룹 |
| 처리·상태·저장/연결 | 인가된 전체 조건의 수입/비용을 집계·차트 표시하고 목록 범위와 분리; 청구 입금 원천은 별도 투영 |
| 취소·복귀 | 조건 변경은 원장 불변; 개인 포함 여부는 표시 선호와 실제 비용 분류를 구분. 목의 공간별 표시값은 live에서 Owner가 판본으로 대입하며 현재 허용 범위에서만 적용 |
| 오류·재시도 | 이종 통화 무단 합산 금지, 빈 데이터/조회 오류 구분; 세무 신고 결과로 표시하지 않음 |
| 확인 기준 | 같은 조건의 상세 원장과 집계가 일치하고 이종 통화를 무단 합산하지 않음 |
| 코드/기준 근거 | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) |
| 원본·후속 연결 | F008, F012 / Q-002·Q-003·Q-004·Q-005·Q-014·Q-018·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-led-002"></a>
### REQ-LED-002 — 운영자: 수입 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 장부 수입 목록·수입 추가/삭제, Owner 쓰기 |
| 입력·검증 | 이름 trim 후 UTF-16 1~200·양수 금액 정수부 1~9자리·소수 최대 2자리·통화·1900~2100 실제 날짜·pre/after 구분 |
| 처리·상태·저장/연결 | 수동 수입 명시 저장→집계 반영; 청구 receipt 수입은 원천 ID로 표시, 세전/세후는 분류값. 같은 일자·금액도 각 거래를 보존하고 생성·삭제 성공 후 조회 실패는 조회만 재시도. 수입은 날짜순 단일 표에서 구간을 이어 탐색하고 단건·전체 합계와 구분한다. 입금 호출은 INV-008이 담당 |
| 취소·복귀 | 추가/삭제 확인 취소는 불변; 수동 삭제만 허용하고 청구 원천 입금은 삭제하지 않음 |
| 오류·재시도 | 0/음수/날짜/통화 오류·권한/쓰기 실패 거절; 같은 의도 재시도 수입 중복 방지 |
| 확인 기준 | 수동 삭제가 청구 영수증을 삭제하지 않고 청구 기반 수입은 동일 입금에 한 번 연결 |
| 코드/기준 근거 | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) |
| 원본·후속 연결 | F008, F015, F041 / Q-002·Q-003·Q-004·Q-005·Q-014·Q-018·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-led-003"></a>
### REQ-LED-003 — 운영자: 비용 기록

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 비용 생성/개별 편집, Owner·청구/상환 완료 아님 |
| 입력·검증 | 이름1~200·양수 금액 소수2자리·통화/날짜·분류·개인/청구가능·프로젝트·반복·메모/영수증; 반복은1~9999 및days/weeks/months/years, 메모≤5000자, 영수증PNG/JPEG/WebP 0초과~2MB·파일명≤200자. 반복 해제 시 숨겨진 반복 값은 저장하지 않음. 프로젝트 후보는 이름과 고객명을 함께 표시한다. 고객은 별도 입력하지 않는다. 이름 trim 후 UTF-16, 메모는 원문, 금액 1~9자리와 소수 0~2자리, 거래일 1900~2100년 |
| 처리·상태·저장/연결 | 명시 저장→비용/집계 반영; 사업 비용은 프로젝트 고객 연결, 개인 저장은 청구 불가·연결 해제. 비용 상세에서 영수증을 다시 읽는다. 보유 표시만 있고 첨부가 없는 경우를 구분한다. 08에서 연결을 유지한 개인 비용은 메모만 개별 저장해도 연결이 해제된다. live 전환 시 제출 전 해제 안내와 취소를 제공한다. 전체 편집은 현재 권한의 완전한 상세와 명시적 영수증 동작을 요구한다 |
| 취소·복귀 | 취소는 미저장 필드/파일만 폐기; 기존 비용과 반복 회차 원본 불변 |
| 오류·재시도 | 잠긴 비용·revision 충돌·다른 공간 분류/프로젝트·파일/반복 입력 오류 거절; 설정만으로 비용 자동 생성 없음. 저장 성공 뒤 실패는 현재 조회만 재시도한다. 원 결과가 불명확하면 01 result로 확인한다 |
| 확인 기준 | 저장/수정 후 목록·장부 일치, 잠긴 비용 수정은 원본 보존; 사업 비용은 프로젝트로부터 같은 고객 연결. 개인 전환의 일괄 편집과 차이는 Q-018, 반복 실행은 미구현 |
| 코드/기준 근거 | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [expense-commands.ts](<../../FE/user-web/src/features/bookkeeping/data/expense-commands.ts>) · [expense-values.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>)
| 원본·후속 연결 | F008, F010, F011 / Q-002·Q-003·Q-004·Q-005·Q-015·Q-018·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-led-004"></a>
### REQ-LED-004 — 운영자: 비용 분류

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 장부 분류 목록은 비초대 일반 열람, 추가는 Owner. [01 categories](COMMON/API-SPEC/LEDGER_API.md#api-ledger-01)와 07 분리 |
| 입력·검증 | 분류 이름 trim 후1~200자·현재 고정 팔레트의 색상; 기존 그룹/잠금 분류와 구분. 임의 색상 입력 기능을 추가하지 않음. 동명·동색 허용, 잠금이나 PERSONAL 여부를 표시명으로 정하지 않는다 |
| 처리·상태·저장/연결 | 명시 생성→분류 선택지/집계에 같은 ID 반영. 비용창 안에 생성 단계 없음. 신규는 OTHER EXPENSES·잠금 해제 상태이며 07 성공 뒤 01만 갱신한다 |
| 취소·복귀 | 취소는 새 분류 미생성 |
| 오류·재시도 | 빈/잘못된 분류·저장 실패 표시; 잠금 분류나 임의 기존 분류 수정/삭제를 지원한다고 가정하지 않음. 공간에 분류가 없어도 목록은 성공이다. 표본은 자동 생성하지 않는다 |
| 확인 기준 | 새 분류가 선택지·집계에 일관되게 나타나고 지원하지 않는 수정/삭제를 약속하지 않음 |
| 코드/기준 근거 | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [분류 검증](../../FE/user-web/src/features/bookkeeping/model/bookkeeping-values.ts) |
| 원본·후속 연결 | F008, F009 / Q-003·Q-004·Q-005·Q-018·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-led-005"></a>
### REQ-LED-005 — 운영자: 비용 탐색·일괄 변경

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 비용 목록의 검색/필터/다중 선택·일괄 편집, Owner 변경 |
| 입력·검증 | 기간·금액·고객/프로젝트·분류·영수증/상태·정렬/페이지; 선택 ID/revision와 개인/사업·분류. 고객 선택에 따라 연결 고객 ID로 프로젝트 후보를 좁히고 불일치 선택은 해제한다. 현재 페이지에서만 선택한다. 처음 사업·분류 미지정은 대상별 기존 값 유지 지시가 아니다 |
| 처리·상태·저장/연결 | 대상 전부 검증→분류/개인 여부만 일괄 저장; 개인 전환은 청구 불가, 기존 프로젝트/고객 연결은 유지(Q-018 차이). 두 값 모두 최종 대입, 개인은 잠긴 PERSONAL 필수, 사업은 명시적 미분류 가능. 동일 값도 모든 판이 한 번씩 증가한다. 현행 혼합 표시는 분류 ID만 비교하므로 live 전환 시 개인·사업 전환 건수와 최종 두 값을 제출 전에 안내한다 |
| 취소·복귀 | 취소는 모든 대상 유지; 성공 후 선택/목록 갱신; 개별 편집과 연결 처리가 다른 점을 숨기지 않음 |
| 오류·재시도 | 하나라도 잠김/없음/충돌이면 전부 변경 거절; 다중 선택을 임의 금액 편집/일괄 삭제로 확대하지 않음. 취소 후 재선택과 원 결과 확인을 분리한다. 최초 성공 뒤 목록 조회 실패 시 변경을 재전송하지 않는다 |
| 확인 기준 | 선택 중 잠긴 비용·수정 충돌이 있으면 전체 변경 거절; 개인 전환 시 청구 불가. 연결 처리의 최종 일관성 기준은 Q-018 결정 후 적용하며 취소/실패는 원본 보존 |
| 코드/기준 근거 | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [bulk-expense-commands.ts](<../../FE/user-web/src/features/bookkeeping/data/bulk-expense-commands.ts>) · [expense-values.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>) |
| 원본·후속 연결 | F013, F017 / Q-002·Q-003·Q-004·Q-005·Q-018·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-led-006"></a>
### REQ-LED-006 — 운영자: 비용 자료 내보내기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 장부 개요·비용 목록(연동의 내보내기 링크도 이 목록으로 이동), 현재 재무 승인과 대상 접근 필요. 준비한 본인·원 접근 차수만 당시·현재 범위 모두 재확인 |
| 입력·검증 | 개요 기간·통화 또는 비용 탭 확정 필터·정렬 전체와 현재 개인 표시 범위. 선택·페이지 제외 |
| 처리·상태·저장/연결 | generating→ready→preview. 당시 Name/Date/Category/Amount/Currency, UTF-8 BOM·CRLF·수식 접두 완화, 메모·증빙 제외. 목 메모리와 [운영 준비본](COMMON/API-SPEC/LEDGER_API.md#api-ledger-09)을 구분한다 |
| 취소·복귀 | 준비/보기 닫기는 비용 불변. 완성 snapshot은 이후 목록 변경과 구분하고 내용 재시도는 같은 준비본의 실패 위치만 요청한다 |
| 오류·재시도 | 허용 원본 없음과 조건 0건 구분. 준비 실패는 같은 의도, ID 불명은 01 result, 내용 실패는 10만. 실제 다운로드·메일 발송 없음 |
| 확인 기준 | 전집합 행·금액·건수·순서·내용 고정, 권한 회수 시 일부 반환도 금지. 파일 수신으로 표시하지 않음 |
| 코드/기준 근거 | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [use-expense-export.ts](<../../FE/user-web/src/features/bookkeeping/hooks/use-expense-export.ts>) · [expense-export-dialog.tsx](<../../FE/user-web/src/features/bookkeeping/components/expense-export-dialog.tsx>) |
| 원본·후속 연결 | F016 / Q-002·Q-003·Q-004·Q-005·Q-018·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-led-007"></a>
### REQ-LED-007 — 운영자: 기존 비용 일괄 반입

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 비용에서 Integrations 또는 직접 진입. 반입은 Owner, 확인은 원 소속·현재 Owner와 대상 전체 권한. 비용 메뉴에서 /app/settings/integrations#expense-import로 이동하거나 은행 안내에서 진입한다. hash는 Expenses 선택과 초점의 근거이고 반입 권한이나 제출 지시가 아니다 |
| 입력·검증 | UTF-8 쉼표 .csv 1~2,097,152바이트·파일명≤255, 헤더3~50열·데이터1~1000레코드·셀≤10000 UTF-16 단위, 행별 열 수 일치. Name/Amount/Date 필수 매핑·Billable/Currency 선택; 이름이 아닌 열 위치 ID로 매핑하고 같은 열 복수 사용 허용 |
| 처리·상태·저장/연결 | 읽기→열 매핑→모든 행 검증→명시 확정→비용 일괄 생성. Name trim 후 1~200 UTF-16 단위(인용 내부 개행 LF 보존)·금액0초과~999999999.99/소수2자리·날짜1900~2100년; Currency trim/대문자화 후 USD/EUR/GBP(공란USD), Billable trim/소문자화 후 공란/true/false |
| 취소·복귀 | 교체·취소는 로컬 초안을 정리한다. 미확정 송신의 확인용 키·상태를 창 수명과 분리한다. 송신 후 확정은 취소로 추정하지 않는다. [11·12](COMMON/API-SPEC/LEDGER_API.md#api-ledger-11)와 01 result로 원 ID·현재 허용 행을 확인하고 장부·상세로 이동한다. ledgerImportOrigin의 사용자·공간이 일치하는 경우에만 원래 hash를 되쓴다. 저장 결과의 상세 이동과 설정 복귀에서 이전 파일·매핑을 주소로 복원하지 않는다 |
| 오류·재시도 | 행 길이/빈 데이터·인용 구문/제어문자·형식/범위 오류 표시. 매핑 중 전체 오류, 제출 후 Billable 오류가 있으면 이를 먼저 표시하고 해소 후 나머지 오류 표시. 전체 오류가 없어야 원자 반입, 같은 반입 의도 중복 방지 |
| 확인 기준 | 전체 성공 또는 미생성. 정상 중복 행 보존, 같은 키 이중 확정 금지. 12 또는 장부 갱신 실패는 해당 조회만 다시 한다 |
| 코드/기준 근거 | [expense-csv.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-csv.ts>) · [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>); [read-expense-csv](../../FE/user-web/src/features/bookkeeping/model/read-expense-csv.ts). 추가 근거 [integrations/index.tsx](../../FE/user-web/src/pages/integrations/index.tsx) · [expense-import-panel.tsx](../../FE/user-web/src/features/bookkeeping/components/expense-import-panel.tsx) · [use-expense-import.ts](../../FE/user-web/src/features/bookkeeping/hooks/use-expense-import.ts) |
| 원본·후속 연결 | F122 / Q-002·Q-003·Q-004·Q-005·Q-018·Q-019·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-led-008"></a>
### REQ-LED-008 — 운영자: 은행 자료 연동 준비

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 장부 비용 탭의 도구·빈 상태 또는 `tab=expenses&bank=connect`. 목의 비초대 일반 소속과 Owner는 미연결 상태를 읽고 소개를 열 수 있다. Owner만 다음 단계 진행 가능. 거절·초대 소속과 다른 탭·단건 상세의 혼합을 구분한다 |
| 입력·검증 | 최신 상태 조회에 성공해야 소개를 연다. 일반 소속은 Owner 안내와 닫기만 가능하고 직접 진행 호출도 거절한다. 본인·공간별 마지막 시도 외의 계좌·금융 정보는 없다 |
| 처리·상태·저장/연결 | 소개→Owner 진행→실패 또는 미지원. 연결 성공은 없고 계좌 ID·거래·수입을 만들지 않는다. 정적 미연결 안내가 일반 소속의 민감 재무 열람권을 부여하지 않는다 |
| 취소·복귀 | 진행 중 취소·이탈은 현재 목 시도를 종료한다. 비용 탭 진입 위치로 복귀하거나 설정의 비용 반입으로 이동한다. 이전 방문이 외부 초점을 빼앗지 않는다 |
| 오류·재시도 | 조회 실패는 조회만 재시도한다. 진행 실패는 동일 의도의 명시적 재시도, 미지원은 닫기다. 실제 은행 연동·자동 대사·동기화는 범위 밖이다 |
| 확인 기준 | 미연결 상태를 정직하게 표시하고 취소/실패에 장부 변경 없음 |
| 코드/기준 근거 | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>). 추가 근거 [use-bank-connection.ts](../../FE/user-web/src/features/bookkeeping/hooks/use-bank-connection.ts) · [bank-connection-dialog.tsx](../../FE/user-web/src/features/bookkeeping/components/bank-connection-dialog.tsx) · [bank-connection-commands.ts](../../FE/user-web/src/features/bookkeeping/data/bank-connection-commands.ts) · [bookkeeping-bank.test.tsx](../../FE/user-web/src/pages/bookkeeping-bank.test.tsx) |
| 원본·후속 연결 | F014 / Q-003·Q-019·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-set"></a>
## 회사·개인 설정

영역의 입력·명령 근거: [settings-types.ts](<../../FE/user-web/src/features/company-settings/model/settings-types.ts>) · [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [branding-types.ts](<../../FE/user-web/src/features/document-branding/model/branding-types.ts>) · [profile-validation.ts](<../../FE/user-web/src/features/account-settings/model/profile-validation.ts>) · [create-profile-store.ts](<../../FE/user-web/src/features/account-settings/data/create-profile-store.ts>) · [notification-types.ts](<../../FE/user-web/src/features/account-settings/model/notification-types.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-set-001"></a>
### REQ-SET-001 — 운영자: 회사 정보 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/settings/company`, Owner 변경. /app의 회사 상세 창도 같은 설정을 사용 |
| 입력·검증 | 이름≤120자(공란 허용)·국가 Malaysia/Singapore/South Korea/United States·MYR/USD/SGD/KRW·주소 각≤240자·로고; 담당자 읽기 전용. 로고 선택 hook은 PNG/JPEG/WebP·0바이트 초과/2 MiB(2,097,152바이트) 이하와 실제 이미지 디코딩 검사 |
| 처리·상태·저장/연결 | 명시 저장→회사/현재 설정 반영; 이름 trim 결과가 공란이면 현재 Owner 이름으로 저장. 로고 선택/제거는 초안이며 회사 Save에서 확정; 통화 변경은 과거 청구/서비스/시간의 금액을 변환하지 않음. 주소 편집 저장은 상위 초안까지다. 회사명 변경이 공간명을 바꾸지 않는다 |
| 취소·복귀 | 취소는 저장된 회사 복원; 담당자 비활성 선택으로 소유권 이전 없음. 담당자 원본은 최초 설정 계정이고 이름 공란 대체는 저장하는 Owner다 |
| 오류·재시도 | 국가/통화·파일/주소·revision·Owner 권한 검증; 읽기/저장 실패 시 현재 저장본/초안을 구분 |
| 확인 기준 | 수정/취소·재조회가 일치; 회사 통화 변경이 과거 문서 통화를 임의 변환하지 않음. 담당자 변경/권한 이전을 구현 완료로 해석하지 않음; 빈 회사 이름은 Owner 이름으로 저장하며 로고 읽기 성공과 회사 Save 확정을 구분 |
| 코드/기준 근거 | [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [settings-types.ts](<../../FE/user-web/src/features/company-settings/model/settings-types.ts>) · [index.tsx](<../../FE/user-web/src/pages/company-settings/index.tsx>) · [use-company-logo.ts](<../../FE/user-web/src/features/company-settings/hooks/use-company-logo.ts>) |
| 원본·후속 연결 | F039, F040, F116 / Q-002·Q-003·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-set-002"></a>
### REQ-SET-002 — 운영자: 문서 브랜드 기본값

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/settings/branding`, Owner |
| 입력·검증 | 현재 header none/abstract/plant·small-square 로고, 지원 범위 외 폰트/색/white-label 옵션은 안내 |
| 처리·상태·저장/연결 | 명시 저장→새 문서 생성 시 회사·브랜드 버전/값 snapshot 복사; 기존 문서 저장본 불변. 기본값만 저장하면 최신 회사 로고/세부를 유지. 로고를 편집한 저장은 회사 공통 로고도 함께 변경하며 brandingRevision과 settingsRevision을 모두 검사/증가; 실제 문서 브랜드 snapshot은 companyId/defaultsRevision/defaults/logo 네 항목이다. 제안의 선저장 전 관찰, 계약 당사자 입력과 청구 최초 의도는 [소비별 확정 경계](COMMON/DB-SCHEMA/COMPANY.md#snapshot)를 따른다. |
| 취소·복귀 | 미저장 설정 취소는 기존 브랜드/로고 유지 |
| 오류·재시도 | 지원하지 않는 왕관/유료 옵션·파일 오류·회사/브랜딩 revision 충돌 거절; 참고 옵션 이름과 OneHand 제품 브랜드를 구분 |
| 확인 기준 | 회사와 공유하는 로고의 동반 수정 여부를 구분하고 새 문서에만 생성 시점 기본값 적용, 기존 문서 값과 미지원 유료 옵션을 구분 |
| 코드/기준 근거 | [branding-types.ts](<../../FE/user-web/src/features/document-branding/model/branding-types.ts>) · [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) |
| 원본·후속 연결 | F074, F116, F119 / Q-003·Q-005·Q-020·Q-021·Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-set-003"></a>
### REQ-SET-003 — 운영자/방문자: 공개 회사 프로필

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 회사 설정의 공개 프로필 및 비로그인 `/u/:slug` |
| 입력·검증 | 활성 여부·slug1~60 소문자/숫자/분리 하이픈·저장 회사 정보. 다른 모든 작업공간 회사와 slug 중복 거절, 비활성 회사도 주소 유지. 예약 유형 slug의 중복 허용과 구분 |
| 처리·상태·저장/연결 | 설정 저장→해당 slug의 공개 이름/국가/로고 표시; 비활성은 비공개 상태. 변경·주소 편집·로고 판독·저장 중에는 기준본을 대화상자로 본다. 비활성 안내와 미등록 주소 안내를 구분한다. 값을 되돌린 별도 초안도 편집 중이다. 저장본 경로 복귀 시 설정 진입권을 다시 확인한다. |
| 취소·복귀 | 설정 취소는 기존 공개 여부 유지; 미리보기 닫기는 공개 설정 변경 아님 |
| 오류·재시도 | 없는/비활성 주소에서 내부 회사 정보 노출 금지; 잘못된 slug·중복/저장 오류는 현재 검증 경계로 표시 |
| 확인 기준 | 공개 설정에 맞는 정보만 보이고 비활성/없는 주소에서 내부 정보 노출 없음. 저장본 미리보기와 실제 공개 경로 구분 |
| 코드/기준 근거 | [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [settings-types.ts](<../../FE/user-web/src/features/company-settings/model/settings-types.ts>) |
| 원본·후속 연결 | F118 / Q-003·Q-005·Q-020·Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-set-004"></a>
### REQ-SET-004 — 멤버: 개인 정보 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/settings/profile`, 본인 계정. 현재 화면은 공간 진입 경계 안에 있고 초대 소속도 접근한다. 무소속 화면에는 편집 폼이 없다 |
| 입력·검증 | 이름 1~120·성 0~120·직함 0~160, 표시 이메일 원문 ≤254·trim 후 형식 확인. 사진 PNG/JPEG/WebP 1개 1~2,097,152바이트·실제 이미지 판독 |
| 처리·상태·저장/연결 | 사용자별 명시 저장과 재조회. trim한 값·사진이 같으면 판본 유지. 계정 메뉴 표시 이름을 갱신하고 로그인 자격·회사·과거 작성자 기록은 유지한다 |
| 취소·복귀 | 프로필에 남아 저장을 안내한다. 미저장 취소는 저장본 복원, 판독 실패 후 유지는 마지막 유효 선택, 폼 취소는 저장 사진 복원이다. 실연동 전송 후 취소는 원 결과를 확인한다. 저장 후 재조회 실패는 조회만 복구한다 |
| 오류·재시도 | 다른 계정/낡은 revision·필드 오류 거절; 같은 요청에는 같은 입력만 재시도, 로그인 이메일 변경 기능으로 확대하지 않음 |
| 확인 기준 | 본인 프로필과 헤더/관련 표시 일치; 표시 이메일 수정 후에도 로그인 자격은 유지. 실제 로그인 이메일 변경을 새 기능으로 추가하지 않음 |
| 코드/기준 근거 | [profile-types.ts](<../../FE/user-web/src/features/account-settings/model/profile-types.ts>) · [create-profile-store.ts](<../../FE/user-web/src/features/account-settings/data/create-profile-store.ts>) · [입력 검증](../../FE/user-web/src/features/account-settings/model/profile-validation.ts) · [사진](../../FE/user-web/src/features/account-settings/components/profile-photo.tsx) · [편집](../../FE/user-web/src/features/account-settings/hooks/use-profile-editor.ts) |
| 원본·후속 연결 | F116, F124 / Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-set-005"></a>
### REQ-SET-005 — 멤버: 알림 선호 관리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/settings/notifications`, 본인 계정. 초대 소속과 /app/pending/notifications 별칭도 공간 진입 경계를 거친다 |
| 입력·검증 | app/articles/features/subscription/tasks 각각 boolean. 타이머 간격 1~10080 정수분. 목의 첫 값은 모두 true와 360분, false와 누락을 구분한다. 앱 내부 데스크톱 알림 모의 권한 창 |
| 처리·상태·저장/연결 | 선호는 명시 저장·사용자별 유지. 별도 모의 창의 허용/차단은 메모리 desktop 상태만 갱신(default/granted/denied/unsupported). Notification.requestPermission 등 실제 브라우저/OS 권한 API는 호출하지 않음 |
| 취소·복귀 | 선호 편집 취소는 저장 선호 복원. 모의 권한 창을 선택 없이 취소하면 이전 desktop 상태 유지; 이미 확정한 모의 선택과 미저장 선호를 분리하며 실제 기기 권한 취소로 표시하지 않음. 저장·재조회 성공 후 프로필로 돌아가 1회 안내한다. 재조회만 실패하면 다시 저장하지 않는다. 처리 중 취소·이탈 후 늦은 확정이 새 화면의 이동·완료 안내를 일으키지 않는다 |
| 오류·재시도 | 0/공란/소수 간격·모의 거부/미지원·저장 오류 구분; 실패 후 같은 본인 문맥에서 재시도. 선호/모의 권한 성공은 실제 권한 획득·메일/푸시 발송 증거가 아님 |
| 확인 기준 | 사용자별 설정 보존, 모의 권한 거부/미지원 표시; 선호 저장·모의 권한 선택·실제 기기 권한/발송을 구분. 같은 값 명시 저장은 선호 판본 유지 |
| 코드/기준 근거 | [create-notification-store.ts](<../../FE/user-web/src/features/account-settings/data/create-notification-store.ts>) · [모의 권한 창](../../FE/user-web/src/features/account-settings/components/desktop-notifications.tsx) · [선호 검증](../../FE/user-web/src/features/account-settings/model/notification-types.ts) · [저장·재조회](../../FE/user-web/src/features/account-settings/hooks/use-notification-editor.ts) · [복귀](../../FE/user-web/src/features/account-settings/components/notification-form.tsx) |
| 원본·후속 연결 | F116, F120 / Q-005·Q-022 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-set-006"></a>
### REQ-SET-006 — 멤버: 계정 사용 모드 이해

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/settings/client-mode`, 인증된 본인 |
| 입력·검증 | 현재 Contractor/Business 모드 안내·지원 경로. accountId·userId·workspaceId·mode·plan은 값이 비거나 중복이어도 조회하지 않는다 |
| 처리·상태·저장/연결 | 읽기 전용 현재 모드/안내 표시; 실제 계정 권한/회사/업무 변환 없음 |
| 취소·복귀 | 안내 닫기/설정 복귀는 원본 유지. 복구는 해당 키의 모든 값을 지워 현 경로로 replace한다. 나머지 query·hash·state는 유지하고 새 방문이나 외부 초점을 이전 복구가 덮지 않는다 |
| 오류·재시도 | 없는/권한/읽기 실패 구분; 버튼 클릭을 모드 전환 완료로 표시하지 않음 |
| 확인 기준 | 안내에서 현재 모드를 알 수 있고 클릭만으로 권한·업무가 변경됐다고 표시하지 않음 |
| 코드/기준 근거 | [client-mode-panel.tsx](<../../FE/user-web/src/features/account-settings/components/client-mode-panel.tsx>). 추가 근거 [client-mode/index.tsx](../../FE/user-web/src/pages/client-mode/index.tsx) |
| 원본·후속 연결 | F116, F121 / Q-003·Q-020·Q-025 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-set-007"></a>
### REQ-SET-007 — 멤버: 계정 삭제 요청

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/settings/profile`에서 본인 삭제 대화상자 진입. 프로필 미준비·저장/편집 충돌·사진 처리 중 진입 차단 |
| 입력·검증 | 현재 비밀번호 필수·최대 128자. 대화상자 제출이 최종 의도이며 별도 확인 체크박스 없음. 본인·공간·진입 세대 일치 확인 |
| 처리·상태·저장/연결 | 목 비밀번호 대조 → 의도 생성과 확인 기록 → 현재 세션 종료. 계정·회사·업무 영구 삭제나 다른 기기 일괄 종료가 아님 |
| 취소·복귀 | 확인 전 취소는 암호·의도를 폐기하고 세션/업무 유지. 확인 후 빈 로그인 화면으로 복귀. 같은 문서의 특수 타이머 보존과 서버 영속성 구분 |
| 오류·재시도 | 현재 대화상자에서 암호 오류 안내, 확인 도중 실패 시 동일 의도 재시도, 수정 시 의도 분리. 이전 계정/공간의 지연 응답과 중복 제출 차단. live 확정 불명은 원키와 본인 재확인으로 결과만 읽고 새 세대에 삭제 의도를 재제출하지 않음 |
| 확인 기준 | 본인 확인/최종 확인 전 삭제 없음; 실제 삭제 범위·업무 소유권·보존 정책과 결과를 명확히 구분 |
| 코드/기준 근거 | [account-deletion-types.ts](<../../FE/user-web/src/features/mock-auth/model/account-deletion-types.ts>) |
| 원본·후속 연결 | F117 / Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-set-008"></a>
### REQ-SET-008 — 운영자: 가져오기·연동 찾기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/settings/integrations` 및 가져오기 안내. 목에서는 초대·denied를 제외한 소속이 조회한다. 반입 파일을 고르고 확정하는 권한은 Owner에게만 있으며 empty 시나리오는 쓰기를 막는다. 운영에서 비용이 0건이라는 이유로 쓰기를 막지 않는다 |
| 입력·검증 | 연동/CSV 종류·지원하는 비용 반입 선택. workspaceId·userId·fileId·requestId·mapping·importType 중 하나라도 query에 있으면 가져오기 대신 오류를 표시한다. 해당 키를 모두 제거한 뒤 다시 진입한다 |
| 처리·상태·저장/연결 | 비용 CSV는 LED-007로 연결, 나머지 연결/반입은 현재 안내·미지원 상태 표시. 비용 가져오기는 이 화면 안에서 파일 선택부터 결과 확인까지 진행한다. 내보내기 쪽 비용 링크는 expense·income·bank를 제거하고 장부 비용 탭으로 이동한다. 클릭으로 준비·다운로드를 실행하지 않는다 |
| 취소·복귀 | 안내 닫기/설정 복귀; 클릭만으로 외부 계정/데이터 생성 없음. importReturn은 설정 경로와 현재 사용자·공간 및 search·hash 형식이 맞을 때만 사용한다. 외부 서비스 요청 버튼은 로컬 안내를 닫으면 끝난다 |
| 오류·재시도 | 없는 공급자/미지원 종류를 성공 처리하지 않음; 이전 시도 실패를 정상 연결로 덮지 않음 |
| 확인 기준 | 지원하는 비용 반입으로 연결되고 다른 연결을 성공으로 오인시키지 않음 |
| 코드/기준 근거 | [index.tsx](<../../FE/user-web/src/pages/integrations/index.tsx>). 추가 근거 [expense-import-panel.tsx](../../FE/user-web/src/features/bookkeeping/components/expense-import-panel.tsx) · [bookkeeping-workspace.tsx](../../FE/user-web/src/features/bookkeeping/components/bookkeeping-workspace.tsx) |
| 원본·후속 연결 | F116, F122 / Q-003·Q-019·Q-025·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-team"></a>
## 팀·초대

영역의 입력·명령 근거: [team-types.ts](<../../FE/user-web/src/features/team/model/team-types.ts>) · [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-team-001"></a>
### REQ-TEAM-001 — 운영자: 협업 관계 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/settings/team`, 현재 공간·도메인 접근 범위 |
| 입력·검증 | 목록·역할 Owner/Collaborator/Partner·joined/pending/expired·프로젝트 선택지. 현재 팀 표에는 별도 검색·정렬·페이지 조작이 없다. 팀 관리 명단과 프로젝트별 가입 팀원 선택은 구분한다 |
| 처리·상태·저장/연결 | 소속과 초대 상태·가입일·프로젝트 범위를 같은 원본으로 표시; Owner와 초대 대상 구분. 목은 Owner가 대기 행으로 초대를 연다. live는 제한 주소로 이동하되 별도 수신자 증명이 없으면 확인·수락을 막는다 |
| 취소·복귀 | 목록/상세 닫기는 관계 변경 없음 |
| 오류·재시도 | 0건/읽기 실패/접근 거절 구분; 표본 fixture 전환은 제품 사용자 기능에 포함하지 않음 |
| 확인 기준 | 실제 소속·초대 상태·프로젝트 선택지가 일관되고 빈 목록/실패 구분 |
| 코드/기준 근거 | [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) |
| 원본·후속 연결 | F068, F116 / Q-003 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-team-002"></a>
### REQ-TEAM-002 — 운영자: 업무 참여 초대

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 팀 초대 창, Owner |
| 입력·검증 | 이메일 형식/최대254자·Collaborator/Partner·현재 공간의 유효 프로젝트 ID. 현재 Collaborator 선택 목록의 비어 있음은 검증에서 거절하지 않으며 최소1개 정책을 추가하지 않음 |
| 처리·상태·저장/연결 | 명시 초대→pending 관계/초대 문맥 생성. 역할 전환 중 선택 목록은 폼에 유지하고 제출된 ID 전부의 유효성을 검사한다. Partner는 allProjects=true·개별 projectIds 빈 배열, Collaborator는 선택 ID 중복 제거·allProjects=false로 저장해 수락으로 인계. Partner를 전역 재무/고객 쓰기 권한으로 확대하지 않음 |
| 취소·복귀 | 제출 전 취소는 미생성. live 전송 후 닫기는 원 결과 확인이 필요하며 확정 뒤 닫아도 초대를 제거하지 않는다 |
| 오류·재시도 | 동일 이메일/관계 중복·없는 프로젝트·역할/권한·쓰기 실패 검사; 실제 초대 메일 전송은 없음. 발신 위임·계정 차단선·늦은 접수 배제 근거가 없으면 실제 전달은 열지 않는다. live는 팀 명단 공간 판본 충돌 시 재확인, 확정 불명은 실행 없는 결과 확인 |
| 확인 기준 | 같은 대상/요청 중복을 구분하며 취소는 초대 없음; 선택한 접근 범위를 인계 |
| 코드/기준 근거 | [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>)
| 원본·후속 연결 | F068 / Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-team-003"></a>
### REQ-TEAM-003 — 초대받은 사람: 참여

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/invite/:workspaceId/:invitationId` 또는 앱 초대 주소 |
| 입력·검증 | 유효 pending 초대·수신 이메일; 신규 이름/비밀번호 또는 동일 이메일 기존 로그인. 현재 목은 팀 행 ID로 원문 이메일에 접근한다. 실서비스는 [초대 전용 증명](COMMON/API-SPEC/TEAM_API.md#api-team-03)과 검증된 수신자 귀속이 필요하다 |
| 처리·상태·저장/연결 | 로그인·추가 인증으로 돌아가는 기존 계정은 현재 설정 미완료 시 일반 설정 대상에 한해 온보딩 후 초대 복귀. live 복귀 경로는 공간·초대 ID만으로 재구성하고 증명은 별도 인계. 신규/기존 계정을 구분→수락→joined와 해당 공간/프로젝트 접근 연결; 다른 공간 소속/자격 보존. 초대 공간 진입에 별도 회사 설정 강제 없음 |
| 취소·복귀 | 수락 전 취소는 가입 멤버로 처리하지 않음; 기존 계정의 다른 공간을 삭제하지 않음 |
| 오류·재시도 | 만료/제거/이미 수락·이메일 불일치·계정 문맥 변경 거절; 같은 수락 결과를 중복 소속으로 만들지 않음 |
| 확인 기준 | 유효 초대만 해당 공간/프로젝트로 참여하고 이메일이 다른 로그인은 수락 불가; 기존 계정의 다른 공간·역할·자격을 보존 · 기본 국가·통화는 신규 계정 수락 중 User를 처음 확정할 때만 승인 기준으로 정한다. 기존 계정·거래·회사 설정을 바꾸지 않는다 |
| 코드/기준 근거 | [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) |
| 원본·후속 연결 | F002 / Q-002·Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-team-004"></a>
### REQ-TEAM-004 — 운영자: 초대·멤버 접근 회수

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 팀 행의 제거 확인, Owner |
| 입력·검증 | 대기/만료 초대 또는 가입한 비Owner 대상 ID·표시 이메일·revision 재검사. 실서비스는 확인한 대상의 비교값으로 표시 변경을 감지한다 |
| 처리·상태·저장/연결 | 명시 제거→해당 초대/멤버 관계 및 초대 기반 접근 회수; 계정/비밀번호/다른 공간은 유지. 작업 assigneeId·시간 memberId는 자동 해제/삭제하지 않음. 현재 담당자 조회는 null, 전역 시간 목록은 Former member, 프로젝트와 작업 상세는 해당 화면 대체값으로 바뀌며 활동에 이미 저장한 당시 이름은 유지 |
| 취소·복귀 | 확인 취소는 소속/초대 그대로; 제거 완료 후 목록 복귀 |
| 오류·재시도 | Owner 제거·대상 변경·권한/쓰기 실패 거절; 실제 다중 기기 즉시 회수/업무 소유권 이전은 후속 범위 |
| 확인 기준 | 확인 대상만 제거, 취소는 보존, 회수 초대 재사용 불가. 가입 멤버 제거 시 로그인 계정·비밀번호·다른 공간 소속은 유지하고 해당 공간의 다음 인증/접근은 거절; 실제 다중 세션 즉시 회수·소유 업무 처리는 미결 |
| 코드/기준 근거 | [team-row-menu.tsx](<../../FE/user-web/src/features/team/components/team-row-menu.tsx>) · [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) |
| 원본·후속 연결 | F123 / Q-003·Q-004·Q-005 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-sub"></a>
## 제품 구독

영역의 입력·명령 근거: [subscription.ts](<../../FE/user-web/src/features/product-subscription/model/subscription.ts>) · [card-input.ts](<../../FE/user-web/src/features/product-subscription/model/card-input.ts>) · [cancellation.ts](<../../FE/user-web/src/features/product-subscription/model/cancellation.ts>) · [create-subscription-store.ts](<../../FE/user-web/src/features/product-subscription/data/create-subscription-store.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-sub-001"></a>
### REQ-SUB-001 — 제품 결제 담당자: 이용 구독 시작

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/settings/subscription` 플랜 시작·공개 선택 의도, Owner · 공개 /preview/subscription에서 보관한 선택을 인계하거나 별칭 /app/pending/subscription에서 이동해도 자동 구매하지 않는다. 계정 메뉴·대시보드 체험 배너도 별칭으로 이동한다. 배너 존재로 결제 자격을 판단하지 않는다. |
| 입력·검증 | Starter 월/연·주기 총액; 카드 이름/번호13~19자리와 Luhn·MM/YY·CVC3~4자리로 로컬 검증. 카드 이름은 창을 열 때 본인 표시 이름에서 시작하는 독립 초안이다. 입력 maxLength=100과 현재 검증의 공란 검사 구분 · 목은 실제 텍스트 입력과 로컬 fixture 판정이다. live는 원문을 격리하고 견적 재확인·검증된 주문만 허용한다. |
| 처리·상태·저장/연결 | begin→가상 verify→commit→mock-active 구독/영수증 한 건; 저장소에는 카드 원문 대신 가상 검증 결과만 전달 |
| 취소·복귀 | 확정 전 구매 취소는 구독 없음; commit 후 조회 실패는 구매 실패/재구매와 구분 · 원 ID 유실은 [01 result](COMMON/API-SPEC/SUBSCRIPTION_API.md#result), 승인 불명은 기존 주문 대사로 복구한다. |
| 오류·재시도 | 형식/만료/검증/저장/후속 조회 실패 분리; 같은 의도는 재조회로 기존 결과 확인, 미지원 플랜/실제 청구 성공을 만들지 않음. 운영은 이전 거절 전의 견적 재사용을 막고, 허가 commit 응답을 잃으면 주문 조회부터 한다. 같은 승인 사건의 금액 등 검증 내용이 달라지면 신규 판매를 중단한다. 확정 결과를 지우거나 다시 청구하지 않는다. |
| 확인 기준 | 검증된 결제/가입 결과로 한 구독 생성, 미승인 취소/최종 거절에는 구독 없음; 목 가격은 실제 판매 정책 미확정 |
| 코드/기준 근거 | [subscription.ts](<../../FE/user-web/src/features/product-subscription/model/subscription.ts>) |
| 원본·후속 연결 | F126 / Q-002·Q-003·Q-004·Q-005·Q-021·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-sub-002"></a>
### REQ-SUB-002 — 제품 결제 담당자: 구독 이력 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 구독 설정의 현재 구독/영수증, 해당 공간 권한 · 목의 비초대 일반 소속 읽기와 운영 재무 열람 승인 조건을 구분한다. 초대·플랫폼 권한으로 대체하지 않는다. |
| 입력·검증 | 구독 ID·기간·월 환산/총액·영수증 선택 · 영수증 행은 같은 조회본의 읽기 전용 dialog다. 파일 요청 없음. 운영은 열기·재진입 시 현재 권한을 다시 확인하며 일반 읽기에서 구매·예약 식별자와 가격판은 제외한다. |
| 처리·상태·저장/연결 | 같은 제품 구독의 기간/결제 이력 표시; 고객에게 보낸 청구서의 receipt와 별개 |
| 취소·복귀 | 영수증 닫기/설정 복귀는 구독 유지 |
| 오류·재시도 | 없는 구독/읽기 실패/저장 후 조회 실패 구분; 다시 구독 생성해 복구하지 않음 |
| 확인 기준 | 동일 구독과 영수증이 연결되고 청구 고객의 입금 영수증과 섞이지 않음 |
| 코드/기준 근거 | [subscription.ts](<../../FE/user-web/src/features/product-subscription/model/subscription.ts>) |
| 원본·후속 연결 | F116, F126 / Q-002·Q-003·Q-004·Q-005·Q-021·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-sub-003"></a>
### REQ-SUB-003 — 제품 결제 담당자: 기간 말 해지 요청

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 활성 구독의 해지 흐름, Owner |
| 입력·검증 | 현재 구독·지원 해지 이유 중 하나·확인 · 이유는 [여섯 값](COMMON/API-SPEC/SUBSCRIPTION_API.md#api-subscription-05)이다. 최종 동작에서 준비와 예약을 구분한다. |
| 처리·상태·저장/연결 | beginCancellation→commit→기간 말 mock-scheduled 해지 기록, 종료일과 현재 구독 snapshot 보존 |
| 취소·복귀 | 확정 전 요청 취소는 구독 그대로; 완료된 해지 예약의 철회 기능을 가정하지 않음 |
| 오류·재시도 | 준비 당시 불변 구독과 현재 대상/상태·이유·저장/재조회 실패 구분; 같은 의도 중복 예약 없음, 즉시 만료/권한 회수·실환불은 없음 외부 갱신 중단이 필요한 계약은 중단 근거와 책임이 정해지기 전 판매·예약 차단. |
| 확인 기준 | 예약일·종료일·상태가 일치, 취소한 요청은 기존 구독 유지; 즉시 해지로 오인시키지 않음 |
| 코드/기준 근거 | [cancellation.ts](<../../FE/user-web/src/features/product-subscription/model/cancellation.ts>) |
| 원본·후속 연결 | F127 / Q-002·Q-003·Q-004·Q-005·Q-021·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-sub-004"></a>
### REQ-SUB-004 — 제품 결제 담당자: 해지 의견 전달

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 해지 예약 뒤 의견 입력, Owner |
| 입력·검증 | 해지 ID·답변 ECMAScript trim 후 1~2000 UTF-16 단위. 내부 공백과 줄바꿈은 유지하고 길이에 포함 |
| 처리·상태·저장/연결 | 독립 피드백 제출→예약에 연결된 의견 한 건; 해지 예약 상태는 변경하지 않음 운영의 원 제출은 창 닫기나 보정으로 철회되지 않는다. 다른 제출의 선확정과 자기 완료를 구분한다. |
| 취소·복귀 | 의견 건너뛰기/취소는 이미 저장한 해지 예약 유지 · 저장 뒤에는 감사 표시만 필요하다. 확정 결과 조회 실패 시 읽기만 반복한다. |
| 오류·재시도 | 빈/긴 답변·다른 예약/문맥·저장 실패는 의견만 재시도; 예약을 되돌려 재해지하지 않음 |
| 확인 기준 | 피드백 취소/실패가 이미 저장된 해지 예약을 되돌리지 않음 |
| 코드/기준 근거 | [cancellation.ts](<../../FE/user-web/src/features/product-subscription/model/cancellation.ts>) |
| 원본·후속 연결 | F127 / Q-003·Q-004·Q-005·Q-021·Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-ben"></a>
## 추천·혜택

영역의 입력·명령 근거: [referral.ts](<../../FE/user-web/src/features/referral/model/referral.ts>) · [referral-source.ts](<../../FE/user-web/src/features/referral/data/referral-source.ts>) · [perks.ts](<../../FE/user-web/src/features/perks/model/perks.ts>) · [perks-source.ts](<../../FE/user-web/src/features/perks/data/perks-source.ts>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-ben-001"></a>
### REQ-BEN-001 — 멤버: 추천 링크 확인·복사

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/referral`, 현재 사용자/공간 접근 |
| 입력·검증 | 자신의 추천 코드/로컬 링크·복사. 앱 안의 actorId·userId·accountId·workspaceId·referralId·token·code는 존재만으로 거절한다. 공개 주소의 경로 코드 해석과 구분한다 |
| 처리·상태·저장/연결 | 사용자/공간에 맞는 링크와 현재 표본 현황 표시→복사 결과 idle/pending/success/denied/unsupported/failed 구분 |
| 취소·복귀 | 닫기/복귀는 기록/업무 불변. 복구는 해당 키의 모든 값을 지워 현 경로로 replace한다. 나머지 query·hash·state는 유지하고 새 방문이나 외부 초점을 이전 복구가 덮지 않는다 |
| 오류·재시도 | 조회/클립보드 실패 표시; 링크 조회·복사만으로 초대 발송·추천 귀속·무료 개월 발생 없음 |
| 확인 기준 | 올바른 링크만 복사하고 실패 표시; 링크 조회/복사만으로 보상이 발생하지 않음 |
| 코드/기준 근거 | [referral-source.ts](<../../FE/user-web/src/features/referral/data/referral-source.ts>) · [company-destinations.ts](<../../FE/user-web/src/features/public-company/data/company-destinations.ts>). 추가 근거 [referral/index.tsx](../../FE/user-web/src/pages/referral/index.tsx) |
| 원본·후속 연결 | F025 / Q-003·Q-024 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-ben-002"></a>
### REQ-BEN-002 — 방문자: 추천·제휴 안내 읽기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 비로그인 `/referral/:code`·제휴/신청 안내 |
| 입력·검증 | 추천 코드 소문자 16진 32자 형식, 별도 제휴 안내 목적지 |
| 처리·상태·저장/연결 | 형식에 따른 로컬 안내와 홈 링크. 가입 인계·실적 수집·자격 확인 없음 |
| 취소·복귀 | 안내 종료는 계정/혜택 생성 없음 |
| 오류·재시도 | 잘못된 코드/지원하지 않는 신청 경로를 성공 접수로 표시하지 않음; 외부 신청 자동 실행 없음 |
| 확인 기준 | 추천 안내에서 홈으로 복귀한다. 팀 초대/할인 확정과 혼동하지 않는다 |
| 코드/기준 근거 | [referral-source.ts](<../../FE/user-web/src/features/referral/data/referral-source.ts>) · [company-destinations.ts](<../../FE/user-web/src/features/public-company/data/company-destinations.ts>) · [추천 도착](../../FE/user-web/src/pages/referral/index.tsx) · [제휴 안내](../../FE/user-web/src/features/public-company/components/affiliate-content.tsx) |
| 원본·후속 연결 | F004 / Q-023·Q-024 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-ben-003"></a>
### REQ-BEN-003 — 멤버: 혜택 자료 보기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | `/app/perks`, 현재 사용자/공간 접근 |
| 입력·검증 | 혜택 카드·CTA와 자료 출처. actorId·userId·accountId·workspaceId·perkId·providerId·ctaId·token·returnTo를 받으면 카드 대신 오류를 표시한다 |
| 처리·상태·저장/연결 | 카드별 CTA로 로컬 안내 창을 연다. 공식 출처는 참고 자료이며 외부 가입·할인은 실행하지 않는다 |
| 취소·복귀 | 카드/안내 닫기·앱 복귀는 업무 불변. 복구는 해당 키의 모든 값을 지워 현 경로로 replace한다. 나머지 query·hash·state는 유지하고 새 방문이나 외부 초점을 이전 복구가 덮지 않는다 |
| 오류·재시도 | 카드 읽기 실패와 접근 거절을 구분한다. 과거 혜택을 현재 보장하거나 자격을 임의 확정하지 않는다 |
| 확인 기준 | 혜택의 과거 자료/현재 제공 여부를 구분하고 미확인 자격/할인을 확정 약속하지 않음 |
| 코드/기준 근거 | [perks-source.ts](<../../FE/user-web/src/features/perks/data/perks-source.ts>) · [CTA 안내](../../FE/user-web/src/features/perks/components/perks-panel.tsx). 추가 근거 [perks/index.tsx](../../FE/user-web/src/pages/perks/index.tsx) |
| 원본·후속 연결 | F088 / Q-003·Q-023·Q-024 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-adm"></a>
## 관리자 접점

영역의 입력·명령 근거: [Admin 인증](../../FE/admin-web/src/features/auth/auth-provider.tsx) · [Admin 경로](../../FE/admin-web/src/app/router/router.tsx). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-adm-001"></a>
### REQ-ADM-001 — 플랫폼 관리자: 자격 확인

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 별도 Admin Web 로그인·보호 홈; 플랫폼 관리자 |
| 입력·검증 | 기존 Backend access token·서버 관리자 확인. 현재 입력은 password 형식으로 가리고 trim한 토큰이 공란이거나 처리 중이면 버튼을 막는다. 별도 Admin client에서 Bearer로 /admin/api/me만 확인한다 |
| 처리·상태·저장/연결 | 기존 `/admin/api/me` 응답으로 ADMIN 자격 확인→보호 홈; 업무 공간 Owner와 별도. 현행 client는 성공 JSON을 타입 단언한다. 로그인 화면 이동과 보호 경로는 ADMIN을 확인하지만 이 단언으로 필드 유효성까지 검증하지 못한다 |
| 취소·복귀 | 로그인 취소/실패는 관리자 접근 성립 안 함 |
| 오류·재시도 | 잘못된/만료/비ADMIN 토큰·통신 실패 거절; 현재 턴에서 실서버 응답을 검증한 것은 아님 |
| 확인 기준 | 서버가 ADMIN으로 확인한 경우만 보호 화면 진입, 일반 사용자/만료 토큰 차단. 운영은 AUTH-08의 현재 시도·응답 형식·ADMIN을 함께 확인한 뒤에만 자격과 상태를 적용한다. 2xx라도 잘못된 형식이면 보호 화면·해당 시도의 자격과 입력을 정리하고 이전 실패는 새 입력에 영향을 주지 않는다. [7-08 격리 계약](COMMON/API-SPEC/AUTH_API.md#api-auth-08)은 반환 직전 현재 세션·기기·계정·역할을 함께 확인한 200과 검증된 9필드만 허용한다. 기존 세대 없는 자격 전환은 별도 승인 대상이다 |
| 코드/기준 근거 | [auth-provider.tsx](<../../FE/admin-web/src/features/auth/auth-provider.tsx>) · [me.controller.ts](<../../BE/src/modules/auth/presentation/http/me.controller.ts>). 추가 근거 [login/index.tsx](../../FE/admin-web/src/pages/login/index.tsx) · [admin-api-client.ts](../../FE/admin-web/src/lib/admin-api-client.ts) · [admin-auth-api.ts](../../FE/admin-web/src/features/auth/api/admin-auth-api.ts) |
| 원본·후속 연결 | 기존 Admin/BE 코드; Bonsai User Web 원본·TG 사용자 검수 밖 / Q-004·Q-028 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-adm-002"></a>
### REQ-ADM-002 — 플랫폼 관리자: 세션 정리

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | Admin 인증 오류·로그아웃·없는 경로 |
| 입력·검증 | 재시도/로그아웃·복귀 선택. 현재 보호 경로는 pathname+search를 state.from으로 넘기고 로그인 화면은 문자열의 첫 슬래시만 검사한다. 잘못된 주소의 * 복귀와 로그인 후 전달받은 값의 검증은 별개다 |
| 처리·상태·저장/연결 | 현재 순차 흐름에서 인증 실패/로그아웃은 client의 토큰·관리자 상태를 정리하고 보호 경로를 차단한다. 로그인 폼의 입력값은 실패 시 남을 수 있다. 다만 verifyAdminMe의 await 뒤 현재 요청/세션 검사와 취소 처리가 없어, 로그아웃 등 문맥 변경과 응답이 경합하면 늦은 성공이 user/role을 다시 설정할 수 있는 소스상 위험이 있다. 지연 실패의 새 토큰 삭제, 이전 finally의 새 pending 해제, 편집·이탈 뒤 이동도 [Q-028 설계](COMMON/API-SPEC/AUTH_API.md#api-auth-08)의 차단 대상이다. 실행 재현과 제품 수정은 남아 있다 |
| 취소·복귀 | 순차 로그아웃 뒤 보호 화면 복귀는 차단. 진행 중 자격 확인을 로그아웃이 취소하지 않는 경계는 별도 기술 확인 대상으로 남기며 User Web의 요청 세대/취소 보호를 이 앱에도 구현됐다고 간주하지 않음 |
| 오류·재시도 | 재시도는 서버 자격을 다시 확인. 앞 요청의 늦은 성공/실패가 새 상태를 덮지 않아야 한다는 수용 목표는 유지하되 현재 가드 부재·실제 경합 재현 미실행을 기록; 제품 수정은 이번 범위 밖 |
| 확인 기준 | 실패/로그아웃 후 토큰과 관리자 상태가 제거되고 보호 화면에 머물지 않음. 운영은 동일 출처의 허용된 보호 경로만 복원한다. 현재 대상은 / 하나이며 외부·해석 불가·로그인 순환·없는 경로는 /로 복구한다. [7-09 격리 계약](FE-TODO/README.md#b06-screen)에서 query·hash·임의 state를 인계하지 않고 편집·이탈·재방문·logout 전후의 이전 성공·실패·finally와 이동을 차단한다. Admin 로컬 정리로 User 서버 세션 회수를 주장하지 않는다 |
| 코드/기준 근거 | [auth-provider.tsx](<../../FE/admin-web/src/features/auth/auth-provider.tsx>) · [me.controller.ts](<../../BE/src/modules/auth/presentation/http/me.controller.ts>) · [protected-admin-route.tsx](../../FE/admin-web/src/features/auth/protected-admin-route.tsx) · [login/index.tsx](../../FE/admin-web/src/pages/login/index.tsx) |
| 원본·후속 연결 | 기존 Admin/BE 코드; Bonsai User Web 원본·TG 사용자 검수 밖 / Q-004·Q-028 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="domain-qua"></a>
## 공통 품질·실연동 수용 기준

영역의 입력·명령 근거: [app-providers.tsx](<../../FE/user-web/src/app/providers/app-providers.tsx>) · [route-boundaries.tsx](<../../FE/user-web/src/app/router/route-boundaries.tsx>). 개별 화면/근거는 각 항목에서도 연결한다.

<a id="fn-req-qua-001"></a>
### REQ-QUA-001 — User Web 사용자: 언어에 관계없이 같은 업무

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 모든 User Web 공개/인증/업무/공유 화면 |
| 입력·검증 | ko 기본·ja/en 전환, 사용자 입력/날짜/돈/ID |
| 처리·상태·저장/연결 | UI 문구만 전환하고 원문·초안·선택·타이머·세션·통화/시간대 의미 보존; Admin 확대 없음. 언어 선호만 브라우저 origin의 localStorage(onehand.locale)에 저장하며 계정/공간별 서버 값이 아님. 읽기 실패/지원 외 값은 ko, 쓰기 실패에도 현재 언어 전환은 유지; 별도 탭 즉시 동기화 없음 |
| 취소·복귀 | 언어 메뉴 닫기/전환은 저장·취소·로그아웃이 아님 |
| 오류·재시도 | 미번역/길이/조합 입력 문제는 같은 업무 검수로 확인; 번역 감수 미실행을 완료로 표시하지 않음. onehand.locale이 없거나 유효하지 않거나 읽을 수 없으면 ko, 쓰기가 실패해도 현재 문서의 선택과 html lang은 유지한다. 도움말 lang query를 전역 선호로 기록하지 않는다 |
| 확인 기준 | 언어 전환으로 초안·선택·세션·타이머·원문·ID·통화·시간대가 바뀌지 않음 |
| 코드/기준 근거 | [026_uxui_toss_clarity_simplicity.md](<../../AGENT/UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md>) · [locale-provider.tsx](<../../FE/user-web/src/lib/i18n/locale-provider.tsx>) · [locale.ts](<../../FE/user-web/src/lib/i18n/locale.ts>) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-026·Q-028 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-002"></a>
### REQ-QUA-002 — 모든 사용자: 저장 결과 신뢰

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 모든 조회/변경/공유 결과 |
| 입력·검증 | 현재 대상·입력·진행 의도·저장 상태 |
| 처리·상태·저장/연결 | 초기/로딩/빈/성공/실패·저장 전/후를 구분하고 성공 결과만 반영. 미송신·미확정·확정 후 읽기 실패를 분리한다. 후자의 반입은 확정 ID로 조회만 다시 한다. 화면을 닫거나 AbortController를 호출해도 서버 미실행이 증명되지 않는다 |
| 취소·복귀 | 취소는 그 미저장 요청 범위; 이전 완료 자동 저장/별도 고객 생성까지 롤백하지 않음 |
| 오류·재시도 | 결과 불명은 재조회로 확인; 취소/접근 변경 후 늦은 응답이 새 대상/계정을 덮지 않음; Admin 자격 확인의 지연 응답 가드 부재는 REQ-ADM-002/Q-028의 소스상 위험으로 남기며 현재 전 앱 충족이라고 표시하지 않음 |
| 확인 기준 | 실패를 성공으로 표시하지 않고 완료 여부 불명 시 결과 확인 가능; 취소한 이전 요청이 새 대상 변경 불가. 이전 성공·오류·finally·알림·Retry가 현재 입력·잠금·자격을 변경할 수 없다. 특히 Admin은 Q-028의 미구현 보호를 별도 검증한다. 방문 복원과 확정 전후의 지연 조회가 새 화면이나 저장 결과를 덮지 않는다. |
| 코드/기준 근거 | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>). 추가 근거 [use-bookkeeping-mutation.ts](../../FE/user-web/src/features/bookkeeping/hooks/use-bookkeeping-mutation.ts) · [use-expense-import.ts](../../FE/user-web/src/features/bookkeeping/hooks/use-expense-import.ts) · [auth-provider.tsx](../../FE/admin-web/src/features/auth/auth-provider.tsx) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-005·Q-026·Q-028 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-003"></a>
### REQ-QUA-003 — 멤버: 업무를 다시 이어가기

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 전체 계정·업무 저장, 후속 실연동의 수용 기준 |
| 입력·검증 | 같은 사용자·공간·권한·저장 ID |
| 처리·상태·저장/연결 | 후속 서버 연결 후 새로고침/재로그인/허용 다른 세션에서 저장값 재조회 목표; 현재 메모리 구현과 분리 |
| 취소·복귀 | 미저장 초안·파일·타이머의 새 문서 복구를 보장하지 않음 |
| 오류·재시도 | 서버 영속성 검증은 7~8단계; 현재 목 새 탭 초기화를 이 목표의 성공/정상 저장으로 간주하지 않음 |
| 확인 기준 | 성공 저장한 데이터를 새로고침·재로그인·권한 있는 다른 세션에서 동일 ID로 다시 조회. 남아 있는 표시값·새 문서의 동일 표본만으로 영속성을 판정하지 않는다. 저장 ID와 업무 판본, 현재 접근을 확인한다 |
| 코드/기준 근거 | [app-providers.tsx](<../../FE/user-web/src/app/providers/app-providers.tsx>) · [README.md](<../../TODO/SERVICE_IMPLEMENTATION_PLAN/README.md>). 추가 근거 [create-preview-runtime.ts](../../FE/user-web/src/mocks/create-preview-runtime.ts) · [query-scope.tsx](../../FE/user-web/src/app/providers/query-scope.tsx) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-005 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-004"></a>
### REQ-QUA-004 — 멤버/외부인: 허용된 정보만 접근

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 보호 업무/검색/파일·공유와 내부 경계 |
| 입력·검증 | 로그인 사용자·공간 소속·프로젝트 권한·공개 게시 대상 |
| 처리·상태·저장/연결 | 현재 FE 접근 규칙을 후속 서버에서도 검증하는 목표; 공개 폼/예약 입력은 내부 멤버 권한과 별개; Admin 플랫폼 자격의 비동기 세션 경계는 REQ-ADM-002/Q-028 기술 확인 대상이며 업무 공간 Owner와 분리 |
| 취소·복귀 | 권한 회수·계정/공간 변경 시 이전 지연 요청 차단 |
| 오류·재시도 | ID/URL 직접 입력·검색·파일/공유 주소로 다른 공간 비공개 자료를 읽거나 수정하지 못해야 함; 서버 검증 미실행. 허용되지 않은 행은 라벨·관계명·건수·최근 방문·열어 둔 상세·첨부 유무·재시도에서도 다시 노출하지 않는다. 목의 메뉴 숨김과 서버 인가 증거를 구분한다 |
| 확인 기준 | 다른 공간/고객 ID 직접 입력·검색·파일 URL·공유 링크로 비공개 자료에 접근 불가. 방문 복원 시 현재 로그인 세대와 부모 권한을 확인하기 전에는 과거 민감 자료를 다시 표시하지 않는다. |
| 코드/기준 근거 | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>). 추가 근거 [route-boundaries.tsx](../../FE/user-web/src/app/router/route-boundaries.tsx) · [search-sources.ts](../../FE/user-web/src/features/global-search/data/search-sources.ts) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-003·Q-004·Q-020·Q-028 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-005"></a>
### REQ-QUA-005 — 운영자: 중복·부분 저장 방지

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 생성/변경/입금/시간 편입/반입·동시 수정 |
| 입력·검증 | 같은 제출 의도·원본 ID/revision·연결 대상 |
| 처리·상태·저장/연결 | 한 명령의 부작용 한 번, 다른 새 의도와 구분; 원자 처리 범위는 기능별로 정의 |
| 취소·복귀 | 취소/실패는 해당 저장 단위의 미확정 변경만 폐기. 프로젝트 생성 중 선저장 고객, 제안 생성 중 선저장 고객/프로젝트, 자동화의 독립 규칙/리마인더, 확정된 게시본은 후속 취소/조회 실패로 되돌리지 않음 |
| 오류·재시도 | 중복 클릭·재시도·오래된 저장본에서 무음 덮어쓰기 금지; 일부 저장 결과가 있다면 구분해서 복구 |
| 확인 기준 | 청구 시간/입금/장부/템플릿/반입에서 한 요청의 부작용은 한 번; 충돌 시 무음 덮어쓰기 없음. 일괄 대상 중 한 건 충돌이나 반입 마지막 행 실패에서도 앞 행이 남지 않아야 한다. 새 의도의 동일 금액과 같은 의도의 재도착을 별도로 대조한다. 재생 기한과 중복 방지 근거의 수명을 분리한다. 같은 수의 다른 대상 대체·접수 증거만 유실된 경우에는 재실행을 닫고 대사한다. |
| 코드/기준 근거 | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>); [new-project-dialog](../../FE/user-web/src/features/projects/components/new-project-dialog.tsx); [use-proposal-automation](../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts); [use-form-publication](../../FE/user-web/src/features/forms/hooks/use-form-publication.ts). 추가 근거 [bulk-expense-commands.ts](../../FE/user-web/src/features/bookkeeping/data/bulk-expense-commands.ts) · [expense-import-commands.ts](../../FE/user-web/src/features/bookkeeping/data/expense-import-commands.ts) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-005·Q-009·Q-013·Q-018 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-006"></a>
### REQ-QUA-006 — 운영자: 금액·날짜 의미 보존

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 금액·시간·날짜를 다루는 모든 기능 |
| 입력·검증 | 통화·수량/단가·비율·원시 초·일자·시간대; 청구 시간 항목은 수량 소수3자리 표시와 원본 amountMinor 합계를 분리, 일반 항목의 수량4자리/단가2자리 계산과 혼동하지 않음 |
| 처리·상태·저장/연결 | 기능별 현재 정밀도/계산 순서 유지: 공개 수량3자리/앱 일반 항목4자리, 시간 항목은 수량3자리 표시·원시초로 계산해 저장한 minor 금액 합산; 이종 통화 자동 환전 없음 |
| 취소·복귀 | 표시 언어/기간 변경은 원시 금액/일자 변경 아님 |
| 오류·재시도 | 실제 날짜·소수/크기 오류 거절; 표본 날짜와 실제 시계 구분, 세무 적합성/환전 정책을 새로 확정하지 않음 |
| 확인 기준 | 확정 사례별 계산 결과가 목록/문서/장부에서 일치; 언어·시간대 표시 변경으로 원본 금액/일자가 변하지 않음. 공개 계산기·업무 청구·시간 항목에 같은 입력 자릿수를 강제하지 않는다. 실제 달력일과 UTC 시각, 표시 언어와 슬롯 시간대를 따로 바꿔 확인한다 |
| 코드/기준 근거 | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>). 추가 근거 [invoice-draft.ts](../../FE/user-web/src/features/public-invoice/model/invoice-draft.ts) · [invoice-time.ts](../../FE/user-web/src/features/invoices/model/invoice-time.ts) · [booking-time.ts](../../FE/user-web/src/features/scheduling/model/booking-time.ts) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-002·Q-009·Q-013 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-007"></a>
### REQ-QUA-007 — 모든 사용자: 기기·입력 방식에 따른 접근

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | PC/좁은 화면·확대·키보드·한/일 IME |
| 입력·검증 | 포커스·Enter/Escape·이동/닫기·동작 줄이기 |
| 처리·상태·저장/연결 | 주요 버튼/입력/표·필터 이용, 모달 종료 초점 복귀, IME 조합 중 조기 제출 방지; 스크롤 연출 없이도 본문 접근 |
| 취소·복귀 | Escape가 현재 편집 취소인지 창 닫기인지 구분; 저장 완료를 되돌리지 않음 |
| 오류·재시도 | VoiceOver 음성 검증 제외 유지; 실제 기기/음성/원어민 검증을 실행하지 않았다면 그대로 기록 |
| 확인 기준 | 주요 업무를 키보드/좁은 폭에서 수행하고 모달 종료 후 초점 복귀; 한/일 조합 중 조기 제출 없음. 조합 종료 직후 확정 키의 중복 동작도 확인한다. 닫을 때 원 조작이 사라졌으면 현재 문맥의 대체 지점으로 옮기고 이미 이동한 외부 초점을 빼앗지 않는다. 좁은 폭·확대·터치에서 같은 조작과 오류 보정이 가능해야 한다 |
| 코드/기준 근거 | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>). 추가 근거 [use-interaction-composition.ts](../../FE/user-web/src/lib/use-interaction-composition.ts) · [dialog.tsx](../../FE/user-web/src/components/ui/dialog.tsx) · [accessibility-audit.test.tsx](../../FE/user-web/src/app/router/accessibility-audit.test.tsx) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-026 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-008"></a>
### REQ-QUA-008 — 모든 사용자: 민감 정보 보호

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 인증·개인정보·카드/토큰 취급, 후속 운영 검증 포함 |
| 입력·검증 | 자격·개인 데이터·결제 입력·오류/로그 |
| 처리·상태·저장/연결 | 현재 카드 원문과 가상 결제 결과 분리 등 근거 보존; 실제 자격/권한 확인은 서버/공급자에 연결하는 목표 |
| 취소·복귀 | 인증 취소/로그아웃 시 화면 자격 정리; 업무 데이터 삭제와 구분 |
| 오류·재시도 | 비밀번호/토큰/카드 보안정보 로그 노출 금지, 신뢰하지 않은 입력만으로 권한 부여 금지; 운영 보안 검증은 후속 |
| 확인 기준 | 비밀번호·카드 보안정보는 응답에 포함하지 않고 자격은 검증된 인증 성공의 전용 전달 경로에서만 제공한다. 비밀의 로그·일반/오류 응답 노출과 신뢰할 수 없는 값에 의한 권한 부여 금지. 주소·이력·검색 헤더·오류·관측 자료에 자격과 업무 원문이 남지 않도록 검사한다. 현재 목 카드 입력은 실제 승인이나 운영 카드 수집 허가의 근거가 아니다 |
| 코드/기준 근거 | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>). 추가 근거 [admin-api-client.ts](../../FE/admin-web/src/lib/admin-api-client.ts) · [subscription-checkout.tsx](../../FE/user-web/src/features/product-subscription/components/subscription-checkout.tsx) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-004·Q-005·Q-027·Q-028 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-009"></a>
### REQ-QUA-009 — 멤버/응답자: 파일을 안전하게 사용

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 공개 계산기·정적 양식·고객·포털/회사·개인/템플릿·복사 작업/문서·청구/폼/예약/비용 파일 |
| 입력·검증 | 도메인별 형식·용량·대상 ID·파일 읽기/미리보기 |
| 처리·상태·저장/연결 | 유효한 선택 파일만 해당 저장/게시본에 연결; 로컬 File/Blob을 원격 업로드 완료로 표시하지 않음. 대상별 형식·수량·실제 바이트와 임시/확정 권한은 [5-5 용도표](COMMON/API-SPEC/ASSET_API.md#purposes)를 참조한다. 공개 계산기 로고의 로컬 GIF 허용과 정적 문서 링크는 5-5 수신 용도 확장이 아니다. 링크 선택·판독 완료·업무 저장·바이트 제공은 각각 판정한다 |
| 취소·복귀 | 파일 교체/읽기 취소는 기존 저장 자료 보존, 늦게 끝난 다른 파일 결과 폐기 |
| 오류·재시도 | 권한·형식/빈 파일/크기·읽기/다운로드 실패 구분; 실제 파일 수신·보존·접근은 후속 검증 |
| 확인 기준 | 파일 오류/취소 시 기존 자료 보존, 타인의 임시 파일 연결과 권한 없는 열람 차단, 실제 전달 결과 구분. 개인·소속·공개·제출 권한을 최종 제공 전에 재검사하고 독립 복사본·고정본의 사용 여부를 각 소유 업무에서 검사 |
| 코드/기준 근거 | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>). 추가 근거 [use-invoice-generator.ts](../../FE/user-web/src/features/public-invoice/hooks/use-invoice-generator.ts) |
| 원본·후속 연결 | F011; 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-003·Q-005·Q-016·Q-023·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-010"></a>
### REQ-QUA-010 — 운영자/운영 담당: 서비스 유지

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 전체 서비스 제공·운영, 후속 품질 수용 기준 |
| 입력·검증 | 검증할 사용자/데이터 규모·브라우저·백업/복구/관측 목표 |
| 처리·상태·저장/연결 | 확인된 목표로 성능/복원/오류 추적 검증 기록; 1단계에서 임의 수치·SLA를 약속하지 않음 |
| 취소·복귀 | 설정/배포/복원 실행은 별도 단계이며 이번 문서 작업에서 수행하지 않음 |
| 오류·재시도 | 미측정/미실행을 통과로 표시하지 않고 대상 조건·실행 결과·잔여를 구분 |
| 확인 기준 | 합의한 데이터 규모/브라우저/복구 사례로 후속 검증하고 측정하지 않은 성능·가용성 수치를 약속하지 않음. 대량 조회·언어 전환·재요청에서 메모리와 대기·오류를 관측한다. 목 지연이나 시간 제한을 늘린 일부 시험의 통과로 전체 성능·기본 조건 통과를 선언하지 않는다. 백업 시점 이후 확정과 파기를 독립 근거로 비교한다. 복구 가능한 범위와 재개 금지 범위를 표시한다. 복원 전 실행자의 송신 중단과 미확정 외부 효과를 독립 증거로 대조한 범위만 재개한다. |
| 코드/기준 근거 | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>). 추가 근거 [query-scope.tsx](../../FE/user-web/src/app/providers/query-scope.tsx) · [use-expense-export.ts](../../FE/user-web/src/features/bookkeeping/hooks/use-expense-export.ts) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-005·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-011"></a>
### REQ-QUA-011 — 멤버/수신자: 외부 실행 결과 신뢰

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 인증·메일·결제·캘린더·은행·예약/반복 실행 |
| 입력·검증 | 실행 의도·공급자/작업 결과·중복/취소 상태 |
| 처리·상태·저장/연결 | 현재 설정 저장/가상 성공/미지원과 후속 실제 접수/성공/실패를 구분 |
| 취소·복귀 | 진행 취소가 외부 완료 결과를 자동 철회한다는 가정 금지; 해당 기능 계약으로 확인 |
| 오류·재시도 | 공급자 확인 없는 로컬 성공을 실제 완료로 표시하지 않고 결과 불명·재시도·중복을 추적; 실제 연동 설계는 다음 단계들 |
| 확인 기준 | 공급자 확인 없는 로컬 성공을 실제 완료로 표시하지 않고 재시도·중복·취소 결과를 추적. 승인·발송 결과 불명은 기존 시도의 증거를 먼저 대조한다. 로컬 취소·오류만으로 새 과금이나 발송을 시작하지 않는다. 금전·발송 효과가 불명이면 증거 보존과 재조회 가능 기간을 먼저 확인한다. 증거가 사라져도 미실행으로 바꾸지 않는다. |
| 코드/기준 근거 | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>). 추가 근거 [use-calendar-connection.ts](../../FE/user-web/src/features/scheduling/hooks/use-calendar-connection.ts) · [use-subscription.ts](../../FE/user-web/src/features/product-subscription/hooks/use-subscription.ts) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-005·Q-015·Q-017·Q-019·Q-027 — [처리 기준](OPEN_QUESTIONS.md) |

<a id="fn-req-qua-012"></a>
### REQ-QUA-012 — 방문자/멤버: 제품 안내 신뢰

| 항목 | 명세 |
| --- | --- |
| 진입·접근 | 공개/제품 안내·후기·계약/가격/혜택·미지원 기능 |
| 입력·검증 | OneHand 브랜드·자료 출처·실제 제공 상태 |
| 처리·상태·저장/연결 | Bonsai 참고 원문/과거 혜택/표본 가격을 자사 실적·정책·현재 혜택으로 오인시키지 않음 |
| 취소·복귀 | 안내 열기/닫기와 실제 신청/결제/동의 성립을 구분 |
| 오류·재시도 | 자료 없음/G06·Office 대기는 유지하고 제공 확인 전 완료로 표시하지 않음 |
| 확인 기준 | Bonsai 참고 콘텐츠/표본 가격/과거 자료가 OneHand의 실적·정책·실제 혜택으로 오인되지 않음. 자료·가격·혜택 안내에서 선택·복사 후 실제로 도달한 단계까지만 표시하고 예약·할인·수신의 성공을 추정하지 않는다 |
| 코드/기준 근거 | [000_확정_결정.md](<../../AGENT/PM_AGENT/DECISIONS/000_확정_결정.md>) · [DECISIONS-AND-BLOCKERS.md](<../../TODO/TOSS_UXUI_PLAN/DECISIONS-AND-BLOCKERS.md>). 추가 근거 [pricing-plans.tsx](../../FE/user-web/src/features/public-commercial/components/pricing-plans.tsx) · [invoice-downloads.tsx](../../FE/user-web/src/features/public-template/components/invoice-downloads.tsx) · [perks-panel.tsx](../../FE/user-web/src/features/perks/components/perks-panel.tsx) |
| 원본·후속 연결 | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-021·Q-023·Q-024 — [처리 기준](OPEN_QUESTIONS.md) |

## 업무 연결 검토 시나리오

다음은 후속 명세 검토/제품 검증에 사용할 결과 기준이다. 이번에 브라우저에서 실행한 테스트 목록이 아니다.

| 연결 | 확인할 결과 |
| --- | --- |
| 고객→프로젝트→작업→시간 | 같은 ID/접근 범위로 연결, 취소한 생성은 미반영, 저장한 시간은 작업 제거 후에도 프로젝트 원본에 남음 |
| 템플릿→프로젝트 | 한 적용의 작업/하위/첨부를 한 번 복사, 복사본 수정이 원본 템플릿을 바꾸지 않음 |
| 제안의 새 고객/프로젝트 | 단계별 저장 결과 구분, 제안 실패 후 재시도가 이미 저장된 고객/프로젝트를 재사용 |
| 서비스/회사 브랜드→문서 | 새 문서에 값 복사, 서비스·기본값 변경이 이미 생성된 문서 금액/표현을 소급 변경하지 않음 |
| 시간→청구→입금→장부 | 편집 취소와 저장 모두 원본 시간 불변, 문서 안의 중복 ID만 거절하며 서로 다른 초안 간 재편입 가능(S3-R01). 전달·예약은 다른 문서의 취소되지 않은 전달 사본과 시간 충돌 검사(S4-V05). 한 receipt가 잔액/장부에 한 번 반영 |
| 폼 편집→게시→응답 | 편집/설정 저장과 게시 구분, 응답 당시 snapshot 보존, 명시적 공유만 고객 연결, 삭제 후 동일 제출 재시도로 부활 없음 |
| 예약 설정→공개 슬롯 | 저장한 기간/가용 시간/시간대로 조회, 슬롯 선택은 예약 확정/외부 일정 생성 아님 |
| 비용 개별/일괄→CSV | 필터 조건과 CSV snapshot 일치, 실제 파일 수신 없음. 개인 전환의 연결 차이 Q-018은 해결하지 않고 두 경로를 명시 |
| 팀 초대→수락→제거 | 해당 공간/프로젝트 접근만 인계·회수, 기존 계정 자격/다른 공간은 보존 |
| 제품 구독→해지→의견 | 구독과 고객 청구 구분, 기간 말 예약과 즉시 만료 구분, 의견 취소/실패가 해지 예약을 되돌리지 않음 |

## 남은 확인과 단계 종료 상태

- **2단계 당시 3차 소스 대조·보완, 실행 검증 한계 기록.** 요구125개 상세/양방향 추적을 재점검했다. 초안 작성 당시의 별도 검토 대기는 과거 이력이며, 브라우저·Admin·실서비스 검증까지 완료한 상태는 아니다.
- 현재 FE의 기능·규칙을 재승인받지 않는다. Q-018처럼 현재 코드의 차이는 명시하며, 실제 인증·발송·결제·보존·운영 환경 조건은 해당 후속 설계/연결에서 필요한 부분만 확인한다.
- 현재 [3단계 데이터 관계 초안](DATA_RELATIONSHIPS.md)은 125개 2차 검토·보완 완료 상태다. [4단계 API 윤곽](API_OUTLINE.md)은 별도 검토·보완 완료이며 계약은 draft다. **[5-1 별도 검토·보완](EXECUTION_PLAN.md#stage5-1-review-20261217) 완료 / 후속 잔여 유지, 5-2 별도 검토·보완 완료, 5-3 별도 검토·보완 완료, 5-4 별도 검토·보완 완료, 5-5 별도 검토·보완 완료, 5-6 별도 검토·보완 완료, 5-7 별도 검토·보완 완료, 5-8 별도 검토·보완 완료, 5-9 별도 검토·보완 완료, 5-10 별도 검토·보완 완료, 5-11 별도 검토·보완 완료, 5-12 별도 검토·보완 완료, 5-13 별도 검토·보완 완료, 5-14 별도 검토·보완 완료, 5-15 별도 검토·보완 완료, 5-16 별도 검토·보완 완료, 5-17 별도 검토·보완 완료, 5-18 별도 검토·보완 완료, 5-19 별도 검토·보완 완료, 5-20 별도 검토·보완 완료, 5-21 별도 검토·보완 완료, 5-22 별도 검토·보완 완료, 5-23 별도 검토·보완 완료, 5-24 별도 검토·보완 완료, 5-25 별도 검토·보완 완료, 5-26 별도 검토·보완 완료, 5-27 별도 검토·보완 완료, 5-28 별도 검토·보완 완료, 5-29 별도 검토·보완 완료**이며 제품 코드/설정/목 저장 정책은 변경하지 않았다.
- 기존 UWR-001/002 종료, VoiceOver 음성 제외, BP-052/U24·G06/Office·원본 자료 대기를 유지한다.
- [초안 당시 기록](EXECUTION_PLAN.md#stage2-draft-20261216)과 [2단계 3차 검토](EXECUTION_PLAN.md#stage2-third-review-20261216)를 구분해 실행/미실행 검증을 확인한다.

- 이번 기존 테스트 실행에서는 기본5초 조건84실패가 있었고, 실패19파일130건은15초 진단에서 통과했다. 표준 조건 안정성은 남은 검증이다. 명세의 확인 기준을 충족한 실행 증거와 전체 브라우저/실서비스 검증을 혼동하지 않는다.
