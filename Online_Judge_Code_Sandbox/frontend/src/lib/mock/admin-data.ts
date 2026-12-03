import type { BarDatum, AreaPoint } from "@/components/charts/charts";

/* =========================================================
   1. PROCTORING TELEMETRY & LIVE STREAM MOCK DATA
   ========================================================= */

export type ProctorStatus = "TESTING" | "WARNED" | "DISQUALIFIED";
export type ViolationType = "TAB_SWITCH" | "WINDOW_BLUR" | "LARGE_PASTE" | "DUPLICATE_IP" | "DEVICE_FP";

export interface ViolationEvent {
  id: string;
  time: string;
  type: ViolationType;
  summary: string;
  detail: string;
  delta: number;
  pastedSnippet?: string;
}

export interface ProctorCandidate {
  id: string;
  studentId: string;
  name: string;
  seat: string;
  ip: string;
  deviceFp: string;
  tabSwitches: number;
  windowBlurs: number;
  largePastes: number;
  riskScore: number; // 0..100
  status: ProctorStatus;
  warningCount: number;
  disqualifyReason?: string;
  riskBreakdown: { label: string; score: number; max: number }[];
  violations: ViolationEvent[];
}

export interface LiveProctorAlert {
  id: string;
  time: string;
  studentName: string;
  studentId: string;
  type: ViolationType;
  message: string;
  severity: "danger" | "warning" | "info";
}

/** Đoạn mã C++ 65 dòng bị phát hiện dán trực tiếp từ clipboard bên ngoài */
export const PASTED_CPP_SNIPPET_65_LINES = [
  "#include <bits/stdc++.h>",
  "using namespace std;",
  "",
  "// Template Dijkstra + Path Reconstruction (copied from external clipboard)",
  "using ll = long long;",
  "using pii = pair<ll, int>;",
  "const ll INF = (1LL << 60);",
  "",
  "struct Edge {",
  "    int to;",
  "    ll weight;",
  "};",
  "",
  "int n, m;",
  "vector<vector<Edge>> adj;",
  "vector<ll> distArr;",
  "vector<int> traceParent;",
  "",
  "void runDijkstra(int sourceNode) {",
  "    distArr.assign(n + 1, INF);",
  "    traceParent.assign(n + 1, -1);",
  "    priority_queue<pii, vector<pii>, greater<pii>> minHeap;",
  "",
  "    distArr[sourceNode] = 0;",
  "    minHeap.push({0, sourceNode});",
  "    while (!minHeap.empty()) {",
  "        auto [curDist, u] = minHeap.top();",
  "        minHeap.pop();",
  "        if (curDist != distArr[u]) continue;",
  "",
  "        for (const auto &edge : adj[u]) {",
  "            int v = edge.to;",
  "            ll nextDist = curDist + edge.weight;",
  "            if (nextDist < distArr[v]) {",
  "                distArr[v] = nextDist;",
  "                traceParent[v] = u;",
  "                minHeap.push({nextDist, v});",
  "            }",
  "        }",
  "    }",
  "}",
  "",
  "int main() {",
  "    ios::sync_with_stdio(false);",
  "    cin.tie(nullptr);",
  "    if (!(cin >> n >> m)) return 0;",
  "    adj.resize(n + 1);",
  "    for (int i = 0; i < m; ++i) {",
  "        int u, v; ll w;",
  "        cin >> u >> v >> w;",
  "        adj[u].push_back({v, w});",
  "        adj[v].push_back({u, w});",
  "    }",
  "    runDijkstra(1);",
  "    if (distArr[n] >= INF) {",
  "        cout << -1 << '\\n';",
  "        return 0;",
  "    }",
  "    vector<int> path;",
  "    for (int cur = n; cur != -1; cur = traceParent[cur]) path.push_back(cur);",
  "    reverse(path.begin(), path.end());",
  "    cout << distArr[n] << '\\n' << path.size() << '\\n';",
  "    for (size_t i = 0; i < path.size(); ++i) cout << path[i] << (i + 1 == path.size() ? '\\n' : ' ');",
  "    return 0;",
  "}",
].join("\n");

export const PROCTOR_STATUS_LABEL: Record<ProctorStatus, string> = {
  TESTING: "Đang thi",
  WARNED: "Đã cảnh cáo",
  DISQUALIFIED: "Đã hủy bài",
};

export const VIOLATION_META: Record<
  ViolationType,
  { label: string; tone: "danger" | "warning" | "info" | "accent" }
> = {
  TAB_SWITCH: { label: "TAB_SWITCH", tone: "warning" },
  WINDOW_BLUR: { label: "WINDOW_BLUR", tone: "info" },
  LARGE_PASTE: { label: "LARGE_PASTE", tone: "danger" },
  DUPLICATE_IP: { label: "DUPLICATE_IP", tone: "danger" },
  DEVICE_FP: { label: "DEVICE_FP", tone: "accent" },
};

