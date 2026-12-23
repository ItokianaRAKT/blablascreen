import type { PapiconName } from "../lib/papicons";

/** An icon in the color of the text around it. Decorative: the control around it needs a name. */
export function Papicon({ name, className = "size-6" }: { name: PapiconName; className?: string }) {
  const url = name === "microphone" ? "/microphone.svg" : `/papicons/${name}.svg`;
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-current mask-contain mask-center mask-no-repeat forced-colors:bg-[CanvasText] ${className}`}
      style={{ maskImage: `url(${url})` }}
    />
  );
}
