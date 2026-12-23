import type { Language } from "@blablascreen/ai-core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError, transcribeAudio } from "./api";
import { startCaptions } from "./captions";
import { MuteSwitch } from "./mute";
import { recognizeFrench, type RecognitionOptions } from "./recognition";
import { recordChunks, type RecorderOptions } from "./recorder";
import { newReply, toText, upsert, type Segment } from "./transcript";

vi.mock("./api", async (original) => ({
  ...(await original<typeof import("./api")>()),
  transcribeAudio: vi.fn(),
}));
vi.mock("./recorder", () => ({ recordChunks: vi.fn(async () => {}) }));
vi.mock("./recognition", () => ({
  findRecognition: () => (window as { SpeechRecognition?: unknown }).SpeechRecognition,
  recognizeFrench: vi.fn(),
}));

const transcribed = vi.mocked(transcribeAudio);
const recorder = () => vi.mocked(recordChunks).mock.calls[0]![0] as RecorderOptions;
const browser = () => vi.mocked(recognizeFrench).mock.calls[0]![1] as RecognitionOptions;

function chunk(hasSpeech = true) {
  recorder().onChunk({
    audio: new Blob(["sound"]),
    startedAt: performance.now(),
    seconds: 25,
    hasSpeech,
  });
  return vi.waitFor(() => {});
}

function start(
  language: Language,
  { isLive = true, userAgent = "Linux", maxTouchPoints = 0 } = {},
) {
  vi.stubGlobal("window", isLive ? { SpeechRecognition: class {} } : {});
  vi.stubGlobal("navigator", { userAgent, maxTouchPoints });
  let segments: Segment[] = [];
  const events = {
    onSegment: (segment: Segment) => void (segments = upsert(segments, segment)),
    onInterim: vi.fn(),
    onNotice: vi.fn(),
    onEnd: vi.fn(),
    getContext: () => "",
  };
  const mute = new MuteSwitch();
  startCaptions(language, events, mute, new AbortController().signal);
  return { events, mute, text: () => toText(segments) };
}

beforeEach(() => {
  vi.clearAllMocks();
  transcribed.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

it("replaces live French with the clean text, even when a sentence ends after the cut", async () => {
  const { text } = start("fr");
  browser().onFinal("bonjour a tous");
  expect(text()).toBe("bonjour a tous");

  browser().onInterim("on commence");
  transcribed.mockResolvedValueOnce("Bonjour à tous. On commence.");
  await chunk();
  browser().onFinal("on commence");
  expect(text()).toBe("Bonjour à tous. On commence.");

  browser().onInterim("page");
  browser().onFinal("page deux");
  expect(text()).toBe("Bonjour à tous. On commence.\npage deux");
});

it("keeps live French when the quota is spent, and sends nothing for silence", async () => {
  const { text, events } = start("fr");
  browser().onFinal("bonjour");
  transcribed.mockRejectedValueOnce(new ApiError(503));
  await chunk();
  expect(text()).toBe("bonjour");
  expect(events.onNotice).toHaveBeenLastCalledWith(expect.stringContaining("Quota"));

  await chunk(false);
  expect(transcribed).toHaveBeenCalledOnce();
});

it("records only when the browser has no live French, or when it fails on a phone", async () => {
  start("fr", { isLive: false });
  expect(recognizeFrench).not.toHaveBeenCalled();
  expect(recordChunks).toHaveBeenCalledOnce();

  vi.clearAllMocks();
  start("fr", { userAgent: "Android" });
  expect(recordChunks).not.toHaveBeenCalled();
  browser().onFailure();
  expect(recordChunks).toHaveBeenCalledOnce();
});

it("does not record next to live French on an iPad, which says it is a Mac", () => {
  start("fr", { userAgent: "Macintosh", maxTouchPoints: 5 });
  expect(recordChunks).not.toHaveBeenCalled();
  start("fr", { userAgent: "Macintosh" });
  expect(recordChunks).toHaveBeenCalledOnce();
});

it("keeps Malagasy chunks in order and marks the one that failed", async () => {
  const { text } = start("mg");
  let answerFirst: (text: string) => void = () => {};
  transcribed.mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)));
  await chunk();
  transcribed.mockResolvedValueOnce("tompoko androany");
  await chunk();
  await chunk(false);
  transcribed.mockRejectedValueOnce(new ApiError(502));
  await chunk();
  answerFirst("Salama tompoko");
  await vi.waitFor(() => expect(text()).toBe("Salama tompoko androany [passage non transcrit]"));
  expect(transcribed).toHaveBeenCalledTimes(3);
});

it("starts a new bubble after a reply on a phone, where no recording marks the cut", () => {
  const { text, events, mute } = start("fr", { userAgent: "Android" });
  browser().onFinal("vous avez une question");
  mute.set(true);
  events.onSegment(newReply("Oui.", "fr"));
  mute.set(false);
  browser().onFinal("je vous écoute");
  expect(text()).toBe("vous avez une question\nMoi : Oui.\nje vous écoute");
});
