import type { Segment } from "@blablascreen/ai-core";
import { afterEach, expect, it, vi } from "vitest";
import { hold, isHeld, release } from "./held";

afterEach(() => vi.unstubAllGlobals());

it("gives the conversation back once", () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
    removeItem: (key: string) => void storage.delete(key),
  });
  const segments = [{ id: "a", text: "Bonjour" }] as Segment[];
  hold([]);
  expect(isHeld()).toBe(false);
  hold(segments);
  expect(isHeld()).toBe(true);
  expect(release()).toEqual(segments);
  expect(release()).toEqual([]);
});

it("holds nothing when storage is blocked, so that the browser still warns", () => {
  hold([{ id: "a" }] as Segment[]);
  expect(isHeld()).toBe(false);
});
