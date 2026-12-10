import { useRef, type ComponentPropsWithRef, type CompositionEvent, type SubmitEvent, type KeyboardEvent } from "react";
type FormProps = ComponentPropsWithRef<"form"> & { pending?: boolean };
// 기능 : 업무 validator를 소유하지 않고 조합 확정 Enter와 저장 중 재제출만 차단한다.
export function Form({ pending = false, onSubmit, onKeyDownCapture, onCompositionStartCapture, onCompositionEndCapture, ...props }: FormProps) {
  const composing = useRef(false), settling = useRef(false), revision = useRef(0);
  // 기능 : 현재 조합을 기록하고 호출자의 조합 관찰을 유지한다.
  function start(event: CompositionEvent<HTMLFormElement>) { revision.current++; composing.current = true; settling.current = false; onCompositionStartCapture?.(event); }
  // 기능 : 조합 종료 직후 같은 처리 구간의 확정 Enter가 제출로 해석되지 않게 한다.
  function end(event: CompositionEvent<HTMLFormElement>) {
    composing.current = false; settling.current = true; const current = ++revision.current;
    queueMicrotask(function releaseComposition() { if (current === revision.current) settling.current = false; });
    onCompositionEndCapture?.(event);
  }
  // 기능 : 조합 Enter만 막으며 일반 Enter·Tab·Escape는 각 입력과 기능에 맡긴다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) {
    onKeyDownCapture?.(event);
    if (event.key === "Enter" && (composing.current || settling.current || event.nativeEvent.isComposing || event.keyCode === 229)) {
      event.preventDefault(); event.stopPropagation();
    }
  }
  // 기능 : 대기/조합 중인 제출을 거부하고 정상 제출의 업무 처리는 호출자에게 위임한다.
  function submit(event: SubmitEvent<HTMLFormElement>) {
    if (event.defaultPrevented) return;
    if (pending || composing.current || settling.current) { event.preventDefault(); event.stopPropagation(); return; }
    onSubmit?.(event);
  }
  return <form {...props} aria-busy={pending || props["aria-busy"]} onSubmit={submit} onKeyDownCapture={keyDown} onCompositionStartCapture={start} onCompositionEndCapture={end} />;
}
