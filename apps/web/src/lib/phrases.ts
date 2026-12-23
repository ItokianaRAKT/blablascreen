import type { Language } from "@blablascreen/ai-core";

export const CATEGORIES = ["Quotidien", "Santé / Admin", "Travail", "Urgence"] as const;
export type Category = (typeof CATEGORIES)[number];

/** shortcut: no native speaker has reviewed the Malagasy phrases; have them checked before release. */
export const PHRASES: Record<Category, Record<Language, string>[]> = {
  Quotidien: [
    // The first three are offered to a user who has not added any.
    {
      fr: "Bonjour, je suis malentendant, pouvez-vous parler un peu plus lentement ?",
      mg: "Salama tompoko, tsy mandre tsara aho, mba mitenena moramora kokoa azafady.",
    },
    {
      fr: "Pouvez-vous me l'écrire sur mon téléphone ?",
      mg: "Mba soraty eo amin'ny findaiko azafady.",
    },
    { fr: "Merci beaucoup pour votre patience.", mg: "Misaotra betsaka amin'ny faharetanao." },
    { fr: "Pouvez-vous répéter ?", mg: "Mba avereno azafady." },
    { fr: "Combien ça coûte ?", mg: "Ohatrinona ny vidiny?" },
  ],
  "Santé / Admin": [
    { fr: "Bonjour, j'ai rendez-vous.", mg: "Salama tompoko, manana fotoana aho." },
    { fr: "Où est l'accueil, s'il vous plaît ?", mg: "Aiza ny fandraisana azafady?" },
    { fr: "J'ai besoin d'un médecin.", mg: "Mila dokotera aho." },
    { fr: "J'ai mal ici.", mg: "Marary eto aho." },
  ],
  Travail: [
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

/** The three phrases offered first: the user's own, the latest first, then the ready-made ones. */
export const topPhrases = (own: string[], language: Language): string[] =>
  [...new Set([...own, ...PHRASES.Quotidien.map((phrase) => phrase[language])])].slice(
    0,
    MAX_FAVORITES,
  );
