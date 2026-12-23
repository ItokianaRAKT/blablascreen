import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionsScreen } from "../../src/components/sessions/SessionsScreen";

export const metadata: Metadata = { title: "Sessions" };

export default function Page() {
  return (
    <>
      <h1 className="sr-only">Sessions</h1>
      <Suspense>
        <SessionsScreen />
      </Suspense>
    </>
  );
}
