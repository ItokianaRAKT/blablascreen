"use client";

import { useEffect } from "react";

/** Lets the app open without a network. */
export function ServiceWorker() {
  useEffect(() => {
    // Absent on an insecure address, and refused by some private windows.
    const workers = navigator.serviceWorker as ServiceWorkerContainer | undefined;
    if (process.env.NODE_ENV === "production") {
      workers?.register("/sw.js").catch(() => {});
    } else {
      // Left by `pnpm start` on the same address, it would serve old files.
      workers?.getRegistration().then(
        (registration) => registration?.unregister(),
        () => {},
      );
    }
  }, []);
  return null;
}
