"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Lock, Send, ShieldAlert, Sparkles, User as UserIcon } from "lucide-react";
import type { Language, Problem, Verdict } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { Badge, VerdictBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getLanguageLabel } from "@/components/submissions/submission-utils";

interface ChatMessage {
  id: number;
  sender: "ai" | "user";
  text: string;
  hintTag?: string;
}

const QUICK_PROMPTS = [
  "Vì sao bài em bị TLE?",
  "Độ phức tạp tối ưu là gì?",
  "Cho em xin code đáp án",
] as const;

function generateSocraticReply(question: string, problem: Pick<Problem, "id" | "title" | "constraints" | "timeLimitMs" | "memoryLimitMb">, lastVerdict?: Verdict): { text: string; tag: string } {
  const q = question.toLowerCase();

  // Quy tắc Socratic số 1: TUYỆT ĐỐI KHÔNG đưa code lời giải hoàn chỉnh
  if (
    q.includes("code đáp án") ||
    q.includes("xin code") ||
    q.includes("giải hộ") ||
    q.includes("viết code") ||
    q.includes("full code") ||
    q.includes("lời giải hoàn chỉnh")
  ) {
    return {
      tag: "Socratic Guardrail · Từ chối giải hộ code",
      text: `Mình không thể cung cấp mã nguồn đáp án hoàn chỉnh cho bài **${problem.title}** vì theo cơ chế **Socratic AI Tutor**, việc tự tay cài đặt sẽ giúp bạn nắm chắc bản chất thuật toán hơn.\n\nThay vào đó, bạn hãy thử tự viết theo 3 câu hỏi gợi mở sau nhé:\n1. Khi duyệt tới phần tử \`a[i]\`, giá trị phần bù cần tìm là \`need = target - a[i]\`. Làm sao kiểm tra \`need\` đã xuất hiện ở các chỉ số trước đó trong $O(1)$?\n2. Trong C++/Python/Java, cấu trúc bảng băm (\`unordered_map<long long, int>\` hoặc \`dict\`) lưu cặp \`(giá trị -> vị trí 1-based)\` sẽ giúp bạn tránh vòng lặp lồng nhau như thế nào?\n3. Bạn nên kiểm tra \`need\` trong bảng băm **trước** hay **sau** khi chèn \`a[i]\` để không ghép nhầm một phần tử với chính nó?`,
    };
  }

  // Câu hỏi về TLE / quá thời gian
  if (q.includes("tle") || q.includes("quá thời gian") || q.includes("chậm") || q.includes("vòng lặp")) {
    return {
      tag: "Phân tích độ phức tạp · Gợi ý Hash Table O(1)",
      text: `Nguyên nhân chính gây **TLE (Time Limit Exceeded)** ở bài **${problem.id}** nằm ở hai vòng lặp lồng nhau \`for i ... for j\` có độ phức tạp $O(N^2)$.\n\n• Với ràng buộc \`${problem.constraints}\`, khi $N = 10^5$ thì số phép toán lên tới $\\approx 5 \\times 10^9$, vượt xa ngưỡng an toàn $\\sim 10^8$ phép toán trong **${problem.timeLimitMs / 1000}s** của Docker Sandbox.\n• **Câu hỏi gợi mở:** Ở mỗi bước \`i\`, thay vì quét lại toàn bộ các phần tử đứng sau để tìm \`target - a[i]\`, bạn có thể lưu các số đã đi qua vào bảng băm (\`unordered_map\` / Hash Table) để tra cứu phần bù trong thời gian trung bình $O(1)$ không?`,
    };
  }

  // Câu hỏi về độ phức tạp tối ưu
  if (q.includes("độ phức tạp") || q.includes("tối ưu") || q.includes("big-o") || q.includes("thuật toán")) {
    return {
      tag: "Định hướng độ phức tạp mục tiêu",
      text: `Với giới hạn \`${problem.constraints}\` trong **${problem.timeLimitMs / 1000}s** và **${problem.memoryLimitMb} MB**:\n\n• **Độ phức tạp thời gian tối ưu:** $O(N)$ trung bình nếu dùng bảng băm (\`unordered_map\` / Hash Table tra cứu $O(1)$), hoặc $O(N \\log N)$ nếu sắp xếp kèm lưu chỉ số gốc rồi dùng hai con trỏ.\n• **Độ phức tạp bộ nhớ:** $O(N)$ để lưu tối đa $N$ phần tử đã duyệt (~ vài MB, hoàn toàn nằm gọn trong giới hạn ${problem.memoryLimitMb} MB).\n\nBạn thử nghĩ xem nếu dùng \`unordered_map\`, kiểu dữ liệu của khóa nên là \`int\` hay \`long long\` khi \`|target| <= 10^9\`?`,
    };
  }

  // Phản hồi Socratic tổng quát cho câu hỏi tự do
  const verdictContext = lastVerdict ? `lần chấm gần nhất đang trả về **${lastVerdict}**` : "bạn đang phân tích hướng tiếp cận";
  return {
    tag: "Gợi ý tư duy từng bước",
    text: `Mình thấy ${verdictContext} ở bài **${problem.title}**. Thay vì sửa mò, bạn hãy kiểm tra nhanh 3 điểm mấu chốt sau:\n\n1. **Tra cứu nhanh $O(1)$:** Đã thay vòng lặp vét cạn $O(N^2)$ bằng bảng băm \`unordered_map\` / Hash Table chưa?\n2. **Kiểu dữ liệu & biên:** Tổng hoặc hiệu \`target - a[i]\` với giá trị tới $10^9$ có thể tràn \`int\` 32-bit không?\n3. **Chỉ số kết quả:** Đề bài yêu cầu in ra chỉ số đánh số từ **1** (\`i + 1\`) hay từ **0**?\n\nBạn đang phân vân nhất ở bước nào trong 3 ý trên?`,
  };
}

