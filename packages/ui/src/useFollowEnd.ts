"use client";

import { useEffect, useRef, type UIEvent } from "react";

const NEAR_END_PX = 80;

/** Keeps a list scrolled to its end when `content` changes, unless the user scrolled up to read. */
export function useFollowEnd(...content: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  const isFollowing = useRef(true);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const follow = () => {
      if (isFollowing.current) element.scrollTop = element.scrollHeight;
    };
    follow();
    // Its height changes when what surrounds it opens or closes.
    const observer = new ResizeObserver(follow);
    observer.observe(element);
    return () => observer.disconnect();
  }, content);

  const onScroll = ({ currentTarget }: UIEvent<HTMLDivElement>) => {
    const { scrollHeight, scrollTop, clientHeight } = currentTarget;
    isFollowing.current = scrollHeight - scrollTop - clientHeight < NEAR_END_PX;
  };
  return { ref, onScroll };
}
