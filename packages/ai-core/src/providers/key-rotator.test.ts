import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { failure, mockFetch } from "../test-utils";
import { KeyRotator, NoKeyAvailableError, ProviderError } from "./key-rotator";

const withKey = (key: string) => ({ headers: { key } });
const ok = () => new Response("ok");

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup(keys: string | undefined, ...responses: Response[]) {
  const { mock, init } = mockFetch(...responses);
  const rotator = new KeyRotator("Test", keys);
  return {
    send: (model = "m") => rotator.fetch(model, "https://test", withKey),
    usedKeys: () => mock.mock.calls.map((_, i) => (init(i).headers as { key: string }).key),
  };
}

it("spreads requests over the keys, ignoring blanks and duplicates", async () => {
  const { send, usedKeys } = setup(" a, b,,a ", ok(), ok(), ok());
  await send();
  await send();
  await send();
  expect(usedKeys()).toEqual(["a", "b", "a"]);
});

it.each([
  ["a rate limit", 429, ""],
  ["a rejected key", 401, ""],
  ["a key Gemini calls invalid", 400, '{"reason":"API_KEY_INVALID"}'],
])("tries the next key after %s", async (_, status, body) => {
  const { send, usedKeys } = setup("a,b", failure(status, body), ok());
  expect((await send()).ok).toBe(true);
  expect(usedKeys()).toEqual(["a", "b"]);
});

it("skips a limited key until its retry-after has passed", async () => {
  const limited = failure(429, "", { "retry-after": "120" });
  const { send, usedKeys } = setup("a,b", limited, ok(), ok(), ok(), ok());
  await send(); // a is limited, b answers
  await send(); // b
  vi.advanceTimersByTime(119_000);
  await send(); // a's turn, still blocked: b
  vi.advanceTimersByTime(2_000);
  await send(); // b's turn
  expect(usedKeys()).toEqual(["a", "b", "b", "b", "b"]);
});

it("uses a limited key again after the delay, and at once for another model", async () => {
  const { send, usedKeys } = setup("a", failure(429), ok(), ok());
  await expect(send()).rejects.toThrow("last status 429");
  await expect(send()).rejects.toThrow(NoKeyAvailableError); // blocked: no request sent
  await send("other");
  vi.advanceTimersByTime(60_001);
  await send();
  expect(usedKeys()).toEqual(["a", "a", "a"]);
});

it("does not waste other keys on an error they would not fix", async () => {
  const { send, usedKeys } = setup("a,b", failure(500, "boom"));
  await expect(send()).rejects.toThrow(ProviderError);
  expect(usedKeys()).toEqual(["a"]);
});

it("says when no key is configured", async () => {
  await expect(setup(undefined).send()).rejects.toThrow("No API key configured for Test");
  await expect(setup(" , ").send()).rejects.toThrow("No API key configured for Test");
});

it("never puts a key in an error message", async () => {
  const { send } = setup("secret-key", failure(429));
  await expect(send()).rejects.not.toThrow("secret-key");
});
