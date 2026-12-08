import {
  createRound,
  setMark,
  setAutoFill,
  setProb,
  getDisplayState,
  getStats,
  validateCounts,
  type Mark,
  type RoundState,
} from '@brc/core';

type CountKey = 'total' | 'live' | 'blank';

interface HistItem {
  id: number;
  label: string;
  total: number;
  live: number;
  blank: number;
  marks: Mark[];
}

interface Session {
  bigRound: number;
  subRound: number;
  current: RoundState | null;
  history: HistItem[];
  histSeq: number;
}

const STORE_KEY = 'brc-session-v1';
const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

let session: Session = { bigRound: 1, subRound: 1, current: null, history: [], histSeq: 1 };
let autoPref = false;
let probPref = false;

const inputs: Record<CountKey, HTMLInputElement> = {
  total: $('#in-total'),
  live: $('#in-live'),
  blank: $('#in-blank'),
};

function save(): void {
  localStorage.setItem(STORE_KEY, JSON.stringify(session));
}

function load(): void {
  const raw = localStorage.getItem(STORE_KEY);
  if (!raw) return;
  try {
    const data = JSON.parse(raw) as Session;
    if (data && typeof data.bigRound === 'number') {
      session = { ...session, ...data, history: Array.isArray(data.history) ? data.history : [] };
    }
  } catch {
    /* 忽略损坏的存档 */
  }
  // 每次启动：两个功能开关默认关闭；已自动填入的行回退为 ？
  autoPref = false;
  probPref = false;
  if (session.current) {
    session.current = setProb(setAutoFill({ ...session.current, autoFillOn: false, probOn: false }, false), false);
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
 * 弹量推导：填任意两项，第三项按恒等式"总弹数 = 真弹数 + 空包弹数"算出。
 *  - 缺总弹数  → 总弹数 = 真弹数 + 空包弹数
 *  - 缺真弹数  → 真弹数 = 总弹数 - 空包弹数
 *  - 缺空包弹数 → 空包弹数 = 总弹数 - 真弹数
 * 恰好两项时第三项自动算出并置只读；不足两项或三项全填时全部恢复可编辑。
 */
function refreshSetup(): void {
  const keys = Object.keys(inputs) as CountKey[];
  const counts = readCounts();
  const filled = keys.filter((k) => counts[k] !== null);

  if (filled.length === 2) {
    const missing = keys.find((k) => counts[k] === null)!;
    let derived: number;
    if (missing === 'total') {
      derived = counts.live! + counts.blank!;
    } else if (missing === 'live') {
      derived = counts.total! - counts.blank!;
    } else {
      derived = counts.total! - counts.live!;
    }
    inputs[missing].value = String(derived);
    inputs[missing].readOnly = true;
  } else {
    keys.forEach((k) => {
      inputs[k].readOnly = false;
    });
  }

  const errEl = $('#setup-error') as HTMLElement;
  const startBtn = $('#btn-start') as HTMLButtonElement;
  const c2 = readCounts();
  if (c2.total !== null && c2.live !== null && c2.blank !== null) {
    const err = validateCounts(c2.total, c2.live, c2.blank);
    errEl.hidden = !err;
    errEl.textContent = err ?? '';
    startBtn.disabled = err !== null;
  } else {
    errEl.hidden = true;
    startBtn.disabled = true;
  }
}

function markText(m: Mark): string {
  return m === 'live' ? '真' : m === 'blank' ? '假' : '？';
}

function render(): void {
  const setupCard = $('#setup-card') as HTMLElement;
  const playCard = $('#play-card') as HTMLElement;
  const histCard = $('#history-card') as HTMLElement;

  ($('#chk-autofill') as HTMLInputElement).checked = autoPref;
  ($('#chk-prob') as HTMLInputElement).checked = probPref;
  ($('#toggle-autofill') as HTMLElement).classList.toggle('on', autoPref);
  ($('#toggle-prob') as HTMLElement).classList.toggle('on', probPref);

  setupCard.hidden = session.current !== null;
  playCard.hidden = session.current === null;

  // 大回合按钮
  const br = $('#big-rounds') as HTMLElement;
  br.innerHTML = '';
  [1, 2, 3].forEach((n) => {
    const b = document.createElement('button');
    b.textContent = `大回合 ${n}`;
    b.classList.toggle('cur', session.bigRound === n);
    b.addEventListener('click', () => {
      archiveCurrent();
      session.bigRound = n;
      session.subRound = 1;
      save();
      render();
    });
    br.appendChild(b);
  });

  if (session.current) {
    ($('#sub-round-label') as HTMLElement).textContent = `小回合 ${session.subRound}`;
    renderShells(session.current);
  }

  // 历史记录
  histCard.hidden = session.history.length === 0;
  const hl = $('#history-list') as HTMLElement;
  hl.innerHTML = '';
  for (const item of [...session.history].reverse()) {
    const div = document.createElement('div');
    div.className = 'hist-item';
    const marksStr = item.marks.map(markText).join('');
    div.innerHTML = `
      <div class="hist-head">
        <span class="hist-title">${item.label}（${item.total} 发 / 真 ${item.live} / 假 ${item.blank}）</span>
        <span class="hist-marks">${marksStr}</span>
        <button class="hist-del">删除</button>
      </div>
      <details><summary>回看详情</summary><div class="hist-detail"></div></details>`;
    const detail = div.querySelector('.hist-detail') as HTMLElement;
    item.marks.forEach((m, i) => {
      const chip = document.createElement('span');
      chip.className = `hist-chip ${m}`;
      chip.textContent = `第${i + 1}发 ${markText(m)}`;
      detail.appendChild(chip);
    });
    (div.querySelector('.hist-del') as HTMLButtonElement).addEventListener('click', () => {
      session.history = session.history.filter((h) => h.id !== item.id);
      save();
      render();
    });
    hl.appendChild(div);
  }
}

function renderShells(state: RoundState): void {
  const list = $('#shell-list') as HTMLElement;
  list.innerHTML = '';
  const display = getDisplayState(state);

  state.shells.forEach((shell, i) => {
    const row = document.createElement('div');
    row.className = 'shell-row';
    if (display.mode === 'contradiction' && state.contradiction?.rowIndex === i) row.classList.add('danger');
    else if (shell.origin === 'auto') row.classList.add('auto');

    const label = document.createElement('span');
    label.className = 'row-label';
    label.textContent = `第${i + 1}发`;
    row.appendChild(label);

    (['unknown', 'live', 'blank'] as Mark[]).forEach((m) => {
      const btn = document.createElement('button');
      btn.className = 'block';
      btn.textContent = markText(m);
      if (shell.mark === m) btn.classList.add('sel');
      btn.addEventListener('click', () => {
        session.current = setMark(session.current!, i, m);
        save();
        render();
      });
      row.appendChild(btn);
    });

    const status = document.createElement('span');
    status.className = 'row-status';
    if (display.mode === 'contradiction' && state.contradiction?.rowIndex === i) {
      status.textContent = '错误';
      status.classList.add('prob');
    } else if (display.mode === 'probability' && display.probability?.rowIndex === i) {
      status.textContent = `${(display.probability.value * 100).toFixed(2)}%`;
      status.classList.add('prob');
    } else if (shell.origin === 'auto') {
      status.textContent = '自动';
      status.classList.add('badge');
    }
    row.appendChild(status);
    list.appendChild(row);
  });

  const bar = $('#hint-bar') as HTMLElement;
  bar.classList.remove('bad');
  if (display.mode === 'contradiction' && state.contradiction) {
    bar.textContent = state.contradiction.message;
    bar.classList.add('bad');
  } else {
    const st = getStats(state);
    bar.textContent = `已标记 ${st.liveMarked + st.blankMarked}/${state.total} · 剩余真弹 ${st.remainingLive} · 剩余空包弹 ${st.remainingBlank}`;
  }
}

function archiveCurrent(): void {
  if (!session.current) return;
  const s = session.current;
  session.history.push({
    id: session.histSeq++,
    label: `第${session.bigRound}大回合 · 小回合${session.subRound}`,
    total: s.total,
    live: s.live,
    blank: s.blank,
    marks: s.shells.map((sh) => sh.mark),
  });
  session.current = null;
}

// ---------- 事件绑定 ----------

(Object.keys(inputs) as CountKey[]).forEach((k) => {
  inputs[k].addEventListener('input', () => {
    refreshSetup();
  });
});

($('#btn-start') as HTMLButtonElement).addEventListener('click', () => {
  const c = readCounts();
  if (c.total === null || c.live === null || c.blank === null) return;
  const err = validateCounts(c.total, c.live, c.blank);
  if (err) return;
  session.current = createRound(c.total, c.live, c.blank, autoPref, probPref);
  (Object.keys(inputs) as CountKey[]).forEach((k) => {
    inputs[k].value = '';
    inputs[k].readOnly = false;
  });
  save();
  render();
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

($('#btn-next-sub') as HTMLButtonElement).addEventListener('click', () => {
  archiveCurrent();
  session.subRound += 1;
  save();
  render();
});

($('#btn-newgame') as HTMLButtonElement).addEventListener('click', () => {
  if (!confirm('开始新对局？当前对局进度与历史记录将被清空。')) return;
  session = { bigRound: 1, subRound: 1, current: null, history: [], histSeq: 1 };
  save();
  render();
});

// ---------- 启动 ----------
load();
render();
