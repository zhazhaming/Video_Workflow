/**
 * 批量渲染 worker（P0-2）：bundle 一次 + 复用同一个 headless 浏览器，连续渲多帧/多段。
 *
 * 用法：node scripts/render-batch.mjs <spec.json>
 * spec = {
 *   entryPoint: string,                 // 绝对路径
 *   chromiumOptions?: { gl?: string },  // 默认 { gl: "angle" }（与 CLI 参数一致）
 *   concurrency?: number,               // 视频并发，默认 8（与 remotion.config.ts 一致）
 *   jobs: [
 *     { type: "still", composition, props, outputs: [{ frame, out }] },
 *     { type: "video", composition, props, out, frames?: [start, end] }
 *   ]
 * }
 *
 * 退出码：全部成功 0；有 job 失败 1；worker 自身起不来（bundle/浏览器）2。
 * 日志前缀：[batch] ...；Python 侧据此区分“基础设施失败→回退 CLI”与“场景失败”。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import {
  openBrowser,
  renderMedia,
  renderStill,
  selectComposition,
} from "@remotion/renderer";

// ---------------------------------------------------------------------------
// 临时产物清理：@remotion/bundler 的 bundle() 会用 mkdtemp 在系统临时目录建
// `remotion-webpack-bundle-*`，调用方不删就永久残留（每次 0.5~2 GiB）。CLI 有
// cleanup 回调，脚本直调没有，所以这里自己兜底：
//   1) 正常结束 / 异常退出 / Ctrl+C 时删掉本次 bundle；
//   2) 启动时顺手清掉 6 小时前的残留（进程被强杀时 finally 不会执行）。
// ---------------------------------------------------------------------------
const BUNDLE_PREFIX = "remotion-webpack-bundle-";
const TMP_ROOT = path.resolve(os.tmpdir());

const isTempBundleDir = (dir) => {
  if (typeof dir !== "string" || !dir) return false;
  const resolved = path.resolve(dir);
  return (
    path.dirname(resolved) === TMP_ROOT &&
    path.basename(resolved).startsWith(BUNDLE_PREFIX)
  );
};

const removeBundleDir = (dir, label = "bundle") => {
  if (!isTempBundleDir(dir)) return false;
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    log(`${label} 临时目录已清理：${path.basename(dir)}`);
    return true;
  } catch (err) {
    console.warn(
      `[batch] ${label} 临时目录清理失败（不影响渲染结果）：${err && err.message ? err.message : err}`,
    );
    return false;
  }
};

const sweepStaleBundles = (maxAgeMs = 6 * 60 * 60 * 1000) => {
  let removed = 0;
  let entries = [];
  try {
    entries = fs.readdirSync(TMP_ROOT, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith(BUNDLE_PREFIX)) continue;
    const full = path.join(TMP_ROOT, entry.name);
    try {
      if (Date.now() - fs.statSync(full).mtimeMs < maxAgeMs) continue;
      if (removeBundleDir(full, "stale")) removed++;
    } catch {
      /* 单个目录异常不影响其它 */
    }
  }
  if (removed > 0) log(`启动清理：移除 ${removed} 个过期 bundle 残留`);
};

const t0 = Date.now();
const log = (...args) => console.log("[batch]", ...args);
const fatal = (err) => {
  console.error("[batch] fatal:", err && err.stack ? err.stack : err);
  process.exitCode = 2;
};

const specPath = process.argv[2];
if (!specPath) {
  console.error("usage: node scripts/render-batch.mjs <spec.json>");
  process.exit(2);
}

let spec;
try {
  spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
} catch (err) {
  fatal(`无法读取 spec：${err}`);
  process.exit(2);
}

const root = process.cwd();
const entryPoint = path.resolve(spec.entryPoint || path.join(root, "src/index.ts"));
const chromiumOptions = spec.chromiumOptions || {};
const concurrency = Number(spec.concurrency || 8);
const jobs = Array.isArray(spec.jobs) ? spec.jobs : [];

