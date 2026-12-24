import { useSyncExternalStore } from "react";

export function onNetworkChange(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export const isOnline = () => navigator.onLine;

/** False only when the device itself has no network. */
export const useIsOnline = () => useSyncExternalStore(onNetworkChange, isOnline, () => true);
