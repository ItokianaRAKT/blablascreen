import { ApiError, recordChunks, type createClient } from "@blablascreen/ai-core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { captionTab } from "./captions";
import { DEFAULT_SETTINGS, type Settings, type StoredSession } from "./state";

vi.mock("@blablascreen/ai-core", async (original) => ({
  ...(await original<typeof import("@blablascreen/ai-core")>()),
  recordChunks: vi.fn(),
}));

const summary = { title: "", bullets: ["b"], keywords: [], detectedPace: "normal" as const };
const client = { transcribeAudio: vi.fn(), summarize: vi.fn(), suggestPhrases: vi.fn() };
const recording = () => vi.mocked(recordChunks).mock.lastCall!;

function hear(startedAt: number, hasSpeech = true) {
  recording()[1].onChunk({ audio: new Blob(["sound"]), startedAt, seconds: 8, hasSpeech });
}

function start(settings: Partial<Settings> = {}) {
  const current = { ...DEFAULT_SETTINGS, ...settings };
  let session: StoredSession | undefined;
  const stopTrack = vi.fn();
  const events = {
    onChange: vi.fn(async (next: StoredSession) => void (session = next)),
    onNotice: vi.fn(async () => {}),
    onStop: vi.fn(async () => {}),
  };
  const captions = captionTab(
    { getTracks: () => [{ stop: stopTrack }] } as unknown as MediaStream,
    { tabId: 1, title: "Cours", sessionId: "s" },
    client as unknown as ReturnType<typeof createClient>,
    () => current,
    events,
  );
  return {
    captions,
    current,
    events,
    stopTrack,
    texts: () => session?.segments.map((s) => s.text),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal(
    "AudioContext",
    class {
      createMediaStreamSource = () => ({ connect: () => {} });
      close = async () => {};
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

it("keeps chunks in order, skips silence and marks the one that failed", async () => {
  const { events, texts } = start();
  let answerFirst: (text: string) => void = () => {};
  client.transcribeAudio.mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)));
  hear(0);
  hear(8_000, false);
  client.transcribeAudio.mockRejectedValueOnce(new ApiError(503));
  hear(16_000);
  await vi.waitFor(() => expect(texts()).toEqual(["", "[passage non transcrit]"]));
  expect(events.onNotice).toHaveBeenLastCalledWith(expect.stringContaining("Quota"));
  answerFirst("Bonjour");
  await vi.waitFor(() => expect(texts()).toEqual(["Bonjour", "[passage non transcrit]"]));
  expect(client.transcribeAudio).toHaveBeenCalledTimes(2);
});

it("gives the sound back at once, then waits for the last answer and sums up a meeting", async () => {
  const { captions, events, stopTrack, texts } = start();
  client.transcribeAudio.mockResolvedValue("Au revoir");
  client.summarize.mockResolvedValue(summary);
  captions.stop();
  expect(recording()[3].aborted).toBe(true);
  expect(stopTrack).toHaveBeenCalledOnce();
  expect(events.onStop).toHaveBeenCalledOnce();
  hear(0);
  await captions.finished;
  expect(texts()).toEqual(["Au revoir"]);
  expect(events.onChange.mock.lastCall![0].summary).toEqual(summary);
});

it("does not sum up what could not be transcribed", async () => {
  const { captions } = start();
  client.transcribeAudio.mockRejectedValue(new ApiError(502));
  hear(0);
  captions.stop();
  await captions.finished;
  expect(client.summarize).not.toHaveBeenCalled();
});

it("never sums up a video, and listens again in a new language", async () => {
  const { captions, current } = start({ mode: "video" });
  const first = recording();
  expect(first[1].maxMs).toBe(8_000);
  current.language = "mg";
  captions.listen();
  expect(first[3].aborted).toBe(true);
  expect(recording()[1].maxMs).toBe(4_000);

  client.transcribeAudio.mockResolvedValue("teny ".repeat(50));
  hear(0);
  captions.stop();
  await captions.finished;
  expect(client.transcribeAudio.mock.lastCall![1]).toBe("mg");
  expect(client.summarize).not.toHaveBeenCalled();
});
