#!/usr/bin/env node
/**
 * 命令行入口：把扩展脚本注入 Hana 聊天页。
 *
 * 所有定位逻辑都在 index.mjs，这里只做参数解析与结果输出。
 *
 * 用法：
 *   node inject-script.mjs --app <app-dir> --source <相对 app 的脚本路径> \
 *     --script-name <注入后的文件名> --marker <data-*> --version <n> \
 *     [--home <hana-home>] [--state <json>] [--entry main,pad] [--remove]
 *
 * 结束时向 stdout 打印一行 `PATCH_RESULT {...}`；失败时退出码 1。
 */

import fs from "node:fs";
import path from "node:path";
import { applyInjection, removeInjection, resolveHanaHome } from "./index.mjs";

function readArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    if (!key.startsWith("--")) continue;
    if (key === "--remove") {
      args.remove = true;
      continue;
    }
    args[key.slice(2)] = argv[index + 1];
    index += 1;
  }
  return args;
}

function emit(result) {
  process.stdout.write(`PATCH_RESULT ${JSON.stringify(result)}\n`);
}

function fail(message) {
  emit({
    ok: false,
    installed: false,
    error: String(message ?? "未知错误").replace(/[\r\n]+/g, " ").trim(),
  });
  process.exit(1);
}

function writeState(statePath, value) {
  if (!statePath) return;
  try {
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(statePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  } catch {
    /* 状态写不进去不影响补丁本身 */
  }
}

function main() {
  const args = readArgs(process.argv.slice(2));
  const appDir = args.app ? path.resolve(args.app) : "";
  const sourceRel = args.source || "";
  const scriptName = args["script-name"] || "";
  const marker = args.marker || "";
  const version = args.version || "1";
  if (!appDir || !scriptName || !marker) {
    fail("用法: node inject-script.mjs --app <dir> --script-name <name> --marker <data-*> [--source <rel>]");
  }

  const hanaHome = resolveHanaHome(args.home);
  if (!hanaHome) fail("找不到 Hana 主目录，请用 --home 指定。");

  const entryPrefixes = String(args.entry || "main")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  try {
    if (args.remove) {
      const result = removeInjection({ hanaHome, scriptName, marker, entryPrefixes });
      writeState(args.state, {
        installed: false,
        version,
        at: new Date().toISOString(),
      });
      emit({
        ok: true,
        installed: false,
        version,
        changed: result.changed,
        renderers: result.renderers,
        detail: result.changed
          ? `移除 ${result.changed} 处`
          : "没有检测到注入，无需改动",
      });
      return;
    }

    const sourceFile = sourceRel
      ? path.resolve(appDir, sourceRel)
      : path.join(appDir, scriptName);
    const result = applyInjection({
      hanaHome,
      appDir,
      sourceFile,
      scriptName,
      marker,
      version,
      entryPrefixes,
    });
    writeState(args.state, {
      installed: true,
      version,
      renderers: result.renderers,
      changed: result.changed,
      at: new Date().toISOString(),
    });
    emit({
      ok: true,
      installed: true,
      version,
      changed: result.changed,
      alreadyPatched: result.changed === 0,
      renderers: result.renderers,
      detail: result.changed
        ? `注入 ${result.renderers} 个渲染器，改动 ${result.changed} 处`
        : "已是最新，无需改动",
      report: result.report,
    });
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
}

main();
