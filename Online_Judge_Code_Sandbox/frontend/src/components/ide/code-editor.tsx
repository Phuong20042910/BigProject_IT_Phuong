"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import type { BeforeMount, OnMount } from "@monaco-editor/react";
import { Code2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";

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
  contestMode: boolean;
}

export function IdeCodeEditor({ language, value, onChange, contestMode }: IdeCodeEditorProps) {
  const { toast } = useToast();
  const contestModeRef = useRef(contestMode);
  const toastRef = useRef(toast);
  const pasteDisposableRef = useRef<{ dispose: () => void } | null>(null);

  useEffect(() => {
    contestModeRef.current = contestMode;
  }, [contestMode]);

  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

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
      if (contestModeRef.current && pastedLines >= 8) {
        toastRef.current({
          title: "LARGE_PASTE: phát hiện dán nhiều dòng code — đã gửi cảnh báo tới Giám thị",
          description: `Phát hiện dán ${pastedLines} dòng liên tiếp (dòng ${e.range.startLineNumber}–${e.range.endLineNumber}) trong chế độ đang thi.`,
          tone: "danger",
        });
      }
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
        options={{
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
