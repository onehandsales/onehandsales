# Bonsai 업무 근거와 조사 이력

기준 갱신: 2026-12-10
상태: 로컬 flow·분석 확보 / 과거 공식 자료 조사 보존 / 새 시각 기준은 026

## 현재 역할과 확보한 자료

[026](../DECISIONS/026_uxui_toss_clarity_simplicity.md)에 따라 디자인 방향은 토스의 깔끔함·단순함이다. Bonsai 자료는 기존 기능·필드·상태·업무 연결의 근거이며, 새 UI의 폰트·색상·배치를 동일하게 맞추는 기준은 아니다.

[분석 안내](../../../bonsai_analysis/README.md), [원본 분석 기준](../../../bonsai_analysis/SOURCE_ANALYSIS_STANDARD.md), [분석 검토](../../../bonsai_analysis/SOURCE_ANALYSIS_REVIEW.md), [단계 색인](../../../bonsai_analysis/SOURCE_ANALYSIS_INDEX.json), [flow별 대응표](../../../bonsai_analysis/FLOW_REVIEW_MATRIX.md)와 각 flow의 ANALYSIS·screens를 사용한다.

2026-12-10 로컬 파일 조회에서 134개 ANALYSIS.md와 순서별 PNG 754개가 존재함을 확인했다. 이는 파일 존재 확인이며 이번에 모든 이미지를 재열람하거나 원본 동작을 다시 검증했다는 뜻이 아니다. 따라서 아래 2026-11-17의 미수집·실제 증거 0건은 당시 조사 기록으로만 읽는다.

## 현재 구현과 미확인

