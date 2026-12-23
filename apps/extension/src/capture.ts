import { send, type Settings } from "./state";

/** Starts to caption a tab. Rejects when Chrome refuses, mostly for want of a click on our icon. */
export async function startCapture(tab: chrome.tabs.Tab, settings: Settings): Promise<void> {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
  });
  if (contexts.length === 0) {
    // Unlike the side panel, it goes on when the user closes the panel or watches in full screen.
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: [chrome.offscreen.Reason.USER_MEDIA],
      justification: "Record the sound of the tab to caption it",
    });
  }
  const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
  const capture = { tabId: tab.id!, title: tab.title ?? "", sessionId: crypto.randomUUID() };
  const isStarted = await send({ to: "offscreen", type: "start", streamId, capture, settings });
  if (!isStarted) throw new Error("The tab could not be captured");
}

export async function stopCapture(): Promise<void> {
  const isHandled = await send({ to: "offscreen", type: "stop" });
  // The document is gone, after a crash for example, so nobody else will say it.
  if (!isHandled) await chrome.storage.session.set({ capture: null });
}