export const PROCTOR_CANDIDATES: ProctorCandidate[] = [
  {
    id: "pc_lan",
    studentId: "20225104",
    name: "Ngô Thị Lan",
    seat: "Phòng D3-201 · Máy 14",
    ip: "10.0.3.44",
    deviceFp: "fp_9a81c2_win11_chrome131",
    tabSwitches: 14,
    windowBlurs: 9,
    largePastes: 2,
    riskScore: 92,
    status: "TESTING",
    warningCount: 0,
    riskBreakdown: [
      { label: "Dán mã nguồn lớn (> 30 dòng)", score: 38, max: 40 },
      { label: "Trùng địa chỉ IP phòng thi (10.0.3.44)", score: 25, max: 25 },
      { label: "Chuyển tab & rời cửa sổ IDE", score: 19, max: 20 },
      { label: "Đổi vân tay trình duyệt / thiết bị phụ", score: 10, max: 15 },
    ],
    violations: [
      {
        id: "v_lan_1",
        time: "08:18:12",
        type: "DUPLICATE_IP",
        summary: "Trùng IP 10.0.3.44 với thí sinh Đặng Minh Quân (20225189)",
        detail: "Phát hiện 2 phiên WebSocket xác thực khác tài khoản xuất phát từ cùng NAT cục bộ 10.0.3.44 (Proxy cá nhân).",
        delta: 25,
      },
      {
        id: "v_lan_2",
        time: "08:42:05",
        type: "TAB_SWITCH",
        summary: "Chuyển khỏi tab làm bài liên tiếp 6 lần trong 90 giây",
        detail: "Sự kiện visibilitychange=hidden kéo dài trung bình 14s mỗi lần khi đang mở Bài B (Đường đi ngắn nhất).",
        delta: 12,
      },
      {
        id: "v_lan_3",
        time: "08:55:49",
        type: "WINDOW_BLUR",
        summary: "Mất tiêu điểm cửa sổ trình duyệt (Alt+Tab sang ứng dụng ngoài)",
        detail: "Trình duyệt vẫn hiển thị trên màn hình nhưng mất focus 38 giây liên tục.",
        delta: 7,
      },
      {
        id: "v_lan_4",
        time: "09:11:33",
        type: "LARGE_PASTE",
        summary: "Dán 65 dòng mã C++20 (1.842 ký tự) vào trình soạn thảo Bài B",
        detail: "Clipboard không khớp bộ đệm nội bộ của Monaco Editor — mã nguồn hoàn chỉnh hàm runDijkstra + truy vết.",
        delta: 38,
        pastedSnippet: PASTED_CPP_SNIPPET_65_LINES,
      },
      {
        id: "v_lan_5",
        time: "09:24:18",
        type: "DEVICE_FP",
        summary: "Thay đổi Canvas/WebGL Fingerprint & độ phân giải màn hình phụ",
        detail: "Phát hiện mở rộng màn hình thứ hai (2560×1440 -> Dual Display) giữa phiên thi.",
        delta: 10,
      },
    ],
  },
  {
    id: "pc_quan",
    studentId: "20225189",
    name: "Đặng Minh Quân",
    seat: "Phòng D3-201 · Máy 15",
    ip: "10.0.3.44",
    deviceFp: "fp_9a81c2_win11_edge131",
    tabSwitches: 11,
    windowBlurs: 7,
    largePastes: 1,
    riskScore: 86,
    status: "TESTING",
    warningCount: 0,
    riskBreakdown: [
      { label: "Dán mã nguồn lớn (> 30 dòng)", score: 30, max: 40 },
      { label: "Trùng địa chỉ IP phòng thi (10.0.3.44)", score: 25, max: 25 },
      { label: "Chuyển tab & rời cửa sổ IDE", score: 18, max: 20 },
      { label: "Đổi vân tay trình duyệt / thiết bị phụ", score: 13, max: 15 },
    ],
    violations: [
      {
        id: "v_quan_1",
        time: "08:18:14",
        type: "DUPLICATE_IP",
        summary: "Trùng IP 10.0.3.44 với thí sinh Ngô Thị Lan (20225104)",
        detail: "Cùng địa chỉ nguồn 10.0.3.44 gửi gói tin nộp Bài A cách nhau 19 giây.",
        delta: 25,
      },
      {
        id: "v_quan_2",
        time: "08:49:10",
        type: "DEVICE_FP",
        summary: "Đăng nhập song song từ User-Agent thứ hai trong 42 giây",
        detail: "Token phiên cũ bị thu hồi tự động khi phát hiện kết nối mới từ trình duyệt Edge.",
        delta: 13,
      },
      {
        id: "v_quan_3",
        time: "09:13:02",
        type: "LARGE_PASTE",
        summary: "Dán 65 dòng mã C++20 vào Bài B ngay sau phiên của Ngô Thị Lan",
        detail: "Mã dán vào trùng khớp cấu trúc hàm runDijkstra, chỉ đổi tên biến cục bộ.",
        delta: 30,
        pastedSnippet: PASTED_CPP_SNIPPET_65_LINES,
      },
      {
        id: "v_quan_4",
        time: "09:29:44",
        type: "TAB_SWITCH",
        summary: "Rời tab thi 11 lần tổng cộng (thời gian vắng mặt 2p15s)",
        detail: "Tần suất rời tab tăng đột biến trước mỗi lần nhấn Submit.",
        delta: 18,
      },
    ],
  },
  {
    id: "pc_bao",
    studentId: "20224912",
    name: "Trần Quốc Bảo",
    seat: "Phòng D3-202 · Máy 08",
    ip: "10.0.5.19",
    deviceFp: "fp_44d1e0_ubuntu_firefox",
    tabSwitches: 9,
    windowBlurs: 11,
    largePastes: 3,
    riskScore: 83,
    status: "WARNED",
    warningCount: 1,
    riskBreakdown: [
      { label: "Dán mã nguồn lớn (> 30 dòng)", score: 40, max: 40 },
      { label: "Trùng địa chỉ IP phòng thi", score: 0, max: 25 },
      { label: "Chuyển tab & rời cửa sổ IDE", score: 20, max: 20 },
      { label: "Đổi vân tay trình duyệt / thiết bị phụ", score: 23, max: 25 },
    ],
    violations: [
      {
        id: "v_bao_1",
        time: "08:31:20",
        type: "WINDOW_BLUR",
        summary: "Cửa sổ thi mất focus 54 giây khi đang xem đề Bài C",
        detail: "Phát hiện tổ hợp phím tắt chuyển workspace trên Linux.",
        delta: 20,
      },
      {
        id: "v_bao_2",
        time: "09:04:11",
        type: "LARGE_PASTE",
        summary: "Dán 65 dòng template thuật toán ngoài clipboard nội bộ",
        detail: "Tốc độ tăng trưởng mã nguồn vượt ngưỡng sinh học (> 1.800 ký tự / 1 giây).",
        delta: 40,
        pastedSnippet: PASTED_CPP_SNIPPET_65_LINES,
      },
      {
        id: "v_bao_3",
        time: "09:18:55",
        type: "TAB_SWITCH",
        summary: "Tiếp tục chuyển tab 3 lần sau khi đã nhận cảnh cáo lần 1",
        detail: "Giám thị ThS. Lê Hoa đã gửi cảnh báo popup lúc 09:08:00.",
        delta: 23,
      },
    ],
  },
  {
    id: "pc_phuc",
    studentId: "20225301",
    name: "Lê Hoàng Phúc",
    seat: "Phòng D3-201 · Máy 03",
    ip: "10.0.2.87",
    deviceFp: "fp_71f0a9_macos_chrome",
    tabSwitches: 7,
    windowBlurs: 5,
    largePastes: 1,
    riskScore: 68,
    status: "WARNED",
    warningCount: 1,
    riskBreakdown: [
      { label: "Dán mã nguồn lớn (> 30 dòng)", score: 24, max: 40 },
      { label: "Trùng địa chỉ IP phòng thi", score: 0, max: 25 },
      { label: "Chuyển tab & rời cửa sổ IDE", score: 16, max: 20 },
      { label: "Bất thường thiết bị / DevTools", score: 28, max: 35 },
    ],
    violations: [
      {
        id: "v_phuc_1",
        time: "08:37:09",
        type: "TAB_SWITCH",
        summary: "Chuyển tab 7 lần (tổng 48 giây)",
        detail: "Chủ yếu trong 30 phút đầu kỳ thi.",
        delta: 16,
      },
      {
        id: "v_phuc_2",
        time: "09:02:41",
        type: "LARGE_PASTE",
        summary: "Dán đoạn mã I/O nhanh 34 dòng",
        detail: "Đoạn mã chứa macro đọc nhanh fast_io, cần đối chiếu thêm sau kỳ thi.",
        delta: 24,
        pastedSnippet: PASTED_CPP_SNIPPET_65_LINES,
      },
    ],
  },
  {
    id: "pc_trang",
    studentId: "20225077",
    name: "Hoàng Thu Trang",
    seat: "Phòng D3-203 · Máy 21",
    ip: "10.0.4.12",
    deviceFp: "fp_39b8d4_win11_chrome",
    tabSwitches: 6,
    windowBlurs: 8,
    largePastes: 0,
    riskScore: 54,
    status: "TESTING",
    warningCount: 0,
    riskBreakdown: [
      { label: "Dán mã nguồn lớn (> 30 dòng)", score: 0, max: 40 },
      { label: "Trùng địa chỉ IP phòng thi", score: 0, max: 25 },
      { label: "Chuyển tab & rời cửa sổ IDE", score: 34, max: 40 },
      { label: "Bất thường vân tay thiết bị", score: 20, max: 25 },
    ],
    violations: [
      {
        id: "v_trang_1",
        time: "08:50:15",
        type: "WINDOW_BLUR",
        summary: "Rời tiêu điểm cửa sổ 8 lần ngắn (3–6 giây/lần)",
        detail: "Có thể do thông báo hệ điều hành, mức rủi ro trung bình (Cảnh báo cam).",
        delta: 34,
      },
      {
        id: "v_trang_2",
        time: "09:16:04",
        type: "TAB_SWITCH",
        summary: "Chuyển sang tab bảng xếp hạng và quay lại",
        detail: "Không phát hiện hành vi dán clipboard ngoài.",
        delta: 20,
      },
    ],
  },
  {
    id: "pc_khoi",
    studentId: "20224803",
    name: "Vũ Đình Khôi",
    seat: "Phòng D3-202 · Máy 19",
    ip: "10.0.6.31",
    deviceFp: "fp_00e4b1_win10_chrome",
    tabSwitches: 18,
    windowBlurs: 14,
    largePastes: 4,
    riskScore: 97,
    status: "DISQUALIFIED",
    warningCount: 2,
    disqualifyReason: "Dán nguyên mẫu lời giải từ công cụ AI bên ngoài 4 lần dù đã cảnh cáo 2 lần.",
    riskBreakdown: [
      { label: "Dán mã nguồn lớn (> 30 dòng)", score: 40, max: 40 },
      { label: "Trùng địa chỉ IP phòng thi", score: 22, max: 25 },
      { label: "Chuyển tab & rời cửa sổ IDE", score: 20, max: 20 },
      { label: "Đổi vân tay trình duyệt / thiết bị phụ", score: 15, max: 15 },
    ],
    violations: [
      {
        id: "v_khoi_1",
        time: "08:25:00",
        type: "LARGE_PASTE",
        summary: "Dán liên tiếp 4 khối mã hoàn chỉnh cho Bài A & Bài B",
        detail: "Đã lập biên bản và hủy kết quả bài thi lúc 09:05:12.",
        delta: 40,
        pastedSnippet: PASTED_CPP_SNIPPET_65_LINES,
      },
    ],
  },
  {
    id: "pc_an",
    studentId: "20225001",
    name: "Nguyễn Văn An",
    seat: "Phòng D3-201 · Máy 01",
    ip: "10.0.1.15",
    deviceFp: "fp_12a9f0_win11_chrome",
    tabSwitches: 1,
    windowBlurs: 1,
    largePastes: 0,
    riskScore: 8,
    status: "TESTING",
    warningCount: 0,
    riskBreakdown: [
      { label: "Dán mã nguồn lớn (> 30 dòng)", score: 0, max: 40 },
      { label: "Trùng địa chỉ IP phòng thi", score: 0, max: 25 },
      { label: "Chuyển tab & rời cửa sổ IDE", score: 8, max: 20 },
      { label: "Đổi vân tay trình duyệt / thiết bị phụ", score: 0, max: 15 },
    ],
    violations: [
      {
        id: "v_an_1",
        time: "08:12:40",
        type: "WINDOW_BLUR",
        summary: "Mất focus 2 giây khi bật chế độ toàn màn hình",
        detail: "Hành vi hợp lệ khi bắt đầu bài thi.",
        delta: 8,
      },
    ],
  },
  {
    id: "pc_dung",
    studentId: "20225042",
    name: "Phạm Đức Dũng",
    seat: "Phòng D3-201 · Máy 06",
    ip: "10.0.1.68",
    deviceFp: "fp_88c3d2_ubuntu_chrome",
    tabSwitches: 0,
    windowBlurs: 0,
    largePastes: 0,
    riskScore: 0,
    status: "TESTING",
    warningCount: 0,
    riskBreakdown: [
      { label: "Dán mã nguồn lớn (> 30 dòng)", score: 0, max: 40 },
      { label: "Trùng địa chỉ IP phòng thi", score: 0, max: 25 },
      { label: "Chuyển tab & rời cửa sổ IDE", score: 0, max: 20 },
      { label: "Đổi vân tay trình duyệt / thiết bị phụ", score: 0, max: 15 },
    ],
    violations: [],
  },
];

export const INITIAL_LIVE_ALERTS: LiveProctorAlert[] = [
  {
    id: "ev_init_1",
    time: "09:29:44",
    studentName: "Đặng Minh Quân",
    studentId: "20225189",
    type: "TAB_SWITCH",
    message: "Chuyển khỏi tab thi lần thứ 11 (IP trùng 10.0.3.44)",
    severity: "danger",
  },
  {
    id: "ev_init_2",
    time: "09:24:18",
    studentName: "Ngô Thị Lan",
    studentId: "20225104",
    type: "DEVICE_FP",
    message: "Phát hiện kết nối màn hình mở rộng thứ 2 (Dual Monitor)",
    severity: "danger",
  },
  {
    id: "ev_init_3",
    time: "09:18:55",
    studentName: "Trần Quốc Bảo",
    studentId: "20224912",
    type: "TAB_SWITCH",
    message: "Rời tab làm bài 19s sau khi đã nhận cảnh báo lần 1",
    severity: "warning",
  },
  {
    id: "ev_init_4",
    time: "09:16:04",
    studentName: "Hoàng Thu Trang",
    studentId: "20225077",
    type: "WINDOW_BLUR",
    message: "Mất tiêu điểm cửa sổ trình duyệt trong 4 giây",
    severity: "info",
  },
];

