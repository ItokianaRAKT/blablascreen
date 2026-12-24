"use client";

import { useEffect } from "react";
import { authClient } from "../lib/auth-client";
import { onSaved } from "../lib/storage";
import { startSync, sync } from "../lib/sync";

/** Keeps the account up to date, on every page. Does nothing for guests. */
export function CloudSync() {
  const userId = authClient.useSession().data?.user.id;

  useEffect(() => {
    if (userId) void startSync(userId);
  }, [userId]);

  useEffect(() => {
    const stop = onSaved((source) => source === "user" && void sync());
    window.addEventListener("online", sync);
    return () => {
      stop();
      window.removeEventListener("online", sync);
    };
  }, []);
  return null;
}
