import {
  createRound,
  setMark,
  setAutoFill,
  setProb,
  getDisplayState,
  getStats,
  validateCounts,
  type Contradiction,
  type Mark,
  type RoundState,
} from '@brc/core';

interface HistItem {
  id: number;
  label: string;
  total: number;
  live: number;
  blank: number;
  marks: Mark[];
  locked: boolean;
}

interface Session {
  roundSeq: number;
  current: RoundState | null;
  history: HistItem[];
  histSeq: number;
}

const STORE_KEY = 'brc-session-v2';
const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

let session: Session = { roundSeq: 1, current: null, history: [], histSeq: 1 };
let autoPref = false;
let probPref = false;
/** 当前由恒等式自动算出的输入框（填二算一），用户改动其他项时失效重算 */
let derivedKey: CountKey | null = null;

const inputs: Record<'total' | 'live' | 'blank', HTMLInputElement> = {
  total: $('#in-total'),
  live: $('#in-live'),
  blank: $('#in-blank'),
};
type CountKey = keyof typeof inputs;

function save(): void {
  localStorage.setItem(STORE_KEY, JSON.stringify(session));
}

function load(): void {
  const raw = localStorage.getItem(STORE_KEY) ?? localStorage.getItem('brc-session-v1');
  if (raw) {
    try {
      const data = JSON.parse(raw) as Partial<Session>;
      session = {
        roundSeq: typeof data.roundSeq === 'number' ? data.roundSeq : 1,
        current: data.current ?? null,
        history: Array.isArray(data.history)
          ? data.history.map((h) => ({ ...h, locked: Boolean((h as Partial<HistItem>).locked) }))
          : [],
        histSeq: typeof data.histSeq === 'number' ? data.histSeq : 1,
      };
    } catch {
      /* 忽略损坏的存档 */
    }
  }
  // 每次启动：两个功能开关默认关闭；已自动填入的行回退为 ？
  autoPref = false;
  probPref = false;
  if (session.current) {
    session.current = setProb(setAutoFill({ ...session.current, autoFillOn: false, probOn: false }, false), false);
    // 回填弹量输入框，保持界面一致
    inputs.total.value = String(session.current.total);
    inputs.live.value = String(session.current.live);
    inputs.blank.value = String(session.current.blank);
  }
}

function readCounts(): Record<CountKey, number | null> {
  const out = {} as Record<CountKey, number | null>;
  (Object.keys(inputs) as CountKey[]).forEach((k) => {
    const v = inputs[k].value.trim();
    const n = v === '' ? NaN : Number(v);
    out[k] = Number.isFinite(n) ? n : null;
  });
  return out;
}

/**
 * 填二算一：恰好填入两项时按恒等式"总弹数 = 真弹数 + 空包弹数"算出第三项并置只读。
 *  - 缺总弹数  → 总弹数 = 真弹数 + 空包弹数
 *  - 缺真弹数  → 真弹数 = 总弹数 - 空包弹数
 *  - 缺空包弹数 → 空包弹数 = 总弹数 - 真弹数
 * 用户修改了作为推算依据的项，或清除某项导致不再恰好两项时，全部恢复可编辑。
 */
function deriveCounts(): void {
  const keys = Object.keys(inputs) as CountKey[];
  const c = readCounts();
  const filled = keys.filter((k) => c[k] !== null);

  if (filled.length === 2) {
    const missing = keys.find((k) => c[k] === null)!;
    let derived: number;
    if (missing === 'total') derived = c.live! + c.blank!;
    else if (missing === 'live') derived = c.total! - c.blank!;
    else derived = c.total! - c.live!;
    inputs[missing].value = String(derived);
    inputs[missing].readOnly = true;
    derivedKey = missing;
  } else {
    keys.forEach((k) => {
      inputs[k].readOnly = false;
    });
    derivedKey = null;
  }
}