export const SIMULATED_WS_ALERTS: Omit<LiveProctorAlert, "id">[] = [
  {
    time: "09:30:12",
    studentName: "Ngô Thị Lan",
    studentId: "20225104",
    type: "DUPLICATE_IP",
    message: "Heartbeat đồng bộ từ 10.0.3.44 trùng với phiên 20225189",
    severity: "danger",
  },
  {
    time: "09:30:15",
    studentName: "Lê Hoàng Phúc",
    studentId: "20225301",
    type: "WINDOW_BLUR",
    message: "Cửa sổ IDE mất tiêu điểm 6 giây tại Bài C",
    severity: "warning",
  },
  {
    time: "09:30:18",
    studentName: "Đặng Minh Quân",
    studentId: "20225189",
    type: "LARGE_PASTE",
    message: "Dán nhanh 420 ký tự không qua bộ đệm gõ phím nội bộ",
    severity: "danger",
  },
  {
    time: "09:30:21",
    studentName: "Trần Quốc Bảo",
    studentId: "20224912",
    type: "TAB_SWITCH",
    message: "Sự kiện visibilitychange=hidden (chuyển sang tab ngoài 9s)",
    severity: "warning",
  },
  {
    time: "09:30:24",
    studentName: "Hoàng Thu Trang",
    studentId: "20225077",
    type: "WINDOW_BLUR",
    message: "Trình duyệt nhận lại focus sau thông báo hệ thống",
    severity: "info",
  },
  {
    time: "09:30:27",
    studentName: "Ngô Thị Lan",
    studentId: "20225104",
    type: "TAB_SWITCH",
    message: "Rời tab làm bài ngay trước khi nhấn Submit Bài B",
    severity: "danger",
  },
  {
    time: "09:30:30",
    studentName: "Đặng Minh Quân",
    studentId: "20225189",
    type: "DEVICE_FP",
    message: "Thay đổi tỷ lệ khung hình viewport đột ngột (Split-screen)",
    severity: "warning",
  },
];

/* =========================================================
   2. AST PLAGIARISM & WINNOWING MOCK DATA (6x6 MATRIX)
   ========================================================= */

export interface PlagiarismContestant {
  short: string;
  fullName: string;
  studentId: string;
  submissionId: string;
  lang: string;
}

export const PLAGIARISM_CONTESTANTS: PlagiarismContestant[] = [
  { short: "Nam", fullName: "Nguyễn Hoài Nam", studentId: "20225011", submissionId: "#784610", lang: "C++20" },
  { short: "Hùng", fullName: "Phạm Mạnh Hùng", studentId: "20225084", submissionId: "#784629", lang: "C++20" },
  { short: "Lan", fullName: "Ngô Thị Lan", studentId: "20225104", submissionId: "#784655", lang: "C++20" },
  { short: "Tú", fullName: "Bùi Anh Tú", studentId: "20225142", submissionId: "#784671", lang: "Python 3.11" },
  { short: "Mai", fullName: "Trần Tuyết Mai", studentId: "20225063", submissionId: "#784688", lang: "C++20" },
  { short: "Khoa", fullName: "Lý Đăng Khoa", studentId: "20225190", submissionId: "#784702", lang: "C++20" },
];

/** Ma trận đối xứng 6x6: Nam, Hùng, Lan, Tú, Mai, Khoa */
export const PLAGIARISM_MATRIX: number[][] = [
  // Nam  Hùng  Lan   Tú   Mai  Khoa
  [100,   96,   24,   19,   64,   28], // Nam
  [96,   100,   22,   18,   61,   26], // Hùng
  [24,    22,  100,   88,   29,   54], // Lan
  [19,    18,   88,  100,   21,   31], // Tú
  [64,    61,   29,   21,  100,   33], // Mai
  [28,    26,   54,   31,   33,  100], // Khoa
];

export interface CodeLineDiff {
  lineNo: number;
  code: string;
  /** Mã khối AST chuẩn hóa nếu khớp cấu trúc */
  astBlock?: "B1" | "B2" | "B3" | "B4" | "B5";
  astNote?: string;
}

export interface PlagiarismPairDetail {
  pairKey: string; // e.g. "0-1"
  idxA: number;
  idxB: number;
  problemLabel: string;
  astSimilarity: number;
  rawTextSimilarity: number;
  matchedFingerprints: number;
  totalFingerprints: number;
  techniqueSummary: string;
  astTokens: string[];
  winnowHashes: string[];
  leftLang: string;
  rightLang: string;
  leftLines: CodeLineDiff[];
  rightLines: CodeLineDiff[];
}

