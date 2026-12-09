// 以 package.json 的 version 为唯一来源，同步到 tauri.conf.json 与 Cargo.toml。
// 用法：npm run version:sync   （改完 package.json 版本后执行）
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const version = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")).version;

if (!/^\d+\.\d+\.\d+([-+].+)?$/.test(version)) {
  console.error(`package.json 里的 version 不合法：${version}`);
  process.exit(1);
}

const targets = [];

// tauri.conf.json
{
  const file = resolve(root, "src-tauri/tauri.conf.json");
  const before = readFileSync(file, "utf8");
  const after = before.replace(/("version"\s*:\s*")[^"]*(")/, `$1${version}$2`);
  if (after !== before) writeFileSync(file, after);
  targets.push(["src-tauri/tauri.conf.json", before !== after]);
}

// Cargo.toml（只替换 [package] 段内的第一处 version）
{
  const file = resolve(root, "src-tauri/Cargo.toml");
  const before = readFileSync(file, "utf8");
  const after = before.replace(/\[package\]([\s\S]*?)\nversion\s*=\s*"[^"]*"/, `[package]$1\nversion = "${version}"`);
  if (after !== before) writeFileSync(file, after);
  targets.push(["src-tauri/Cargo.toml", before !== after]);
}

for (const [name, changed] of targets) {
  console.log(`${changed ? "已更新" : "已一致"}  ${name}`);
}
console.log(`版本号：${version}`);
