import type { Problem } from "../types";

export const PROBLEMS: Problem[] = [
  {
    id: "P001",
    slug: "two-sum",
    title: "Tổng hai số",
    difficulty: "EASY",
    tags: ["Hash Table", "Array"],
    acceptanceRate: 62,
    timeLimitMs: 1000,
    memoryLimitMb: 128,
    scoringType: "ACM_ICPC",
    visibility: "GLOBAL_PUBLIC",
    status: "APPROVED",
    author: "TS. Trần Minh",
    myStatus: "TLE",
    statement:
      "Cho dãy gồm **n** số nguyên a₁, a₂, …, aₙ và một số nguyên **target**. Hãy tìm hai chỉ số **i < j** sao cho aᵢ + aⱼ = target. Nếu có nhiều đáp án, in ra bất kỳ cặp nào. Nếu không tồn tại, in `-1`.",
    inputSpec: "Dòng 1: hai số n và target. Dòng 2: n số nguyên a₁ … aₙ.",
    outputSpec: "Hai chỉ số i j (đánh số từ 1), hoặc -1 nếu không tồn tại.",
    constraints: "2 ≤ n ≤ 10⁵ · |aᵢ|, |target| ≤ 10⁹",
    samples: [
      { input: "4 9\n2 7 11 15", output: "1 2" },
      { input: "3 6\n3 2 4", output: "2 3" },
    ],
    hiddenTestCount: 12,
  },
  {
    id: "P002",
    slug: "shortest-path",
    title: "Đường đi ngắn nhất",
    difficulty: "MEDIUM",
    tags: ["Graph", "Dijkstra"],
    acceptanceRate: 38,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    scoringType: "IOI",
    visibility: "CONTEST_ONLY",
    status: "IN_REVIEW",
    author: "TS. Trần Minh",
    myStatus: "WA",
    statement:
      "Cho đồ thị vô hướng có trọng số gồm **N** đỉnh và **M** cạnh. Hãy tìm độ dài đường đi ngắn nhất từ đỉnh 1 đến đỉnh N và in ra một đường đi bất kỳ đạt độ dài đó.",
    inputSpec: "Dòng 1: N, M. M dòng tiếp theo: u v w — cạnh nối u, v có trọng số w.",
    outputSpec: "Dòng 1: độ dài ngắn nhất. Dòng 2: k và k đỉnh trên đường đi. In -1 nếu không có đường.",
    constraints: "2 ≤ N ≤ 10⁵ · 1 ≤ M ≤ 2·10⁵ · 1 ≤ w ≤ 10⁹",
    samples: [{ input: "4 4\n1 2 2\n2 4 3\n1 3 1\n3 4 4", output: "5\n3 1 2 4" }],
    hiddenTestCount: 22,
    subtasks: [
      { id: 1, constraint: "N ≤ 100", tests: "#1–#6", points: 20 },
      { id: 2, constraint: "N ≤ 5.000", tests: "#7–#14", points: 30 },
      { id: 3, constraint: "N ≤ 10⁵", tests: "#15–#22", points: 50 },
    ],
  },
  {
    id: "P003",
    slug: "lis",
    title: "Dãy con tăng dài nhất",
    difficulty: "MEDIUM",
    tags: ["Dynamic Programming", "Binary Search"],
    acceptanceRate: 41,
    timeLimitMs: 1000,
    memoryLimitMb: 128,
    scoringType: "ACM_ICPC",
    visibility: "GLOBAL_PUBLIC",
    status: "APPROVED",
    author: "ThS. Đỗ Nga",
    statement: "Cho dãy **n** số nguyên. Tìm độ dài dãy con tăng ngặt dài nhất.",
    inputSpec: "Dòng 1: n. Dòng 2: n số nguyên.",
    outputSpec: "Một số nguyên — độ dài dãy con tăng dài nhất.",
    constraints: "1 ≤ n ≤ 10⁵ · |aᵢ| ≤ 10⁹",
    samples: [{ input: "6\n5 2 8 6 3 9", output: "3" }],
    hiddenTestCount: 15,
  },
  {
    id: "P004",
    slug: "mst",
    title: "Cây khung nhỏ nhất",
    difficulty: "HARD",
    tags: ["Graph", "DSU", "Greedy"],
    acceptanceRate: 24,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    scoringType: "ACM_ICPC",
    visibility: "TENANT_PRIVATE",
    status: "APPROVED",
    author: "TS. Trần Minh",
    myStatus: "TRIED",
    statement: "Cho đồ thị liên thông **N** đỉnh **M** cạnh có trọng số. Tính tổng trọng số cây khung nhỏ nhất.",
    inputSpec: "Dòng 1: N, M. M dòng tiếp: u v w.",
    outputSpec: "Tổng trọng số cây khung nhỏ nhất.",
    constraints: "N ≤ 10⁵ · M ≤ 2·10⁵",
    samples: [{ input: "3 3\n1 2 1\n2 3 2\n1 3 4", output: "3" }],
    hiddenTestCount: 18,
  },
  {
    id: "P005",
    slug: "count-primes",
    title: "Đếm số nguyên tố",
    difficulty: "EASY",
    tags: ["Math", "Sieve"],
    acceptanceRate: 71,
    timeLimitMs: 1000,
    memoryLimitMb: 128,
    scoringType: "ACM_ICPC",
    visibility: "GLOBAL_PUBLIC",
    status: "APPROVED",
    author: "ThS. Đỗ Nga",
    myStatus: "AC",
    statement: "Đếm số lượng số nguyên tố không vượt quá **N**.",
    inputSpec: "Một số nguyên N.",
    outputSpec: "Số lượng số nguyên tố ≤ N.",
    constraints: "1 ≤ N ≤ 10⁷",
    samples: [{ input: "10", output: "4" }],
    hiddenTestCount: 10,
  },
  {
    id: "P006",
    slug: "range-query",
    title: "Truy vấn đoạn",
    difficulty: "HARD",
    tags: ["Segment Tree", "Lazy Propagation"],
    acceptanceRate: 19,
    timeLimitMs: 1500,
    memoryLimitMb: 256,
    scoringType: "IOI",
    visibility: "GLOBAL_PUBLIC",
    status: "APPROVED",
    author: "TS. Trần Minh",
    statement: "Cho dãy **n** phần tử và **q** truy vấn: cộng một giá trị vào đoạn [l, r] hoặc hỏi tổng đoạn [l, r].",
    inputSpec: "Dòng 1: n, q. Dòng 2: dãy a. q dòng tiếp: truy vấn.",
    outputSpec: "Với mỗi truy vấn hỏi, in ra tổng đoạn.",
    constraints: "n, q ≤ 2·10⁵",
    samples: [{ input: "5 3\n1 2 3 4 5\n2 1 3\n1 2 4 10\n2 1 5", output: "6\n45" }],
    hiddenTestCount: 25,
    subtasks: [
      { id: 1, constraint: "n, q ≤ 100", tests: "#1–#5", points: 20 },
      { id: 2, constraint: "n, q ≤ 5.000", tests: "#6–#15", points: 30 },
      { id: 3, constraint: "Toàn bộ ràng buộc", tests: "#16–#25", points: 50 },
    ],
  },
  {
    id: "P007",
    slug: "longest-palindrome",
    title: "Xâu đối xứng dài nhất",
    difficulty: "MEDIUM",
    tags: ["String", "Dynamic Programming"],
    acceptanceRate: 33,
    timeLimitMs: 1000,
    memoryLimitMb: 128,
    scoringType: "ACM_ICPC",
    visibility: "TENANT_PRIVATE",
    status: "IN_REVIEW",
    author: "ThS. Đỗ Nga",
    statement: "Cho xâu **s**. Tìm độ dài xâu con liên tiếp đối xứng dài nhất.",
    inputSpec: "Một xâu s gồm chữ cái thường.",
    outputSpec: "Độ dài xâu con đối xứng dài nhất.",
    constraints: "|s| ≤ 10⁶",
    samples: [{ input: "babad", output: "3" }],
    hiddenTestCount: 15,
  },
  {
    id: "P008",
    slug: "job-scheduling",
    title: "Lập lịch công việc",
    difficulty: "MEDIUM",
    tags: ["Greedy", "Sorting"],
    acceptanceRate: 45,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    scoringType: "ACM_ICPC",
    visibility: "TENANT_PRIVATE",
    status: "DRAFT",
    author: "TS. Trần Minh",
    statement: "Có **n** công việc, mỗi việc có thời hạn và lợi nhuận. Chọn tập công việc để tổng lợi nhuận lớn nhất.",
    inputSpec: "Dòng 1: n. n dòng tiếp: deadline, profit.",
    outputSpec: "Tổng lợi nhuận lớn nhất.",
    constraints: "n ≤ 10⁵",
    samples: [{ input: "4\n2 100\n1 19\n2 27\n1 25", output: "127" }],
    hiddenTestCount: 30,
  },
];

