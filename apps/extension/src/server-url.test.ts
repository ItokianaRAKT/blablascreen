import { expect, it } from "vitest";
import { readServerUrl } from "./server-url";

it("keeps the origin of a safe address, and refuses the others", () => {
  expect(readServerUrl(" https://blabla.example/live/ ")).toBe("https://blabla.example");
  expect(readServerUrl("http://localhost:3000/")).toBe("http://localhost:3000");
  for (const bad of [
    "",
    "blabla.example",
    "http://blabla.example",
    "http://localhost.evil.example",
  ]) {
    expect(() => readServerUrl(bad)).toThrow();
  }
});
