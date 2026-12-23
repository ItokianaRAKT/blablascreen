import { createClient } from "@blablascreen/ai-core";
import { captionTab, type TabCaptions } from "./captions";
import { DEFAULT_SETTINGS, send, type Capture, type Message, type Settings } from "./state";

let settings = DEFAULT_SETTINGS;
let current: TabCaptions | undefined;
/** Captures that still listen or wait for an answer. */
let unfinished = 0;

const client = createClient(() => settings);

/** Chrome only: turns the id given by chrome.tabCapture into a stream. */
const openTab = (streamId: string) =>
  navigator.mediaDevices.getUserMedia({
    audio: { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: streamId } },
  } as MediaStreamConstraints);

async function start(streamId: string, capture: Capture) {
  unfinished++;
  try {
    current?.stop();
    const stream = await openTab(streamId);
    const captions = captionTab(stream, capture, client, () => settings, {
      onChange: (session) => send({ to: "background", type: "session", session }),
      onNotice: (notice) => send({ to: "background", type: "notice", notice }),
      onStop: async () => {
        if (current !== captions) return;
        current = undefined;
        await send({ to: "background", type: "capture", capture: null });
      },
    });
    current = captions;
    void captions.finished.then(finish);
    await send({ to: "background", type: "notice", notice: "" });
    await send({ to: "background", type: "capture", capture });
    return true;
  } catch (error) {
    console.error("Could not capture the tab:", error);
    finish();
    return false;
  }
}

function finish() {
  // A document with nothing left to do only costs memory.
  if (--unfinished === 0) window.close();
}

chrome.runtime.onMessage.addListener((message: Message, _sender, respond) => {
  if (message.to !== "offscreen") return;
  if (message.type === "start") {
    settings = message.settings;
    void start(message.streamId, message.capture).then(respond);
    return true;
  }
  if (message.type === "settings") changeSettings(message.settings);
  if (message.type === "stop") current?.stop();
  respond(true);
});

function changeSettings(next: Settings) {
  const isNewLanguage = next.language !== settings.language;
  settings = next;
  if (isNewLanguage) current?.listen();
}
