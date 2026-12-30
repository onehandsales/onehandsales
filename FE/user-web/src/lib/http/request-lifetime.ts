// 역할 : 같은 로그인에서도 발급 차례가 다른 자격의 이전 거절을 구분한다.
export type AccessAttempt = { context: AbortSignal; issue: symbol };

// 기능 : 한 주체의 자격 교체를 모은다. 실제 회전 허가·토큰·쿠키는 인증 소유자에게 남긴다.
export function createAccessLifetime() {
  const context = new AbortController();
  let issue = Symbol();
  let rotation: Promise<boolean> | undefined;
  let awaitingConfirmation = false;

  // 기능 : 계정·공간·소속·로그인 판이 바뀌면 이 객체를 종료하고 새 문맥을 만든다.
  function close() { context.abort(); }
  // 기능 : 이미 교체된 access나 폐기된 주체의 이전 응답을 제외한다.
  function accepts(attempt: AccessAttempt) {
    return !context.signal.aborted && attempt.context === context.signal && attempt.issue === issue;
  }
  // 기능 : 교체한 자격으로 독립적인 확인을 마친 뒤에만 다음 만료를 새 사건으로 인정한다.
  function confirm(attempt: AccessAttempt) {
    if (accepts(attempt)) awaitingConfirmation = false;
  }
  // 기능 : 같은 자격은 최대 한 번만 시도한다. 실패·불명 뒤에도 같은 시도를 되풀이하지 않는다.
  function rotate(attempt: AccessAttempt, approved?: () => Promise<boolean>) {
    if (!approved || awaitingConfirmation || !accepts(attempt)) return Promise.resolve(false);
    if (!rotation) {
      // 기능 : 회전 시작 전과 완료 후에 권한을 잃은 응답을 모두 버린다.
      rotation = Promise.resolve().then(async function runRotation() {
        if (!accepts(attempt) || !await approved() || !accepts(attempt)) return false;
        issue = Symbol();
        awaitingConfirmation = true;
        rotation = undefined;
        return true;
      }).catch(() => false);
    }
    return rotation;
  }
  return { capture: () => ({ context: context.signal, issue }), accepts, confirm, rotate, close };
}

// 기능 : 한 원본의 표지를 캐시 밖에 둔다. 송신과 확정 인지 시점에 각각 폐기한다.
export function createSourceLifetime() {
  let generation = new AbortController();
  let sequence = 0;
  // 기능 : 취소 구독에서 새 읽기를 시작해도 옛 세대에 다시 들어가지 않게 한다.
  function invalidate() {
    const previous = generation;
    generation = new AbortController();
    sequence++;
    previous.abort();
  }
  return { invalidate, capture: () => ({ sequence, signal: generation.signal }) };
}

// 기능 : 한 방문·한 제어의 가장 최근 시도만 화면을 갱신한다. 공유 조회의 신호는 Query가 관리한다.
export function createRequestSlot() {
  let latest: AbortController | undefined;
  // 기능 : 이전 성공·거절·finally·초점 이동의 채택권을 동기 폐기한다.
  function cancel() {
    const previous = latest;
    latest = undefined;
    previous?.abort();
  }
  // 기능 : 공유 요청에는 소비자 방문 신호를 전송 취소로 전달하지 않고 화면 채택에만 사용한다.
  function start(...parents: AbortSignal[]) {
    cancel();
    const attempt = new AbortController();
    latest = attempt;
    const signals = [attempt.signal, ...parents];
    // 기능 : 마지막 시도와 모든 상위 수명이 유효한 경우에만 화면을 갱신한다.
    function current() { return latest === attempt && !signals.some(signal => signal.aborted); }
    return { signals, current };
  }
  return { start, cancel };
}

// 기능 : 기능이 검증하고 복사한 최초 입력을 동기 선점한다. 결과 확인 전에는 잠금을 다시 열지 않는다.
export function createSubmissionLock<T>(snapshot: (draft: T) => T) {
  let active: { readonly value: T } | undefined;
  // 기능 : 렌더 전 중복 클릭도 별도 실행으로 만들지 않는다.
  function claim(value: T) {
    if (active) return;
    active = { value: snapshot(value) };
    return active;
  }
  // 기능 : 현재 제출을 소유한 호출자만 종료 또는 미적용 확인 뒤 잠금을 해제한다.
  function release(ticket: { readonly value: T }) {
    if (active === ticket) active = undefined;
  }
  return { claim, release, pending: () => active?.value };
}
