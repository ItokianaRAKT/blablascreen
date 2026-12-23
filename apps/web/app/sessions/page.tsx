import type { Metadata } from "next";
import { SessionList } from "../../src/components/SessionList";

export const metadata: Metadata = { title: "Sessions" };

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4">
      <h1 className="sr-only">Sessions</h1>
      <SessionList />
    </div>
  );
}
