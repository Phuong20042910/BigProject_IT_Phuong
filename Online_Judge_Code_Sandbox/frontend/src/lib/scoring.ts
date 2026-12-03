import type { AcmAttempt, AcmParticipant } from "./types";

export interface AcmCellState {
  label: string;
  accepted: boolean;
  acMinute?: number;
  /** Số lần nộp sai (không tính CE) trước khi AC, hoặc tổng số lần sai nếu chưa AC */
  wrongAttempts: number;
  /** Số lần lỗi biên dịch CE (không cộng 20 phút phạt) */
  ceCount: number;
  /** Số lần nộp trong giai đoạn đóng băng chưa được mở */
  pendingCount: number;
  /** Điểm phạt của bài này (0 nếu chưa AC) */
  penalty: number;
  /** Thí sinh giải được bài này sớm nhất (trong các bài AC hiển thị) */
  firstSolve: boolean;
}

export interface AcmScoreboardRow {
  rank: number;
  userId: string;
  name: string;
  solved: number;
  penalty: number;
  lastAcMinute: number;
  pendingTotal: number;
  cells: Record<string, AcmCellState>;
}

export interface AcmScoreboardOptions {
  frozen: boolean;
  freezeMinute: number;
  /** Tập các ô đã được mở băng từng bước bởi Resolver (`${userId}:${label}`) */
  revealedCells?: ReadonlySet<string>;
}

export interface AcmScoreboardResult {
  rows: AcmScoreboardRow[];
  firstSolveMinuteByLabel: Record<string, number | undefined>;
  totalPendingCells: number;
}

export function makeCellKey(userId: string, label: string): string {
  return `${userId}:${label}`;
}

/**
 * Bộ tính điểm chuẩn ACM-ICPC (thuần hàm, tất định):
 * - Penalty = tổng trên các bài AC của (acMinute + 20 * wrongAttemptsBeforeAc)
 * - Lỗi biên dịch (CE) KHÔNG bị tính 20 phút phạt
 * - Bài chưa AC KHÔNG bị cộng điểm phạt vào tổng penalty
 * - Khi frozen = true, các lần nộp có minute >= freezeMinute được ẩn vào pendingCount (trừ khi ô đã được Resolver mở)
 */
