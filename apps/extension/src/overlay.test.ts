import type { Segment } from "@blablascreen/ai-core";
import { beforeEach, expect, it, vi } from "vitest";
import { syncOverlay } from "./overlay";
import type { Settings } from "./state";

const segment = (id: string, text: string) => ({ id, text, speaker: "other", overlaps: true });
const session = { segments: [segment("a", "un deux"), segment("b", "deux trois ?")] as Segment[] };

let local: Record<string, unknown>;
let sessionArea: Record<string, unknown>;
/** Tabs where the script listens. */
let ready: Set<number>;
const sent = vi.fn();
const inject = vi.fn();
const area = (read: () => Record<string, unknown>) => ({
  get: async (key: string) => ({ [key]: read()[key] }),
  set: async (values: object) => void Object.assign(read(), values),
});

beforeEach(() => {
  vi.resetAllMocks();
  local = { "session:s": session, settings: { mode: "video" } satisfies Partial<Settings> };
  sessionArea = { capture: { tabId: 1, sessionId: "s", title: "" } };
  ready = new Set();
  inject.mockImplementation(async ({ target }) => void ready.add(target.tabId));
  vi.stubGlobal("chrome", {
    storage: { local: area(() => local), session: area(() => sessionArea) },
    scripting: { executeScript: inject },
    tabs: {
      sendMessage: async (tabId: number, message: object) => {
        if (!ready.has(tabId)) throw new Error("Receiving end does not exist");
        sent(tabId, message);
      },
    },
  });
});

const isDone = () => vi.waitFor(() => expect(sessionArea.isOverlayBlocked).toBeDefined());

it("injects the script once, and shows the last words without repeats", async () => {
  syncOverlay({ "session:s": {} });
  syncOverlay({ settings: {} });
  await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(2));
  expect(inject).toHaveBeenCalledOnce();
  const caption = { id: "b", text: "«\u00a0trois\u00a0?\u00a0»" };
  expect(sent).toHaveBeenLastCalledWith(1, expect.objectContaining({ caption }));
});

it("leaves a meeting page alone, and says when a page refuses the subtitles", async () => {
  local.settings = { mode: "reunion" };
  syncOverlay({ settings: {} });
  await isDone();
  expect(inject).not.toHaveBeenCalled();

  local.settings = { mode: "video" };
  inject.mockRejectedValue(new Error("Cannot access contents of the page"));
  syncOverlay({ settings: {} });
  await vi.waitFor(() => expect(sessionArea.isOverlayBlocked).toBe(true));
});

it("takes the subtitles away when the capture stops", async () => {
  ready.add(1);
  sessionArea.capture = null;
  syncOverlay({ capture: { oldValue: { tabId: 1 } } });
  await vi.waitFor(() =>
    expect(sent).toHaveBeenCalledWith(1, expect.objectContaining({ caption: null })),
  );
});