export function getProblem(idOrSlug: string) {
  return PROBLEMS.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
}

/** Code khởi tạo trong IDE: cố tình dùng O(N²) để minh hoạ TLE */
export const STARTER_CODE: Record<string, string> = {
  cpp20: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n; long long target;
    cin >> n >> target;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    // Duyệt mọi cặp (i, j): O(N^2)
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if (a[i] + a[j] == target) {
                cout << i + 1 << " " << j + 1;
                return 0;
            }
    cout << -1;
    return 0;
}
`,
  python311: `import sys

def main():
    data = sys.stdin.read().split()
    n, target = int(data[0]), int(data[1])
    a = list(map(int, data[2:2 + n]))

    # Duyệt mọi cặp (i, j): O(N^2)
    for i in range(n):
        for j in range(i + 1, n):
            if a[i] + a[j] == target:
                print(i + 1, j + 1)
                return
    print(-1)

main()
`,
  java17: `import java.util.*;
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int n = Integer.parseInt(st.nextToken());
        long target = Long.parseLong(st.nextToken());
        long[] a = new long[n];
        st = new StringTokenizer(br.readLine());
        for (int i = 0; i < n; i++) a[i] = Long.parseLong(st.nextToken());

        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++)
                if (a[i] + a[j] == target) {
                    System.out.println((i + 1) + " " + (j + 1));
                    return;
                }
        System.out.println(-1);
    }
}
`,
  go122: `package main

import "fmt"

func main() {
    var n int
    var target int64
    fmt.Scan(&n, &target)
    a := make([]int64, n)
    for i := range a {
        fmt.Scan(&a[i])
    }
    for i := 0; i < n; i++ {
        for j := i + 1; j < n; j++ {
            if a[i]+a[j] == target {
                fmt.Println(i+1, j+1)
                return
            }
        }
    }
    fmt.Println(-1)
}
`,
  node20: `const data = require("fs").readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
const [n, target] = data;
const a = data.slice(2, 2 + n);

for (let i = 0; i < n; i++)
  for (let j = i + 1; j < n; j++)
    if (a[i] + a[j] === target) {
      console.log(i + 1, j + 1);
      process.exit(0);
    }
console.log(-1);
`,
};