export const PLAGIARISM_PAIR_DETAILS: Record<string, PlagiarismPairDetail> = {
  "0-1": {
    pairKey: "0-1",
    idxA: 0,
    idxB: 1,
    problemLabel: "Bài A — Đếm đoạn con có tổng chia hết cho K (Prefix Sum)",
    astSimilarity: 96,
    rawTextSimilarity: 35,
    matchedFingerprints: 46,
    totalFingerprints: 48,
    techniqueSummary:
      "Hùng đã đổi toàn bộ tên biến (prefixSum → s_val, freqMap → cnt_mod, totalPairs → res_out), chèn bình luận giả, tách khai báo và biến đổi vòng lặp for thành while nhưng cây cú pháp trừu tượng (AST) sau chuẩn hóa định danh trùng khớp 96%.",
    astTokens: [
      "FUNC_MAIN",
      "IO_SYNC_FAST",
      "DECL_SCALAR(2)",
      "READ_STDIN(2)",
      "DECL_HASHMAP<INT,LL>",
      "MAP_SET(0, 1)",
      "DECL_ACCUM(0, 0)",
      "LOOP_ITER(N)",
      "READ_ELEM",
      "ASSIGN_MOD_NORM((ACC+X)%K+K)%K",
      "RESULT_ADD(MAP_GET(MOD))",
      "MAP_INC(MOD)",
      "PRINT_STDOUT",
      "RET_CONST(0)",
    ],
    winnowHashes: ["0x4f9a21", "0x8c1b7e", "0x20d4f3", "0x77a91c", "0xe3b805", "0x91c64a"],
    leftLang: "C++20 · Bài nộp gốc (#784610)",
    rightLang: "C++20 · Đổi tên biến & đổi for → while (#784629)",
    leftLines: [
      { lineNo: 1, code: "#include <bits/stdc++.h>" },
      { lineNo: 2, code: "using namespace std;" },
      { lineNo: 3, code: "" },
      { lineNo: 4, code: "int main() {" },
      { lineNo: 5, code: "    ios::sync_with_stdio(false); cin.tie(nullptr);", astBlock: "B1", astNote: "IO_SYNC_FAST" },
      { lineNo: 6, code: "    int n, k;", astBlock: "B1" },
      { lineNo: 7, code: "    cin >> n >> k;", astBlock: "B1" },
      { lineNo: 8, code: "" },
      { lineNo: 9, code: "    // Lưu tần suất số dư tổng tiền tố" },
      { lineNo: 10, code: "    unordered_map<int, long long> freqMap;", astBlock: "B2", astNote: "DECL_HASHMAP + INIT" },
      { lineNo: 11, code: "    freqMap[0] = 1;", astBlock: "B2" },
      { lineNo: 12, code: "    long long prefixSum = 0, totalPairs = 0;", astBlock: "B2" },
      { lineNo: 13, code: "" },
      { lineNo: 14, code: "    for (int i = 0; i < n; i++) {", astBlock: "B3", astNote: "LOOP_ITER(N)" },
      { lineNo: 15, code: "        long long val; cin >> val;", astBlock: "B3" },
      { lineNo: 16, code: "        prefixSum += val;", astBlock: "B4", astNote: "MOD_NORM + MAP_ACCUM" },
      { lineNo: 17, code: "        int rem = ((prefixSum % k) + k) % k;", astBlock: "B4" },
      { lineNo: 18, code: "        totalPairs += freqMap[rem];", astBlock: "B4" },
      { lineNo: 19, code: "        freqMap[rem]++;", astBlock: "B4" },
      { lineNo: 20, code: "    }", astBlock: "B3" },
      { lineNo: 21, code: "" },
      { lineNo: 22, code: "    cout << totalPairs << '\\n';", astBlock: "B5", astNote: "PRINT_OUT + RET" },
      { lineNo: 23, code: "    return 0;", astBlock: "B5" },
      { lineNo: 24, code: "}" },
    ],
    rightLines: [
      { lineNo: 1, code: "#include <iostream>" },
      { lineNo: 2, code: "#include <unordered_map>" },
      { lineNo: 3, code: "using namespace std;" },
      { lineNo: 4, code: "typedef long long ll; // Định nghĩa kiểu riêng" },
      { lineNo: 5, code: "" },
      { lineNo: 6, code: "int main() {" },
      { lineNo: 7, code: "    cin.tie(0)->sync_with_stdio(0);", astBlock: "B1", astNote: "IO_SYNC_FAST" },
      { lineNo: 8, code: "    int numElem = 0, modDiv = 1;", astBlock: "B1" },
      { lineNo: 9, code: "    cin >> numElem >> modDiv;", astBlock: "B1" },
      { lineNo: 10, code: "    unordered_map<int, ll> cnt_mod;", astBlock: "B2", astNote: "DECL_HASHMAP + INIT" },
      { lineNo: 11, code: "    cnt_mod[0] = 1LL;", astBlock: "B2" },
      { lineNo: 12, code: "    ll s_val = 0, res_out = 0;", astBlock: "B2" },
      { lineNo: 13, code: "    // Duyệt từng phần tử bằng vòng lặp while" },
      { lineNo: 14, code: "    int idx = 0;", astBlock: "B3", astNote: "LOOP_ITER(N)" },
      { lineNo: 15, code: "    while (idx < numElem) {", astBlock: "B3" },
      { lineNo: 16, code: "        ll cur_x; cin >> cur_x;", astBlock: "B3" },
      { lineNo: 17, code: "        s_val = s_val + cur_x;", astBlock: "B4", astNote: "MOD_NORM + MAP_ACCUM" },
      { lineNo: 18, code: "        int r_key = ((s_val % modDiv) + modDiv) % modDiv;", astBlock: "B4" },
      { lineNo: 19, code: "        res_out = res_out + cnt_mod[r_key];", astBlock: "B4" },
      { lineNo: 20, code: "        ++cnt_mod[r_key];", astBlock: "B4" },
      { lineNo: 21, code: "        idx++;", astBlock: "B3" },
      { lineNo: 22, code: "    }", astBlock: "B3" },
      { lineNo: 23, code: "    cout << res_out << endl;", astBlock: "B5", astNote: "PRINT_OUT + RET" },
      { lineNo: 24, code: "    return 0;", astBlock: "B5" },
      { lineNo: 25, code: "}" },
    ],
  },
  "2-3": {
    pairKey: "2-3",
    idxA: 2,
    idxB: 3,
    problemLabel: "Bài B — Đường đi ngắn nhất có truy vết (Dijkstra Heap)",
    astSimilarity: 88,
    rawTextSimilarity: 22,
    matchedFingerprints: 37,
    totalFingerprints: 42,
    techniqueSummary:
      "Dịch chuyển ngôn ngữ C++20 ↔ Python 3.11: so khớp văn bản thường chỉ đạt 22%, nhưng bộ phân tích Tree-sitter chuẩn hóa cấu trúc điều khiển (khởi tạo mảng INF, hàng đợi ưu tiên min-heap, nhánh bỏ qua đỉnh cũ curDist > dist[u], cập nhật cha và lật ngược mảng truy vết) bắt trúng 88% k-gram.",
    astTokens: [
      "BUILD_ADJ_LIST(N+1)",
      "INIT_ARRAY(DIST, INF)",
      "INIT_ARRAY(PARENT, -1)",
      "MIN_HEAP_PUSH(0, SRC)",
      "WHILE_HEAP_NONEMPTY",
      "HEAP_POP(D, U)",
      "IF_GT_CONTINUE(D, DIST[U])",
      "FOR_EACH_ADJ(U -> V, W)",
      "IF_LT_RELAX(D+W, DIST[V])",
      "ASSIGN_DIST_PARENT",
      "MIN_HEAP_PUSH(ND, V)",
      "TRACE_WALK_REVERSE(N -> 1)",
    ],
    winnowHashes: ["0xa12f09", "0x55d0c4", "0x6be831", "0x39f710", "0xd04a8c"],
    leftLang: "C++20 · Ngô Thị Lan (#784655)",
    rightLang: "Python 3.11 · Bùi Anh Tú (#784671)",
    leftLines: [
      { lineNo: 1, code: "vector<long long> dist(n + 1, 1e18);", astBlock: "B1", astNote: "INIT_DIST_PARENT" },
      { lineNo: 2, code: "vector<int> parent(n + 1, -1);", astBlock: "B1" },
      { lineNo: 3, code: "priority_queue<pii, vector<pii>, greater<pii>> pq;", astBlock: "B2", astNote: "HEAP_INIT_SRC" },
      { lineNo: 4, code: "dist[1] = 0;", astBlock: "B2" },
      { lineNo: 5, code: "pq.push({0, 1});", astBlock: "B2" },
      { lineNo: 6, code: "" },
      { lineNo: 7, code: "while (!pq.empty()) {", astBlock: "B3", astNote: "HEAP_POP_GUARD" },
      { lineNo: 8, code: "    auto [d, u] = pq.top(); pq.pop();", astBlock: "B3" },
      { lineNo: 9, code: "    if (d > dist[u]) continue;", astBlock: "B3" },
      { lineNo: 10, code: "    for (auto &[v, w] : adj[u]) {", astBlock: "B4", astNote: "EDGE_RELAX_PUSH" },
      { lineNo: 11, code: "        if (d + w < dist[v]) {", astBlock: "B4" },
      { lineNo: 12, code: "            dist[v] = d + w;", astBlock: "B4" },
      { lineNo: 13, code: "            parent[v] = u;", astBlock: "B4" },
      { lineNo: 14, code: "            pq.push({dist[v], v});", astBlock: "B4" },
      { lineNo: 15, code: "        }", astBlock: "B4" },
      { lineNo: 16, code: "    }", astBlock: "B4" },
      { lineNo: 17, code: "}" },
      { lineNo: 18, code: "if (dist[n] == 1e18) { cout << -1; return 0; }", astBlock: "B5", astNote: "TRACE_REVERSE" },
      { lineNo: 19, code: "vector<int> path;", astBlock: "B5" },
      { lineNo: 20, code: "for (int x = n; x != -1; x = parent[x]) path.push_back(x);", astBlock: "B5" },
      { lineNo: 21, code: "reverse(path.begin(), path.end());", astBlock: "B5" },
    ],
    rightLines: [
      { lineNo: 1, code: "INF_VAL = 10**18" },
      { lineNo: 2, code: "d_arr = [INF_VAL] * (n_nodes + 1)", astBlock: "B1", astNote: "INIT_DIST_PARENT" },
      { lineNo: 3, code: "trace_prev = [-1] * (n_nodes + 1)", astBlock: "B1" },
      { lineNo: 4, code: "d_arr[1] = 0", astBlock: "B2", astNote: "HEAP_INIT_SRC" },
      { lineNo: 5, code: "pq_heap = [(0, 1)]", astBlock: "B2" },
      { lineNo: 6, code: "" },
      { lineNo: 7, code: "while pq_heap:", astBlock: "B3", astNote: "HEAP_POP_GUARD" },
      { lineNo: 8, code: "    cur_d, u_node = heapq.heappop(pq_heap)", astBlock: "B3" },
      { lineNo: 9, code: "    if cur_d > d_arr[u_node]:", astBlock: "B3" },
      { lineNo: 10, code: "        continue", astBlock: "B3" },
      { lineNo: 11, code: "    for v_nxt, w_cost in graph_adj[u_node]:", astBlock: "B4", astNote: "EDGE_RELAX_PUSH" },
      { lineNo: 12, code: "        if cur_d + w_cost < d_arr[v_nxt]:", astBlock: "B4" },
      { lineNo: 13, code: "            d_arr[v_nxt] = cur_d + w_cost", astBlock: "B4" },
      { lineNo: 14, code: "            trace_prev[v_nxt] = u_node", astBlock: "B4" },
      { lineNo: 15, code: "            heapq.heappush(pq_heap, (d_arr[v_nxt], v_nxt))", astBlock: "B4" },
      { lineNo: 16, code: "" },
      { lineNo: 17, code: "if d_arr[n_nodes] == INF_VAL:", astBlock: "B5", astNote: "TRACE_REVERSE" },
      { lineNo: 18, code: "    print(-1); sys.exit(0)", astBlock: "B5" },
      { lineNo: 19, code: "route, cur = [], n_nodes", astBlock: "B5" },
      { lineNo: 20, code: "while cur != -1: route.append(cur); cur = trace_prev[cur]", astBlock: "B5" },
      { lineNo: 21, code: "route.reverse()", astBlock: "B5" },
    ],
  },
};

