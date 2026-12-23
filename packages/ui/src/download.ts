/** Offers a text file, named after the day of `at`. */
export function downloadText(text: string, at: number, extension: "md" | "srt") {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `blablascreen-${new Date(at).toISOString().slice(0, 10)}.${extension}`;
  link.click();
  URL.revokeObjectURL(url);
}
