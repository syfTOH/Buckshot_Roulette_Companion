/**
 * Buckshot Roulette Companion - core inference engine
 *
 * 纯函数实现，零依赖。所有已确认的产品规则：
 *  - 三变量填二算一（总弹数 / 真弹数 / 空包弹数，2~8 发）
 *  - 每发弹药 "unknown | live | blank" 三态，任何行任何时候可手动修改
 *  - 矛盾：最后一次修改的行标红 + 原因提示；任何矛盾都会关闭"自动填入"开关
 *  - "自动填入"开启时，剩余可完全确定则全部自动填入（带 auto 标记）
 *  - 修改 auto 行为相反属性：允许，标红 + 提示，其余 auto 行保留原值，关闭自动填入
 *  - 修改 auto 行为 unknown：所有 auto 行回退 unknown，关闭自动填入
 *  - 点击 auto 行但值不变：转为手动标记，功能保持开启
 *  - 关闭"自动填入"开关：所有 auto 行回退 unknown
 *  - "概率计算"开启且未自动填入时，第一个未标记行显示 P(真) = 剩余真弹 / 未标记数
 *    （确定态以 100%/0% 概率态呈现，两开关仅显示层互斥）
 */

export type Mark = 'unknown' | 'live' | 'blank';
export type Origin = 'manual' | 'auto';

export interface Shell {
  mark: Mark;
  origin: Origin;
}

export interface Contradiction {
  rowIndex: number;
  message: string;
}

export interface RoundState {
  total: number;
  live: number;
  blank: number;
  shells: Shell[];
  autoFillOn: boolean;
  probOn: boolean;
  contradiction: Contradiction | null;
}

export interface Stats {
  liveMarked: number;
  blankMarked: number;
  unknownCount: number;
  remainingLive: number;
  remainingBlank: number;
}

export type DisplayMode = 'contradiction' | 'probability' | 'plain';

export interface DisplayState {
  mode: DisplayMode;
  probability: { rowIndex: number; value: number } | null;
}

/** 校验弹量输入，合法返回 null，非法返回错误信息 */
export function validateCounts(total: number, live: number, blank: number): string | null {
  if (!Number.isInteger(total) || !Number.isInteger(live) || !Number.isInteger(blank)) {
    return '弹数必须为整数';
  }
  if (total < 2 || total > 8) return '总弹数必须在 2~8 之间';
  if (live < 0 || blank < 0) return '真弹数与空包弹数不能为负';
  if (live + blank !== total) return '真弹数 + 空包弹数 必须等于总弹数';
  return null;
}

/** 创建一个新回合。autoFillOn / probOn 由 UI 决定（应用每次启动默认关闭） */
export function createRound(total: number, live: number, blank: number, autoFillOn = false, probOn = false): RoundState {
  const err = validateCounts(total, live, blank);
  if (err) throw new Error(err);
  const state: RoundState = {
    total,
    live,
    blank,
    shells: Array.from({ length: total }, () => ({ mark: 'unknown' as Mark, origin: 'manual' as Origin })),
    autoFillOn,
    probOn,
    contradiction: null,
  };
  return applyAutoFillIfEnabled(state);
}

export function getStats(state: RoundState): Stats {
  let liveMarked = 0;
  let blankMarked = 0;
  let unknownCount = 0;
  for (const shell of state.shells) {
    if (shell.mark === 'live') liveMarked += 1;
    else if (shell.mark === 'blank') blankMarked += 1;
    else unknownCount += 1;
  }
  return {
    liveMarked,
    blankMarked,
    unknownCount,
    remainingLive: state.live - liveMarked,
    remainingBlank: state.blank - blankMarked,
  };
}

/** 剩余未标记行是否可完全确定；可确定时返回应填入的属性 */
function determineFill(stats: Stats): Mark | null {
  const { unknownCount, remainingLive, remainingBlank } = stats;
  if (unknownCount === 0) return null;
  if (remainingLive === 0 && remainingBlank === 0) return null; // 异常防护
  if (remainingLive === unknownCount) return 'live';
  if (remainingBlank === unknownCount) return 'blank';
  if (remainingBlank === 0) return 'live';
  if (remainingLive === 0) return 'blank';
  return null;
}

