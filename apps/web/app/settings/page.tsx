import type { Metadata } from "next";
import { SettingsForm } from "../../src/components/SettingsForm";

export const metadata: Metadata = { title: "Réglages" };

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4">
      <h1 className="sr-only">Réglages</h1>
      <SettingsForm />
    </div>
  );
}
