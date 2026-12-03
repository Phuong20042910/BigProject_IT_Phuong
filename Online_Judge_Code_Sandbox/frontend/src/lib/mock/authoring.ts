import type {
  Difficulty,
  Language,
  ProblemStatus,
  ProblemVisibility,
  ScoringType,
  Subtask,
} from "../types";

/* =========================================================
   1. Dữ liệu Bảng xếp hạng chuẩn IOI (Subtask Max Aggregation)
   ========================================================= */

export interface IoiProblemMeta {
  id: string;
  code: string;
  title: string;
  maxPoints: number;
  subtaskMax: number[];
}

export interface IoiContestantEntry {
  userId: string;
  name: string;
  department: string;
  submissionsCount: number;
  /** Điểm chính thức (đã lấy max từng subtask qua mọi lần nộp) cho từng bài */
  problemScores: Record<
    string,
    {
      subtasks: number[];
      total: number;
      attempts: number;
      mergedFromMultiple?: boolean;
    }
  >;
}

export const IOI_PROBLEMS_META: IoiProblemMeta[] = [
  {
    id: "P002",
    code: "Bài 1",
    title: "Đường đi ngắn nhất",
    maxPoints: 100,
    subtaskMax: [20, 30, 50],
  },
  {
    id: "P003",
    code: "Bài 2",
    title: "Dãy con tăng dài nhất",
    maxPoints: 100,
    subtaskMax: [40, 60],
  },
  {
    id: "P006",
    code: "Bài 3",
    title: "Truy vấn đoạn",
    maxPoints: 100,
    subtaskMax: [15, 35, 50],
  },
];

export const IOI_LEADERBOARD: IoiContestantEntry[] = [
  {
    userId: "u_dung",
    name: "Phạm Đức Dũng",
    department: "K68 · IT3",
    submissionsCount: 7,
    problemScores: {
      P002: { subtasks: [20, 30, 50], total: 100, attempts: 2 },
      P003: { subtasks: [40, 60], total: 100, attempts: 2 },
      P006: { subtasks: [15, 35, 50], total: 100, attempts: 3 },
    },
  },
  {
    userId: "u_chi",
    name: "Lê Minh Chi",
    department: "K68 · IT1",
    submissionsCount: 6,
    problemScores: {
      P002: { subtasks: [20, 30, 50], total: 100, attempts: 2, mergedFromMultiple: true },
      P003: { subtasks: [40, 60], total: 100, attempts: 1 },
      P006: { subtasks: [15, 35, 0], total: 50, attempts: 3 },
    },
  },
  {
    userId: "u_an",
    name: "Nguyễn Văn An",
    department: "K68 · IT1",
    submissionsCount: 8,
    problemScores: {
      P002: { subtasks: [20, 30, 0], total: 50, attempts: 3 },
      P003: { subtasks: [40, 60], total: 100, attempts: 2 },
      P006: { subtasks: [15, 35, 50], total: 100, attempts: 3, mergedFromMultiple: true },
    },
  },
  {
    userId: "u_binh",
    name: "Trần Thị Bình",
    department: "K68 · IT2",
    submissionsCount: 5,
    problemScores: {
      P002: { subtasks: [20, 30, 0], total: 50, attempts: 2 },
      P003: { subtasks: [40, 60], total: 100, attempts: 1 },
      P006: { subtasks: [15, 35, 0], total: 50, attempts: 2 },
    },
  },
  {
    userId: "u_giang",
    name: "Vũ Hương Giang",
    department: "K68 · IT2",
    submissionsCount: 4,
    problemScores: {
      P002: { subtasks: [20, 0, 0], total: 20, attempts: 1 },
      P003: { subtasks: [40, 0], total: 40, attempts: 1 },
      P006: { subtasks: [15, 35, 0], total: 50, attempts: 2 },
    },
  },
];

/* =========================================================
   2. Dữ liệu Soạn đề & Test case (Problem Setter)
   ========================================================= */

export const VISIBILITY_META: Record<
  ProblemVisibility,
  { label: string; badge: string; description: string }
