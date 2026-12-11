"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { LiveContest, LiveProblem, LiveSubmission, LiveTest } from "@/lib/api/live-api";
import { Button } from "@/components/ui/button";
import { useApiAction, useApiResource, useLiveSession } from "./live-session";

function RequestState({ loading, error, reload }: { loading: boolean; error?: string; reload: () => void }) {
  if (error) return <p role="alert">{error} <Button onClick={reload}>Tải lại</Button></p>;
  return loading ? <p>Đang tải…</p> : null;
}

export function LiveProblemList({ admin = false, review = false }: { admin?: boolean; review?: boolean }) {
  const [search, setSearch] = useState("");
  const { session } = useLiveSession();
  const { data, error, reload } = useApiResource<LiveProblem[]>(admin ? "/admin/problems" : "/problems");
  const matches = data?.filter((item) => (!review || ["IN_REVIEW", "APPROVED"].includes(item.status)) &&
    item.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const canAuthor = session?.user.roles.some((role) => ["PS", "TA", "SA"].includes(role));
  return <div className="space-y-4">
    <h1 className="text-2xl font-semibold">{review ? "Duyệt đề" : admin ? "Ngân hàng đề" : "Bài tập"}</h1>
    {admin && !review && canAuthor && <Link className="text-primary" href="/setter/new">Tạo đề</Link>}
    <label className="block">Tìm theo tên<input className="input" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
    <RequestState loading={!data} error={error} reload={reload} />
    {matches?.length === 0 && <p>Không có đề phù hợp.</p>}
    <ul className="space-y-2">{matches?.map((item) => <li className="rounded border border-line bg-card p-3" key={item.id}>
      <Link className="font-medium text-primary" href={`${admin ? "/setter" : "/problems"}/${item.id}`}>{item.title}</Link>
      <p>{item.difficulty} · {item.scoringType} {admin && "· " + item.status}</p>
    </li>)}</ul>
  </div>;
}

type RunResult = { stdout: string; stderr?: string; status: string; matched?: boolean; timeMs: number };
export function LiveProblemIde({ id, contestId }: { id: string; contestId?: string }) {
  const { api } = useLiveSession();
  const prefix = contestId ? "/contests/" + contestId : "";
  const { data: contest } = useApiResource<LiveContest>(prefix);
  const { data: entered } = useApiResource<{ contest: LiveContest; serverTime: string }>(prefix ? prefix + "/enter" : "");
  const query = useApiResource<LiveProblem>(contestId ? prefix + "/problems/" + id : "/problems/" + id);
  const [output, setOutput] = useState<RunResult>();
  const [submission, setSubmission] = useState<LiveSubmission>();
  const [seconds, setSeconds] = useState<number | null>(null);
  const action = useApiAction();
  useEffect(() => {
    if (!contest) return;
    const offset = Date.parse(contest.serverTime) - Date.now();
    const clock = setInterval(() => setSeconds(Math.max(0, Math.ceil((Date.parse(contest.endsAt) - Date.now() - offset) / 1000))), 1000);
    return () => clearInterval(clock);
  }, [contest]);
  const problem = query.data;
  if (!problem) return <RequestState loading error={query.error} reload={query.reload} />;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!problem) return;
    const fields = new FormData(event.currentTarget);
    const input = { problemId: problem.id, language: String(fields.get("language")), sourceCode: String(fields.get("sourceCode")) };
    void action.run(async () => {
      if (contestId) setSubmission(await api<LiveSubmission>("/submissions", "POST", { ...input, contestId }));
      else setOutput(await api<RunResult>("/judge/run", "POST", { ...input,
        ...(fields.get("useCustom") ? { customInput: String(fields.get("customInput")) } : { sampleIndex: Number(fields.get("sampleIndex") ?? 0) }),
      }));
    }, contestId ? "Đã nhận kết quả chấm." : "Đã chạy thử.");
  }
  return <div className="space-y-4">
    <Link className="text-primary" href={contestId ? prefix : "/problems"}>← {contestId ? "Chi tiết kỳ thi" : "Bài tập"}</Link>
    <h1 className="text-2xl font-semibold">{problem.title}</h1>
    {entered?.contest.problems && <nav className="flex gap-3">{entered.contest.problems.map((item) =>
      <Link key={item.code} href={`/problems/${item.code}?contestId=${contestId}`}>{item.code}</Link>)}</nav>}
    {contestId && <p>{seconds === 0 ? "Hết giờ" : seconds === null ? "Đang đồng bộ giờ thi…" : `Còn ${seconds} giây`}</p>}
    <div className="whitespace-pre-wrap rounded border border-line bg-card p-4">{problem.statement}<br /><br />
      Dữ liệu vào · {problem.inputDescription}<br />Dữ liệu ra · {problem.outputDescription}<br />Giới hạn · {problem.constraints}
    </div>
    {problem.testCases?.map((item, index) => <details key={index}><summary>Mẫu {index + 1}</summary>
      <pre className="whitespace-pre-wrap">{item.input}</pre><pre className="whitespace-pre-wrap">{item.output}</pre></details>)}
    <form className="space-y-3" onSubmit={submit}>
      <label className="block">Ngôn ngữ<select name="language" className="input" required>
        {problem.allowedLanguages.map((language) => <option key={language}>{language}</option>)}
      </select></label>
      <label className="block">Mã nguồn<textarea className="input min-h-64 font-mono" name="sourceCode" required maxLength={65536} /></label>
      {!contestId && <>
        <label>Mẫu chạy thử<select name="sampleIndex" className="input">
          {(problem.testCases?.length ? problem.testCases : [null]).map((_, index) => <option key={index} value={index}>Mẫu {index + 1}</option>)}
        </select></label>
        <label className="block"><input type="checkbox" name="useCustom" /> Dùng dữ liệu nhập tay</label>
        <textarea className="input" name="customInput" aria-label="Dữ liệu chạy thử" />
      </>}
      <Button type="submit" variant="primary" disabled={action.busy || Boolean(contestId && (seconds === 0 || !entered))}>{contestId ? "Nộp bài" : "Chạy thử"}</Button>
    </form>
    {action.message && <p role={action.failed ? "alert" : "status"}>{action.message}</p>}
    {output && <div><p>{output.status} · {output.timeMs} ms {output.matched != null && (output.matched ? "· Khớp mẫu" : "· Sai mẫu")}</p><pre className="whitespace-pre-wrap">{output.stdout}{output.stderr}</pre></div>}
    {submission && <div className="space-y-2">
      <p>Mã bài nộp · {submission.id}</p>
      <p>{submission.judgment?.verdict ?? "Đang chấm"} {submission.judgment?.score != null && `· ${submission.judgment.score} điểm`}</p>
      <Button disabled={action.busy} onClick={() => void action.run(async () =>
        setSubmission(await api<LiveSubmission>(prefix + "/submissions/" + submission.id)), "Đã tải lại kết quả.")}>Tải lại kết quả</Button>
    </div>}
  </div>;
}