/** Sinh dữ liệu đối chiếu cho các cặp trung bình / an toàn khi người dùng bấm vào ô bất kỳ trên ma trận */
export function getPlagiarismPairDetail(i: number, j: number): PlagiarismPairDetail {
  const [a, b] = i < j ? [i, j] : [j, i];
  const key = `${a}-${b}`;
  if (PLAGIARISM_PAIR_DETAILS[key]) return PLAGIARISM_PAIR_DETAILS[key];

  const sim = PLAGIARISM_MATRIX[a][b];
  const cA = PLAGIARISM_CONTESTANTS[a];
  const cB = PLAGIARISM_CONTESTANTS[b];
  const isMedium = sim >= 50;

  return {
    pairKey: key,
    idxA: a,
    idxB: b,
    problemLabel: isMedium
      ? "Bài A — Chia sẻ khung nhập xuất chuẩn & mảng cộng dồn cơ bản"
      : "Bài A — Giải pháp độc lập (Cấu trúc AST khác biệt rõ rệt)",
    astSimilarity: sim,
    rawTextSimilarity: Math.max(12, Math.round(sim * 0.58)),
    matchedFingerprints: Math.round((sim / 100) * 40),
    totalFingerprints: 40,
    techniqueSummary: isMedium
      ? `Hai bài nộp của ${cA.short} và ${cB.short} dùng chung mẫu fast I/O của câu lạc bộ và cách đọc mảng, nhưng nhánh xử lý quy hoạch / đếm cặp được cài đặt độc lập (dưới ngưỡng kết luận gian lận mặc định 85%).`
      : `Cấu trúc điều khiển giữa ${cA.short} (mảng tĩnh + sắp xếp hai con trỏ) và ${cB.short} (bảng băm động) hoàn toàn độc lập.`,
    astTokens: ["FUNC_MAIN", "IO_SYNC_FAST", "READ_ARRAY", isMedium ? "PREFIX_ACCUM" : "SORT_TWO_PTR", "PRINT_STDOUT"],
    winnowHashes: isMedium ? ["0x4f9a21", "0x19b02d", "0x88c4e0"] : ["0x4f9a21"],
    leftLang: `${cA.lang} · ${cA.fullName} (${cA.submissionId})`,
    rightLang: `${cB.lang} · ${cB.fullName} (${cB.submissionId})`,
    leftLines: [
      { lineNo: 1, code: "#include <bits/stdc++.h>" },
      { lineNo: 2, code: "using namespace std;" },
      { lineNo: 3, code: "int main() {" },
      { lineNo: 4, code: "    ios::sync_with_stdio(false); cin.tie(nullptr);", astBlock: "B1", astNote: "IO_TEMPLATE" },
      { lineNo: 5, code: "    int n, k; cin >> n >> k;", astBlock: "B1" },
      { lineNo: 6, code: "    vector<long long> pref(n + 1, 0);", astBlock: isMedium ? "B2" : undefined },
      { lineNo: 7, code: "    for (int i = 1; i <= n; ++i) { long long x; cin >> x; pref[i] = (pref[i-1] + x) % k; }" },
      { lineNo: 8, code: "    vector<long long> bucket(k, 0); bucket[0] = 1;" },
      { lineNo: 9, code: "    long long ans = 0;" },
      { lineNo: 10, code: "    for (int i = 1; i <= n; ++i) { int r = (pref[i] + k) % k; ans += bucket[r]++; }" },
      { lineNo: 11, code: "    cout << ans << '\\n';", astBlock: "B5", astNote: "STDOUT" },
      { lineNo: 12, code: "}" },
    ],
    rightLines: [
      { lineNo: 1, code: "#include <bits/stdc++.h>" },
      { lineNo: 2, code: "using namespace std;" },
      { lineNo: 3, code: "void solve() {" },
      { lineNo: 4, code: "    int n, k; cin >> n >> k;", astBlock: "B1", astNote: "IO_TEMPLATE" },
      { lineNo: 5, code: isMedium ? "    vector<long long> sum(n + 1, 0);" : "    map<int, int> seen; seen[0] = 1;", astBlock: isMedium ? "B2" : undefined },
      { lineNo: 6, code: "    long long cur = 0, res = 0;" },
      { lineNo: 7, code: "    for (int i = 0; i < n; ++i) {" },
      { lineNo: 8, code: "        int a; cin >> a;" },
      { lineNo: 9, code: "        cur = (cur + a % k + k) % k;" },
      { lineNo: 10, code: "    }" },
      { lineNo: 11, code: "    cout << res << '\\n';", astBlock: "B5", astNote: "STDOUT" },
      { lineNo: 12, code: "} int main() { ios::sync_with_stdio(0); solve(); }" },
    ],
  };
}

/* =========================================================
   3. CANDIDATE ANALYTICS & CODE PLAYBACK (00:00 -> 10:00)
   ========================================================= */

export interface PlaybackMilestone {
  second: number; // 0..600
  label: string;
  badgeTone: "info" | "primary" | "success" | "warning" | "danger";
  detail: string;
}

export interface PlaybackSnapshot {
  second: number;
  actionBadge: string;
  actionTone: "info" | "primary" | "success" | "warning" | "danger";
  code: string;
}

export interface CandidateProfile {
  id: string;
  name: string;
  email: string;
  position: string;
  overallScore: number;
  tagLabel: string;
  tagTone: "success" | "danger" | "info";
  problemSolved: string;
  finalVerdict: "AC" | "TLE" | "WA";
  execTimeMs: number;
  memoryKb: number;
  radar: {
    label: string;
    value: number;
    benchmark: number;
    formula: string;
    reason: string;
  }[];
  behavior: {
    tabSwitches: number;
    tabAwayText: string;
    runCount: number;
    largePastes: number;
    backspaces: number;
  };
  assessment: {
    tone: "success" | "danger" | "info";
    title: string;
    body: string;
  };
  milestones: PlaybackMilestone[];
  snapshots: PlaybackSnapshot[];
  /** Nếu true (như Khánh), nội dung code từ startSec..endSec được gõ tuần tự từng ký tự từ trên xuống dưới */
  linearTypingRange?: {
    startSec: number;
    endSec: number;
    initialCode: string;
    finalCode: string;
  };
  keystrokesPer30s: BarDatum[];
}

const TUNG_STARTER = `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Đang đọc đề & phân tích giới hạn N <= 10^5, |a_i| <= 10^9...
    return 0;
}`;

const TUNG_BRUTE_FORCE = `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, target;
    cin >> n >> target;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];

    // Thử hướng vét cạn O(N^2) kiểm tra sample trước
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (a[i] + a[j] == target) {
                cout << i + 1 << " " << j + 1 << "\\n";
                return 0;
            }
        }
    }
    cout << -1 << "\\n";
    return 0;
}`;

const TUNG_HASH_BUG = `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, target;
    cin >> n >> target;
    vector<int> a(n);
    unordered_map<int, int> pos;

    // Chuyển sang O(N) bằng unordered_map sau khi dính TLE Test #10
    for (int i = 0; i < n; i++) {
        cin >> a[i];
        pos[a[i]] = i + 1; // BUG biên: ghi đè trước khi tra cứu -> tự cộng chính nó!
        int need = target - a[i];
        if (pos.count(need)) {
            cout << pos[need] << " " << i + 1 << "\\n";
            return 0;
        }
    }
    cout << -1 << "\\n";
    return 0;
}`;

const TUNG_FINAL_AC = `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long target; // Sửa tràn số |target| <= 10^9 khi trừ số âm
    cin >> n >> target;

    unordered_map<long long, int> pos;
    pos.reserve(n * 2);
    pos.max_load_factor(0.7f);

    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        long long need = target - x;
        if (auto it = pos.find(need); it != pos.end()) {
            cout << it->second << " " << i + 1 << "\\n";
            return 0;
        }
        // Chỉ lưu sau khi kiểm tra để tránh dùng trùng chỉ số i == j
        pos[x] = i + 1;
    }
    cout << -1 << "\\n";
    return 0;
}`;

const KHANH_FINAL_SOLUTION = `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long target;
    cin >> n >> target;
    unordered_map<long long, int> mp;
    mp.reserve(1 << 18);
    for (int i = 1; i <= n; ++i) {
        long long val;
        cin >> val;
        auto it = mp.find(target - val);
        if (it != mp.end()) {
            cout << it->second << ' ' << i << '\\n';
            return 0;
        }
        mp[val] = i;
    }
    cout << -1 << '\\n';
    return 0;
}`;

const YEN_DESIGN_DRAFT = `#include <bits/stdc++.h>
using namespace std;

/**
 * Độ phức tạp: Thời gian O(N), Bộ nhớ O(N)
 * Lưu ý biên:
 * 1) |a_i|, |target| <= 10^9 => hiệu (target - a_i) có thể đạt 2*10^9 -> dùng int64_t
 * 2) Tránh collision hash xấu trên GCC bằng reserve + custom splitmix64
 */
struct SafeHash {
    size_t operator()(uint64_t x) const {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        return x ^ (x >> 27);
    }
};`;

const YEN_FINAL_AC = `${YEN_DESIGN_DRAFT}

optional<pair<int, int>> findTwoSum(const vector<long long>& a, long long target) {
    unordered_map<long long, int, SafeHash> seen;
    seen.reserve(a.size() * 2);
    for (int i = 0; i < (int)a.size(); ++i) {
        long long complement = target - a[i];
        if (auto it = seen.find(complement); it != seen.end()) {
            return make_pair(it->second + 1, i + 1);
        }
        seen.emplace(a[i], i);
    }
    return nullopt;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; long long target;
    if (!(cin >> n >> target)) return 0;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    if (auto ans = findTwoSum(a, target)) cout << ans->first << " " << ans->second << "\\n";
    else cout << -1 << "\\n";
    return 0;
}`;

