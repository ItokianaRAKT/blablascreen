import { expect, it } from "vitest";
import { readNext, swipeTarget } from "./tabs";

it.each([
  ["/", -100, 10, "/sessions"],
  ["/settings", 100, 10, "/sessions"],
  ["/", 100, 0, undefined],
  ["/settings", -100, 0, undefined],
  ["/", -40, 0, undefined],
  ["/", -100, 80, undefined],
  ["/unknown", -100, 0, undefined],
])("swipes from %s by %i, %i to %s", (pathname, dx, dy, target) => {
  expect(swipeTarget(pathname, dx, dy)).toBe(target);
});

it("goes back only to its own tabs after signing in", () => {
  const read = (search: string) => readNext(new URLSearchParams(search));
  expect(read("next=/sessions")).toBe("/sessions");
  expect(read("next=https://evil.example")).toBeUndefined();
  expect(read("next=//evil.example")).toBeUndefined();
  expect(read("")).toBeUndefined();
});
