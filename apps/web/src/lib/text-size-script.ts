// Apart from settings.ts, whose hook cannot be imported by the server layout.
export const SETTINGS_KEY = "blablascreen-settings";

/** Runs before the first paint, so that the page does not change size once loaded. */
export const APPLY_TEXT_SIZE = `try{document.documentElement.dataset.textSize=JSON.parse(localStorage.getItem("${SETTINGS_KEY}")).textSize}catch{}`;
