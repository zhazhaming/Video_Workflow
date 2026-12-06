#!/usr/bin/env node
/**
 * 清理 Remotion 在系统临时目录留下的 webpack bundle 残留。
 *
 * 背景：@remotion/bundler 的 bundle() 用 fs.mkdtemp() 在系统临时目录创建
 * `remotion-webpack-bundle-*`（每个 0.5~2 GiB，含 public/ 全量拷贝）。CLI 有
 * cleanup 回调会自动删，脚本里直接调 bundle() 的必须自己删。render-batch.mjs
 * 已在渲染结束后自动清理；本脚本用于手动/定时兜底（例如进程被强杀后的残留）。
 *
 * 用法：
 *   node scripts/cleanup-temp.mjs                  # 删除 6 小时前的残留
 *   node scripts/cleanup-temp.mjs --hours=24       # 只删 24 小时前的
 *   node scripts/cleanup-temp.mjs --hours=0        # 全部删除（确认没有渲染在跑）
 *   node scripts/cleanup-temp.mjs --dry-run        # 只列出，不删除
 *   node scripts/cleanup-temp.mjs --root=D:\tmp    # 指定其它临时根目录
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PREFIX = "remotion-webpack-bundle-";
const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(`--${name}`);
const valueOf = (name, fallback) => {
  const hit = args.find((arg) => arg.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const dryRun = hasFlag("dry-run");
const parsedHours = Number(valueOf("hours", "6"));
const hours = Number.isFinite(parsedHours) ? Math.max(0, parsedHours) : 6;
const maxAgeMs = hours * 3600 * 1000;
const root = path.resolve(valueOf("root", os.tmpdir()));

const dirSize = (dir) => {
  let total = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile()) {
        try {
          total += fs.statSync(full).size;
        } catch {
          /* 文件被占用/已删除，跳过 */
        }
      }
    }
  }
  return total;
};

const targets = [];
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || !entry.name.startsWith(PREFIX)) continue;
  const full = path.join(root, entry.name);
  let stat;
  try {
    stat = fs.statSync(full);
  } catch {
    continue;
  }
  if (Date.now() - stat.mtimeMs < maxAgeMs) continue;
  targets.push({ full, mtime: stat.mtimeMs });
}

if (targets.length === 0) {
  console.log(
    `[cleanup] ${root} 下没有超过 ${hours} 小时的 ${PREFIX}* 残留`,
  );
  process.exit(0);
}

let removed = 0;
let freed = 0;
for (const target of targets) {
  const size = dirSize(target.full);
  const gib = (size / 1024 ** 3).toFixed(2);
  if (dryRun) {
    console.log(`[cleanup] (dry-run) ${path.basename(target.full)}  ${gib} GiB`);
    continue;
  }
  try {
    fs.rmSync(target.full, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200,
    });
    removed += 1;
    freed += size;
    console.log(`[cleanup] 已删除 ${path.basename(target.full)}  ${gib} GiB`);
  } catch (err) {
    console.warn(
      `[cleanup] 删除失败 ${path.basename(target.full)}：${err && err.message ? err.message : err}`,
    );
  }
}

if (dryRun) {
  console.log(`[cleanup] 共 ${targets.length} 个待删目录（dry-run，未删除）`);
} else {
  console.log(
    `[cleanup] 完成：删除 ${removed} 个目录，释放 ${(freed / 1024 ** 3).toFixed(2)} GiB`,
  );
}