export const CANDIDATE_PROFILES: CandidateProfile[] = [
  {
    id: "cand_tung",
    name: "Võ Thanh Tùng",
    email: "tung.vothanh@devmail.vn",
    position: "Backend Engineer (Middle · Go/C++)",
    overallScore: 84,
    tagLabel: "Tự tư duy",
    tagTone: "success",
    problemSolved: "P001 — Tổng hai số & P008 — Lập lịch công việc",
    finalVerdict: "AC",
    execTimeMs: 76,
    memoryKb: 9240,
    radar: [
      {
        label: "Thuật toán",
        value: 88,
        benchmark: 68,
        formula: "Độ phức tạp tiệm cận tối ưu O(N) + reserve bucket chống rehash",
        reason: "Chuyển đổi thành công từ O(N²) sang bảng băm O(N) ngay sau khi đọc kết quả TLE.",
      },
      {
        label: "Bộ nhớ",
        value: 82,
        benchmark: 70,
        formula: "100 × (1 − peakRSS / memoryLimit) chuẩn hóa theo phân vị lời giải AC",
        reason: "9,2 MB / 128 MB — đọc trực tiếp luồng vào thay vì lưu thêm mảng phụ thứ hai.",
      },
      {
        label: "Tốc độ",
        value: 80,
        benchmark: 65,
        formula: "Thời gian hoàn thành AC (09p10s / 45p) kết hợp runtime thực thi 76ms",
        reason: "Nhanh hơn 78% ứng viên cùng đợt tuyển dụng.",
      },
      {
        label: "Code sạch",
        value: 86,
        benchmark: 72,
        formula: "Đặt tên định danh rõ nghĩa + cấu trúc C++17 if-init + độ dài hàm gọn",
        reason: "Tên biến target, need, pos mạch lạc, có chú thích lý do tránh trùng chỉ số.",
      },
      {
        label: "Xử lý biên",
        value: 84,
        benchmark: 60,
        formula: "Số ca biên tự phát hiện bằng Custom Test trước khi nộp chính thức",
        reason: "Tự bắt được lỗi a[i] + a[i] = target và nâng kiểu dữ liệu lên long long.",
      },
    ],
    behavior: {
      tabSwitches: 1,
      tabAwayText: "1 lần (4 giây)",
      runCount: 4,
      largePastes: 0,
      backspaces: 142,
    },
    assessment: {
      tone: "success",
      title: "Kết luận hành vi: Quá trình tư duy giải quyết vấn đề tự nhiên & trung thực",
      body: "Ứng viên dành 1 phút đầu đọc kỹ đề, cài đặt nhanh hướng O(N²) để kiểm chứng hiểu đúng đầu vào/ra, sau khi gặp TLE ở test lớn đã chủ động xóa vòng lặp lồng nhau viết lại unordered_map và tự debug lỗi biên bằng Custom Input.",
    },
    milestones: [
      { second: 25, label: "Đọc đề", badgeTone: "info", detail: "Đọc đề & phân tích ràng buộc N ≤ 10⁵" },
      { second: 110, label: "Viết O(N²)", badgeTone: "primary", detail: "Cài đặt giải pháp 2 vòng lặp kiểm chứng sample" },
      { second: 195, label: "Run AC mẫu", badgeTone: "success", detail: "Chạy thử 2 test mẫu -> Kết quả khớp 2/2" },
      { second: 255, label: "Submit -> TLE", badgeTone: "warning", detail: "Nộp lần 1: TLE tại Test #10 (1000ms)" },
      { second: 360, label: "Đổi sang unordered_map", badgeTone: "primary", detail: "Xóa vòng lặp trong, viết bảng băm O(N)" },
      { second: 460, label: "Run -> WA biên", badgeTone: "danger", detail: "Chạy test tự tạo [3, 3] target=6 -> phát hiện lỗi tự cộng chính nó" },
      { second: 550, label: "Sửa lỗi -> Submit AC", badgeTone: "success", detail: "Kiểm tra map trước khi gán + ép long long -> AC (76ms)" },
    ],
    snapshots: [
      { second: 0, actionBadge: "00:00 · Mở đề & đọc đặc tả Input/Output", actionTone: "info", code: TUNG_STARTER },
      { second: 85, actionBadge: "01:25 · Bắt đầu gõ giải pháp vét cạn O(N²)", actionTone: "primary", code: TUNG_BRUTE_FORCE.slice(0, 290) + "\n}" },
      { second: 165, actionBadge: "02:45 · Hoàn thành O(N²) & chuẩn bị Run mẫu", actionTone: "primary", code: TUNG_BRUTE_FORCE },
      { second: 195, actionBadge: "03:15 · Run Sample Test: 2/2 Passed (12ms)", actionTone: "success", code: TUNG_BRUTE_FORCE },
      { second: 255, actionBadge: "04:15 · Submit #1 -> TLE tại Test #10 (N = 100.000)", actionTone: "warning", code: TUNG_BRUTE_FORCE },
      { second: 330, actionBadge: "05:30 · Tái cấu trúc sang unordered_map O(N)", actionTone: "primary", code: TUNG_HASH_BUG },
      { second: 460, actionBadge: "07:40 · Run Custom Test -> Phát hiện bug biên a[i]+a[i] & tràn int", actionTone: "danger", code: TUNG_HASH_BUG },
      { second: 550, actionBadge: "09:10 · Fix thứ tự chèn Hash + reserve() -> Submit #2 AC (76ms)", actionTone: "success", code: TUNG_FINAL_AC },
    ],
    keystrokesPer30s: [
      { label: "00:30", value: 8, tone: "muted", note: "Đọc đề" },
      { label: "01:00", value: 14, tone: "muted", note: "Ghi chú ràng buộc" },
      { label: "01:30", value: 92, tone: "primary", note: "Nhập khung main + cin" },
      { label: "02:00", value: 118, tone: "primary", note: "Gõ 2 vòng lặp O(N²)" },
      { label: "02:30", value: 84, tone: "primary", note: "Hoàn thiện in kết quả" },
      { label: "03:00", value: 36, tone: "info", note: "Kiểm tra lại cú pháp" },
      { label: "03:30", value: 12, tone: "success", note: "Chạy Run Sample AC" },
      { label: "04:00", value: 18, tone: "muted", note: "Đọc lại giới hạn N" },
      { label: "04:30", value: 6, tone: "warning", note: "Chờ chấm -> nhận TLE" },
      { label: "05:00", value: 76, tone: "primary", note: "Xóa vòng for lồng nhau" },
      { label: "05:30", value: 132, tone: "primary", note: "Viết unordered_map" },
      { label: "06:00", value: 108, tone: "primary", note: "Viết nhánh tra cứu need" },
      { label: "06:30", value: 44, tone: "info", note: "Tạo Custom Test [3,2,4]" },
      { label: "07:00", value: 28, tone: "info", note: "Thêm test biên [3,3]" },
      { label: "07:30", value: 15, tone: "danger", note: "Phát hiện WA tự cộng" },
      { label: "08:00", value: 96, tone: "primary", note: "Đổi sang long long + đảo thứ tự" },
      { label: "08:30", value: 82, tone: "primary", note: "Thêm reserve() tối ưu tốc độ" },
      { label: "09:00", value: 38, tone: "success", note: "Run lại Custom Test Pass" },
      { label: "09:30", value: 10, tone: "success", note: "Submit #2 -> AC 12/12" },
      { label: "10:00", value: 0, tone: "muted", note: "Hoàn thành bài" },
    ],
  },
  {
    id: "cand_khanh",
    name: "Đỗ Quốc Khánh",
    email: "khanh.dq99@mail.vn",
    position: "Backend Engineer (Junior/Middle)",
    overallScore: 71,
    tagLabel: "Nghi vấn chép bài",
    tagTone: "danger",
    problemSolved: "P001 — Tổng hai số",
    finalVerdict: "AC",
    execTimeMs: 82,
    memoryKb: 9580,
    radar: [
      {
        label: "Thuật toán",
        value: 90,
        benchmark: 68,
        formula: "Độ phức tạp lời giải nộp cuối O(N)",
        reason: "Lời giải tối ưu ngay lập tức nhưng không có bất kỳ bước nháp hay chạy thử nào.",
      },
      {
        label: "Bộ nhớ",
        value: 84,
        benchmark: 70,
        formula: "Mức tiêu thụ bộ nhớ 9,5 MB / 128 MB",
        reason: "Cấp phát cố định 1 << 18 phần tử đặc trưng của code mẫu trên mạng.",
      },
      {
        label: "Tốc độ",
        value: 64,
        benchmark: 65,
        formula: "Thời gian nộp bài trừ thời gian bất động ngoài cửa sổ",
        reason: "3 phút đầu hoàn toàn không tương tác IDE, rời tab 9 lần.",
      },
      {
        label: "Code sạch",
        value: 73,
        benchmark: 72,
        formula: "Chuẩn định dạng & tổ chức hàm",
        reason: "Code liền một khối, không có bình luận giải thích.",
      },
      {
        label: "Xử lý biên",
        value: 44,
        benchmark: 60,
        formula: "Điểm kiểm thử chủ động (Run / Custom Test)",
        reason: "0 lần bấm Run, 0 test tự tạo — nộp thẳng một lần duy nhất.",
      },
    ],
    behavior: {
      tabSwitches: 9,
      tabAwayText: "9 lần (tổng 2p48s)",
      runCount: 0,
      largePastes: 0,
      backspaces: 2,
    },
    assessment: {
      tone: "danger",
      title: "Cảnh báo đỏ: Dấu hiệu nhìn tài liệu ngoài và gõ chép lại tuần tự (Né bộ lọc Paste)",
      body: "Ứng viên bất động (idle) suốt 3 phút đầu và rời tab 9 lần, sau đó gõ một mạch lời giải hoàn chỉnh từ dòng #include đầu tiên xuống dòng return 0 cuối cùng với tốc độ đều tăm tắp (~120 ký tự/30s), chỉ bấm Backspace 2 lần sửa lỗi chính tả và không chạy thử (0 Run) trước khi Submit.",
    },
    milestones: [
      { second: 20, label: "Đọc đề", badgeTone: "info", detail: "Sao chép nội dung đề bài rồi rời cửa sổ" },
      { second: 95, label: "Rời tab ×5", badgeTone: "danger", detail: "Mất tiêu điểm cửa sổ liên tục 1p40s (Idle trên IDE)" },
      { second: 175, label: "Rời tab ×9", badgeTone: "danger", detail: "Quay lại IDE, đặt con trỏ ở dòng 1" },
      { second: 260, label: "Gõ tuyến tính", badgeTone: "warning", detail: "Gõ từ trên xuống dưới tốc độ đồng đều ~120 ký tự/30s, 0 sửa cấu trúc" },
      { second: 420, label: "0 Backspace logic", badgeTone: "warning", detail: "Viết thẳng mp.reserve(1 << 18) không cần tra cứu hay thử nghiệm" },
      { second: 545, label: "Submit thẳng (0 Run)", badgeTone: "danger", detail: "Nộp trực tiếp không qua bước Run test mẫu" },
    ],
    snapshots: [
      {
        second: 0,
        actionBadge: "00:00 · Mở bài thi — chưa có thao tác bàn phím",
        actionTone: "info",
        code: "// Chưa có thao tác gõ phím...",
      },
      {
        second: 60,
        actionBadge: "01:00 · WINDOW_BLUR — Rời khỏi tab thi (Lần 1..5)",
        actionTone: "danger",
        code: "// [IDLE 01:00] Trình soạn thảo không nhận sự kiện bàn phím (Ứng viên đang ở ngoài tab thi)",
      },
      {
        second: 185,
        actionBadge: "03:05 · Quay lại IDE sau 9 lần rời tab — bắt đầu gõ tuần tự từ dòng 1",
        actionTone: "warning",
        code: "#include <bits/stdc++.h>\n",
      },
      {
        second: 545,
        actionBadge: "09:05 · Hoàn tất gõ tuyến tính -> Submit trực tiếp (0 lần Run thử)",
        actionTone: "danger",
        code: KHANH_FINAL_SOLUTION,
      },
    ],
    linearTypingRange: {
      startSec: 185,
      endSec: 530,
      initialCode: "",
      finalCode: KHANH_FINAL_SOLUTION,
    },
    keystrokesPer30s: [
      { label: "00:30", value: 0, tone: "danger", note: "Rời tab lần 1–2" },
      { label: "01:00", value: 0, tone: "danger", note: "Idle ngoài cửa sổ" },
      { label: "01:30", value: 0, tone: "danger", note: "Rời tab lần 3–5" },
      { label: "02:00", value: 0, tone: "danger", note: "Idle ngoài cửa sổ" },
      { label: "02:30", value: 0, tone: "danger", note: "Rời tab lần 6–8" },
      { label: "03:00", value: 4, tone: "danger", note: "Rời tab lần 9 -> quay lại" },
      { label: "03:30", value: 119, tone: "warning", note: "Gõ đều tay từ dòng #include" },
      { label: "04:00", value: 121, tone: "warning", note: "Tốc độ phẳng bất thường" },
      { label: "04:30", value: 118, tone: "warning", note: "Không dừng suy nghĩ" },
      { label: "05:00", value: 122, tone: "warning", note: "0 lần xóa sửa nhánh if" },
      { label: "05:30", value: 120, tone: "warning", note: "Gõ tuần tự từ trên xuống" },
      { label: "06:00", value: 119, tone: "warning", note: "Gõ tuần tự vòng lặp for" },
      { label: "06:30", value: 121, tone: "warning", note: "Tốc độ đồng nhất ~4 ký tự/s" },
      { label: "07:00", value: 118, tone: "warning", note: "Không chạy thử test mẫu" },
      { label: "07:30", value: 120, tone: "warning", note: "Gõ tiếp nhánh return" },
      { label: "08:00", value: 117, tone: "warning", note: "Hoàn thiện dòng cuối" },
      { label: "08:30", value: 94, tone: "warning", note: "Đóng ngoặc main()" },
      { label: "09:00", value: 12, tone: "danger", note: "Nhấn Submit ngay (0 Run)" },
      { label: "09:30", value: 0, tone: "muted", note: "Đã nộp bài" },
      { label: "10:00", value: 0, tone: "muted", note: "Kết thúc phiên" },
    ],
  },
  {
    id: "cand_yen",
    name: "Lê Hoàng Yến",
    email: "yen.lehoang@techcorp.vn",
    position: "Senior Backend Engineer (Distributed Systems)",
    overallScore: 91,
    tagLabel: "Xuất sắc",
    tagTone: "info",
    problemSolved: "P001 — Tổng hai số & P008 — Lập lịch công việc",
    finalVerdict: "AC",
    execTimeMs: 64,
    memoryKb: 8960,
    radar: [
      {
        label: "Thuật toán",
        value: 95,
        benchmark: 68,
        formula: "Tối ưu O(N) kèm SplitMix64 chống Anti-Hash test",
        reason: "Chủ động phòng ngừa worst-case O(N²) của unordered_map trên GCC.",
      },
      {
        label: "Bộ nhớ",
        value: 92,
        benchmark: 70,
        formula: "8,9 MB / 128 MB + truyền tham chiếu const",
        reason: "Không sao chép dữ liệu thừa, reserve chính xác kích thước.",
      },
      {
        label: "Tốc độ",
        value: 88,
        benchmark: 65,
        formula: "AC ngay lần Submit đầu tiên ở phút 08:20 (64ms)",
        reason: "Thiết kế kỹ trước khi code giúp không mất phạt nộp sai.",
      },
      {
        label: "Code sạch",
        value: 94,
        benchmark: 72,
        formula: "Tách hàm thuần khiết findTwoSum + std::optional + docstring",
        reason: "Cấu trúc chuẩn production, dễ viết unit test độc lập.",
      },
      {
        label: "Xử lý biên",
        value: 86,
        benchmark: 60,
        formula: "3 lần chạy Custom Test bao phủ số âm, N=2 và không có nghiệm",
        reason: "Kiểm tra đầy đủ biên trước khi bấm Submit duy nhất 1 lần.",
      },
    ],
    behavior: {
      tabSwitches: 0,
      tabAwayText: "0 lần (Tập trung 100%)",
      runCount: 3,
      largePastes: 0,
      backspaces: 68,
    },
    assessment: {
      tone: "info",
      title: "Đánh giá kỹ thuật: Phong cách kỹ sư Senior — Thiết kế đặc tả trước khi cài đặt",
      body: "Ứng viên viết phân tích độ phức tạp và biên tràn số ngay đầu file, tách biệt rõ tầng thuật toán (findTwoSum trả về std::optional) khỏi tầng I/O, chủ động tạo 3 bộ test biên trước khi Submit AC ngay lần đầu.",
    },
    milestones: [
      { second: 40, label: "Đặc tả biên", badgeTone: "info", detail: "Ghi chú phân tích tràn số 64-bit & chống hash collision" },
      { second: 160, label: "Viết SafeHash", badgeTone: "primary", detail: "Cài đặt custom hash SplitMix64" },
      { second: 310, label: "Tách hàm thuần", badgeTone: "primary", detail: "Hoàn thành hàm findTwoSum trả về optional<pair>" },
      { second: 420, label: "Run 3 test biên", badgeTone: "success", detail: "Tự test mảng số âm [-10^9, 10^9], N=2 và vô nghiệm" },
      { second: 500, label: "Submit AC #1", badgeTone: "success", detail: "AC tuyệt đối 12/12 test ngay lần nộp đầu (64ms)" },
    ],
    snapshots: [
      { second: 0, actionBadge: "00:00 · Đọc đề & phác thảo đặc tả kỹ thuật", actionTone: "info", code: YEN_DESIGN_DRAFT.slice(0, 195) + "\n */" },
      { second: 150, actionBadge: "02:30 · Thiết kế struct SafeHash chống Anti-Hash", actionTone: "primary", code: YEN_DESIGN_DRAFT },
      { second: 340, actionBadge: "05:40 · Hoàn thiện hàm findTwoSum() & main()", actionTone: "primary", code: YEN_FINAL_AC },
      { second: 430, actionBadge: "07:10 · Chạy 3 Custom Edge-Case Tests -> Tất cả Passed", actionTone: "success", code: YEN_FINAL_AC },
      { second: 500, actionBadge: "08:20 · Submit lần 1 -> AC 12/12 (64ms · 8.9MB)", actionTone: "success", code: YEN_FINAL_AC },
    ],
    keystrokesPer30s: [
      { label: "00:30", value: 24, tone: "info", note: "Viết đặc tả độ phức tạp" },
      { label: "01:00", value: 68, tone: "info", note: "Ghi chú 2 điều kiện biên" },
      { label: "01:30", value: 95, tone: "primary", note: "Viết SafeHash" },
      { label: "02:00", value: 110, tone: "primary", note: "Hoàn thiện toán tử băm" },
      { label: "02:30", value: 74, tone: "primary", note: "Khai báo chữ ký hàm" },
      { label: "03:00", value: 126, tone: "primary", note: "Viết thân hàm findTwoSum" },
      { label: "03:30", value: 104, tone: "primary", note: "Xử lý optional trả về" },
      { label: "04:00", value: 88, tone: "primary", note: "Viết hàm main đọc dữ liệu" },
      { label: "04:30", value: 52, tone: "info", note: "Rà soát kiểu dữ liệu" },
      { label: "05:00", value: 46, tone: "primary", note: " Tinh chỉnh định dạng in" },
      { label: "05:30", value: 30, tone: "success", note: "Run Sample Test #1" },
      { label: "06:00", value: 42, tone: "info", note: "Nhập Custom Test âm lớn" },
      { label: "06:30", value: 35, tone: "success", note: "Run Custom Test #2" },
      { label: "07:00", value: 28, tone: "success", note: "Run Custom Test vô nghiệm" },
      { label: "07:30", value: 18, tone: "info", note: "Kiểm tra lần cuối" },
      { label: "08:00", value: 14, tone: "success", note: "Nhấn Submit" },
      { label: "08:30", value: 4, tone: "success", note: "Nhận kết quả AC (64ms)" },
      { label: "09:00", value: 0, tone: "muted", note: "Chuyển sang bài tiếp theo" },
      { label: "09:30", value: 0, tone: "muted", note: "Hoàn tất" },
      { label: "10:00", value: 0, tone: "muted", note: "Hoàn tất" },
    ],
  },
];

