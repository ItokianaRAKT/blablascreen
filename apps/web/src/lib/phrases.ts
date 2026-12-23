import type { Language } from "@blablascreen/ai-core";

export const CATEGORIES = ["Quotidien", "Santé/Admin", "Travail/Réunion", "Urgence"] as const;
export type Category = (typeof CATEGORIES)[number];

/** shortcut: no native speaker has reviewed the Malagasy phrases; have them checked before release. */
export const PHRASES: Record<Category, Record<Language, string>[]> = {
  Quotidien: [
    // The first three are the favorites of a user who has not chosen any.
    { fr: "Pouvez-vous répéter ?", mg: "Mba avereno azafady." },
    { fr: "Merci beaucoup !", mg: "Misaotra betsaka!" },
    {
      fr: "Je n'entends pas bien. Parlez lentement, s'il vous plaît.",
      mg: "Tsy mandre tsara aho. Mba mitenena moramora azafady.",
    },
    { fr: "Combien ça coûte ?", mg: "Ohatrinona ny vidiny?" },
  ],
  "Santé/Admin": [
    { fr: "Bonjour, j'ai rendez-vous.", mg: "Salama tompoko, manana fotoana aho." },
    { fr: "Où est l'accueil, s'il vous plaît ?", mg: "Aiza ny fandraisana azafady?" },
    { fr: "J'ai besoin d'un médecin.", mg: "Mila dokotera aho." },
    { fr: "J'ai mal ici.", mg: "Marary eto aho." },
  ],
  "Travail/Réunion": [
    { fr: "J'ai une question.", mg: "Manana fanontaniana aho." },
    { fr: "Une personne à la fois, s'il vous plaît.", mg: "Mba mitenena tsirairay azafady." },
    {
      fr: "Pouvez-vous l'écrire au tableau, s'il vous plaît ?",
      mg: "Mba soraty eo amin'ny solaitrabe azafady.",
    },
    {
      fr: "Pouvez-vous m'envoyer le compte rendu par écrit ?",
      mg: "Mba alefaso amiko an-tsoratra ny tatitra azafady.",
    },
  ],
  Urgence: [
    { fr: "Aidez-moi, c'est urgent !", mg: "Vonjeo aho, maika!" },
    { fr: "Appelez une ambulance, s'il vous plaît.", mg: "Mba antsoy ny ambilansy azafady." },
    { fr: "Appelez la police, s'il vous plaît.", mg: "Mba antsoy ny polisy azafady." },
  ],
};

const MAX_FAVORITES = 3;

/** The three phrases offered first: starred ones that still exist, then the default ones. */
export function topPhrases(favorites: string[], custom: string[], language: Language): string[] {
  const texts = (phrases: Record<Language, string>[]) => phrases.map((phrase) => phrase[language]);
  const available = new Set([...custom, ...texts(CATEGORIES.flatMap((name) => PHRASES[name]))]);
  const starred = favorites.filter((text) => available.has(text));
  return [...new Set([...starred, ...texts(PHRASES.Quotidien)])].slice(0, MAX_FAVORITES);
}
