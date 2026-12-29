import React from "react";

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    template
  );
}

/**
 * Safely renders a localized sentence containing at most one <highlight>...</highlight>
 * span without using dangerouslySetInnerHTML.
 */
export function RichHighlight({ text }: { text: string }) {
  const start = text.indexOf("<highlight>");
  const end = text.indexOf("</highlight>");
  if (start === -1 || end === -1 || end <= start) {
    return <>{text}</>;
  }
  const before = text.slice(0, start);
  const highlighted = text.slice(start + "<highlight>".length, end);
  const after = text.slice(end + "</highlight>".length);

  return (
    <>
      {before}
      <span className="editorial-highlight">{highlighted}</span>
      {after}
    </>
  );
}
