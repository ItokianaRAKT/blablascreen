import type { Metadata } from "next";
import { SettingsForm } from "../../src/components/settings/SettingsForm";

export const metadata: Metadata = { title: "Réglages" };

export default function Page() {
  return (
    <div className="space-y-3.5 p-4">
      <h1 className="sr-only">Réglages</h1>
      <SettingsForm />
    </div>
  );
}
