import { Icon, LanguageToggle, NeoButton } from "@blablascreen/ui";
import { useState } from "react";
import { exportSession } from "../export";
import { updateSettings, useStore } from "../store";
import { CaptureButton } from "./CaptureButton";
import { MeetingMode } from "./MeetingMode";
import { SettingsView } from "./SettingsView";
import { VideoMode } from "./VideoMode";

const MODES = [
  { mode: "reunion", label: "Réunion", icon: "users" },
  { mode: "video", label: "Vidéo", icon: "video" },
] as const;

export function SidePanel() {
  const store = useStore();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isChoosing, setIsChoosing] = useState(false);
  if (!store) return null;
  const { settings, capture, sessions, notice } = store;
  // A new capture has no session until its first words, and must not show those of another one.
  const session = capture ? sessions.find(({ id }) => id === capture.sessionId) : sessions[0];
  const isVideo = settings.mode === "video";

  function save(format: "md" | "srt") {
    setIsChoosing(false);
    if (session) exportSession(session, format);
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="@container shrink-0 border-b-2 border-ink px-3.5 py-3">
        <div className="flex h-9 items-center gap-2">
          <Icon name="message" className="size-6" />
          <h1
            className={`text-[1.0625rem] font-semibold tracking-tight ${capture ? "@max-[17rem]:sr-only" : ""}`}
          >
            BlaBlaScreen
          </h1>
          <div className="ml-auto flex items-center gap-2">
            {capture && (
              <p className="flex h-7.5 items-center gap-1.5 rounded-lg bg-crimson px-2 font-display text-[0.8125rem] font-semibold text-white motion-safe:animate-listening">
                <Icon name="wave" className="size-4 motion-safe:animate-pulse" />
                Onglet<span className="sr-only"> en cours de capture</span>
              </p>
            )}
            <LanguageToggle
              language={settings.language}
              onChange={(language) => updateSettings({ language })}
            />
          </div>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3.5 pt-3.5">
        {isSettingsOpen ? (
          <SettingsView
            settings={settings}
            sessions={sessions}
            activeId={capture?.sessionId}
            onClose={() => setIsSettingsOpen(false)}
          />
        ) : (
          <>
            <div
              role="group"
              aria-label="Mode"
              className="grid shrink-0 grid-cols-2 overflow-hidden rounded-lg border-2 border-ink shadow-neo"
            >
              {MODES.map(({ mode, label, icon }) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={settings.mode === mode}
                  onClick={() => updateSettings({ mode })}
                  className="flex min-h-10 items-center justify-center gap-2 border-ink bg-surface font-semibold -outline-offset-4 first:border-r-2 aria-pressed:bg-marker"
                >
                  <Icon name={icon} />
                  {label}
                </button>
              ))}
            </div>
            <CaptureButton capture={capture} settings={settings} />
            <p
              role="status"
              className="shrink-0 rounded-xl border-2 border-ink bg-surface px-3 py-2 text-sm empty:hidden"
            >
              {notice}
            </p>
            {isVideo ? (
              <VideoMode
                settings={settings}
                session={session}
                isBlocked={capture !== null && store.isOverlayBlocked}
              />
            ) : (
              <MeetingMode session={session} pins={store.pins} isCapturing={capture !== null} />
            )}
          </>
        )}
      </main>

      {!settings.accountToken && !isSettingsOpen && !capture && session && (
        <div className="flex shrink-0 items-center gap-2.5 border-t-2 border-ink bg-surface px-3.5 py-2.5 text-sm">
          <Icon name="lock" />
          <p className="min-w-0 flex-1 leading-snug">Enregistre tes sessions dans ton compte</p>
          <NeoButton onClick={() => setIsSettingsOpen(true)} className="text-sm">
            Relier l'extension
          </NeoButton>
        </div>
      )}

      <footer className="flex shrink-0 gap-2.5 border-t-2 border-ink px-3.5 pt-3 pb-3.5">
        {isVideo && isChoosing ? (
          <>
            <NeoButton autoFocus className="flex-1" onClick={() => save("srt")}>
              .SRT
            </NeoButton>
            <NeoButton className="flex-1" onClick={() => save("md")}>
              .MD
            </NeoButton>
          </>
        ) : (
          <NeoButton
            className="flex-1"
            disabled={!session}
            onClick={() => (isVideo ? setIsChoosing(true) : save("md"))}
          >
            <Icon name="download" />
            {isVideo ? "Exporter .SRT / .MD" : "Exporter .MD"}
          </NeoButton>
        )}
        <NeoButton
          tone={isSettingsOpen ? "marker" : "surface"}
          aria-label="Réglages"
          aria-pressed={isSettingsOpen}
          className="w-11 px-0!"
          onClick={() => setIsSettingsOpen(!isSettingsOpen)}
        >
          <Icon name="gear" />
        </NeoButton>
      </footer>
    </div>
  );
}
