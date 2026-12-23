// Apart from settings.ts, whose hook cannot be imported by the server layout.
export const SETTINGS_KEY = "blablascreen-settings";

/** Runs before the first paint, so that dark mode does not flash white. */
export const APPLY_THEME = `try{document.documentElement.dataset.theme=JSON.parse(localStorage.getItem("${SETTINGS_KEY}")).theme}catch{}`;
