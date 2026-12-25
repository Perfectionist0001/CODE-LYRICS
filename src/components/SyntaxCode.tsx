import { useMemo } from "react";
import { tokenizeCodeLine, Token } from "../lib/codeFormat";
import { CodeLanguage } from "../types";

interface SyntaxCodeProps {
  code: string;
  language: CodeLanguage;
  className?: string;
}

function tokenColor(type: Token["type"]): string {
  switch (type) {
    case "keyword":
      return "text-[var(--syn-keyword)]";
    case "string":
      return "text-[var(--syn-string)]";
    case "comment":
      return "text-[var(--syn-comment)] italic";
    case "ident":
      return "text-[var(--syn-ident)]";
    case "fn":
      return "text-[var(--syn-fn)]";
    case "number":
      return "text-[var(--accent)]";
    default:
      return "text-[var(--ink)]";
  }
}

export function SyntaxCode({ code, language, className = "" }: SyntaxCodeProps) {
  const tokens = useMemo(() => tokenizeCodeLine(code, language), [code, language]);

  return (
    <span className={className}>
      {tokens.map((tok, i) => (
        <span key={i} className={tokenColor(tok.type)}>
          {tok.value}
        </span>
      ))}
    </span>
  );
}
