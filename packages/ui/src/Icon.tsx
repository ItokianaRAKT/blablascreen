const PATHS = {
  back: "M20 12H4M10.5 5.5 4 12l6.5 6.5",
  bolt: "M13.5 3 5 13.5h6L10.5 21 19 10.5h-6z",
  book: "M12 6.5c-2-1.5-5-2-8.5-2v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13c-3.5 0-6.5.5-8.5 2zM12 6.5v13",
  captions: "M3.5 5.5h17v13h-17zM7 11h4M13.5 11H17M7 14.5h2M11.5 14.5H17",
  check: "m5 12.5 4.5 4.5L19 7.5",
  chevron: "m6 9 6 6 6-6",
  copy: "M9 9h11v11H9zM15 9V4H4v11h5",
  cross: "m6 6 12 12M18 6 6 18",
  download: "M12 4v11M7.5 10.5 12 15l4.5-4.5M4.5 16v4h15v-4",
  filter:
    "M4 6.5h8M16 6.5h4M14 4.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M4 12h2.5M10.5 12H20M8.5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M4 17.5h8M16 17.5h4M14 15.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  gear: "M12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4M10.4 3.5h3.2l.5 2.6 1.6.9 2.5-.9 1.6 2.8-2 1.7v1.8l2 1.7-1.6 2.8-2.5-.9-1.6.9-.5 2.6h-3.2l-.5-2.6-1.6-.9-2.5.9-1.6-2.8 2-1.7v-1.8l-2-1.7 1.6-2.8 2.5.9 1.6-.9z",
  key: "M15.5 4a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M12.3 11.7 4 20M7 17l2.5 2.5",
  lock: "M5 10.5h14v10H5zM8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2.5",
  message: "M4 4.5h16v12H9.5l-5.5 4z",
  microphone:
    "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21",
  offline:
    "M4 4l16 16M2.5 9.5A14 14 0 0 1 7 6.6M10.5 5.6A14 14 0 0 1 21.5 9.5M6 13a9 9 0 0 1 4-2.3M14.5 11a9 9 0 0 1 3.5 2M9.5 16.5a4 4 0 0 1 5 0M12 19.8v.1",
  pin: "M9 4h6l-.8 6 3.3 3.5h-11L9.8 10zM12 13.5V20.5",
  plus: "M12 5v14M5 12h14",
  reset: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M9.5 9.5l5 5M14.5 9.5l-5 5",
  save: "M4.5 4.5h12l3 3v12h-15zM8 4.5v5h7v-5M8 19.5v-6h8v6",
  screen: "M3.5 4.5h17V16h-17zM12 16v4M8 20h8",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 20 20",
  shield: "M12 3 4.5 6v5.5c0 4.5 3 8 7.5 9.5 4.5-1.5 7.5-5 7.5-9.5V6zM12 8.5v4M12 15.8v.1",
  sparkles:
    "m11 5 1.8 5.2L18 12l-5.2 1.8L11 19l-1.8-5.2L4 12l5.2-1.8zM19 3v4M17 5h4M19.5 17v3M18 18.5h3",
  stop: "M6.5 6.5h11v11h-11z",
  trash: "M4 6.5h16M9 6.5V4h6v2.5M6 6.5l1 14h10l1-14M10 10.5v6M14 10.5v6",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4.5 20.5c0-3.8 3-6 7.5-6s7.5 2.2 7.5 6",
  users:
    "M9 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M2.5 19.5c0-3.5 2.5-5.5 6.5-5.5s6.5 2 6.5 5.5M15.5 4.8a3.5 3.5 0 0 1 0 6.4M17.5 14.3c2.5.6 4 2.4 4 5.2",
  video: "M3.5 4.5h17v15h-17zM10 9v6l5-3z",
  volume: "M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6",
  wave: "M3.5 10v4M7.8 7v10M12 4v16M16.2 7v10M20.5 10v4",
};

export type IconName = keyof typeof PATHS;

/** A line icon in the color of the text around it. Decorative: the control around it needs a name. */
export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
