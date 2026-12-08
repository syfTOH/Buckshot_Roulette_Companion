import { describe, expect, it } from 'vitest';
import {
  createRound,
  getDisplayState,
  getStats,
  setAutoFill,
  setMark,
  setProb,
  validateCounts,
  type RoundState,
} from '../src/engine';

function markSeq(state: RoundState): string[] {
  return state.shells.map((s) => (s.mark === 'live' ? '真' : s.mark === 'blank' ? '假' : '?'));
}

describe('validateCounts / createRound', () => {
  it('填二算一：6 总 3 真 → 空包弹 3', () => {
    expect(validateCounts(6, 3, 3)).toBeNull();
    const s = createRound(6, 3, 3);
    expect(s.total).toBe(6);
    expect(s.shells).toHaveLength(6);
  });

  it('非法输入被拒绝', () => {
    expect(validateCounts(1, 1, 0)).not.toBeNull();
    expect(validateCounts(9, 5, 4)).not.toBeNull();
    expect(validateCounts(6, 4, 3)).not.toBeNull();
    expect(validateCounts(6, -1, 7)).not.toBeNull();
  });
});

describe('自动填入', () => {
  it('例：6 发 3 真 3 假，标 1~3 发假 → 4~6 发自动填真', () => {
    let s = createRound(6, 3, 3, true);
    s = setMark(s, 0, 'blank');
    s = setMark(s, 1, 'blank');
    s = setMark(s, 2, 'blank');
    expect(markSeq(s)).toEqual(['假', '假', '假', '真', '真', '真']);
    expect(s.shells[3].origin).toBe('auto');
    expect(s.autoFillOn).toBe(true);
  });

  it('例：7 发 4 真 3 假，标 1/3/5/7 发真 → 2/4/6 发自动填假', () => {
    let s = createRound(7, 4, 3, true);
    s = setMark(s, 0, 'live');
    s = setMark(s, 2, 'live');
    s = setMark(s, 4, 'live');
    s = setMark(s, 6, 'live');
    expect(markSeq(s)).toEqual(['真', '假', '真', '假', '真', '假', '真']);
  });

  it('关闭自动填入 → 所有 auto 行回退 unknown', () => {
    let s = createRound(2, 1, 1, true);
    s = setMark(s, 0, 'live');
    expect(markSeq(s)).toEqual(['真', '假']);
    s = setAutoFill(s, false);
    expect(markSeq(s)).toEqual(['真', '?']);
    expect(s.autoFillOn).toBe(false);
  });

  it('点击 auto 行相同值 → 转手动，开关保持开启', () => {
    let s = createRound(2, 1, 1, true);
    s = setMark(s, 0, 'live');
    s = setMark(s, 1, 'blank'); // 点的是已 auto 的"假"
    expect(markSeq(s)).toEqual(['真', '假']);
    expect(s.shells[1].origin).toBe('manual');
    expect(s.autoFillOn).toBe(true);
    expect(s.contradiction).toBeNull();
  });
});

describe('矛盾处理', () => {
  it('改 auto 行为相反属性：允许、标红、提示、关闭自动填入，其余 auto 行保留', () => {
    let s = createRound(4, 2, 2, true);
    s = setMark(s, 0, 'blank');
    s = setMark(s, 1, 'blank');
    expect(markSeq(s)).toEqual(['假', '假', '真', '真']);
    s = setMark(s, 3, 'blank'); // 执意改第 4 发
    expect(s.contradiction).not.toBeNull();
    expect(s.contradiction!.rowIndex).toBe(3);
    expect(s.contradiction!.message).toContain('空包弹已标记 3 发');
    expect(s.autoFillOn).toBe(false);
    expect(markSeq(s)).toEqual(['假', '假', '真', '假']); // 第 3 发保留"真"
  });

  it('改 auto 行为 unknown：所有 auto 行回退 + 关闭自动填入', () => {
    let s = createRound(4, 2, 2, true);
    s = setMark(s, 0, 'blank');
    s = setMark(s, 1, 'blank');
    s = setMark(s, 2, 'unknown'); // 改第 3 发（auto 行）为 ？
    expect(markSeq(s)).toEqual(['假', '假', '?', '?']);
    expect(s.autoFillOn).toBe(false);
    expect(s.contradiction).toBeNull();
  });

  it('手动行引发的矛盾同样关闭自动填入；修正后标红与提示消除', () => {
    let s = createRound(3, 1, 2, true);
    s = setMark(s, 0, 'live');
    s = setMark(s, 1, 'live'); // 真弹超量（手动行）
    expect(s.contradiction).not.toBeNull();
    expect(s.autoFillOn).toBe(false);
    s = setMark(s, 1, 'unknown'); // 修正
    expect(s.contradiction).toBeNull();
    // 矛盾时自动填入已被关闭，其余 auto 行按面板 4 规则保留原值（第 3 发的"假"不回退）
    expect(markSeq(s)).toEqual(['真', '?', '假']);
    expect(s.shells[2].origin).toBe('auto');
  });
});

