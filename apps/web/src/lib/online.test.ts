import { afterEach, expect, it, vi } from "vitest";
import { isOnline, onNetworkChange } from "./online";

afterEach(() => vi.unstubAllGlobals());

it("tells when the network goes and comes back, until it is stopped", () => {
  const window = new EventTarget();
  const navigator = { onLine: true };
  vi.stubGlobal("window", window);
  vi.stubGlobal("navigator", navigator);
  const seen: boolean[] = [];
  const stop = onNetworkChange(() => seen.push(isOnline()));

  navigator.onLine = false;
  window.dispatchEvent(new Event("offline"));
  navigator.onLine = true;
  window.dispatchEvent(new Event("online"));
  stop();
  window.dispatchEvent(new Event("offline"));

  expect(seen).toEqual([false, true]);
});
