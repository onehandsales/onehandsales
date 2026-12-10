# UX/UI Admin Tone Decision

참조 기준 갱신: 2026-12-10. 아래 결정의 날짜와 내용은 보존한다.

운영자용 Admin Web과 User Web을 구분하는 범위 기준은 유지한다. [026 — 토스의 깔끔함·단순함](026_uxui_toss_clarity_simplicity.md)의 전환 대상은 User Web이며 Admin 구현·문구 변경은 이번 범위가 아니다. 아래 구현 범위는 당시 기록으로, 현재 Admin 코드 검증을 수행했다는 뜻은 아니다.

Date: 2026-09-12

## 1. 결정

Admin Web은 OneHand CRM의 운영자용 확인 화면이다. User Web의 고객·영업·수행·청구 업무 경험과 섞어 보이지 않게 한다.

현재 Admin Web의 UX 범위는 로그인과 관리자 권한 확인을 중심으로 둔다.

## 2. UX 기준

- 단순하고 신뢰감 있는 흰색/회색 기반 화면을 사용한다.
- 운영자에게 필요한 상태와 오류를 짧게 보여준다.
- User Web의 고객·거래·프로젝트·고객 포털 화면을 Admin Web에서 암시하지 않는다.
- 권한 실패, 세션 만료, 로그인 필요 상태는 명확하게 말한다.

## 3. 문구 기준

Admin Web도 사용자 노출 문구는 해요체 원칙을 따른다.

예:

- `관리자 권한을 확인하고 있어요.`
- `관리자 계정으로 로그인해 주세요.`
- `권한을 확인하지 못했어요. 다시 로그인해 주세요.`

## 4. 제외

- Admin Web에서 CRM Core 화면을 미리 보여주는 것
- 운영자 기능이 확정되기 전에 dashboard를 장식적으로 구성하는 것
- User Web의 navigation을 그대로 가져오는 것

## 5. 관련 문서

- `AGENT/UXUI_AGENT/UX_REVIEW_CHECKLIST.md`
- `AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/ADMIN_WEB.md`
