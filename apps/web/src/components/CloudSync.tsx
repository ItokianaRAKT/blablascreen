"use client";

import { useEffect } from "react";
import { onSaved } from "../lib/storage";
import { sync } from "../lib/sync";

/** Keeps the account up to date, on every page. Does nothing for guests. */
export function CloudSync() {
  useEffect(() => {
    void sync();
    const stop = onSaved((source) => source === "user" && void sync());
    window.addEventListener("online", sync);
    return () => {
      stop();
      window.removeEventListener("online", sync);
    };
  }, []);
  return null;
}