export function AiTutorTab({
  problem,
  language,
  code,
  lastVerdict,
  contestMode,
  onSwitchToPractice,
}: {
  problem: Pick<Problem, "id" | "title" | "constraints" | "timeLimitMs" | "memoryLimitMb">;
  language: Language;
  code: string;
  lastVerdict?: Verdict;
  contestMode: boolean;
  onSwitchToPractice: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 1,
      sender: "ai",
      hintTag: "Đã đồng bộ ngữ cảnh IDE",
      text: `Xin chào! Mình là **Socratic AI Tutor** của CodeJudge. Mình đã đọc đề bài **${problem.id} · ${problem.title}**, ràng buộc \`${problem.constraints}\` và mã nguồn bạn đang soạn.\n\nMình sẽ đặt câu hỏi gợi mở giúp bạn tự tìm ra thuật toán tối ưu chứ **không viết hộ code đáp án**. Bạn muốn cùng phân tích lỗi nào trước?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [quotaUsed, setQuotaUsed] = useState(4120);
  const [simulate, setSimulate] = useState<"OK" | "ERROR" | "QUOTA">("OK");
  const [issue, setIssue] = useState<{ message: string; prompt: string } | null>(null);

  const nextIdRef = useRef(2);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isTyping]);

  // Nếu đang bật Chế độ đang thi -> Khóa hoàn toàn AI Tutor (403 Forbidden)
  if (contestMode) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md rounded-2xl border border-danger/30 bg-danger/8 p-6 shadow-sm">
          <div className="mx-auto mb-3.5 flex size-12 items-center justify-center rounded-xl bg-danger/15 text-danger">
            <Lock className="size-6" />
          </div>
          <div className="rounded-md border border-danger/30 bg-surface px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-danger">
            403 Forbidden — POST /api/v1/ai-tutor/sessions bị chặn khi kỳ thi đang RUNNING/FROZEN
          </div>
          <h3 className="mt-3.5 text-base font-semibold text-fg">AI Tutor tự động khóa trong phòng thi</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Hệ thống phát hiện bạn đang tham gia kỳ thi <b className="text-fg">ICPC Mock Contest 2026</b>. Để đảm bảo
            công bằng học thuật tuyệt đối, API Gateway chặn mọi phiên hỏi đáp AI cho tới khi kỳ thi chuyển sang trạng
            thái <code className="font-mono text-fg">ENDED</code>.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-warning">
            <ShieldAlert className="size-3.5 shrink-0" />
            <span>Mọi yêu cầu truy cập trái phép đều được ghi vào Proctoring Audit Log.</span>
          </div>
          <Button variant="secondary" size="sm" onClick={onSwitchToPractice} className="mt-4">
            Chuyển sang Chế độ luyện tập để mở AI Tutor
          </Button>
        </div>
      </div>
    );
  }

  const sendPrompt = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;
    setIssue(null);
    if (simulate === "QUOTA" || quotaUsed >= 5000) {
      setIssue({ message: "Tổ chức đã hết lượt AI Tutor.", prompt: trimmed });
      return;
    }
    if (simulate === "ERROR") {
      setIssue({ message: "Không nhận được phản hồi. Bạn có thể thử lại.", prompt: trimmed });
      setSimulate("OK");
      return;
    }

    const userMsgId = nextIdRef.current++;
    setMessages((prev) => [...prev, { id: userMsgId, sender: "user", text: trimmed }]);
    setInput("");
    setQuotaUsed((q) => Math.min(5000, q + 1));
    setIsTyping(true);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const reply = generateSocraticReply(trimmed, problem, lastVerdict);
      const aiMsgId = nextIdRef.current++;
      setMessages((prev) => [
        ...prev,
        {
          id: aiMsgId,
          sender: "ai",
          text: reply.text,
          hintTag: reply.tag,
        },
      ]);
      setIsTyping(false);
    }, 420);
  };

  const lineCount = code.split("\n").length;

  return (
    <div className="flex h-full min-h-[460px] flex-col p-4">
      {/* Context Banner */}
      <div className="mb-3 rounded-xl border border-primary/25 bg-primary/8 p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-semibold text-primary">
            <Sparkles className="size-3.5" />
            <span>Ngữ cảnh AI Tutor đã nạp tự động</span>
          </div>
          <Badge tone="neutral" className="font-mono text-[11px]">
            Quota: {formatNumber(quotaUsed)} / 5.000
          </Badge>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted">
          <span>
            Đề bài: <b className="text-fg">{problem.id}</b>
          </span>
          <span>·</span>
          <span>
            Code hiện tại:{" "}
            <b className="text-fg">
              {getLanguageLabel(language)} ({lineCount} dòng)
            </b>
          </span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            Lỗi gần nhất:{" "}
            {lastVerdict ? <VerdictBadge verdict={lastVerdict} className="px-1.5 py-0 text-[10px]" /> : <b className="text-fg">Chưa nộp</b>}
          </span>
        </div>
      </div>

      <label className="mb-2 text-xs">Phản hồi mock <select value={simulate}
        onChange={(event) => setSimulate(event.target.value as typeof simulate)}>
        <option value="OK">Thành công</option><option value="ERROR">Lỗi kết nối một lần</option><option value="QUOTA">Hết quota</option>
      </select></label>
      {issue && <div role="alert" className="mb-2 text-sm text-warning">
        {issue.message} <Button size="sm" onClick={() => sendPrompt(issue.prompt)}>Thử lại</Button>
      </div>}
      {/* Khung hội thoại */}
      <div className="flex-1 space-y-3 overflow-y-auto rounded-xl border border-line bg-surface/60 p-3 max-h-[330px]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn("flex items-start gap-2.5 animate-fade-in", m.sender === "user" && "flex-row-reverse")}
          >
            <div
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-lg text-xs",
                m.sender === "ai" ? "bg-primary/15 text-primary" : "bg-elevated text-fg",
              )}
            >
              {m.sender === "ai" ? <Bot className="size-4" /> : <UserIcon className="size-3.5" />}
            </div>
            <div
              className={cn(
                "max-w-[86%] rounded-xl border px-3 py-2.5 text-xs leading-relaxed whitespace-pre-line",
                m.sender === "ai"
                  ? "border-line bg-card text-fg"
                  : "border-primary/35 bg-primary/15 text-fg",
              )}
            >
              {m.hintTag && (
                <div className="mb-1 font-mono text-[10px] font-medium text-primary">{m.hintTag}</div>
              )}
              <div>{m.text}</div>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-center gap-2 text-xs text-muted">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Bot className="size-4 animate-pulse-soft" />
            </div>
            <span className="rounded-lg border border-line bg-card px-3 py-1.5 text-[11px] text-muted">
              AI Tutor đang phân tích AST &amp; tạo gợi ý Socratic...
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick prompt chips */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={isTyping}
            onClick={() => sendPrompt(chip)}
            className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-fg disabled:opacity-40"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Ô nhập câu hỏi */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="mt-2.5 flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Hỏi gợi ý hướng tiếp cận, độ phức tạp hoặc trường hợp biên..."
          className="input h-9 text-xs"
        />
        <Button type="submit" variant="primary" size="md" disabled={!input.trim() || isTyping}>
          <Send className="size-3.5" />
          Gửi
        </Button>
      </form>
    </div>
  );
}
