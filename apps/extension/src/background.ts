import { syncOverlay } from "./overlay";
import { sessionKey, type Message } from "./state";

// With openPanelOnActionClick, Chrome opens the panel without telling us. This way the click also
// grants activeTab, which tab capture needs.
void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
// Content scripts must not read the API keys.
void chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });

chrome.action.onClicked.addListener(({ windowId }) => void chrome.sidePanel.open({ windowId }));

chrome.storage.onChanged.addListener(syncOverlay);

/** The offscreen document has no access to chrome.storage, so it asks for each write. */
async function write(message: Message & { to: "background" }) {
  if (message.type === "capture") await chrome.storage.session.set({ capture: message.capture });
  if (message.type === "notice") await chrome.storage.session.set({ notice: message.notice });
  if (message.type === "session") {
    const { session } = message;
    await chrome.storage.local.set({ [sessionKey(session.id)]: session });
  }
}

chrome.runtime.onMessage.addListener((message: Message, _sender, respond) => {
  if (message.to !== "background") return;
  write(message).then(
    () => respond(true),
    (error: unknown) => {
      console.error("Could not save:", error);
      void chrome.storage.session.set({
        notice: "La session ne peut plus être enregistrée. Exportez-la, puis libérez de la place.",
      });
      respond(false);
    },
  );
  return true;
});