export function LiveProblemEditor({ id }: { id: string }) {
  const isNew = id === "new";
  const { api, session } = useLiveSession();
  const router = useRouter();
  const path = "/admin/problems/" + id;
  const query = useApiResource<LiveProblem>(isNew ? "" : path);
  const tests = useApiResource<LiveTest[]>(isNew ? "" : path + "/test-cases");
  const [reference, setReference] = useState<{ status?: string; passed?: boolean }>();
  const refresh = () => { query.reload(); tests.reload(); };
  const action = useApiAction(refresh);
  const roles = session?.user.roles ?? [];
  const author = roles.some((role) => ["PS", "TA", "SA"].includes(role));
  const reviewer = roles.some((role) => ["PR", "TA", "SA"].includes(role));
  const problem = query.data;
  const editable = author && (isNew || problem?.status === "DRAFT" || problem?.status === "REJECTED");
  if (!isNew && !problem) return <RequestState loading error={query.error} reload={query.reload} />;

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const str = (key: string) => String(form.get(key) ?? "");
    void action.run(async () => {
      const result = await api<LiveProblem>(isNew ? "/admin/problems" : path, isNew ? "POST" : "PATCH", {
        title: str("title"), statement: str("statement"), inputDescription: str("inputDescription"),
        outputDescription: str("outputDescription"), constraints: str("constraints"), difficulty: str("difficulty"),
        scoringType: str("scoringType"), visibility: str("visibility"), timeLimitMs: Number(str("timeLimitMs")),
        memoryLimitMb: Number(str("memoryLimitMb")), allowedLanguages: form.getAll("allowedLanguages"),
      });
      if (isNew) router.replace("/setter/" + result.id);
    });
  }

  return <div className="space-y-5">
    <Link className="text-primary" href={author ? "/setter" : "/review"}>← Ngân hàng đề</Link>
    <h1 className="text-2xl font-semibold">{isNew ? "Tạo đề" : problem?.title} {problem?.status && `· ${problem.status}`}</h1>
    {editable ? <form onSubmit={save} className="space-y-3 rounded border border-line bg-card p-4">
      <label className="block">Tên đề<input className="input" name="title" required defaultValue={problem?.title} /></label>
      {([["statement", "Đề bài"], ["inputDescription", "Dữ liệu vào"], ["outputDescription", "Dữ liệu ra"], ["constraints", "Ràng buộc"]] as const)
        .map(([key, label]) => <label className="block" key={key}>{label}<textarea className="input" name={key} required defaultValue={problem?.[key]} /></label>)}
      <div className="grid gap-3 md:grid-cols-2">
        <label>Độ khó<select className="input" name="difficulty" defaultValue={problem?.difficulty ?? "EASY"}><option>EASY</option><option>MEDIUM</option><option>HARD</option></select></label>
        <label>Luật tính điểm<select className="input" name="scoringType" defaultValue={problem?.scoringType ?? "ACM_ICPC"}><option>ACM_ICPC</option><option>IOI</option></select></label>
        <label>Phạm vi<select className="input" name="visibility" defaultValue={problem?.visibility ?? "TENANT_PRIVATE"}><option>TENANT_PRIVATE</option><option>CONTEST_ONLY</option><option>GLOBAL_PUBLIC</option></select></label>
        <label>Giới hạn thời gian (ms)<input className="input" name="timeLimitMs" type="number" min={100} max={60000} defaultValue={problem?.timeLimitMs ?? 1000} required /></label>
        <label>Giới hạn bộ nhớ (MB)<input className="input" name="memoryLimitMb" type="number" min={16} max={4096} defaultValue={problem?.memoryLimitMb ?? 128} required /></label>
      </div>
      <fieldset><legend>Ngôn ngữ được phép</legend>{["python311", "cpp20", "node20", "java17", "go122"].map((language) =>
        <label className="mr-3" key={language}><input name="allowedLanguages" type="checkbox" value={language}
          defaultChecked={problem?.allowedLanguages.includes(language) ?? language === "python311"} /> {language}</label>)}</fieldset>
      <Button type="submit" disabled={action.busy}>Lưu đề</Button>
    </form> : <p className="whitespace-pre-wrap">{problem?.statement}</p>}
    {problem && <>
      <section className="space-y-3"><h2 className="font-semibold">Subtasks</h2>
        {problem.subtasks?.map((subtask) => <p key={subtask.id}>{subtask.name} · {subtask.maxScore} điểm
          {editable && <Button disabled={action.busy} onClick={() => void action.run(() => api(path + "/subtasks/" + subtask.id, "DELETE"))}>Xóa</Button>}</p>)}
        {editable && <form className="flex flex-wrap gap-2" onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          void action.run(() => api(path + "/subtasks", "POST", { name: fields.get("name"), maxScore: Number(fields.get("score")) }));
        }}><input className="input" name="name" aria-label="Tên subtask" required /><input className="input" name="score" aria-label="Điểm subtask" type="number" min={1} max={1000} required />
          <Button type="submit" disabled={action.busy}>Thêm subtask</Button></form>}
      </section>
      <section className="space-y-3"><h2 className="font-semibold">Test case</h2>
        {tests.error && <p role="alert">{tests.error}</p>}
        {tests.data?.map((test) => <details key={test.id}><summary>{test.visibility} · {test.id.slice(0, 8)}</summary>
          <TestForm problem={problem} test={test} editable={editable} busy={action.busy}
            save={(body) => void action.run(() => api(path + "/test-cases/" + test.id, "PUT", body))}
            remove={() => { if (window.confirm("Xóa test case này?")) void action.run(() => api(path + "/test-cases/" + test.id, "DELETE")); }} />
        </details>)}
        {editable && <TestForm problem={problem} editable busy={action.busy} save={(body) => void action.run(() => api(path + "/test-cases", "POST", body))} />}
      </section>
      <form className="space-y-2" onSubmit={(event) => {
        event.preventDefault(); const fields = new FormData(event.currentTarget);
        void action.run(async () => setReference(await api(path + "/verify-solution", "POST", {
          language: fields.get("language"), sourceCode: fields.get("sourceCode"),
        })), "Đã chạy kiểm chuẩn.");
      }}>
        <h2 className="font-semibold">Lời giải chuẩn</h2>
        <select className="input" name="language" aria-label="Ngôn ngữ kiểm chuẩn">{problem.allowedLanguages.map((lang) => <option key={lang}>{lang}</option>)}</select>
        <textarea className="input font-mono" name="sourceCode" aria-label="Mã lời giải chuẩn" required />
        <Button type="submit" disabled={action.busy}>Kiểm chuẩn</Button>
        {reference && <pre className="whitespace-pre-wrap">{JSON.stringify(reference, null, 2)}</pre>}
      </form>
      {editable && <Button disabled={action.busy} onClick={() => void action.run(() => api(path + "/submit-review", "POST"))}>Gửi duyệt</Button>}
      {reviewer && problem.status === "IN_REVIEW" && <form className="space-y-2" onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        void action.run(() => api(path + "/review", "POST", { decision: fields.get("decision"), comment: fields.get("comment") }));
      }}><textarea name="comment" className="input" aria-label="Nhận xét duyệt đề" />
        <Button type="submit" name="decision" value="APPROVE" disabled={action.busy}>Duyệt</Button>{" "}
        <Button type="submit" name="decision" value="REJECT" disabled={action.busy}>Từ chối</Button></form>}
      {problem.status === "APPROVED" && (author || reviewer) &&
        <Button disabled={action.busy} onClick={() => void action.run(() => api(path + "/publish", "POST"))}>Công bố đề</Button>}
    </>}
    {action.message && <p role={action.failed ? "alert" : "status"}>{action.message}</p>}
  </div>;
}

