"use client";

import { splitMatches, toMarkdown } from "../../lib/session-text";
import type { Session } from "../../lib/storage";
import { Icon } from "../Icon";
import { NeoButton } from "../neo";

function download(session: Session) {
  const url = URL.createObjectURL(new Blob([toMarkdown(session)], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `blablascreen-${new Date(session.createdAt).toISOString().slice(0, 10)}.md`;
  link.click();
  URL.revokeObjectURL(url);
}

export function ExportButton({ session, className }: { session: Session; className?: string }) {
  return (
    <NeoButton className={className} onClick={() => download(session)}>
      <Icon name="download" />
      Exporter .MD
    </NeoButton>
  );
}

export function Highlight({
  text,
  query,
  className = "bg-marker",
}: {
  text: string;
  query: string;
  className?: string;
}) {
  return splitMatches(text, query).map((piece, index) =>
    index % 2 ? (
      <mark key={index} className={`text-ink ${className}`}>
        {piece}
      </mark>
    ) : (
      piece
    ),
  );
}