describe('概率计算', () => {
  it('例：5 发 3 真 2 假，标 1、5 发真 → 第 2 行 33.33%', () => {
    let s = createRound(5, 3, 2);
    s = setProb(s, true);
    s = setMark(s, 0, 'live');
    s = setMark(s, 4, 'live');
    const d = getDisplayState(s);
    expect(d.mode).toBe('probability');
    expect(d.probability!.rowIndex).toBe(1);
    expect(d.probability!.value).toBeCloseTo(1 / 3);
  });

  it('例：6 发 3 真 3 假，标第 1 假第 2 真 → 第 3 行 50.00%', () => {
    let s = createRound(6, 3, 3);
    s = setProb(s, true);
    s = setMark(s, 0, 'blank');
    s = setMark(s, 1, 'live');
    const d = getDisplayState(s);
    expect(d.probability!.rowIndex).toBe(2);
    expect(d.probability!.value).toBe(0.5);
  });

  it('确定态 + 自动填入关 + 概率开 → 0% 概率态呈现（面板 1）', () => {
    let s = createRound(2, 1, 1);
    s = setProb(s, true);
    s = setMark(s, 0, 'live');
    const d = getDisplayState(s);
    expect(d.mode).toBe('probability');
    expect(d.probability!.rowIndex).toBe(1);
    expect(d.probability!.value).toBe(0);
  });

  it('打开自动填入后概率消失（显示层互斥，开关均保持开启）', () => {
    let s = createRound(2, 1, 1);
    s = setProb(s, true);
    s = setMark(s, 0, 'live');
    s = setAutoFill(s, true);
    expect(s.autoFillOn).toBe(true);
    expect(s.probOn).toBe(true);
    expect(markSeq(s)).toEqual(['真', '假']);
    const d = getDisplayState(s);
    expect(d.mode).toBe('plain');
    expect(d.probability).toBeNull();
  });

  it('概率只挂在第一个未标记行，标记后自动转移', () => {
    let s = createRound(6, 3, 3);
    s = setProb(s, true);
    s = setMark(s, 0, 'blank');
    s = setMark(s, 1, 'live');
    expect(getDisplayState(s).probability!.rowIndex).toBe(2);
    s = setMark(s, 2, 'live');
    expect(getDisplayState(s).probability!.rowIndex).toBe(3);
  });

  it('两开关关闭 → 纯手动 plain 模式', () => {
    let s = createRound(2, 1, 1);
    s = setMark(s, 0, 'live');
    expect(getDisplayState(s).mode).toBe('plain');
  });

  it('双开关同开且未全部确定 → 仍显示概率（面板 3 规则）', () => {
    let s = createRound(6, 3, 3, true, true);
    s = setMark(s, 0, 'live');
    expect(s.shells.every((sh) => sh.mark !== 'unknown')).toBe(false);
    const d = getDisplayState(s);
    expect(d.mode).toBe('probability');
    expect(d.probability!.rowIndex).toBe(1);
    expect(d.probability!.value).toBeCloseTo(2 / 5);
  });

  it('双开关同开且全部可确定 → 自动填入落地，概率自然消失', () => {
    let s = createRound(2, 1, 1, true, true);
    s = setMark(s, 0, 'live');
    expect(markSeq(s)).toEqual(['真', '假']);
    expect(getDisplayState(s).mode).toBe('plain');
  });

  it('统计正确', () => {
    let s = createRound(6, 3, 3);
    s = setMark(s, 0, 'live');
    s = setMark(s, 1, 'blank');
    const st = getStats(s);
    expect(st).toEqual({ liveMarked: 1, blankMarked: 1, unknownCount: 4, remainingLive: 2, remainingBlank: 2 });
  });
});
