/** Keeps French punctuation on the line of its word: "téléphone ?" never breaks before "?". */
export const typeset = (text: string) =>
  text.replace(/ (?=[?!:;»])/g, "\u00a0").replace(/« /g, "«\u00a0");