const propsCache = new Map();
const loadProps = (file) => {
  if (!propsCache.has(file)) {
    propsCache.set(file, JSON.parse(fs.readFileSync(file, "utf8")));
  }
  return propsCache.get(file);
};

let serveUrl = null;
let browser = null;
const compositionCache = new Map();
const failures = [];

// 清理上次被强杀留下的过期 bundle；本次 bundle 在 finally / 信号处理里删
sweepStaleBundles();

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    removeBundleDir(serveUrl, "bundle");
    process.exit(signal === "SIGINT" ? 130 : 143);
  });
}

try {
  log(`bundling ${entryPoint}`);
  serveUrl = await bundle({
    entryPoint,
    onProgress: (p) => {
      if (p === 100 || p % 25 === 0) log(`bundle ${p}%`);
    },
  });
  log(`bundle ready in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  browser = await openBrowser("chrome-headless-shell", { chromiumOptions });
  log("browser ready");

  const getComposition = async (job) => {
    const key = `${job.props}|${job.composition}`;
    if (compositionCache.has(key)) return compositionCache.get(key);
    const composition = await selectComposition({
      serveUrl,
      id: job.composition,
      inputProps: loadProps(job.props),
      puppeteerInstance: browser,
      chromiumOptions,
    });
    compositionCache.set(key, composition);
    return composition;
  };

  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    const started = Date.now();
    try {
      const composition = await getComposition(job);
      if (job.type === "still") {
        for (const item of job.outputs || []) {
          fs.mkdirSync(path.dirname(item.out), { recursive: true });
          await renderStill({
            composition,
            serveUrl,
            output: item.out,
            frame: Number(item.frame),
            imageFormat: "png",
            inputProps: loadProps(job.props),
            puppeteerInstance: browser,
            chromiumOptions,
            overwrite: true,
            scale: 1,
          });
          log(`still ${path.basename(item.out)} (${Date.now() - started}ms)`);
        }
      } else if (job.type === "video") {
        fs.mkdirSync(path.dirname(job.out), { recursive: true });
        await renderMedia({
          composition,
          serveUrl,
          outputLocation: job.out,
          codec: "h264",
          frameRange: job.frames ? [Number(job.frames[0]), Number(job.frames[1])] : null,
          inputProps: loadProps(job.props),
          puppeteerInstance: browser,
          chromiumOptions,
          concurrency,
          crf: 18,
          imageFormat: "jpeg",
          jpegQuality: 80,
          pixelFormat: "yuv420p",
          x264Preset: "medium",
          hardwareAcceleration: process.env.RENDER_HW_ACCEL || "disable",
          overwrite: true,
          onProgress: ({ renderedFrames, encodedFrames, progress }) => {
            const done = Math.max(renderedFrames, encodedFrames);
            if (done % 60 === 0 || progress === 1) log(`video ${done} frames`);
          },
        });
        log(`video ${path.basename(job.out)} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
      } else {
        throw new Error(`未知 job.type: ${job.type}`);
      }
    } catch (err) {
      failures.push({ index: i, error: String(err && err.message ? err.message : err) });
      console.error(`[batch] job failed #${i}:`, err && err.stack ? err.stack : err);
    }
  }
} catch (err) {
  fatal(err);
} finally {
  if (browser) {
    try {
      await browser.close();
    } catch {
      /* 关闭失败不影响结果 */
    }
  }
  // 渲染产物已落盘，bundle 目录不再需要：主动删除，避免占满 C 盘临时目录
  removeBundleDir(serveUrl, "bundle");
}

console.log(
  `[batch] RESULT ${JSON.stringify({
    ok: failures.length === 0 && process.exitCode !== 2,
    jobs: jobs.length,
    failed: failures.length,
    failures,
    seconds: Number(((Date.now() - t0) / 1000).toFixed(1)),
  })}`,
);
process.exit(process.exitCode === 2 ? 2 : failures.length ? 1 : 0);