> = {
  GLOBAL_PUBLIC: {
    label: "Công khai toàn nền tảng (GLOBAL_PUBLIC)",
    badge: "Công khai",
    description: "Hiển thị trên kho bài tập chung cho mọi tổ chức sau khi Hội đồng phê duyệt.",
  },
  TENANT_PRIVATE: {
    label: "Nội bộ tổ chức (TENANT_PRIVATE)",
    badge: "Nội bộ Tenant",
    description: "Chỉ sinh viên / ứng viên thuộc subdomain tổ chức hiện tại được phép truy cập.",
  },
  CONTEST_ONLY: {
    label: "Khóa riêng cho kỳ thi (CONTEST_ONLY)",
    badge: "Chỉ kỳ thi",
    description: "Ẩn tuyệt đối khỏi danh sách luyện tập; chỉ mở khi kỳ thi chuyển sang RUNNING.",
  },
};

export interface LanguageMultiplierInfo {
  id: Language;
  label: string;
  timeMultiplier: number;
  memoryBonusMb: number;
  reason: string;
}

export const LANGUAGE_MULTIPLIERS: LanguageMultiplierInfo[] = [
  {
    id: "cpp20",
    label: "C++20 (GCC 12)",
    timeMultiplier: 1.0,
    memoryBonusMb: 0,
    reason: "Chuẩn tham chiếu gốc (C++ ×1.0)",
  },
  {
    id: "go122",
    label: "Go 1.22",
    timeMultiplier: 1.5,
    memoryBonusMb: 64,
    reason: "Bù chi phí Goroutine scheduler & GC",
  },
  {
    id: "java17",
    label: "Java 17 (OpenJDK)",
    timeMultiplier: 2.0,
    memoryBonusMb: 128,
    reason: "Bù thời gian khởi tạo JVM & JIT (Java ×2.0)",
  },
  {
    id: "node20",
    label: "Node.js 20 (V8)",
    timeMultiplier: 2.5,
    memoryBonusMb: 128,
    reason: "Bù biên dịch động V8 JIT",
  },
  {
    id: "python311",
    label: "Python 3.11",
    timeMultiplier: 3.0,
    memoryBonusMb: 64,
    reason: "Bù vòng lặp thông dịch CPython (Python ×3.0)",
  },
];

export interface AuthoringTestCase {
  index: number;
  name: string;
  kind: "SAMPLE" | "HIDDEN";
  subtask: number;
  inputSize: string;
  outputSize: string;
  sha256: string;
  s3ObjectKey: string;
  note?: string;
}

