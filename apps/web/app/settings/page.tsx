import type { Metadata } from "next";
import { AccountCard } from "../../src/components/settings/AccountCard";
import { SettingsForm } from "../../src/components/settings/SettingsForm";
import { signInMethods } from "../../src/server/auth";

export const metadata: Metadata = { title: "Réglages" };

// Static, so that the tab opens offline without reloading the app and losing a live conversation.
// Made again by the running server, because its variables, not those of the build, set the accounts.
export const revalidate = 60;

export default function Page() {
  return (
    <div className="space-y-3.5 p-4">
      <h1 className="sr-only">Réglages</h1>
      <AccountCard methods={signInMethods} />
      <SettingsForm />
    </div>
  );
}
