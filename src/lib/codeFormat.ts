import { CodeLanguage, LyricSegment } from "../types";

export const CODE_LANGUAGE_META: Record<
  CodeLanguage,
  { label: string; ext: string; fileName: string; commentPrefix: string }
> = {
  typescript: {
    label: "TypeScript",
    ext: "ts",
    fileName: "session.ts",
    commentPrefix: "//",
  },
  python: {
    label: "Python",
    ext: "py",
    fileName: "session.py",
    commentPrefix: "#",
  },
  rust: {
    label: "Rust",
    ext: "rs",
    fileName: "session.rs",
    commentPrefix: "//",
  },
  glsl: {
    label: "GLSL",
    ext: "glsl",
    fileName: "shader.glsl",
    commentPrefix: "//",
  },
  sql: {
    label: "SQL",
    ext: "sql",
    fileName: "memories.sql",
    commentPrefix: "--",
  },
};

export interface Token {
  type: "keyword" | "string" | "comment" | "ident" | "fn" | "number" | "plain";
  value: string;
}

const KEYWORDS = new Set([
  "const",
  "let",
  "var",
  "await",
  "async",
  "return",
  "yield",
  "if",
  "else",
  "while",
  "for",
  "from",
  "import",
  "def",
  "fn",
  "pub",
  "match",
  "true",
  "false",
  "float",
  "vec2",
  "vec3",
  "vec4",
  "void",
  "SELECT",
  "FROM",
  "WHERE",
  "INSERT",
  "INTO",
  "VALUES",
  "UPDATE",
  "SET",
  "AS",
  "AND",
  "OR",
  "ORDER",
  "BY",
  "select",
  "insert",
  "into",
  "values",
  "update",
  "set",
  "where",
  "as",
]);

/**
 * Pure, safe tokenizer that splits a line of pseudo-code into styled spans.
 * Never produces raw HTML strings.
 */