function TestForm({ problem, test, editable, busy, save, remove }: {
  problem: LiveProblem; test?: LiveTest; editable: boolean; busy: boolean;
  save: (body: { input: string; output: string; visibility: string; subtaskId?: string | null }) => void;
  remove?: () => void;
}) {
  return <form className="space-y-2 rounded border border-line p-3" onSubmit={(event) => {
    event.preventDefault(); const fields = new FormData(event.currentTarget);
    const subtaskId = String(fields.get("subtask") ?? "");
    save({ input: String(fields.get("input")), output: String(fields.get("output")),
      visibility: String(fields.get("visibility")), subtaskId: subtaskId || (test ? null : undefined) });
  }}>
    <label className="block">Input<textarea readOnly={!editable} name="input" className="input font-mono" defaultValue={test?.input} /></label>
    <label className="block">Expected output<textarea readOnly={!editable} name="output" className="input font-mono" defaultValue={test?.output} /></label>
    {editable && <>
      <select className="input" name="visibility" aria-label="Phạm vi test" defaultValue={test?.visibility ?? "HIDDEN"}><option>HIDDEN</option><option>SAMPLE</option></select>
      <select className="input" name="subtask" aria-label="Subtask" defaultValue={test?.subtaskId ?? ""}>
        <option value="">Không gán subtask</option>{problem.subtasks?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <Button type="submit" disabled={busy}>{test ? "Lưu test" : "Thêm test"}</Button>{" "}
      {remove && <Button disabled={busy} onClick={remove}>Xóa test</Button>}
    </>}
  </form>;
}

