import { useCallback, useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";

type UseAnchoredPopoverOptions = {
  visible: boolean;
  triggerRef: RefObject<HTMLElement | null>;
  popoverRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  maxWidthRem?: number;
  maxHeightRem?: number;
  minHeightPx?: number;
};

export function useAnchoredPopover({
  visible,
  triggerRef,
  popoverRef,
  onClose,
  maxWidthRem = 24,
  maxHeightRem = 22,
  minHeightPx = 180,
}: UseAnchoredPopoverOptions): CSSProperties | undefined {
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties | undefined>(undefined);

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || !visible) {
      setPopoverStyle(undefined);
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const maxWidth = Math.min(maxWidthRem * 16, window.innerWidth - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, window.innerWidth - maxWidth - margin));
    const spaceAbove = rect.top - margin;
    const maxHeight = Math.min(maxHeightRem * 16, Math.max(minHeightPx, spaceAbove - gap));

    setPopoverStyle({
      position: "fixed" as const,
      zIndex: 5001,
      left,
      width: maxWidth,
      bottom: window.innerHeight - rect.top + gap,
      maxHeight,
    });
  }, [maxHeightRem, maxWidthRem, minHeightPx, triggerRef, visible]);

  useLayoutEffect(() => {
    queueMicrotask(() => {
      updatePopoverPosition();
    });
  }, [updatePopoverPosition]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const onResize = () => updatePopoverPosition();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [updatePopoverPosition, visible]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        onClose();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose, popoverRef, triggerRef, visible]);

  return visible ? popoverStyle : undefined;
}