export function tokenizeCodeLine(line: string, language: CodeLanguage): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = line.length;

  while (i < n) {
    // Single-line comments
    if (
      (language === "python" && line[i] === "#") ||
      (language === "sql" && line.slice(i, i + 2) === "--") ||
      (language !== "python" && line.slice(i, i + 2) === "//")
    ) {
      tokens.push({ type: "comment", value: line.slice(i) });
      break;
    }

    // Block comment /* ... */
    if (line.slice(i, i + 2) === "/*") {
      const end = line.indexOf("*/", i + 2);
      if (end === -1) {
        tokens.push({ type: "comment", value: line.slice(i) });
        break;
      }
      tokens.push({ type: "comment", value: line.slice(i, end + 2) });
      i = end + 2;
      continue;
    }

    // Double or single quoted string literal
    if (line[i] === '"' || line[i] === "'" || line[i] === "`") {
      const quote = line[i];
      let j = i + 1;
      while (j < n) {
        if (line[j] === "\\" && j + 1 < n) {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ type: "string", value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(line[i]) && (i === 0 || !/[a-zA-Z_]/.test(line[i - 1]))) {
      let j = i + 1;
      while (j < n && /[0-9._]/.test(line[j])) j += 1;
      tokens.push({ type: "number", value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Identifiers and keywords
    if (/[a-zA-Z_]/.test(line[i])) {
      let j = i + 1;
      while (j < n && /[a-zA-Z0-9_]/.test(line[j])) j += 1;
      const word = line.slice(i, j);
      const nextChar = line[j];
      if (KEYWORDS.has(word)) {
        tokens.push({ type: "keyword", value: word });
      } else if (nextChar === "(" || nextChar === "!") {
        tokens.push({ type: "fn", value: word });
      } else if (/^memory_|^echo_|^feeling_|^pulse_|^verse_|^signal/.test(word)) {
        tokens.push({ type: "ident", value: word });
      } else {
        tokens.push({ type: "plain", value: word });
      }
      i = j;
      continue;
    }

    // Punctuation and whitespace
    tokens.push({ type: "plain", value: line[i] });
    i += 1;
  }

  return tokens;
}

export function formatCodeLine(
  line: string,
  index: number,
  language: CodeLanguage
): string {
  const clean = (line || "").replace(/\s+/g, " ").trim();
  const idx = String(index + 1).padStart(3, "0");
  const escaped = clean.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  if (!clean) {
    return `${CODE_LANGUAGE_META[language].commentPrefix} silence_${idx}`;
  }

  switch (language) {
    case "python": {
      const t = [
        `memory_${idx} = "${escaped}"`,
        `await heart.process("${escaped}")`,
        `yield echo("${escaped}")`,
        `signal.emit(${index + 1}, "${escaped}")`,
        `if feeling_${idx}:  # ${clean}`,
      ];
      return t[index % t.length];
    }
    case "rust": {
      const t = [
        `let memory_${idx} = "${escaped}";`,
        `heart.process("${escaped}").await;`,
        `emit!(signal[${index + 1}], "${escaped}");`,
        `let echo_${idx} = String::from("${escaped}");`,
        `// verse_${idx}: ${clean}`,
      ];
      return t[index % t.length];
    }
    case "glsl": {
      const t = [
        `vec3 pulse_${idx} = sampleBeat(${(index * 0.25).toFixed(2)}); // ${clean}`,
        `float echo_${idx} = sin(uTime + ${(index + 1).toFixed(1)}); // ${clean}`,
        `glow += harmony(${index + 1}) * uEnergy; // ${clean}`,
        `// [${idx}] ${clean}`,
      ];
      return t[index % t.length];
    }
    case "sql": {
      const sqlEscaped = clean.replace(/'/g, "''");
      const t = [
        `INSERT INTO memories (line_no, lyric) VALUES (${index + 1}, '${sqlEscaped}');`,
        `SELECT '${sqlEscaped}' AS echo_${idx} FROM heartbeat;`,
        `UPDATE signals SET text = '${sqlEscaped}' WHERE step = ${index + 1};`,
        `-- [${idx}] ${clean}`,
      ];
      return t[index % t.length];
    }
    default: {
      const t = [
        `const memory_${idx} = "${escaped}";`,
        `await heart.process("${escaped}");`,
        `yield echo("${escaped}");`,
        `console.log("${escaped}");`,
        `if (feeling_${idx}) return "${escaped}";`,
      ];
      return t[index % t.length];
    }
  }
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatLrcTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const hundredths = Math.floor((safe - Math.floor(safe)) * 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
}

export function formatSrtTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.floor((safe - Math.floor(safe)) * 1000);
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

export function buildSourceExport(
  title: string,
  segments: LyricSegment[],
  language: CodeLanguage
): string {
  const c = CODE_LANGUAGE_META[language].commentPrefix;
  const header = [
    `${c} Track: ${title}`,
    `${c} Lines: ${segments.length}`,
    `${c} Generated with CodeLyrics`,
    "",
  ];
  const body = segments.map(
    (s) => `${s.code}  ${c} [${formatTime(s.start)}]`
  );
  return [...header, ...body].join("\n");
}

export function buildLrcExport(title: string, segments: LyricSegment[]): string {
  const lines = [`[ti:${title}]`, ""];
  for (const s of segments) {
    lines.push(`[${formatLrcTime(s.start)}]${s.text}`);
  }
  return lines.join("\n");
}

export function buildSrtExport(segments: LyricSegment[]): string {
  return segments
    .map(
      (s, i) =>
        `${i + 1}\n${formatSrtTime(s.start)} --> ${formatSrtTime(s.end)}\n${s.text}`
    )
    .join("\n\n");
}

export function parseLrc(
  raw: string,
  language: CodeLanguage,
  fallbackDuration = 180
): LyricSegment[] {
  const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  const entries: Array<{ start: number; text: string }> = [];

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const matches = [...trimmed.matchAll(timeRegex)];
    if (matches.length === 0) continue;
    const text = trimmed.replace(timeRegex, "").trim();
    if (!text) continue;
    for (const m of matches) {
      const mins = Number(m[1]);
      const secs = Number(m[2]);
      const fracStr = m[3] || "0";
      const frac = Number(fracStr) / Math.pow(10, fracStr.length);
      entries.push({ start: Number((mins * 60 + secs + frac).toFixed(2)), text });
    }
  }

  entries.sort((a, b) => a.start - b.start);

  return entries.map((e, i) => {
    const nextStart = entries[i + 1]?.start;
    const end =
      nextStart && nextStart > e.start
        ? Number((nextStart - 0.05).toFixed(2))
        : Number(Math.min(fallbackDuration, e.start + 3.5).toFixed(2));
    return {
      id: `lrc-${i + 1}-${Math.round(e.start * 100)}`,
      start: e.start,
      end: Math.max(e.start + 0.5, end),
      text: e.text,
      code: formatCodeLine(e.text, i, language),
    };
  });
}

export function downloadTextFile(
  filename: string,
  content: string,
  mime = "text/plain;charset=utf-8"
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
