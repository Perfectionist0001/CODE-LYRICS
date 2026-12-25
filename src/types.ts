export type CodeLanguage = "typescript" | "python" | "rust" | "glsl" | "sql";

export type VisualizerMode = "bars" | "waveform" | "radial";

export type ThemeId = "matrix" | "amber" | "ice";

export type StreamViewMode = "code" | "split" | "lyrics";

export type AppView = "studio" | "library" | "stage";

export interface LyricSegment {
  id: string;
  start: number;
  end: number;
  text: string;
  code: string;
  annotation?: string;
}

export interface TranscriptionResult {
  title: string;
  language: string;
  mood: string;
  tempoFeel: string;
  summary: string;
  codeLanguage: CodeLanguage;
  segments: LyricSegment[];
  notice: string;
  durationHint?: number;
}

export interface SavedSession {
  id: string;
  fileName: string;
  createdAt: string;
  duration: number;
  language: string;
  mood: string;
  tempoFeel: string;
  summary: string;
  codeLanguage: CodeLanguage;
  segments: LyricSegment[];
}