/** Tính nội dung mã nguồn và trạng thái hoạt động tại giây bất kỳ (0..600) */
export function resolvePlaybackFrame(candidate: CandidateProfile, second: number): PlaybackSnapshot {
  const activeSnap =
    [...candidate.snapshots].reverse().find((s) => second >= s.second) ?? candidate.snapshots[0];

  if (candidate.linearTypingRange) {
    const { startSec, endSec, finalCode } = candidate.linearTypingRange;
    if (second >= startSec && second < endSec) {
      const ratio = (second - startSec) / (endSec - startSec);
      const charCount = Math.max(1, Math.floor(ratio * finalCode.length));
      return {
        second,
        actionBadge: `${Math.floor(second / 60)
          .toString()
          .padStart(2, "0")}:${(second % 60)
          .toString()
          .padStart(2, "0")} · Đang gõ một mạch từ đầu đến cuối (${Math.round(ratio * 100)}% bài — 0 lần sửa lùi)`,
        actionTone: "warning",
        code: finalCode.slice(0, charCount) + "▋",
      };
    }
  }

  return activeSnap;
}

/* =========================================================
   4. PLATFORM SUPER ADMIN INFRASTRUCTURE & MULTI-TENANT DATA
   ========================================================= */

export interface JudgeWorkerNode {
  id: string;
  host: string;
  spec: string;
  status: "ACTIVE" | "DRAINING";
  cpuPct: number;
  ramPct: number;
  activeContainers: number;
  maxContainers: number;
  queueLane: string;
  judgedToday: number;
}

