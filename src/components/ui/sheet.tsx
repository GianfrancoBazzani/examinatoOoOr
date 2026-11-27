"use client";

import { XIcon } from "@phosphor-icons/react";
import { useEffect, useId, useRef } from "react";

// STYLE 11.12 on a <dialog> element with showModal(): the browser keeps the
// focus in the dialog, puts it in the top layer, and returns the focus to the
// element that opened it. Compact: a sheet at the bottom. Medium and wide: a
// dialog in the center.
//
// The parent owns `open`. Escape, a press on the scrim, and the close button
// call `onClose`. With `dismissible={false}` there is no close button, and
// Escape and the scrim do nothing. The content renders only while the sheet
// is open, thus each opening starts with empty fields.
export function Sheet({
  open,
  onClose,
  title,
  dismissible = true,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  dismissible?: boolean;
  children: React.ReactNode;
}): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Escape. Without dismissible the browser must not close the dialog.
  function onCancel(event: React.SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    if (dismissible) onClose();
  }

  // The browser can close a dialog on its own, for example after many presses
  // of Escape. The state of the parent must then agree.
  function onNativeClose() {
    if (!open) return;
    if (dismissible) onClose();
    else ref.current?.showModal();
  }

  // The dialog box has no padding and its children fill it, thus a press
  // whose target is the <dialog> itself is a press on the scrim. The press
  // must also start there: a text selection that ends on the scrim does not close.
  const pressOnScrim = useRef(false);
  function onPointerDown(event: React.PointerEvent<HTMLDialogElement>) {
    pressOnScrim.current = event.target === event.currentTarget;
  }
  function onClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (dismissible && pressOnScrim.current && event.target === event.currentTarget) onClose();
    pressOnScrim.current = false;
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={onCancel}
      onClose={onNativeClose}
      onPointerDown={onPointerDown}
      onClick={onClick}
      className="fixed inset-x-2 top-auto bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-40 m-0 h-fit max-h-[calc(100dvh-4rem)] w-auto max-w-none animate-sheet-in flex-col overflow-hidden rounded-panel border-0 bg-surface p-0 text-ink shadow-overlay backdrop:bg-scrim open:flex md:inset-0 md:m-auto md:max-h-[85dvh] md:w-full md:max-w-md md:animate-enter"
    >
      <div className="flex-none px-5 pb-3 pt-3 md:pt-5">
        <div aria-hidden className="mx-auto h-1.5 w-9 rounded-full bg-fill-strong md:hidden"></div>
        <div className="mt-3 flex min-h-11 items-center justify-between gap-3 md:mt-0">
          <h2 id={titleId} className="min-w-0 text-title-2">
            {title}
          </h2>
          {dismissible ? (
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="pressable grid size-11 flex-none place-items-center rounded-full bg-fill"
            >
              <XIcon aria-hidden weight="bold" size={16} />
            </button>
          ) : null}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{open ? children : null}</div>
    </dialog>
  );
}
