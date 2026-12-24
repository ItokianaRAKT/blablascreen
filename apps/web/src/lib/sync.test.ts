import { expect, it } from "vitest";
import { isToSend, merge } from "./sync";

const remote = { id: "a", createdAt: 1, updatedAt: 10 };
const received = { ...remote, ownerId: "soa", isSent: true };

it("keeps what is not sent yet, unless the account has a later version", () => {
  const local = (marks: object) => ({ id: "a", createdAt: 1, ...marks });
  expect(merge(undefined, remote, "soa")).toEqual(received);
  expect(merge(local({ updatedAt: 20, isSent: true }), remote, "soa")).toEqual(received);
  expect(merge(local({ updatedAt: 5 }), remote, "soa")).toEqual(received);
  expect(merge(local({ updatedAt: 20 }), remote, "soa")).toBeUndefined();
  expect(merge(local({ updatedAt: 5, isDeleted: true }), remote, "soa")).toBeUndefined();
});

it("sends what guests saved, but nothing of another user", () => {
  const item = { id: "a", createdAt: 1 };
  expect(isToSend(item, "soa")).toBe(true);
  expect(isToSend({ ...item, ownerId: "soa" }, "soa")).toBe(true);
  expect(isToSend({ ...item, ownerId: "soa", isSent: true }, "soa")).toBe(false);
  expect(isToSend({ ...item, ownerId: "hery" }, "soa")).toBe(false);
});
