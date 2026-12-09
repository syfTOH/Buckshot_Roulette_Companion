/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 这两个文件是 Android 全面屏适配的唯一依赖。桌面端看不出问题，一旦被误删
// 只会在真机上表现为状态栏压字，所以用测试锁住。
// 注意：vitest 会把 .css 的导入一律 stub 成空模块（?raw / ?inline 都无效），
// 所以这里直接用 fs 读源码。

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

const html = read('index.html');
const css = read('src/style.css');

describe('Android 安全区适配', () => {
  it('viewport 声明 viewport-fit=cover，否则 env(safe-area-inset-*) 恒为 0', () => {
    const meta = html.match(/<meta\s+name="viewport"[^>]*>/i)?.[0] ?? '';
    expect(meta).toContain('viewport-fit=cover');
  });

  it('顶栏上内边距叠加 --safe-top，内容不会被状态栏压住', () => {
    const topbar = css.match(/\.topbar\s*\{[^}]*\}/)?.[0] ?? '';
    expect(topbar).toContain('var(--safe-top)');
  });

  it('主容器下内边距叠加 --safe-bottom，内容不会被手势条压住', () => {
    const main = css.match(/\nmain\s*\{[^}]*\}/)?.[0] ?? '';
    expect(main).toContain('var(--safe-bottom)');
  });

  it('--safe-top / --safe-bottom 由 env() 提供，桌面端回退 0px', () => {
    expect(css).toMatch(/--safe-top:\s*env\(safe-area-inset-top,\s*0px\)/);
    expect(css).toMatch(/--safe-bottom:\s*env\(safe-area-inset-bottom,\s*0px\)/);
  });
});
