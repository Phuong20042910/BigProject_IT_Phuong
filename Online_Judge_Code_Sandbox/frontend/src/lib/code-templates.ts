import type { Language } from "./types";

/** Minimal stdin/stdout scaffolds. These intentionally contain no problem solution. */
export const CODE_TEMPLATES: Record<Language, string> = {
  cpp20: `#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // TODO: Đọc dữ liệu từ stdin, xử lý bài toán và ghi kết quả ra stdout.

    return 0;
}
`,
  python311: `import sys

def solve():
    data = sys.stdin.read().strip().split()
    # TODO: Đọc dữ liệu từ stdin, xử lý bài toán và ghi kết quả ra stdout.

if __name__ == "__main__":
    solve()
`,
  java17: `import java.io.BufferedReader;
import java.io.InputStreamReader;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
        // TODO: Đọc dữ liệu từ stdin, xử lý bài toán và ghi kết quả ra stdout.
    }
}
`,
  go122: `package main

import (
    "bufio"
    "os"
)

func main() {
    reader := bufio.NewReader(os.Stdin)
    _ = reader
    // TODO: Đọc dữ liệu từ stdin, xử lý bài toán và ghi kết quả ra stdout.
}
`,
  node20: `const fs = require("fs");
const input = fs.readFileSync(0, "utf8").trim();

function solve() {
  const data = input.length ? input.split(/\\s+/) : [];
  // TODO: Đọc dữ liệu từ stdin, xử lý bài toán và ghi kết quả ra stdout.
}

solve();
`,
};