export const INITIAL_TEST_CASES: AuthoringTestCase[] = [
  {
    index: 1,
    name: "sample_01",
    kind: "SAMPLE",
    subtask: 1,
    inputSize: "148 B",
    outputSize: "16 B",
    sha256: "9f86d081884c7d65...a2f1",
    s3ObjectKey: "s3://cj-tests/P002/v1/01.{in,out}",
    note: "Ví dụ minh hoạ đề bài",
  },
  {
    index: 2,
    name: "sub1_small_tree",
    kind: "HIDDEN",
    subtask: 1,
    inputSize: "2.4 KB",
    outputSize: "312 B",
    sha256: "4b227777d4dd1fc6...81c0",
    s3ObjectKey: "s3://cj-tests/P002/v1/02.{in,out}",
  },
  {
    index: 6,
    name: "sub1_disconnected",
    kind: "HIDDEN",
    subtask: 1,
    inputSize: "4.1 KB",
    outputSize: "4 B",
    sha256: "ef2d127de37b942b...33b9",
    s3ObjectKey: "s3://cj-tests/P002/v1/06.{in,out}",
    note: "Đồ thị không liên thông (in -1)",
  },
  {
    index: 9,
    name: "sub2_dense_5000",
    kind: "HIDDEN",
    subtask: 2,
    inputSize: "380 KB",
    outputSize: "14.2 KB",
    sha256: "e7f6c011776e8db7...19d4",
    s3ObjectKey: "s3://cj-tests/P002/v1/09.{in,out}",
  },
  {
    index: 12,
    name: "sub2_overflow_ll",
    kind: "HIDDEN",
    subtask: 2,
    inputSize: "512 KB",
    outputSize: "18.6 KB",
    sha256: "7902699be42c8a8e...c402",
    s3ObjectKey: "s3://cj-tests/P002/v2/12.{in,out}",
    note: "Đã vá lỗi tràn số 64-bit ở file .out (cần Re-judge)",
  },
  {
    index: 15,
    name: "sub3_line_100k",
    kind: "HIDDEN",
    subtask: 3,
    inputSize: "3.8 MB",
    outputSize: "690 KB",
    sha256: "2c624232cdd22177...90e8",
    s3ObjectKey: "s3://cj-tests/P002/v1/15.{in,out}",
  },
  {
    index: 19,
    name: "sub3_spfa_killer",
    kind: "HIDDEN",
    subtask: 3,
    inputSize: "5.2 MB",
    outputSize: "420 KB",
    sha256: "19581e27de7ced00...55a1",
    s3ObjectKey: "s3://cj-tests/P002/v1/19.{in,out}",
    note: "Lưới hình sao bẫy SPFA O(N·M)",
  },
  {
    index: 22,
    name: "sub3_max_random",
    kind: "HIDDEN",
    subtask: 3,
    inputSize: "6.4 MB",
    outputSize: "745 KB",
    sha256: "4a44dc15364204a8...77f3",
    s3ObjectKey: "s3://cj-tests/P002/v1/22.{in,out}",
  },
];

export const UPLOADED_ZIP_BATCH: AuthoringTestCase[] = [
  {
    index: 23,
    name: "sub3_multi_edges",
    kind: "HIDDEN",
    subtask: 3,
    inputSize: "5.9 MB",
    outputSize: "512 KB",
    sha256: "8f434346648f6b96...0d1a",
    s3ObjectKey: "s3://cj-tests/P002/v3/23.{in,out}",
    note: "Đa cạnh & khuyên tự nối (mới tải lên)",
  },
  {
    index: 24,
    name: "sub3_equal_paths",
    kind: "HIDDEN",
    subtask: 3,
    inputSize: "6.1 MB",
    outputSize: "630 KB",
    sha256: "c6f3ac57944a5314...b82e",
    s3ObjectKey: "s3://cj-tests/P002/v3/24.{in,out}",
    note: "Nhiều đường đi ngắn nhất đồng trọng số (mới tải lên)",
  },
];

export type CheckerKind = "EXACT" | "IGNORE_WS" | "FLOAT_1E6" | "SPECIAL_JUDGE";

export interface CheckerOption {
  id: CheckerKind;
  title: string;
  binary: string;
  summary: string;
  recommendedFor: string;
}

export const CHECKER_OPTIONS: CheckerOption[] = [
  {
    id: "EXACT",
    title: "Khớp chính xác từng ký tự (Exact Match)",
    binary: "fcmp.cpp",
    summary: "So sánh từng byte giữa stdout của thí sinh và file .out chuẩn (kể cả dấu cách cuối dòng).",
    recommendedFor: "Bài xử lý văn bản yêu cầu định dạng ASCII tuyệt đối.",
  },
  {
    id: "IGNORE_WS",
    title: "Bỏ qua khoảng trắng thừa & dòng trống (Ignore Whitespace)",
    binary: "wcmp.cpp",
    summary: "Tách luồng token theo khoảng trắng/xuống dòng. Chế độ mặc định của chuẩn ACM-ICPC.",
    recommendedFor: "Hầu hết bài toán có đáp án duy nhất (số nguyên, chuỗi token).",
  },
  {
    id: "FLOAT_1E6",
    title: "So sánh số thực với sai số ε ≤ 1e-6",
    binary: "rcmp6.cpp",
    summary: "Chấp nhận kết quả khi |out - ans| / max(1, |ans|) ≤ 10⁻⁶, tránh WA do làm tròn dấu phẩy động.",
    recommendedFor: "Hình học tính toán, xác suất, quy hoạch động kỳ vọng.",
  },
  {
    id: "SPECIAL_JUDGE",
    title: "Special Judge tùy chỉnh C++ (testlib.h)",
    binary: "checker_spj.cpp",
    summary: "Biên dịch trình chấm riêng đọc (inf, ouf, ans) để kiểm chứng tính hợp lệ & tối ưu của nghiệm.",
    recommendedFor: "Bài có nhiều đáp án đúng: truy vết đường đi ngắn nhất, cấu hình đồ thị, xếp lịch.",
  },
];

