// Injected as a classic script, so it may only import types.
import type { OverlayMessage } from "./overlay";

// In a function, so that its names do not clash if the script is injected again.
(() => {
  /** Longer than a chunk and its answer, so that the text only goes away in a silence. */
  const HIDE_AFTER_MS = 12_000;
  const FOLLOW_MS = 300;
  const MIN_VIDEO_AREA = 200 * 110;

  const styles = new CSSStyleSheet();
  styles.replaceSync(`
    .caption {
      position: relative; box-sizing: border-box; max-width: 86%; padding: 0.45em 0.85em;
      border: 2px solid; border-radius: 12px; pointer-events: auto; cursor: grab;
      touch-action: none; user-select: none; text-align: center; text-wrap: balance;
      font: 600 24px/1.35 "Space Grotesk", system-ui, sans-serif; overflow-wrap: anywhere;
    }
    .caption:active { cursor: grabbing; }
    .tag {
      position: absolute; top: -13px; left: -10px; padding: 1px 8px; border-radius: 6px;
      background: #ffe600; color: #141413; font-size: 13px; text-shadow: none;
    }
  `);

  const host = document.createElement("div");
  // A popover is drawn above everything, even above a video in full screen.
  host.popover = "manual";
  const root = host.attachShadow({ mode: "closed" });
  root.adoptedStyleSheets = [styles];
  const caption = document.createElement("div");
  caption.className = "caption";
  caption.setAttribute("role", "status");
  const text = document.createElement("span");
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = "BlaBla";
  tag.ariaHidden = "true";
  caption.append(tag, text);
  root.append(caption);

  let position: OverlayMessage["position"] = "bottom";
  let shownId = "";
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let followTimer: ReturnType<typeof setInterval> | undefined;
  /** How far the user dragged the text. */
  let moved = { x: 0, y: 0 };

  /** The part of the window that the largest visible video covers, or the whole window. */
  function findArea() {
    let best = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    let bestSize = MIN_VIDEO_AREA;
    for (const video of document.querySelectorAll("video")) {
      const rect = video.getBoundingClientRect();
      const left = Math.max(rect.left, 0);
      const top = Math.max(rect.top, 0);
      const right = Math.min(rect.right, innerWidth);
      const bottom = Math.min(rect.bottom, innerHeight);
      const size = Math.max(right - left, 0) * Math.max(bottom - top, 0);
      if (size > bestSize) [best, bestSize] = [{ left, top, right, bottom }, size];
    }
    return best;
  }

  function place() {
    const { left, top, right, bottom } = findArea();
    const rules = {
      all: "initial",
      position: "fixed",
      inset: `${top}px auto auto ${left}px`,
      width: `${right - left}px`,
      height: `${bottom - top}px`,
      "box-sizing": "border-box",
      // Leaves room for the controls of the player.
      padding: position === "bottom" ? "0 0 60px" : "28px 0 0",
      display: "flex",
      "justify-content": "center",
      "align-items": position === "bottom" ? "flex-end" : "flex-start",
      "pointer-events": "none",
    };
    for (const [name, value] of Object.entries(rules)) {
      host.style.setProperty(name, value, "important");
    }
    caption.style.translate = `${moved.x}px ${moved.y}px`;
  }

  function show() {
    if (!host.isConnected) document.documentElement.append(host);
    if (!host.matches(":popover-open")) host.showPopover();
    place();
    // The page moves its video without telling anyone.
    followTimer ??= setInterval(place, FOLLOW_MS);
  }

  function hide() {
    clearTimeout(hideTimer);
    clearInterval(followTimer);
    followTimer = undefined;
    host.remove();
  }

  // What enters full screen covers the popovers that were already open.
  document.addEventListener("fullscreenchange", () => {
    moved = { x: 0, y: 0 };
    if (!host.isConnected) return;
    host.hidePopover();
    show();
  });
  addEventListener("scroll", () => host.isConnected && place(), { capture: true, passive: true });

  caption.addEventListener("pointerdown", (event) => {
    caption.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  caption.addEventListener("pointermove", (event) => {
    if (!caption.hasPointerCapture(event.pointerId)) return;
    const rect = caption.getBoundingClientRect();
    const keepIn = (by: number, start: number, end: number, size: number) =>
      Math.min(Math.max(by, -start), size - end);
    moved.x += keepIn(event.movementX, rect.left, rect.right, innerWidth);
    moved.y += keepIn(event.movementY, rect.top, rect.bottom, innerHeight);
    place();
  });
  // Otherwise a click on the text would also pause the video.
  for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick"]) {
    caption.addEventListener(type, (event) => event.stopPropagation());
  }

  chrome.runtime.onMessage.addListener((message: OverlayMessage) => {
    if (!message.caption) {
      shownId = "";
      return hide();
    }
    if (message.position !== position) moved = { x: 0, y: 0 };
    position = message.position;
    Object.assign(caption.style, message.style);
    if (message.caption.id !== shownId) {
      shownId = message.caption.id;
      text.textContent = message.caption.text;
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hide, HIDE_AFTER_MS);
      show();
    } else if (host.isConnected) place();
  });
})();
