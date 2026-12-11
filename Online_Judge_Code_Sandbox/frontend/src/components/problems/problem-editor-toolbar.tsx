import type { RefObject } from "react";

type EditableField = HTMLTextAreaElement | HTMLInputElement;

export function ProblemEditorToolbar({
  editorRef,
  value,
  onChange,
  compact = false,
}: {
  editorRef: RefObject<EditableField | null>;
  value: string;
  onChange: (value: string) => void;
  compact?: boolean;
}) {
  function wrapSelection(prefix: string, suffix: string, fallback: string) {
    const field = editorRef.current;
    if (!field || field.selectionStart === null || field.selectionEnd === null) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const selected = value.slice(start, end) || fallback;
    const updated = `${value.slice(0, start)}${prefix}${selected}${suffix}${value.slice(end)}`;
    onChange(updated);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  }

  function insertText(text: string) {
    const field = editorRef.current;
    if (!field || field.selectionStart === null || field.selectionEnd === null) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    onChange(`${value.slice(0, start)}${text}${value.slice(end)}`);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start + text.length, start + text.length);
    });
  }

  function insertSuperscript() {
    const field = editorRef.current;
    if (!field || field.selectionStart === null || field.selectionEnd === null) return;
    let start = field.selectionStart;
    const end = field.selectionEnd;
    let selected = value.slice(start, end);
    if (selected.startsWith("^")) selected = selected.slice(1);
    else if (start > 0 && value[start - 1] === "^") start -= 1;
    if (!selected) selected = "9";
    const updated = `${value.slice(0, start)}^{${selected}}${value.slice(end)}`;
    onChange(updated);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start + 2, start + 2 + selected.length);
    });
  }

  const buttonClass = "rounded-md border border-line px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:border-primary/50 hover:bg-primary/8 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary";

  return (
    <div aria-label="Công cụ định dạng" className="flex flex-wrap items-center gap-1.5">
      {!compact && (
        <>
          <button type="button" className={buttonClass} title="In đậm đoạn đang chọn" onClick={() => wrapSelection("**", "**", "văn bản")}>B</button>
          <button type="button" className={buttonClass} title="Định dạng code nội dòng" onClick={() => wrapSelection("`", "`", "code")}>{"</>"}</button>
          <button type="button" className={buttonClass} title="Chèn khối code" onClick={() => wrapSelection("```text\n", "\n```", "code")}>Khối code</button>
        </>
      )}
      <button type="button" className={buttonClass} title="Định dạng phần đang chọn thành số mũ" onClick={insertSuperscript}>xʸ</button>
      {[
        ["≤", "Nhỏ hơn hoặc bằng"], ["≥", "Lớn hơn hoặc bằng"], ["≠", "Khác"],
        ["×", "Nhân"], ["÷", "Chia"], ["±", "Cộng trừ"], ["√", "Căn bậc hai"],
        ["∑", "Tổng"], ["∞", "Vô cực"], ["π", "Pi"], ["→", "Mũi tên"],
      ].map(([symbol, label]) => (
        <button key={symbol} type="button" className={buttonClass} title={`Chèn ${label}`} onClick={() => insertText(symbol)}>{symbol}</button>
      ))}
      {!compact && <span className="ml-1 text-[10px] text-subtle">Chọn đoạn rồi bấm xʸ để viết số mũ</span>}
    </div>
  );
}
