import React from "react";

/**
 * XSS-safe inline rich text renderer supporting:
 * **bold**, *italic*, and ==highlight== using pure React elements.
 */
export function RichText({
  text,
  accentColor,
}: {
  text: string;
  accentColor?: string;
}) {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|==[^=]+==)/g;
  const parts = text.split(tokenRegex);

  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return (
            <strong key={i} className="font-bold">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
          return (
            <em key={i} className="italic">
              {part.slice(1, -1)}
            </em>
          );
        }
        if (part.startsWith("==") && part.endsWith("==") && part.length > 4) {
          return (
            <mark
              key={i}
              className="rounded px-1 py-0.5 font-medium"
              style={{
                backgroundColor: accentColor ? `${accentColor}26` : "rgba(249,115,22,0.2)",
                color: "inherit",
              }}
            >
              {part.slice(2, -2)}
            </mark>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
}