function applyAutoFillIfEnabled(state: RoundState): RoundState {
  if (!state.autoFillOn) return state;
  const fill = determineFill(getStats(state));
  if (!fill) return state;
  const shells = state.shells.map((s) => (s.mark === 'unknown' ? { mark: fill, origin: 'auto' as Origin } : { ...s }));
  return { ...state, shells };
}

/** 切换"自动填入"开关。开启时立即推理填入；关闭时所有 auto 行回退 unknown。存在矛盾时不填入 */
export function setAutoFill(state: RoundState, on: boolean): RoundState {
  if (on === state.autoFillOn) return state;
  if (on) {
    if (state.contradiction) return { ...state, autoFillOn: true };
    return applyAutoFillIfEnabled({ ...state, autoFillOn: true });
  }
  const shells = state.shells.map((s) => (s.origin === 'auto' ? { mark: 'unknown' as Mark, origin: 'manual' as Origin } : { ...s }));
  return { ...state, autoFillOn: false, shells };
}

export function setProb(state: RoundState, on: boolean): RoundState {
  if (on === state.probOn) return state;
  return { ...state, probOn: on };
}

/**
 * 标记某一发。规则要点：
 *  - auto 行点击相同值 → 转手动，功能不变
 *  - auto 行改为 unknown → 全部 auto 行回退，关闭自动填入
 *  - 任何标记引发矛盾 → 该行标红 + 提示，关闭自动填入（含手动行引发的矛盾）
 *  - 修改后逻辑无误 → 标红与提示自动消除
 */
export function setMark(state: RoundState, index: number, mark: Mark): RoundState {
  if (index < 0 || index >= state.shells.length) return state;
  const shells = state.shells.map((s) => ({ ...s }));
  const target = shells[index];
  let autoFillOn = state.autoFillOn;

  if (target.origin === 'auto') {
    if (mark === target.mark) {
      target.origin = 'manual';
    } else if (mark === 'unknown') {
      for (const shell of shells) {
        if (shell.origin === 'auto') {
          shell.mark = 'unknown';
          shell.origin = 'manual';
        }
      }
      autoFillOn = false;
    } else {
      target.mark = mark;
      target.origin = 'manual';
      autoFillOn = false;
    }
  } else {
    target.mark = mark;
    target.origin = 'manual';
  }

  let next: RoundState = { ...state, shells, autoFillOn };

  // 数量合法性验证（矛盾挂最后一次修改的行）
  const stats = getStats(next);
  let contradiction: Contradiction | null = null;
  if (stats.liveMarked > next.live) {
    contradiction = {
      rowIndex: index,
      message: `逻辑错误：真弹已标记 ${stats.liveMarked} 发，但本回合真弹总数只有 ${next.live} 发`,
    };
  } else if (stats.blankMarked > next.blank) {
    contradiction = {
      rowIndex: index,
      message: `逻辑错误：空包弹已标记 ${stats.blankMarked} 发，但本回合空包弹总数只有 ${next.blank} 发`,
    };
  }
  if (contradiction && next.autoFillOn) {
    next.autoFillOn = false;
  }
  next.contradiction = contradiction;

  return applyAutoFillIfEnabled(next);
}

/** 展示层推导：矛盾 > 概率态（只要还有未确定的子弹且开关开启，两开关同开时也显示概率） */
export function getDisplayState(state: RoundState): DisplayState {
  if (state.contradiction) {
    return { mode: 'contradiction', probability: null };
  }
  const stats = getStats(state);
  if (state.probOn && stats.unknownCount > 0) {
    const rowIndex = state.shells.findIndex((s) => s.mark === 'unknown');
    return {
      mode: 'probability',
      probability: { rowIndex, value: stats.remainingLive / stats.unknownCount },
    };
  }
  return { mode: 'plain', probability: null };
}