export const TESTLIB_CHECKER_PREVIEW = `#include "testlib.h"
#include <bits/stdc++.h>
using namespace std;

int main(int argc, char* argv[]) {
    registerTestlibCmd(argc, argv);

    int n = inf.readInt();
    int m = inf.readInt();
    map<pair<int, int>, long long> minEdge;
    for (int i = 0; i < m; i++) {
        int u = inf.readInt(), v = inf.readInt();
        long long w = inf.readLong();
        if (!minEdge.count({u, v}) || w < minEdge[{u, v}])
            minEdge[{u, v}] = minEdge[{v, u}] = w;
    }

    long long juryDist = ans.readLong();
    long long userDist = ouf.readLong();

    if (juryDist == -1) {
        if (userDist != -1)
            quitf(_wa, "Đồ thị không liên thông nhưng thí sinh in %lld", userDist);
        quitf(_ok, "Chính xác: không tồn tại đường đi (-1)");
    }
    if (userDist != juryDist)
        quitf(_wa, "Độ dài chưa tối ưu: thí sinh = %lld, đáp án = %lld", userDist, juryDist);

    int k = ouf.readInt(2, n, "k");
    vector<int> path(k);
    for (int i = 0; i < k; i++) path[i] = ouf.readInt(1, n, "v_i");

    if (path.front() != 1 || path.back() != n)
        quitf(_wa, "Đường đi phải bắt đầu từ 1 và kết thúc tại N = %d", n);

    long long sumWeight = 0;
    for (int i = 0; i + 1 < k; i++) {
        auto it = minEdge.find({path[i], path[i + 1]});
        if (it == minEdge.end())
            quitf(_wa, "Cạnh (%d, %d) không tồn tại trong đồ thị", path[i], path[i + 1]);
        sumWeight += it->second;
    }
    if (sumWeight != juryDist)
        quitf(_wa, "Tổng trọng số đường đi (%lld) khác độ dài công bố (%lld)", sumWeight, juryDist);

    quitf(_ok, "Hợp lệ! Độ dài tối ưu = %lld qua %d đỉnh", juryDist, k);
}`;

export const MODEL_SOLUTION_PREVIEW = `// model_solution.cpp — Dijkstra + Priority Queue O((N + M) log N)
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, long long>>> adj(n + 1);
    for (int i = 0; i < m; i++) {
        int u, v; long long w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
        adj[v].push_back({u, w});
    }
    const long long INF = (1LL << 60);
    vector<long long> dist(n + 1, INF);
    vector<int> parent(n + 1, -1);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
    dist[1] = 0;
    pq.push({0, 1});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d != dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                parent[v] = u;
                pq.push({dist[v], v});
            }
        }
    }
    if (dist[n] == INF) { cout << -1; return 0; }
    vector<int> path;
    for (int cur = n; cur != -1; cur = parent[cur]) path.push_back(cur);
    reverse(path.begin(), path.end());
    cout << dist[n] << "\\n" << path.size();
    for (int v : path) cout << " " << v;
}`;

export interface BenchmarkCaseMetric {
  testIndex: number;
  subtask: number;
  timeMs: number;
  memoryMb: number;
}

