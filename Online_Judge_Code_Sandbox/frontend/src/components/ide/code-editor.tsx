"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import type { BeforeMount, OnMount } from "@monaco-editor/react";
import { Code2 } from "lucide-react";
import { useApp } from "@/context/app-context";
import { useToast } from "@/components/ui/toast";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[340px] w-full flex-col items-center justify-center gap-2 bg-surface text-xs text-muted">
      <Code2 className="size-5 animate-pulse-soft text-primary" />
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
  const { theme } = useApp();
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
    monaco.editor.defineTheme("codejudge-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "comment", foreground: "6b768c", fontStyle: "italic" },
        { token: "keyword", foreground: "a599ff" },
        { token: "number", foreground: "f5a524" },
        { token: "string", foreground: "4ade80" },
        { token: "type", foreground: "38bdf8" },
      ],
      colors: {
        "editor.background": "#0f131c",
        "editor.foreground": "#e6e9f0",
        "editor.lineHighlightBackground": "#161c2a",
        "editorLineNumber.foreground": "#5d6679",
        "editorLineNumber.activeForeground": "#e6e9f0",
        "editor.selectionBackground": "#7c6cff38",
        "editorCursor.foreground": "#7c6cff",
        "editorIndentGuide.background1": "#232a3b",
        "editorIndentGuide.activeBackground1": "#303a50",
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
    <div className="h-[370px] w-full overflow-hidden bg-surface lg:h-[400px]">
      <MonacoEditor
        height="100%"
        language={language}
        theme={theme === "dark" ? "codejudge-dark" : "light"}
        value={value}
        beforeMount={handleBeforeMount}
        onMount={handleMount}
        onChange={(v) => onChange(v ?? "")}
        options={{
          fontSize: 13,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 4,
          lineNumbersMinChars: 3,
          padding: { top: 12, bottom: 12 },
          fontFamily: "var(--font-jetbrains), Consolas, monospace",
          fontLigatures: true,
          renderLineHighlight: "line",
        }}
      />
    </div>
  );
}
