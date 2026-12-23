"use client";

import { type Session, splitMatches, toMarkdown } from "@blablascreen/ai-core";
import { downloadText, Icon, NeoButton } from "@blablascreen/ui";

export function ExportButton({ session, className }: { session: Session; className?: string }) {
  return (
    <NeoButton
      className={className}
      onClick={() => downloadText(toMarkdown(session), session.createdAt, "md")}
    >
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