export const BENCHMARK_METRICS: BenchmarkCaseMetric[] = [
  { testIndex: 1, subtask: 1, timeMs: 8, memoryMb: 6.2 },
  { testIndex: 2, subtask: 1, timeMs: 12, memoryMb: 6.8 },
  { testIndex: 3, subtask: 1, timeMs: 14, memoryMb: 7.1 },
  { testIndex: 4, subtask: 1, timeMs: 19, memoryMb: 8.4 },
  { testIndex: 7, subtask: 2, timeMs: 65, memoryMb: 14.2 },
  { testIndex: 9, subtask: 2, timeMs: 92, memoryMb: 16.5 },
  { testIndex: 12, subtask: 2, timeMs: 118, memoryMb: 19.0 },
  { testIndex: 14, subtask: 2, timeMs: 134, memoryMb: 21.4 },
  { testIndex: 15, subtask: 3, timeMs: 240, memoryMb: 34.6 },
  { testIndex: 18, subtask: 3, timeMs: 285, memoryMb: 38.1 },
  { testIndex: 19, subtask: 3, timeMs: 350, memoryMb: 42.0 },
  { testIndex: 22, subtask: 3, timeMs: 318, memoryMb: 40.5 },
];

/* =========================================================
   3. Hàng đợi Hội đồng Duyệt đề (Problem Review Queue)
   ========================================================= */

export interface ReviewProblemItem {
  id: string;
  slug: string;
  title: string;
  author: string;
  department: string;
  submittedAt: string;
  difficulty: Difficulty;
  scoringType: ScoringType;
  visibility: ProblemVisibility;
  status: ProblemStatus;
  timeLimitMs: number;
  memoryLimitMb: number;
  maxModelTimeMs: number;
  maxModelMemoryMb: number;
  /** Cảnh báo nếu lời giải chuẩn chạy quá sát Time Limit */
  tlWarning?: string;
  sampleTestCount: number;
  hiddenTestCount: number;
  checkerLabel: string;
  checkerDetail: string;
  statementSummary: string;
  constraints: string;
  subtasks?: Subtask[];
  setterNote: string;
  officialTags: string[];
}

export const OFFICIAL_TOPIC_TAGS: string[] = [
  "Array",
  "Hash Table",
  "Binary Search",
  "Two Pointers",
  "Greedy",
  "Dynamic Programming",
  "Graph",
  "Dijkstra",
  "BFS / DFS",
  "DSU",
  "Segment Tree",
  "String",
  "Manacher",
  "Max Flow",
  "Geometry",
  "Math",
];

export const REVIEW_CHECKLIST_LABELS: string[] = [
  "Đề bài diễn đạt chặt chẽ, đặc tả Input / Output & ràng buộc toán học không gây hiểu nhầm.",
  "Bộ test ẩn phủ đủ các trường hợp biên (min N, max N, đồ thị suy biến, tràn số nguyên 64-bit).",
  "Biên an toàn Time Limit hợp lý (lời giải chuẩn chạy ≤ 50% TL, công bằng cho Java / Python).",
  "Cấu hình Checker / Special Judge và tổng điểm Subtask = 100 điểm đã kiểm chứng chính xác.",
];

