import { toBubbles } from "@blablascreen/ai-core";
import { useState } from "react";
import { startCapture, stopCapture } from "./capture";
import { useStore } from "./store";

export function SidePanel() {
  const store = useStore();
  const [error, setError] = useState("");
  if (!store) return null;
  const { capture, sessions, settings, notice } = store;

  async function start() {
    setError("");
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    try {
      await startCapture(tab!, settings);
    } catch {
      setError("Cliquez d'abord sur l'icône BlaBlaScreen de la barre d'outils, dans cet onglet.");
    }
  }

  return (
    <main>
      <h1>BlaBlaScreen</h1>
      <button type="button" onClick={capture ? stopCapture : start}>
        {capture ? "Arrêter la capture" : "Capturer l'audio de l'onglet"}
      </button>
      <p role="status">{error || notice}</p>
      {toBubbles(sessions[0]?.segments ?? []).map(({ id, text }) => (
        <p key={id}>{text}</p>
      ))}
    </main>
  );
}