export const INITIAL_JUDGE_WORKERS: JudgeWorkerNode[] = [
  {
    id: "judge-worker-01",
    host: "10.240.1.11 · ap-southeast-1a",
    spec: "8 vCPU · 16 GB RAM · Cgroups v2",
    status: "ACTIVE",
    cpuPct: 78,
    ramPct: 64,
    activeContainers: 8,
    maxContainers: 8,
    queueLane: "HIGH (Contest Live)",
    judgedToday: 14820,
  },
  {
    id: "judge-worker-02",
    host: "10.240.1.12 · ap-southeast-1a",
    spec: "8 vCPU · 16 GB RAM · Cgroups v2",
    status: "ACTIVE",
    cpuPct: 72,
    ramPct: 59,
    activeContainers: 7,
    maxContainers: 8,
    queueLane: "HIGH (Contest Live)",
    judgedToday: 14390,
  },
  {
    id: "judge-worker-03",
    host: "10.240.2.21 · ap-southeast-1b",
    spec: "8 vCPU · 16 GB RAM · Cgroups v2",
    status: "ACTIVE",
    cpuPct: 65,
    ramPct: 54,
    activeContainers: 6,
    maxContainers: 8,
    queueLane: "HIGH + LOW",
    judgedToday: 12910,
  },
  {
    id: "judge-worker-04",
    host: "10.240.2.22 · ap-southeast-1b",
    spec: "8 vCPU · 16 GB RAM · Cgroups v2",
    status: "ACTIVE",
    cpuPct: 58,
    ramPct: 49,
    activeContainers: 5,
    maxContainers: 8,
    queueLane: "LOW (Bulk Re-judge)",
    judgedToday: 11405,
  },
];

/** Lưu lượng nộp bài 30 phút gần nhất — bùng nổ phút cuối trước giờ đóng băng/kết thúc kỳ thi */
export const SUBMISSIONS_PER_MIN_30M: AreaPoint[] = [
  { label: "-29p", value: 84 },
  { label: "-28p", value: 92 },
  { label: "-27p", value: 88 },
  { label: "-26p", value: 96 },
  { label: "-25p", value: 105 },
  { label: "-24p", value: 112 },
  { label: "-23p", value: 108 },
  { label: "-22p", value: 119 },
  { label: "-21p", value: 124 },
  { label: "-20p", value: 130 },
  { label: "-19p", value: 126 },
  { label: "-18p", value: 138 },
  { label: "-17p", value: 145 },
  { label: "-16p", value: 142 },
  { label: "-15p", value: 158 },
  { label: "-14p", value: 164 },
  { label: "-13p", value: 172 },
  { label: "-12p", value: 185 },
  { label: "-11p", value: 198 },
  { label: "-10p", value: 224, note: "10 phút cuối trước khi đóng kỳ thi" },
  { label: "-9p", value: 256 },
  { label: "-8p", value: 290 },
  { label: "-7p", value: 335, highlight: true, note: "Tự động ưu tiên làn HIGH cho bài thi trực tiếp" },
  { label: "-6p", value: 382, highlight: true, note: "Đỉnh cục bộ đợt nộp vét Bài B & Bài C" },
  { label: "-5p", value: 418, highlight: true, note: "Burst phút cuối kỳ thi (gấp 4,5× bình thường)" },
  { label: "-4p", value: 446, highlight: true, note: "Đỉnh tải 446 bài/phút — Tạm hoãn hàng đợi LOW Re-judge" },
  { label: "-3p", value: 429, highlight: true, note: "Burst phút áp chót" },
  { label: "-2p", value: 394, highlight: true, note: "2 phút cuối kỳ thi" },
  { label: "-1p", value: 368, highlight: true, note: "Phút cuối cùng" },
  { label: "Hiện tại", value: 342, note: "Đang xả nốt hàng đợi sau giờ đóng cổng" },
];

export interface SandboxPolicyFlag {
  flag: string;
  layer: string;
  threatBlocked: string;
  description: string;
}

export const DOCKER_SANDBOX_POLICIES: SandboxPolicyFlag[] = [
  {
    flag: "--network=none",
    layer: "Network Namespace",
    threatBlocked: "Reverse Shell / Rò rỉ Test Case",
    description: "Ngắt toàn bộ card mạng ảo; chỉ tồn tại loopback cô lập, không thể mở kết nối ra Internet hoặc LAN.",
  },
  {
    flag: "--memory=128m --memory-swap=128m",
    layer: "Cgroups v2 Memory",
    threatBlocked: "Cạn kiệt RAM máy chủ (OOM)",
    description: "Khóa cứng bộ nhớ vật lý tối đa 128MB và vô hiệu hóa hoàn toàn Swap; vượt ngưỡng trả về MLE tức thì.",
  },
  {
    flag: "--pids-limit=32",
    layer: "Cgroups v2 PIDs",
    threatBlocked: "Fork Bomb :(){ :|:& };:",
    description: "Giới hạn tối đa 32 tiến trình/luồng con trong container, ngăn chặn làm treo bảng tiến trình nhân Linux.",
  },
  {
    flag: "--read-only --tmpfs /tmp:rw,noexec,nosuid,size=64m",
    layer: "Mount Namespace",
    threatBlocked: "Ghi đè hệ thống / Thực thi mã độc",
    description: "Root filesystem chỉ đọc; thư mục tạm /tmp nằm trên RAM giới hạn 64MB và gắn cờ noexec cấm chạy binary tự sinh.",
  },
  {
    flag: "--user 1000:1000 --cap-drop=ALL",
    layer: "User & Capabilities",
    threatBlocked: "Leo thang đặc quyền Root",
    description: "Thực thi dưới UID không đặc quyền (1000:1000), tước bỏ toàn bộ Linux Capabilities và bật no-new-privileges.",
  },
  {
    flag: "--security-opt seccomp=sandbox-judge.json",
    layer: "Seccomp-BPF Filter",
    threatBlocked: "Syscall nguy hiểm (ptrace, mount, socket)",
    description: "Danh sách trắng syscall tối thiểu cho C++/Python/Java; chặn ngay từ tầng nhân mọi lời gọi hệ thống trái phép.",
  },
  {
    flag: "timeout --signal=SIGKILL 1.0s",
    layer: "Wall-clock Watchdog",
    threatBlocked: "Vòng lặp vô hạn while(true)",
    description: "Kết hợp đo CPU time Cgroups và bộ canh giờ thực gửi SIGKILL cưỡng bức khi vượt quá Time Limit.",
  },
];

export interface PlatformTenantRecord {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  brandColor: string;
  plan: "Starter" | "Pro" | "Enterprise";
  status: "ACTIVE" | "QUOTA_EXCEEDED" | "SUSPENDED";
  activeUsers: number;
  submissionsUsed: number;
  submissionsLimit: number;
  aiTutorUsed: number;
  aiTutorLimit: number;
  storageGbUsed: number;
  storageGbLimit: number;
}

export const PLATFORM_TENANTS_INITIAL: PlatformTenantRecord[] = [
  {
    id: "t_hust",
    name: "Đại học Bách Khoa Hà Nội",
    shortName: "HUST",
    slug: "hust",
    brandColor: "#c8102e",
    plan: "Pro",
    status: "ACTIVE",
    activeUsers: 3020,
    submissionsUsed: 31240,
    submissionsLimit: 50000,
    aiTutorUsed: 4120,
    aiTutorLimit: 5000,
    storageGbUsed: 12,
    storageGbLimit: 50,
  },
  {
    id: "t_fpt",
    name: "FPT Software",
    shortName: "FPT",
    slug: "fpt",
    brandColor: "#f37021",
    plan: "Enterprise",
    status: "ACTIVE",
    activeUsers: 540,
    submissionsUsed: 42800,
    submissionsLimit: 200000,
    aiTutorUsed: 0,
    aiTutorLimit: 20000,
    storageGbUsed: 28,
    storageGbLimit: 200,
  },
  {
    id: "t_hcmus",
    name: "ĐH Khoa học Tự nhiên TP.HCM",
    shortName: "HCMUS",
    slug: "hcmus",
    brandColor: "#2563eb",
    plan: "Pro",
    status: "ACTIVE",
    activeUsers: 1215,
    submissionsUsed: 19650,
    submissionsLimit: 50000,
    aiTutorUsed: 2340,
    aiTutorLimit: 5000,
    storageGbUsed: 9,
    storageGbLimit: 50,
  },
  {
    id: "t_abc",
    name: "ABC Coding Center",
    shortName: "ABC",
    slug: "abc-center",
    brandColor: "#a855f7",
    plan: "Starter",
    status: "QUOTA_EXCEEDED",
    activeUsers: 410,
    submissionsUsed: 10420,
    submissionsLimit: 10000,
    aiTutorUsed: 1000,
    aiTutorLimit: 1000,
    storageGbUsed: 4.8,
    storageGbLimit: 5,
  },
];
