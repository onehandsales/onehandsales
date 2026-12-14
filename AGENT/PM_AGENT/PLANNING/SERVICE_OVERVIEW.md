# Service Overview

> 적용 상태 — 2026-12-13: 아래는 최초 기획·조사 또는 모델 제안의 기록이다. 현재 제품 방향은 [PRODUCT_DIRECTION](PRODUCT_DIRECTION.md), 실제 FE 단계·검증은 [IMPLEMENTATION_STATUS](IMPLEMENTATION_STATUS.md), 다음 순서는 [ROADMAP](ROADMAP.md)를 따른다. 아래 미착수·목표·모델·계약을 최신 완료 상태나 확정 요구사항/DB/API 명세로 해석하지 않는다. 새 명세·설계는 사용자 웹 검수 이후 별도 요청이며 이번에는 작성하지 않았다.


Status: Target product overview
Updated: 2026-11-17

OneHand CRM은 Bonsai를 기준으로 고객 업무를 영업부터 수행·청구까지 연결하는 제품을 만든다. 아래는 목표 설명이며 현재 제공 중인 기능 소개가 아니다.

## 이해를 위한 업무 흐름

```text
고객·담당자 → 거래·견적 → 제안·계약 문서
                         → 프로젝트·작업·시간·비용 → 청구서·입금
고객 포털 · 팀 역할/권한 · 일정/인력 배정 · 보고서 · 자동화/연동
```

거래 없이 프로젝트나 청구서를 만드는 경로도 조사한다. 위 화살표는 필수 순서·일대일 관계·자동 생성 계약을 의미하지 않는다.

대표는 전체 현황, 영업 담당자는 거래와 후속 연락, 프로젝트 담당자는 수행과 예산, 실무자는 작업과 시간, 고객은 공유 문서와 청구를 확인하는 시나리오를 사용한다.

[제품 방향](PRODUCT_DIRECTION.md), [전체 기능 대응표](BONSAI_FEATURE_PARITY_MATRIX.md), [현재 구현](IMPLEMENTATION_STATUS.md)을 함께 읽는다.
