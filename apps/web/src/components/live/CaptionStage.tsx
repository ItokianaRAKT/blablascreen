"use client";

import { useEffect, useRef } from "react";
import { useSettings } from "../../lib/settings";
import { NeoButton } from "../neo";
import { Papicon } from "../Papicon";
import { useLive } from "./LiveProvider";

const SIZES = {
  M: "text-2xl leading-snug",
  L: "text-3xl leading-snug",
  XL: "text-5xl leading-tight",
};
const NEAR_BOTTOM_PX = 80;

export function CaptionStage() {
  const { bubbles, interim, notice, isListening, setIsListening } = useLive();
  const { captionSize } = useSettings();
  const stage = useRef<HTMLDivElement>(null);
  // Follows the speech, unless the user scrolled up to read again.
  const isFollowing = useRef(true);

  useEffect(() => {
    const element = stage.current;
    if (element && isFollowing.current) element.scrollTop = element.scrollHeight;
  }, [bubbles, interim, captionSize]);

  const isEmpty = bubbles.length === 0 && !interim;
  return (
    <section aria-label="Sous-titres" className="flex min-h-0 flex-1 flex-col gap-2">
      {notice && (
        <p
          role="status"
          className="rounded-xl border-2 border-ink bg-surface px-3 py-2 text-sm font-semibold"
        >
          {notice}
        </p>
      )}
      <div
        ref={stage}
        onScroll={({ currentTarget: { scrollHeight, scrollTop, clientHeight } }) => {
          isFollowing.current = scrollHeight - scrollTop - clientHeight < NEAR_BOTTOM_PX;
        }}
        className={`min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 pb-1 font-medium ${SIZES[captionSize]}`}
      >
        {isEmpty && (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center text-lg">
            {isListening ? (
              <p>Les paroles s'afficheront ici.</p>
            ) : (
              <>
                <p>Posez le téléphone près de la personne qui parle.</p>
                <NeoButton
                  tone="crimson"
                  className="flex items-center gap-2 px-6 py-3 text-xl"
                  onClick={() => setIsListening(true)}
                >
                  <Papicon name="microphone" />
                  Commencer à écouter
                </NeoButton>
              </>
            )}
          </div>
        )}
        {bubbles.map(({ id, speaker, text, isFinal }) => (
          <div
            key={id}
            className={`w-fit max-w-[92%] rounded-2xl border-2 bg-surface px-4 py-3 wrap-anywhere shadow-neo ${speaker === "me" ? "ml-auto rounded-br-none border-crimson" : "rounded-bl-none border-ink"}`}
          >
            {speaker === "me" && (
              <p className="flex items-center gap-1.5 font-display text-sm font-bold">
                <Papicon name="volume" className="size-4 text-crimson" />
                Moi
              </p>
            )}
            {/* A new key fades the better text in where the live one stood. */}
            <p key={String(isFinal)} className="motion-safe:animate-caption">
              {text}
            </p>
          </div>
        ))}
        {interim && <p className="px-4 wrap-anywhere text-ink/65">{interim}</p>}
      </div>
    </section>
  );
}
