import type { Metadata } from "next";
import { SessionList } from "../../src/components/SessionList";

export const metadata: Metadata = { title: "Cahier" };

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4">
      <h1 className="text-3xl font-bold tracking-tight">Cahier</h1>
      <SessionList />
    </div>
  );
}
