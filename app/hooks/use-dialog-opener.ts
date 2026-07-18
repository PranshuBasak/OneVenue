import { useRef } from "react";

export function useDialogOpener(onOpen: () => void) {
  const returnFocusRef = useRef<HTMLElement | null>(null);

  function open(opener?: HTMLElement) {
    returnFocusRef.current =
      opener ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    onOpen();
  }

  return { open, returnFocusRef };
}
