import type { ReactNode } from "react";
import katex from "katex";

function renderMath(source: string, displayMode: boolean, key: string | number): ReactNode {
  const html = katex.renderToString(source, {
    displayMode,
    output: "htmlAndMathml",
    throwOnError: false,
    strict: "ignore",
    trust: false,
  });

  if (displayMode) {
    return <div key={key} className="my-4 overflow-x-auto text-center text-fg" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span key={key} className="text-fg" dangerouslySetInnerHTML={{ __html: html }} />;
}

function unwrapMath(token: string): { source: string; display: boolean } | null {
  if (token.startsWith("$$") && token.endsWith("$$")) {
    return { source: token.slice(2, -2), display: true };
  }
  if (token.startsWith("\\[") && token.endsWith("\\]")) {
    return { source: token.slice(2, -2), display: true };
  }
  if (token.startsWith("\\(") && token.endsWith("\\)")) {
    return { source: token.slice(2, -2), display: false };
  }
  if (token.startsWith("$") && token.endsWith("$")) {
    return { source: token.slice(1, -1), display: false };
  }
  return null;
}

function renderInline(text: string): ReactNode[] {
  const tokens = text.split(/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?:\\.|[^$\\])+?\$|\*\*[^*]+\*\*|`[^`]+`|\^\{[^}]+\})/g);
  return tokens.map((part, index) => {
    const math = unwrapMath(part);
    if (math) return renderMath(math.source, false, index);
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index} className="font-semibold text-fg">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index} className="rounded border border-line bg-bg px-1.5 py-0.5 font-mono text-xs text-primary">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith("^{") && part.endsWith("}")) {
      return <sup key={index} className="text-[0.72em] leading-none">{part.slice(2, -1)}</sup>;
    }
    return <span key={index}>{part}</span>;
  });
}

export function ProblemMarkdown({ text, className = "" }: { text: string; className?: string }) {
  const segments = text.split(/(```[^\n]*\n[\s\S]*?```)/g);
  return (
    <div className={className}>
      {segments.map((segment, index) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const code = segment.replace(/^```[^\n]*\n/, "").replace(/```$/, "");
          return <pre key={index} className="overflow-x-auto rounded-lg border border-line bg-bg p-3 font-mono text-xs leading-relaxed text-fg"><code>{code}</code></pre>;
        }
        return segment.split(/\n{2,}/).filter(Boolean).map((paragraph, paragraphIndex) => {
          const trimmed = paragraph.trim();
          const wholeBlockMath = (trimmed.startsWith("$$") && trimmed.endsWith("$$")) ||
            (trimmed.startsWith("\\[") && trimmed.endsWith("\\]"));
          if (wholeBlockMath) {
            const math = unwrapMath(trimmed);
            if (math) return renderMath(math.source, true, `${index}-${paragraphIndex}`);
          }
          return <p key={`${index}-${paragraphIndex}`} className="whitespace-pre-wrap">{renderInline(paragraph)}</p>;
        });
      })}
    </div>
  );
}
