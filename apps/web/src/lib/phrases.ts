import type { Language } from "@blablascreen/ai-core";

export const CATEGORIES = ["Quotidien", "Cours / Fac", "Admin / Santé", "Urgence"] as const;
export type Category = (typeof CATEGORIES)[number];

/** shortcut: no native speaker has reviewed the Malagasy phrases; have them checked before release. */
export const PHRASES: Record<Category, Record<Language, string>[]> = {
  Quotidien: [
    {
      fr: "Bonjour, je n'entends pas bien. Pouvez-vous parler lentement, s'il vous plaît ?",
      mg: "Salama tompoko, tsy mandre tsara aho. Mba mitenena moramora azafady.",
    },
    { fr: "Pouvez-vous répéter, s'il vous plaît ?", mg: "Mba avereno azafady." },
    { fr: "Combien ça coûte ?", mg: "Ohatrinona ny vidiny?" },
    { fr: "Merci beaucoup, bonne journée !", mg: "Misaotra betsaka, mirary tontolo andro soa!" },
  ],
  "Cours / Fac": [
    { fr: "J'ai une question.", mg: "Manana fanontaniana aho." },
    {
      fr: "Pouvez-vous l'écrire au tableau, s'il vous plaît ?",
      mg: "Mba soraty eo amin'ny solaitrabe azafady.",
    },
    {
      fr: "Pouvez-vous m'envoyer le cours par écrit ?",
      mg: "Mba alefaso amiko an-tsoratra ny lesona azafady.",
    },
  ],
  "Admin / Santé": [
    { fr: "Bonjour, j'ai rendez-vous.", mg: "Salama tompoko, manana fotoana aho." },
    { fr: "Où est l'accueil, s'il vous plaît ?", mg: "Aiza ny fandraisana azafady?" },
    { fr: "J'ai besoin d'un médecin.", mg: "Mila dokotera aho." },
    { fr: "J'ai mal ici.", mg: "Marary eto aho." },
  ],
  Urgence: [
    { fr: "Aidez-moi, c'est urgent !", mg: "Vonjeo aho, maika!" },
    { fr: "Appelez une ambulance, s'il vous plaît.", mg: "Mba antsoy ny ambilansy azafady." },
    { fr: "Appelez la police, s'il vous plaît.", mg: "Mba antsoy ny polisy azafady." },
  ],
};
