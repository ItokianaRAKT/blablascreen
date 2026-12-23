import type { Metadata } from "next";
import { PhraseBoard } from "../../src/components/PhraseBoard";

export const metadata: Metadata = { title: "Raccourcis" };

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4">
      <h1 className="text-3xl font-bold tracking-tight">Raccourcis</h1>
      <PhraseBoard />
    </div>
  );
}
