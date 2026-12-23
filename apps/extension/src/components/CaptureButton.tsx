import { Icon, NeoButton } from "@blablascreen/ui";
import { useEffect, useState } from "react";
import { startCapture, stopCapture } from "../capture";
import type { Capture, Settings } from "../state";

const HINT = "Cliquez d'abord sur l'icône BlaBlaScreen de la barre d'outils, depuis cet onglet.";

/** The tab in front. Chrome hides its title until the user clicks our icon there. */
function useActiveTab() {
  const [tab, setTab] = useState<chrome.tabs.Tab>();
  useEffect(() => {
    const read = () =>
      void chrome.tabs.query({ active: true, currentWindow: true }).then(([next]) => setTab(next));
    const events = [chrome.tabs.onActivated, chrome.tabs.onUpdated, chrome.action.onClicked];
    read();
    for (const event of events) event.addListener(read);
    return () => events.forEach((event) => event.removeListener(read));
  }, []);
  return tab;
}

export function CaptureButton({
  capture,
  settings,
}: {
  capture: Capture | null;
  settings: Settings;
}) {
  const tab = useActiveTab();
  const [isBusy, setIsBusy] = useState(false);
  /** The tab that Chrome refused, so that the message leaves with it. */
  const [refused, setRefused] = useState<chrome.tabs.Tab>();

  async function toggle() {
    setIsBusy(true);
    setRefused(undefined);
    try {
      if (capture) await stopCapture();
      else if (tab) await startCapture(tab, settings);
    } catch (error) {
      console.error("Could not start:", error);
      setRefused(tab);
    }
    setIsBusy(false);
  }

  const detail = capture ? `Capturant : ${capture.title}` : (tab?.title ?? HINT);
  return (
    <>
      <NeoButton
        tone="crimson"
        disabled={isBusy}
        onClick={toggle}
        className="min-h-14 shrink-0 flex-col gap-0.5! py-2"
      >
        <span className="flex items-center gap-2">
          {capture ? (
            <span className="size-3.5 rounded-xs bg-white" />
          ) : (
            <Icon name="wave" className="size-4.5" />
          )}
          {capture
            ? "Arrêter la capture"
            : settings.mode === "video"
              ? "Capturer l'audio de la vidéo"
              : "Capturer l'audio de l'onglet"}
        </span>
        <span
          className={`max-w-full font-sans text-xs font-medium ${tab?.title || capture ? "truncate" : ""}`}
        >
          {detail}
        </span>
      </NeoButton>
      {refused && refused === tab && !capture && (
        <p
          role="alert"
          className="shrink-0 rounded-xl border-2 border-ink bg-surface px-3 py-2 text-sm"
        >
          Chrome n'a pas autorisé la capture de cet onglet. {HINT} Les pages internes de Chrome ne
          peuvent pas être capturées.
        </p>
      )}
    </>
  );
}