function onCountInput(edited: CountKey): void {
  // 用户改动了非推算项 → 原推算结果作废，清空并解锁
  if (derivedKey && derivedKey !== edited) {
    inputs[derivedKey].value = '';
    inputs[derivedKey].readOnly = false;
    derivedKey = null;
  }
  deriveCounts();
}

/** 标记数量与输入弹量的一致性校验（修改弹量后保留原标记重新验证） */
function revalidateMarks(state: RoundState): RoundState {
  const st = getStats(state);
  let contradiction: Contradiction | null = null;
  if (st.liveMarked > state.live) {
    const rowIndex = state.shells.findIndex((s) => s.mark === 'live');
    contradiction = { rowIndex: Math.max(rowIndex, 0), message: `逻辑错误：真弹已标记 ${st.liveMarked} 发，但本回合真弹总数只有 ${state.live} 发` };
  } else if (st.blankMarked > state.blank) {
    const rowIndex = state.shells.findIndex((s) => s.mark === 'blank');
    contradiction = { rowIndex: Math.max(rowIndex, 0), message: `逻辑错误：空包弹已标记 ${st.blankMarked} 发，但本回合空包弹总数只有 ${state.blank} 发` };
  }
  let next: RoundState = { ...state, contradiction };
  if (contradiction && next.autoFillOn) next.autoFillOn = false;
  return next;
}

/**
 * 实时同步：只要三项弹量合法（总弹数 2~8 整数且恒等式成立）就维持一个可用回合。
 *  - 总弹数变化 → 新建回合（标记清空）
 *  - 真/空弹数变化 → 保留已标记，重新校验一致性
 *  - 弹量不完整或非法 → 不维持回合
 */
function syncRound(): void {
  const c = readCounts();
  const keys = Object.keys(inputs) as CountKey[];
  const allFilled = keys.every((k) => c[k] !== null);

  const errEl = $('#setup-error') as HTMLElement;
  if (allFilled) {
    const err = validateCounts(c.total!, c.live!, c.blank!);
    errEl.hidden = !err;
    errEl.textContent = err ?? '';
  } else {
    errEl.hidden = true;
  }

  const fullValid =
    c.total !== null &&
    Number.isInteger(c.total) &&
    c.total >= 2 &&
    c.total <= 8 &&
    c.live !== null &&
    c.blank !== null &&
    !validateCounts(c.total, c.live, c.blank);

  if (!fullValid) {
    // 弹量不完整/非法：若当前回合与输入一致则保留，否则清空
    const matches =
      session.current &&
      c.total === session.current.total &&
      c.live === session.current.live &&
      c.blank === session.current.blank;
    if (!matches) session.current = null;
    return;
  }

  if (!session.current || session.current.total !== c.total) {
    session.current = createRound(c.total!, c.live!, c.blank!, autoPref, probPref);
  } else if (session.current.live !== c.live || session.current.blank !== c.blank) {
    const shells = session.current.shells;
    let next = createRound(c.total!, c.live!, c.blank!, autoPref, probPref);
    next = { ...next, shells: next.shells.map((_, i) => ({ ...shells[i] })) };
    session.current = revalidateMarks(next);
  }
}

function markText(m: Mark): string {
  return m === 'live' ? '真' : m === 'blank' ? '假' : '？';
}

function render(): void {
  ($('#chk-autofill') as HTMLInputElement).checked = autoPref;
  ($('#chk-prob') as HTMLInputElement).checked = probPref;
  ($('#toggle-autofill') as HTMLElement).classList.toggle('on', autoPref);
  ($('#toggle-prob') as HTMLElement).classList.toggle('on', probPref);

  renderShells();

  const histCard = $('#history-card') as HTMLElement;
  histCard.hidden = session.history.length === 0;
  renderHistory();
}

