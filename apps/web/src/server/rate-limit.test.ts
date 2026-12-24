import { expect, it } from "vitest";
import { limit, readIp } from "./rate-limit";

const ipOf = (forwarded?: string) =>
  readIp(
    new Request("http://localhost", { headers: forwarded ? { "x-forwarded-for": forwarded } : {} }),
  );

it("trusts only the address added by the last proxy", () => {
  expect(ipOf("6.6.6.6, 1.2.3.4")).toBe("1.2.3.4");
  expect(ipOf("::ffff:1.2.3.4")).toBe("1.2.3.4");
  expect(ipOf()).toBe("unknown");
});

it("counts a whole IPv6 network as one", () => {
  expect(ipOf("2001:db8:1:2:aaaa::1")).toBe(ipOf("2001:db8:1:2:bbbb:1:2:3"));
  expect(ipOf("2001:db8::1")).toBe("2001:db8:0:0");
  expect(ipOf("2001:db8:1:2::1")).not.toBe(ipOf("2001:db8:1:3::1"));
});

it("counts in memory without a database", async () => {
  const waits = [];
  for (let i = 0; i < 61; i++) waits.push(await limit("summarize", "ip:1.2.3.4", false));
  expect(waits.slice(0, 60).every((wait) => wait === undefined)).toBe(true);
  expect(waits[60]).toBeGreaterThan(3590);
  expect(await limit("summarize", "ip:1.2.3.4", true)).toBeUndefined();
});
