import { expect, it } from "vitest";
import { before, dropRepeated, lastSeconds, toBubbles, upsert, type Segment } from "./transcript";

const segment = (id: string, text: string, seconds = 4, overlaps = true): Segment => ({
  id,
  text,
  seconds,
  overlaps,
  isFinal: true,
});

it("replaces a segment in place, and adds a new one at the end", () => {
  const segments = upsert([segment("a", "live"), segment("b", "next")], segment("a", "clean"));
  expect(segments.map(({ text }) => text)).toEqual(["clean", "next"]);
  expect(upsert(segments, segment("c", "last")).map(({ id }) => id)).toEqual(["a", "b", "c"]);
});

it.each([
  ["Salama daholo tompoko", "tompoko, androany dia", "androany dia"],
  ["dia hianatra isika", "Hianatra isika. Eny", "Eny"],
  ["hianatra", "hianatra", ""],
  ["", "Salama", "Salama"],
  ["iray roa", "telo efatra", "telo efatra"],
])("joins %j and %j", (previous, text, expected) => {
  expect(dropRepeated(previous, text)).toBe(expected);
});

it("groups short overlapping segments, and keeps words said twice in separate recordings", () => {
  const malagasy = [
    ...["iray roa", "roa telo", "", "telo efatra"].map((text, i) => segment(`${i}`, text)),
    segment("4", "dimy", 20),
  ];
  expect(toBubbles(malagasy).map(({ text }) => text)).toEqual(["iray roa telo efatra", "dimy"]);

  const french = [segment("a", "oui", 25, false), segment("b", "oui", 25, false)];
  expect(toBubbles(french)).toHaveLength(2);
});

it("selects what was said lately, or before a segment", () => {
  const segments = ["a", "b", "c"].map((id) => segment(id, id, 10));
  const ids = (list: Segment[]) => list.map(({ id }) => id).join("");
  expect(ids(lastSeconds(segments, 15))).toBe("bc");
  expect(ids(lastSeconds(segments, 99))).toBe("abc");
  expect(ids(before(segments, "b"))).toBe("a");
  expect(ids(before(segments, "new"))).toBe("abc");
});
