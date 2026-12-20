"use client";

import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

/**
 * A menu that opens under (or over) its anchor and closes on an outside press,
 * a focus move or Escape. Arrow keys, Home and End move between its buttons.
 * `container` is a ref to the element the menu is drawn in; pass the dialog
 * the anchor sits in, because a modal dialog covers anything outside it.
 * `matchWidth` makes the menu at least as wide as its anchor.
 */
export default function AnchoredMenu({
  anchorRef, open, onClose, label, placement = "bottom", className, maxHeight, children,
  container, matchWidth = false,
}) {
  const menuRef = useRef(null);

  useLayoutEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    const anchor = anchorRef.current;
    const trigger = anchor.querySelector("button") ?? anchor;
    function position() {
      const rect = anchor.getBoundingClientRect();
      if (!rect.width || rect.bottom < 0 || rect.top > innerHeight) {
        onClose();
        return;
      }
      // Inside a dialog the menu is measured from the dialog's own corner and
      // kept within it: a dialog clips what it holds, and one that has opened
      // still carries a transform, so its corner is where fixed items start.
      const box = container?.current;
      const frame = box?.getBoundingClientRect() ?? {
        top: 0,
        left: 0,
        right: innerWidth,
        bottom: innerHeight,
      };
      const originLeft = frame.left + (box?.clientLeft ?? 0);
      const originTop = frame.top + (box?.clientTop ?? 0);
      const frameLeft = originLeft;
      const frameRight = box ? frameLeft + box.clientWidth : innerWidth;
      // Set minWidth before measuring offsetHeight so wrapped items are accounted for.
      menu.style.minWidth = matchWidth ? `${rect.width}px` : "";
      const width = Math.max(menu.offsetWidth, matchWidth ? rect.width : 0);
      const minLeft = frameLeft + 8;
      const maxLeft = Math.max(minLeft, frameRight - width - 8);
      const preferredLeft =
        rect.left + width <= frameRight - 8
          ? rect.left
          : rect.right - width;
      const clampedLeft = Math.min(maxLeft, Math.max(minLeft, preferredLeft));
      menu.style.left = `${clampedLeft - originLeft}px`;
      const above = rect.top - frame.top - 16;
      const below = frame.bottom - rect.bottom - 16;
      const top = placement === "top"
        ? above >= menu.scrollHeight || above > below
        : below < menu.scrollHeight && above > below;
      const room = Math.max(0, top ? above : below);
      menu.style.maxHeight = maxHeight ? `min(${maxHeight}, ${room}px)` : `${room}px`;
      menu.style.top = `${(top ? rect.top - menu.offsetHeight - 8 : rect.bottom + 8) - originTop}px`;
    }
    function dismiss(event) {
      if (!anchor.contains(event.target) && !menu.contains(event.target)) onClose();
    }
    position();
    const selected = menu.querySelector('[aria-checked="true"]') ?? menu.querySelector("button");
    selected?.focus({ preventScroll: true });
    selected?.scrollIntoView({ block: "nearest" });
    window.addEventListener("resize", position);
    document.addEventListener("scroll", position, true);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      window.removeEventListener("resize", position);
      document.removeEventListener("scroll", position, true);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      if (menu.contains(document.activeElement)) trigger.focus({ preventScroll: true });
    };
  }, [open, anchorRef, placement, maxHeight, onClose, container, matchWidth]);

  function navigate(event) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    const items = Array.from(event.currentTarget.querySelectorAll("button"));
    const index = items.indexOf(document.activeElement);
    const next = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index + items.length - 1) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    items[next].focus();
  }

  if (!open) return null;
  const target = container ? container.current : document.body;
  if (!target) return null;
  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={label}
      className={className}
      style={{ position: "fixed", maxWidth: "calc(100vw - 16px)", overflowY: "auto" }}
      onKeyDown={navigate}
    >
      {children}
    </div>,
    target,
  );
}
