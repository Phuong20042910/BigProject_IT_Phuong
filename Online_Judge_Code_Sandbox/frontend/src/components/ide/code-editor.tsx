"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import type { BeforeMount, OnMount } from "@monaco-editor/react";
import { Code2 } from "lucide-react";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[380px] w-full flex-col items-center justify-center gap-2 bg-[#0f1922] text-xs text-slate-400">
      <Code2 className="size-5 animate-pulse-soft text-[#14a882]" />
      <span>Đang khởi tạo trình soạn thảo Monaco IDE...</span>
    </div>
  ),
});

export interface IdeCodeEditorProps {
  language: string;
  value: string;
  onChange: (nextValue: string) => void;
  onLargePaste?: (lines: number) => void;
  readOnly?: boolean;
}

export function IdeCodeEditor({ language, value, onChange, onLargePaste, readOnly }: IdeCodeEditorProps) {
  const onPasteRef = useRef(onLargePaste);
  const pasteDisposableRef = useRef<{ dispose: () => void } | null>(null);
  useEffect(() => { onPasteRef.current = onLargePaste; }, [onLargePaste]);

  useEffect(() => {
    return () => {
      pasteDisposableRef.current?.dispose();
      pasteDisposableRef.current = null;
    };
  }, []);

  const handleBeforeMount: BeforeMount = (monaco) => {
    monaco.editor.defineTheme("codespace-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "comment", foreground: "64748b", fontStyle: "italic" },
        { token: "keyword", foreground: "5eead4" },
        { token: "number", foreground: "fbbf24" },
        { token: "string", foreground: "86efac" },
        { token: "type", foreground: "38bdf8" },
      ],
      colors: {
        "editor.background": "#0f1922",
        "editor.foreground": "#e2e8f0",
        "editor.lineHighlightBackground": "#162432",
        "editorLineNumber.foreground": "#4b6275",
        "editorLineNumber.activeForeground": "#cbd5e1",
        "editor.selectionBackground": "#0d8a6a44",
        "editorCursor.foreground": "#14a882",
        "editorIndentGuide.background1": "#1c2c3b",
        "editorIndentGuide.activeBackground1": "#294156",
      },
    });
  };

  const handleMount: OnMount = (editor) => {
    pasteDisposableRef.current?.dispose();
    pasteDisposableRef.current = editor.onDidPaste((e) => {
      const pastedLines = e.range.endLineNumber - e.range.startLineNumber + 1;
      if (pastedLines >= 8) onPasteRef.current?.(pastedLines);
    });
  };

  return (
    <div className="h-[400px] w-full overflow-hidden bg-[#0f1922] lg:h-[430px]">
      <MonacoEditor
        height="100%"
        language={language}
        theme="codespace-dark"
        value={value}
        beforeMount={handleBeforeMount}
        onMount={handleMount}
        onChange={(v) => onChange(v ?? "")}
        loading={<textarea
          className="h-full w-full resize-none bg-[#0f1922] p-4 font-mono text-sm text-slate-100"
          aria-label="Mã nguồn"
          spellCheck={false}
          readOnly={readOnly}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onPaste={(event) => {
            const lines = event.clipboardData.getData("text").split("\n").length;
            if (lines >= 8) onLargePaste?.(lines);
          }}
        />}
        options={{
          readOnly,
          fontSize: 13.5,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 4,
          lineNumbersMinChars: 3,
          padding: { top: 14, bottom: 14 },
          fontFamily: "var(--font-jetbrains), Consolas, monospace",
          fontLigatures: true,
          renderLineHighlight: "line",
        }}
      />
    </div>
  );
}