function renderShells(): void {
  const list = $('#shell-list') as HTMLElement;
  list.innerHTML = '';
  const c = readCounts();
  const totalValid = c.total !== null && Number.isInteger(c.total) && c.total >= 2 && c.total <= 8;

  if (!totalValid) {
    (list.parentElement as HTMLElement).classList.add('no-round');
    return;
  }
  (list.parentElement as HTMLElement).classList.remove('no-round');

  const state = session.current;
  const display = state ? getDisplayState(state) : null;
  const count = c.total!;

  for (let i = 0; i < count; i++) {
    const row = document.createElement('div');
    row.className = 'shell-row';
    const shell = state?.shells[i];
    if (!state || !shell) row.classList.add('disabled');
    else if (display!.mode === 'contradiction' && state.contradiction?.rowIndex === i) row.classList.add('danger');
    else if (shell.origin === 'auto') row.classList.add('auto');

    const label = document.createElement('span');
    label.className = 'row-label';
    label.textContent = `第${i + 1}发`;
    row.appendChild(label);

    (['unknown', 'live', 'blank'] as Mark[]).forEach((m) => {
      const btn = document.createElement('button');
      btn.className = 'block';
      btn.textContent = markText(m);
      if (shell && shell.mark === m) btn.classList.add('sel');
      if (state && shell) {
        btn.addEventListener('click', () => {
          session.current = setMark(session.current!, i, m);
          save();
          render();
        });
      } else {
        btn.disabled = true;
      }
      row.appendChild(btn);
    });

    const status = document.createElement('span');
    status.className = 'row-status';
    if (!state) {
      status.textContent = '待弹量';
    } else if (display!.mode === 'contradiction' && state.contradiction?.rowIndex === i) {
      status.textContent = '错误';
      status.classList.add('prob');
    } else if (display!.mode === 'probability' && display!.probability?.rowIndex === i) {
      status.textContent = `${(display!.probability.value * 100).toFixed(2)}%`;
      status.classList.add('prob');
    } else if (shell && shell.origin === 'auto') {
      status.textContent = '自动';
      status.classList.add('badge');
    }
    row.appendChild(status);
    list.appendChild(row);
  }

  const bar = $('#hint-bar') as HTMLElement;
  bar.classList.remove('bad');
  if (!state) {
    bar.textContent = '请补全真弹数与空包弹数后开始标记';
  } else if (display!.mode === 'contradiction' && state.contradiction) {
    bar.textContent = state.contradiction.message;
    bar.classList.add('bad');
  } else {
    const st = getStats(state);
    bar.textContent = `已标记 ${st.liveMarked + st.blankMarked}/${state.total} · 剩余真弹 ${st.remainingLive} · 剩余空包弹 ${st.remainingBlank}`;
  }

  ($('#btn-end') as HTMLButtonElement).disabled = !state;
}

/** 历史详情展开状态（按条目 id 记录） */
const expandedHist = new Set<number>();

