"use client";

import { useEffect, useRef } from "react";
import { formatTime } from "../../lib/session-text";
import { toDate } from "../../lib/transcript";
import { typeset } from "../../lib/typography";
import { Icon } from "../Icon";
import { NeoButton } from "../neo";
import { useLive } from "./LiveProvider";

const NEAR_BOTTOM_PX = 80;

export function CaptionStage() {
  const { bubbles, interim, notice, isListening, setIsListening } = useLive();
  const stage = useRef<HTMLDivElement>(null);
  // Follows the speech, unless the user scrolled up to read again.
  const isFollowing = useRef(true);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const follow = () => {
      if (isFollowing.current) element.scrollTop = element.scrollHeight;
    };
    follow();
    // Its height changes when the drawer, the keyboard or the summary opens.
    const observer = new ResizeObserver(follow);
    observer.observe(element);
    return () => observer.disconnect();
  }, [bubbles, interim]);

  const isEmpty = bubbles.length === 0 && !interim;
  return (
    <section aria-label="Conversation" className="-mx-4 flex min-h-0 flex-1 flex-col gap-2">
      {notice && (
        <p
          role="status"
          className="mx-4 rounded-xl border-2 border-ink bg-surface px-3 py-2 text-sm"
        >
          {notice}
        </p>
      )}
      <div
        ref={stage}
        onScroll={({ currentTarget: { scrollHeight, scrollTop, clientHeight } }) => {
          isFollowing.current = scrollHeight - scrollTop - clientHeight < NEAR_BOTTOM_PX;
        }}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4 leading-snug"
      >
        {isEmpty &&
          (isListening ? (
            <p className="text-muted">Les paroles s'afficheront ici.</p>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <p>Posez le téléphone près de la personne qui parle.</p>
              <NeoButton tone="crimson" className="px-5!" onClick={() => setIsListening(true)}>
                <Icon name="microphone" />
                Commencer à écouter
              </NeoButton>
            </div>
          ))}
        {bubbles.map(({ id, speaker, text, isFinal, startedAt }) => {
          const time = formatTime(toDate(startedAt));
          return speaker === "me" ? (
            <div key={id} className="ml-auto flex w-fit max-w-[82%] flex-col items-end">
              <p className="-mr-[3px] -mb-[3px] flex items-center gap-1.5 rounded-t-lg bg-crimson px-2 pt-1 pb-[7px] font-display text-[0.8125rem] font-semibold text-white">
                <span>
                  Moi<span className="sr-only">, {time}</span>
                </span>
                <Icon name="volume" className="size-4" />
              </p>
              <p className="relative rounded-xl rounded-tr-none rounded-br-none border-2 border-crimson bg-blush px-3 py-2 wrap-anywhere shadow-reply">
                {typeset(`« ${text} »`)}
              </p>
            </div>
          ) : (
            <div key={id} className="w-fit max-w-[88%]">
              <p className="mb-1 text-[0.8125rem] text-muted">Interlocuteur · {time}</p>
              {/* A new key fades the better text in where the live one stood. */}
              <p
                key={String(isFinal)}
                className="w-fit rounded-xl rounded-bl-none border-2 border-ink bg-surface px-3 py-2 wrap-anywhere shadow-neo motion-safe:animate-caption"
              >
                {typeset(text)}
              </p>
            </div>
          );
        })}
        {interim && (
          <p className="w-fit max-w-[88%] rounded-xl rounded-bl-none border-2 border-ink/35 bg-surface px-3 py-2 wrap-anywhere text-muted">
            {interim}
          </p>
        )}
      </div>
    </section>
  );
}