export function computeAcmScoreboard(
  participants: AcmParticipant[],
  labels: readonly string[],
  { frozen, freezeMinute, revealedCells }: AcmScoreboardOptions,
): AcmScoreboardResult {
  const firstSolveMinuteByLabel: Record<string, number | undefined> = {};
  let totalPendingCells = 0;

  const draftRows: AcmScoreboardRow[] = participants.map((participant) => {
    const cells: Record<string, AcmCellState> = {};
    let solved = 0;
    let penalty = 0;
    let lastAcMinute = 0;
    let pendingTotal = 0;

    for (const label of labels) {
      const rawAttempts: AcmAttempt[] = participant.attempts[label] ?? [];
      const sorted = [...rawAttempts].sort((a, b) => a[0] - b[0]);
      const cellFrozen = frozen && !revealedCells?.has(makeCellKey(participant.userId, label));

      const visibleAttempts = cellFrozen
        ? sorted.filter(([minute]) => minute < freezeMinute)
        : sorted;
      const hiddenAttempts = cellFrozen
        ? sorted.filter(([minute]) => minute >= freezeMinute)
        : [];

      let accepted = false;
      let acMinute: number | undefined;
      let wrongAttempts = 0;
      let ceCount = 0;

      for (const [minute, verdict] of visibleAttempts) {
        if (verdict === "AC") {
          accepted = true;
          acMinute = minute;
          break;
        }
        if (verdict === "CE") {
          ceCount += 1;
        } else {
          wrongAttempts += 1;
        }
      }

      // Nếu đã AC trước giờ đóng băng thì các lần nộp sau không còn ý nghĩa chờ mở băng
      const pendingCount = accepted ? 0 : hiddenAttempts.length;
      if (pendingCount > 0) {
        pendingTotal += pendingCount;
        totalPendingCells += 1;
      }

      const cellPenalty = accepted && acMinute !== undefined ? acMinute + 20 * wrongAttempts : 0;

      if (accepted && acMinute !== undefined) {
        solved += 1;
        penalty += cellPenalty;
        if (acMinute > lastAcMinute) {
          lastAcMinute = acMinute;
        }
        const prevEarliest = firstSolveMinuteByLabel[label];
        if (prevEarliest === undefined || acMinute < prevEarliest) {
          firstSolveMinuteByLabel[label] = acMinute;
        }
      }

      cells[label] = {
        label,
        accepted,
        acMinute,
        wrongAttempts,
        ceCount,
        pendingCount,
        penalty: cellPenalty,
        firstSolve: false,
      };
    }

    return {
      rank: 0,
      userId: participant.userId,
      name: participant.name,
      solved,
      penalty,
      lastAcMinute,
      pendingTotal,
      cells,
    };
  });

  // Đánh dấu First to Solve cho từng bài
  for (const row of draftRows) {
    for (const label of labels) {
      const cell = row.cells[label];
      const earliest = firstSolveMinuteByLabel[label];
      if (cell.accepted && earliest !== undefined && cell.acMinute === earliest) {
        cell.firstSolve = true;
      }
    }
  }

  // Sắp xếp: Số bài AC giảm dần -> Tổng Penalty tăng dần -> Thời điểm AC cuối tăng dần -> Tên
  draftRows.sort((a, b) => {
    if (b.solved !== a.solved) return b.solved - a.solved;
    if (a.penalty !== b.penalty) return a.penalty - b.penalty;
    if (a.lastAcMinute !== b.lastAcMinute) return a.lastAcMinute - b.lastAcMinute;
    return a.name.localeCompare(b.name, "vi");
  });

  draftRows.forEach((row, idx) => {
    row.rank = idx + 1;
  });

  return {
    rows: draftRows,
    firstSolveMinuteByLabel,
    totalPendingCells,
  };
}

export interface FrozenCellStep {
  key: string;
  userId: string;
  userName: string;
  label: string;
  pendingCount: number;
}

/**
 * Lấy danh sách các ô đang đóng băng theo thứ tự mở băng chuẩn ICPC Resolver:
 * đi từ thí sinh xếp hạng thấp lên cao để tạo kịch tính tối đa.
 */
export function getResolverSteps(
  participants: AcmParticipant[],
  labels: readonly string[],
  freezeMinute: number,
): FrozenCellStep[] {
  const frozenBoard = computeAcmScoreboard(participants, labels, {
    frozen: true,
    freezeMinute,
  });

  const steps: FrozenCellStep[] = [];
  for (let i = frozenBoard.rows.length - 1; i >= 0; i -= 1) {
    const row = frozenBoard.rows[i];
    for (const label of labels) {
      const cell = row.cells[label];
      if (cell.pendingCount > 0) {
        steps.push({
          key: makeCellKey(row.userId, label),
          userId: row.userId,
          userName: row.name,
          label,
          pendingCount: cell.pendingCount,
        });
      }
    }
  }
  return steps;
}

/** Định dạng chuỗi ISO tất định bằng phép cắt chuỗi (an toàn tuyệt đối với cacheComponents) */
export function formatIsoDateTime(iso: string): string {
  if (iso.length < 16) return iso;
  const year = iso.slice(0, 4);
  const month = iso.slice(5, 7);
  const day = iso.slice(8, 10);
  const time = iso.slice(11, 16);
  return `${time} · ${day}/${month}/${year}`;
}

/** Định dạng thời lượng kỳ thi từ số phút */
export function formatDurationVi(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${minutes} phút`;
  if (m === 0) return `${minutes} phút (${h} giờ)`;
  return `${minutes} phút (${h}h${String(m).padStart(2, "0")})`;
}