function renderHistory(): void {
  const hl = $('#history-list') as HTMLElement;
  hl.innerHTML = '';
  for (const item of [...session.history].reverse()) {
    const div = document.createElement('div');
    div.className = 'hist-item';
    const marksStr = item.marks.map(markText).join('');
    const expanded = expandedHist.has(item.id);
    div.innerHTML = `
      <div class="hist-head">
        <span class="hist-title">${item.label}（${item.total} 发 / 真 ${item.live} / 假 ${item.blank}）${item.locked ? ' · 已锁定' : ''}</span>
        <span class="hist-marks">${marksStr}</span>
        <button class="hist-toggle">${expanded ? '收起' : '回看详情'}</button>
      </div>
      <div class="hist-body" ${expanded ? '' : 'hidden'}>
        <div class="hist-toolbar">
          <span class="hist-mode">${item.locked ? '只读（已锁定）' : '可编辑：点击色块修改标记'}</span>
          <span class="hist-actions">
            <button class="hist-lock2"></button>
            <button class="hist-del2">删除</button>
            <button class="hist-collapse">收起</button>
          </span>
        </div>
        <div class="hist-rows"></div>
      </div>`;

    const toggle = (expand: boolean) => {
      if (expand) expandedHist.add(item.id);
      else expandedHist.delete(item.id);
      renderHistory();
    };

    const bindLock = (btn: HTMLButtonElement) => {
      btn.textContent = item.locked ? '解锁' : '锁定';
      btn.addEventListener('click', () => {
        item.locked = !item.locked;
        save();
        renderHistory();
      });
    };
    const bindDel = (btn: HTMLButtonElement) => {
      btn.addEventListener('click', () => {
        session.history = session.history.filter((h) => h.id !== item.id);
        expandedHist.delete(item.id);
        save();
        render();
      });
    };

    (div.querySelector('.hist-toggle') as HTMLButtonElement).addEventListener('click', () => toggle(!expanded));
    (div.querySelector('.hist-collapse') as HTMLButtonElement).addEventListener('click', () => toggle(false));
    bindLock(div.querySelector('.hist-lock2') as HTMLButtonElement);
    bindDel(div.querySelector('.hist-del2') as HTMLButtonElement);

    const rows = div.querySelector('.hist-rows') as HTMLElement;
    item.marks.forEach((m, i) => {
      const row = document.createElement('div');
      row.className = 'shell-row hist-row';

      const label = document.createElement('span');
      label.className = 'row-label';
      label.textContent = `第${i + 1}发`;
      row.appendChild(label);

      (['unknown', 'live', 'blank'] as Mark[]).forEach((mk) => {
        const btn = document.createElement('button');
        btn.className = 'block';
        btn.textContent = markText(mk);
        if (m === mk) btn.classList.add('sel');
        if (!item.locked) {
          btn.addEventListener('click', () => {
            item.marks[i] = mk;
            save();
            renderHistory();
          });
        } else {
          btn.disabled = true;
        }
        row.appendChild(btn);
      });

      const tail = document.createElement('span');
      tail.className = 'row-status';
      tail.textContent = item.locked ? '已锁' : '可改';
      row.appendChild(tail);
      rows.appendChild(row);
    });

    hl.appendChild(div);
  }
}

// ---------- 事件绑定 ----------

(Object.keys(inputs) as CountKey[]).forEach((k) => {
  inputs[k].addEventListener('input', () => {
    onCountInput(k);
    syncRound();
    save();
    render();
  });
});

($('#chk-autofill') as HTMLInputElement).addEventListener('change', (e) => {
  autoPref = (e.target as HTMLInputElement).checked;
  if (session.current) session.current = setAutoFill(session.current, autoPref);
  save();
  render();
});

($('#chk-prob') as HTMLInputElement).addEventListener('change', (e) => {
  probPref = (e.target as HTMLInputElement).checked;
  if (session.current) session.current = setProb(session.current, probPref);
  save();
  render();
});

($('#btn-end') as HTMLButtonElement).addEventListener('click', () => {
  const s = session.current;
  if (!s) return;
  session.history.push({
    id: session.histSeq++,
    label: `回合 ${session.roundSeq++}`,
    total: s.total,
    live: s.live,
    blank: s.blank,
    marks: s.shells.map((sh) => sh.mark),
    locked: false,
  });
  session.current = null;
  (Object.keys(inputs) as CountKey[]).forEach((k) => {
    inputs[k].value = '';
    inputs[k].readOnly = false;
  });
  derivedKey = null;
  save();
  render();
});

($('#btn-newgame') as HTMLButtonElement).addEventListener('click', () => {
  if (!confirm('开始新对局？当前回合进度与全部历史记录将被清空。')) return;
  session = { roundSeq: 1, current: null, history: [], histSeq: 1 };
  (Object.keys(inputs) as CountKey[]).forEach((k) => {
    inputs[k].value = '';
    inputs[k].readOnly = false;
  });
  derivedKey = null;
  save();
  render();
});

// ---------- 启动 ----------
load();
render();
