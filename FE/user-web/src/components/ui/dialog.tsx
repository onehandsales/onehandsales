import { useEffect, useLayoutEffect, useId, useRef } from "react";
import type { ReactNode, MouseEvent, PointerEvent, SyntheticEvent, KeyboardEvent, RefObject } from "react";
import { X } from "lucide-react";
import { lockPageScroll } from "@/lib/lock-page-scroll";
import { LanguageSelector } from "./language-selector";
import { useLocale } from "@/lib/i18n/use-locale";
import { useInteractionComposition } from "@/lib/use-interaction-composition";

type DialogProps = { className?: string; title: string; description?: string; children: ReactNode; footer?: ReactNode; canRestoreFocus?: () => boolean; onClose: () => void; dismissible?: boolean; initialFocusRef?: RefObject<HTMLElement | null> };

// 기능 : 네이티브 모달의 초점·배경 비활성·닫기와 스크롤 수명을 공통으로 관리한다.
export function Dialog({ title, description, children, footer, onClose, canRestoreFocus, className = "", dismissible = true, initialFocusRef }: DialogProps) {
  const { t } = useLocale();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const closeRef = useRef(onClose); const restoreRef = useRef(canRestoreFocus);
  const backdropPointer = useRef<number | null>(null);
  const returnFocus = useRef<Element | null>(null);
  const initialFocus = useRef(initialFocusRef);
  const composition = useInteractionComposition(titleId, () => Boolean(ref.current?.open));
  // 기능 : 모달 생명주기를 재시작하지 않고 최신 닫기 의도를 보관한다.
  useLayoutEffect(function updateCloseHandler() {
    // 기능 : 기능이 정한 저장 중 닫기 정책을 모든 닫기 경로에 동일하게 적용한다.
    closeRef.current = function closeIfAllowed() { if (dismissible) onClose(); };
    restoreRef.current = canRestoreFocus;
  }, [onClose, canRestoreFocus, dismissible]);
  // 기능 : 모달을 열고 초점과 페이지 스크롤을 모달 수명에 연결한다.
  useEffect(function openModal() {
    const dialog = ref.current;
    if (!dialog) return;
    // 이유 : StrictMode의 효과 재실행에서도 최초 진입점이 모달 제목으로 바뀌지 않게 보존한다.
    const previousFocus = returnFocus.current ?? document.activeElement; returnFocus.current = previousFocus;
    dialog.showModal();
    const unlockScroll = lockPageScroll(document.body);
    // 이유 : 제목을 먼저 읽은 후 입력으로 이동하게 하며 정적 캡처에 없는 접근성 보완이다.
    const requestedFocus = initialFocus.current?.current;
    const target = requestedFocus?.isConnected && !requestedFocus.matches(":disabled") ? requestedFocus : dialog.querySelector<HTMLElement>("[data-dialog-heading]");
    target?.focus();
    // 기능 : 종료 시 스크롤을 풀고 외부로 옮겨진 초점을 보존하며 유실된 초점만 호출 요소로 복구한다.
    return function restorePage() {
      dialog.close();
      unlockScroll();
      const active = document.activeElement;
      if ((restoreRef.current?.() ?? true) && (active === document.body || active === dialog || dialog.contains(active)) && previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);

  // 기능 : 배경에서 시작한 기본 포인터만 기록해 입력 선택 드래그와 닫기 클릭을 구분한다.
  function handlePointerDown(event: PointerEvent<HTMLDialogElement>) {
    backdropPointer.current = event.target === event.currentTarget && event.button === 0 ? event.pointerId : null;
  }
  // 기능 : 같은 포인터가 실제 배경에서 끝난 경우에만 닫기 의도를 유지한다.
  function handlePointerUp(event: PointerEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget || backdropPointer.current !== event.pointerId) backdropPointer.current = null;
  }
  // 기능 : 취소된 포인터의 닫기 의도를 폐기한다.
  function handlePointerCancel() { backdropPointer.current = null; }
  // 기능 : 배경의 단일 클릭만 닫기로 처리해 본문 축소 뒤 이어진 두 번째 클릭을 취소로 오인하지 않는다.
  function handleBackdrop(event: MouseEvent<HTMLDialogElement>) {
    const startedOnBackdrop = backdropPointer.current !== null;
    backdropPointer.current = null;
    if (startedOnBackdrop && event.detail <= 1 && event.target === event.currentTarget) closeRef.current();
  }
  // 기능 : 모달 자체의 취소만 닫기로 위임하고 내부 파일 선택창의 취소는 그대로 보존한다.
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    event.stopPropagation();
    closeRef.current();
  }
  // 기능 : 표시된 닫기 버튼은 해당 렌더의 닫기 의도를 전달해 이전 단계가 새 단계의 모달을 닫지 않게 한다.
  function handleCloseButton() {
    if (dismissible) onClose();
  }
  // 기능 : 실제 순차 초점 대상만 순환시켜 비활성·포인터 전용 요소를 건너뛰고 disclosure도 접근한다.
  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (["Enter", "Escape"].includes(event.key) && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); event.stopPropagation(); return; }
    if (event.key !== "Tab") return;
    if (event.target instanceof Element && event.target.closest("[popover]")?.matches(":popover-open")) return;
    event.stopPropagation();
    const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      'button, input, select, textarea, a[href], summary, [tabindex], [contenteditable="true"]',
    )).filter((element) =>
      (element.tabIndex >= 0 || (element.matches("summary") && !element.hasAttribute("tabindex"))) &&
      !element.matches(":disabled, input[type=hidden]") && !element.closest("[inert], [hidden]") &&
      element.getClientRects().length > 0,
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const current = document.activeElement;
    if (!first || !last) { event.preventDefault(); return; }
    if (event.shiftKey && (current === first || !focusable.some((element) => element === current))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && current === last) {
      event.preventDefault(); first.focus();
    }
  }
  return <dialog ref={ref} className={"dialog " + className} aria-labelledby={titleId}
    aria-describedby={description ? descriptionId : undefined}
    onCancel={handleCancel} onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={handlePointerCancel}
    onClick={handleBackdrop} onKeyDown={handleKeyDown} onCompositionStartCapture={composition.start} onCompositionEndCapture={composition.end}>
    <div className="dialog__surface">
      <div className="dialog__header"><LanguageSelector />
        <button type="button" className="dialog__close" aria-label={t({ key: "dialog.close" })} disabled={!dismissible} onClick={handleCloseButton}><X className="ui-icon" aria-hidden="true" size={20} strokeWidth={1.75} /></button>
      </div>
      <div className="dialog__content">
        <h2 id={titleId} tabIndex={-1} data-dialog-heading>{title}</h2>
        {description && <p id={descriptionId} className="dialog__description">{description}</p>}
        {children}
      </div>
      {footer && <div className="dialog__footer">{footer}</div>}
    </div>
  </dialog>;
}