export const INITIAL_REVIEW_QUEUE: ReviewProblemItem[] = [
  {
    id: "P007",
    slug: "longest-palindrome",
    title: "Xâu đối xứng dài nhất",
    author: "ThS. Đỗ Nga",
    department: "Bộ môn CNPM",
    submittedAt: "08:45 · 01/12/2026",
    difficulty: "MEDIUM",
    scoringType: "ACM_ICPC",
    visibility: "TENANT_PRIVATE",
    status: "IN_REVIEW",
    timeLimitMs: 1000,
    memoryLimitMb: 128,
    maxModelTimeMs: 920,
    maxModelMemoryMb: 54,
    tlWarning: "0.92s / 1.0s — quá sát Time Limit",
    sampleTestCount: 2,
    hiddenTestCount: 15,
    checkerLabel: "Ignore Whitespace (wcmp.cpp)",
    checkerDetail: "Đáp án là một số nguyên duy nhất (độ dài xâu con đối xứng cực đại).",
    statementSummary:
      "Cho xâu s gồm các chữ cái tiếng Anh in thường với độ dài tới 10⁶. Hãy tìm độ dài xâu con liên tiếp đối xứng dài nhất trong s.",
    constraints: "1 ≤ |s| ≤ 10⁶ · chỉ gồm ký tự 'a'–'z'",
    setterNote:
      "Đã thêm test #14 toàn ký tự 'a' lặp 10⁶ lần và test #15 chuỗi nhị phân ngẫu nhiên để chặn thuật toán quy hoạch động O(N²).",
    officialTags: ["String", "Manacher"],
  },
  {
    id: "P002",
    slug: "shortest-path",
    title: "Đường đi ngắn nhất",
    author: "TS. Trần Minh",
    department: "Bộ môn KHMT",
    submittedAt: "09:20 · 01/12/2026",
    difficulty: "MEDIUM",
    scoringType: "IOI",
    visibility: "CONTEST_ONLY",
    status: "IN_REVIEW",
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    maxModelTimeMs: 350,
    maxModelMemoryMb: 42,
    sampleTestCount: 1,
    hiddenTestCount: 22,
    checkerLabel: "Special Judge C++ (testlib.h)",
    checkerDetail:
      "Kiểm tra tổng trọng số đường đi của thí sinh khớp đáp án tối ưu và mọi cạnh trên hành trình đều tồn tại.",
    statementSummary:
      "Cho đồ thị vô hướng có trọng số không âm gồm N đỉnh, M cạnh. Tìm độ dài đường đi ngắn nhất từ đỉnh 1 tới đỉnh N và truy vết một đường đi hợp lệ bất kỳ.",
    constraints: "2 ≤ N ≤ 10⁵ · 1 ≤ M ≤ 2·10⁵ · 1 ≤ w ≤ 10⁹",
    subtasks: [
      { id: 1, constraint: "N ≤ 100", tests: "#1–#6", points: 20 },
      { id: 2, constraint: "N ≤ 5.000", tests: "#7–#14", points: 30 },
      { id: 3, constraint: "N ≤ 10⁵", tests: "#15–#22", points: 50 },
    ],
    setterNote:
      "Bài dùng cho kỳ thi cuối kỳ IT3011. Đã viết checker bằng testlib.h để chấp nhận mọi đường đi ngắn nhất đồng trọng số.",
    officialTags: ["Graph", "Dijkstra"],
  },
  {
    id: "P009",
    slug: "power-grid-maxflow",
    title: "Cân bằng tải lưới điện cao thế",
    author: "TS. Trần Minh",
    department: "Bộ môn KHMT",
    submittedAt: "10:05 · 01/12/2026",
    difficulty: "HARD",
    scoringType: "IOI",
    visibility: "CONTEST_ONLY",
    status: "IN_REVIEW",
    timeLimitMs: 1500,
    memoryLimitMb: 256,
    maxModelTimeMs: 280,
    maxModelMemoryMb: 64,
    sampleTestCount: 2,
    hiddenTestCount: 28,
    checkerLabel: "Ignore Whitespace (wcmp.cpp)",
    checkerDetail: "So khớp giá trị luồng cực đại duy nhất (số nguyên 64-bit).",
    statementSummary:
      "Cho mạng truyền tải điện có hướng gồm N trạm biến áp và M đường dây với công suất tối đa cᵢ. Tính tổng công suất cực đại truyền từ nhà máy phát S tới khu công nghiệp T.",
    constraints: "2 ≤ N ≤ 2.000 · 1 ≤ M ≤ 15.000 · 1 ≤ cᵢ ≤ 10⁹",
    subtasks: [
      { id: 1, constraint: "N ≤ 50, cᵢ ≤ 100", tests: "#1–#8", points: 25 },
      { id: 2, constraint: "N ≤ 400", tests: "#9–#18", points: 35 },
      { id: 3, constraint: "N ≤ 2.000", tests: "#19–#28", points: 40 },
    ],
    setterNote:
      "Lời giải chuẩn cài thuật toán Dinic đạt 0.28s / 1.5s (biên an toàn ×5.4). Edmonds-Karp sẽ ăn trọn Subtask 1 & 2 (60 điểm).",
    officialTags: ["Graph", "Max Flow", "BFS / DFS"],
  },
];
