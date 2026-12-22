/** Save generated content to the person's device without navigating away. */
export function downloadFile(content: Blob, fileName: string): void {
  const url = URL.createObjectURL(content);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers start reading the object URL after the click returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