현재 구현·승인된 개발 검증은 [TODO 최신 인계](../../../TODO/BONSAI_PARITY/EXECUTION_PLAN.md)와 [G84 후속 결과](../../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G84.md#g84-product-ux-review-20261210), 실제 FE를 함께 확인한다. [기존 기능 대응표](../../PM_AGENT/PLANNING/BONSAI_FEATURE_PARITY_MATRIX.md)의 목표 항목을 현재 구현 사실로 간주하지 않는다.

원본 미수록 정책·후속 화면, G06 파일 수신/Office, 별도 확장과 실제 외부 연동은 디자인 전환으로 해결되지 않는다. [UNKNOWN](../../../TODO/BONSAI_PARITY/UNKNOWN.md)·[BACKLOG](../../../TODO/BONSAI_PARITY/BACKLOG.md)의 이전 근거와 판정을 보존한다. 기존 Bonsai 정밀 시각 대기는 역사로 남기며 새 토스 방향의 완료 조건과 구분한다.

Bonsai 원본 이미지·분석을 새 디자인에 맞춰 수정하지 않는다. 이번 UXUI 문서 갱신에서 외부 Bonsai 계정·MCP·업무 실행이나 아래 공식 링크 전체의 재검증은 수행하지 않았다.

## 근거를 연결하는 방법

기존 G/BP/R 기록에 해당 flow·화면·현재 코드·변경 동작을 연결한다. 관찰 사실, 현재 목 동작, OneHand 적용 판단, 미확인 정책을 분리한다. 기존 화면의 표현을 바꾼 것과 기능을 새로 구현한 것을 같은 완료로 세지 않는다.

아래 B01~B31은 이 문서의 외부 출처 ID다. TODO의 개발·검증 묶음 B01~B14와 별개이며 새 작업 묶음을 뜻하지 않는다. 필요 시 보충 조사 절차는 [Gummble 기준](GUMMBLE_RESEARCH_GUIDE.md)을 따른다.

## 이전 공식 조사 기록 — 2026-11-17

아래 내용·조건·현재라는 표현은 2026-11-17 당시 조사 결과다. 후속 수집·구현을 반영한 현재 상태는 위 절과 연결된 최신 문서에서 확인한다. 아래 계약 질문을 새 DB/API 설계 승인이나 확정 정책으로 해석하지 않는다.

### 자료와 확인 상태

아래 링크는 2026-11-17 문서 갱신에서 조회한 공식 자료다. 개별 기능의 모든 문장·하위 링크·endpoint를 전수 검증했다는 뜻은 아니다. 공식 안내, 실제 계정 관찰, OneHand 설계 제안을 구분한다.

| ID | 출처 | 이번 확인 범위 |
| --- | --- | --- |
| B01 | [제품 소개](https://www.hellobonsai.com/) | 고객·수행·재무 영역과 역할별 제품 소개 |
| B02 | [거래 관리](https://help.hellobonsai.com/en/articles/10496156-manage-deals-in-bonsai) | 거래 단계·담당자·프로젝트 연결 |
| B03 | [Estimate builder](https://help.hellobonsai.com/en/articles/10731093-the-estimate-builder) | 견적 항목과 프로젝트·작업 전환 |
| B04 | [Document builder](https://help.hellobonsai.com/en/articles/15879228-document-builder-overview) | 문서 편집·템플릿·가격표·서명 |
| B05 | [견적에서 합의 문서 만들기](https://help.hellobonsai.com/en/articles/16023824-create-an-agreement-from-an-estimate) | 견적 원본과 문서 수정 경계 |
| B06 | [프로젝트](https://help.hellobonsai.com/en/articles/12783206-all-about-projects) | 프로젝트 활동·메모·작업·시간 |
| B07 | [작업](https://help.hellobonsai.com/en/articles/5182750-how-to-create-and-track-tasks-with-bonsai) | 하위 작업·기한·반복·청구 가능 여부 |
| B08 | [프로젝트 과금 방식](https://help.hellobonsai.com/en/articles/9948855-project-billing-types) | 고정가·시간/비용·리테이너·비청구 |
| B09 | [시간 기록 청구](https://help.hellobonsai.com/en/articles/1898575-invoicing-your-tracked-time) | 청구 가능·미청구·청구됨의 구분 |
| B10 | [청구서 작성](https://help.hellobonsai.com/en/articles/2899904-how-to-create-an-invoice) | 청구 항목·설정·결제 수단 |
| B11 | [수동 입금 기록](https://help.hellobonsai.com/en/articles/2899880-how-to-manually-mark-invoices-as-paid) | 전액·부분 입금과 잔액 |
| B12 | [고객 포털](https://help.hellobonsai.com/en/articles/4409019-how-to-use-the-client-portal) | 접근 활성화·브랜딩·공유 범위 |
| B13 | [인력 배정](https://help.hellobonsai.com/en/articles/10548568-the-resourcing-schedule-view) | 배정·초과 배정·휴가·일정 |
| B14 | [Rate cards](https://help.hellobonsai.com/en/articles/10682552-rate-cards) | 단가표·프로젝트 적용·권한 |
| B15 | [프로젝트 예산](https://help.hellobonsai.com/en/articles/8916128-project-budgets) | 예산 설정·사용량·포함 대상 |
| B16 | [반복 청구와 구독](https://help.hellobonsai.com/en/articles/1065297-understanding-the-difference-between-subscription-and-recurring-invoices) | 반복 발행과 자동 결제의 차이 |
| B17 | [Forms](https://help.hellobonsai.com/en/articles/3831621-create-custom-forms-and-questionnaires) | 질문 구성·공유·응답 |
| B18 | [Scheduling](https://help.hellobonsai.com/en/articles/6823760-set-up-scheduling-and-booking-pages) | 캘린더·예약 유형·공유 |
| B19 | [이메일·캘린더 동기화](https://help.hellobonsai.com/en/articles/16075398-email-and-calendar-sync) | 연락 이력·동기화·공유 범위 |
| B20 | [Custom fields](https://help.hellobonsai.com/en/articles/12078877-custom-fields) | 대상·유형별 사용자 필드 |
| B21 | [Custom views](https://help.hellobonsai.com/en/articles/13863260-how-to-create-and-manage-custom-views) | 모듈별 보기·필터·공유 |
| B22 | [Workflow automations](https://help.hellobonsai.com/en/articles/4520301-workflow-automations) | 트리거·행동·새 문서 기능 제한 |
| B23 | [사용자 권한](https://help.hellobonsai.com/en/articles/1894805-all-about-user-permissions-in-bonsai) | 기본 역할과 기능별 접근 범위 |
| B24 | [프로젝트 청구 보고서](https://help.hellobonsai.com/en/articles/13064452-project-billing-report) | 청구 가능·청구됨·미청구 집계 |
| B25 | [이전 Proposal 안내](https://help.hellobonsai.com/en/articles/5616844-all-about-proposals) | 신규 계정의 Document Builder 적용 안내 |
| B26 | [문서 결제](https://help.hellobonsai.com/en/articles/17748768-setting-up-payments-for-documents) | 국가·결제 활성화·선금·잔금 조건 |
| B27 | [공식 REST API](https://docs.hellobonsai.com/api) | 인증·응답·페이지네이션·오류·리소스 목록 |
| B28 | [Bonsai MCP](https://docs.hellobonsai.com/) | 계정 데이터 조회·작업 API 연결의 별도 기능 |
| B29 | [Services library](https://help.hellobonsai.com/en/articles/12824095-services-library) | 서비스 재사용·분류 |
| B30 | [전체 도움말](https://help.hellobonsai.com/en/) | 추가 세부 기능 조사 시작점 |
| B31 | [외부 연동 목록](https://help.hellobonsai.com/en/collections/96956-integrations) | API·MCP·회계·캘린더 등 개별 문서 입구 |
| G01 | [Gummble MCP](https://docs.gummble.com/docs/mcp) | 화면·flow 검색과 출처 식별자 조사 수단 |

Gummble은 이 세션에 호출 도구가 노출되지 않아 Bonsai 앱·화면·flow를 검색하지 않았다. Bonsai 컬렉션의 존재·충분성도 미확인이다. 실제 Bonsai 계정 조작, 요금제별 권한 시험, 외부 발송·서명·결제는 수행하지 않았다.

### 확인된 기능 경계

- B03/B05: 견적 계산과 고객에게 보내는 합의 문서는 구분된다. 견적에서 프로젝트와 선택적 작업·배정을 만드는 기능을 설명한다. 문서에 가져온 견적 수정은 원본 수정·문서 재생성 경로를 확인해야 한다.
- B08/B09/B11: 프로젝트 과금 방식, 시간의 청구 여부, 청구서 발행, 실제 입금은 별도 상태다. 부분 입금 기록은 잔액을 남긴다.
- B12/B19/B23: 내부 사용자·고객 포털·연동 정보의 공개 범위를 구분한다. 역할 이름만으로 모든 필드 접근을 허용하지 않는다.
- B21: 보기 설정은 모듈별로 관리된다. 현재 범용 View 구조와 동일하다고 가정하지 않는다.
- B27: 공개 API의 리소스는 제품 기능의 일부 근거다. API 미노출 기능을 제품에서 제외하지 않으며 내부 DB 구조를 API로 역확정하지 않는다.

### 버전·조건·불일치

| 항목 | 공식 자료에서 확인한 조건 | 후속 확인 |
| --- | --- | --- |
| 문서 버전 | B25는 2026-07-27 이후 생성 계정의 Document Builder 사용을 안내 | Gummble 캡처와 실계정의 버전·메뉴·기능 대조 |
| 자동화 | B22는 Document Builder 미지원 안내를 포함 | 구형 Proposal 자동화를 새 문서에 적용하지 않음 |
| 문서 결제 | B26은 미국·영국·호주 계정과 Bonsai Payments 조건을 설명하며 미지원 국가의 draft invoice 경로도 안내 | 국가·계정별 서명/선금/잔금/중단 후 복귀 상태 |
| 사용자 필드 필터 | B20(2026-05-27)은 미지원, B21(2026-08-14)은 지원 설명 | 화면·대상·필드 유형별 실제 동작 확인 |
| 호출 제한 | B27 REST는 credential 기준, B28 MCP는 IP 기준 수치를 각각 설명 | 서로 다른 API 표면의 조건으로 기록하고 적용 대상을 확인 |
| 날짜·시간 | B27은 date와 UTC timestamp 표현을 구분 | 기한·예약·반복·리테이너 주기의 업무 시간대 |
| 계정 회사와 고객 회사 | 권한 설명의 company account와 CRM Companies는 문맥이 다름 | Workspace 경계와 고객 주체를 혼동하지 않음 |

국내 전자세금계산서, 현장 이동·배차 최적화, 임의 업종별 가격 계산의 제공 여부는 확인되지 않았다. 미확인을 지원·미지원으로 단정하지 않는다.

### 화면별 기록 양식

| 항목 | 기록할 내용 |
| --- | --- |
| 기능 ID | [기능 대응표](../../PM_AGENT/PLANNING/BONSAI_FEATURE_PARITY_MATRIX.md)의 Pxx 및 하위 항목 |
| 출처 | 공식 URL/Bxx, Gummble app·screen·flow ID와 permalink, 실제 관찰 위치 |
| 조건 | 조회일·캡처일·제품 버전·계정 생성 시기·요금제·권한·국가·locale·기기 |
| 행동 | 시작 화면·입력·버튼·전후 상태·뒤로가기·재진입 |
| 상태 | 정상·빈·로딩·실패·권한 제한·취소·복구 |
| 데이터 | 생성/변경 대상·연결·금액/날짜 의미·공개 범위 |
| 계약 | 우리 API·DB·오류·중복 처리·동시 수정 요구 |
| 판정 | 문서 확인 / 화면 확인 / 계정 재현 / 설계 가정 / 미확인 |

현재 Gummble/계정의 실제 증거 행은 0건이다. 문서에 제안한 동선을 실측 결과로 바꾸지 않는다. 수집 절차는 [GUMMBLE_RESEARCH_GUIDE](GUMMBLE_RESEARCH_GUIDE.md)를 따른다.
