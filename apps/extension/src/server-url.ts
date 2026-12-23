/** Reads the address of the web app, or throws. The user's keys are sent there, so it needs HTTPS. */
export function readServerUrl(text: string): string {
  const { protocol, hostname, origin } = new URL(text.trim());
  if (protocol !== "https:" && !(protocol === "http:" && hostname === "localhost")) {
    throw new TypeError("Expected an https:// address, or http://localhost");
  }
  return origin;
}

/** Must be called right after a click. The server also accepts us by CORS, so "no" is fine. */
export const askForServer = (url: string) =>
  chrome.permissions.request({ origins: [`${url.replace(/:\d+$/, "")}/*`] }).catch(() => false);
