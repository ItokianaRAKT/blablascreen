import type { Metadata } from "next";
import { connection } from "next/server";
import { AccountCard } from "../../src/components/settings/AccountCard";
import { SettingsForm } from "../../src/components/settings/SettingsForm";
import { signInMethods } from "../../src/server/auth";

export const metadata: Metadata = { title: "Réglages" };

export default async function Page() {
  // The accounts depend on the variables of the running server, not on those of the build.
  await connection();
  return (
    <div className="space-y-3.5 p-4">
      <h1 className="sr-only">Réglages</h1>
      <AccountCard methods={signInMethods} />
      <SettingsForm />
    </div>
  );
}
