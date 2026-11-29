# Hana 扩展开发经验

来自语音输入、语音朗读两个扩展的实战教训，按踩坑频率排序。

## 1. 补丁只插入，不改宿主代码

**错误做法**：在 `CardShell-*.js`、`PlanModeButton-*.js` 里改变量名、插 React 节点。

**后果**：Hana 每次升级都重排 chunk、重命名压缩变量、改 DOM 结构，补丁立刻变成
悬空引用，表现是整页白屏。

**正确做法**：只往聊天页 `</body>` 前插一行 `<script>`，界面改造由脚本在运行时
操作 DOM。宿主文件一个字节都不动，升级后最多重新注入一次。

用 `patch/index.mjs` 的 `injectScriptTag()`，它保证：

- 已注入时只推 `?v=` 版本号，不重复插
- 写前算 diff，没变化不落盘
- 写完读回校验，失败就报错退出，不留半套
- 移除时扫全部 HTML，清理旧版本残留

## 2. 不写死路径

Hana 的安装位置、渲染器目录名、入口文件名在不同机器和不同版本上都不同。

按锚点判断，而不是按名字：

- 渲染器目录：扫描 `<HANA_HOME>/artifacts/renderer/*`，按 mtime 取最新
- 聊天页：有 `</body>`，且有 `type="module"` 的 `./assets/main-*.js`
- `HANA_HOME`：`--home` → 环境变量 → `~/.hanako` 依次回退

不要匹配 `CardShell-XXXX.js` 这种带 hash 的文件名。

## 3. MutationObserver 必须有幂等保护

最容易造成白屏的写法：观察 DOM → 改 DOM → 再次触发观察 → 无限循环。

三件套缺一不可：

```js
// 1. 写入前判断当前状态，已经对就直接返回
if (button.dataset.state === next) return;

// 2. 观察器回调合并到一帧，一帧最多执行一次
let scheduled = false;
observer = new MutationObserver(() => {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => { scheduled = false; sync(); });
});

// 3. 补丁自身出错不能影响宿主
try { sync(); } catch (error) { console.error("[patch]", error); }
```

还有一条：**播放计时只改 `textContent`，不要重写 `innerHTML`**。

## 4. 宿主重渲染会换节点

React 重渲染后旧节点被替换，按对象引用记状态会失效（按钮「变不回小喇叭」）。

改用 `data-message-id` 这类稳定标识记状态，每次渲染后重新对节点应用状态。

## 5. 两个扩展必须彻底隔离

同一台 Hana 上装多个扩展时，任何共享项都会互相踩：

| 项 | 必须唯一 |
|---|---|
| 注入标记 | `data-hana-<app>-<功能>` |
| 注入脚本名 | `<app>-<功能>.js` |
| 状态文件 | `<app>-patch.json` |
| 本地端口 | 各用各的，不共用 |
| 注入版本号 | 各自递增，互不影响 |

## 6. App 路由调用

- 卡片里用 `hana.api.fetch(path)` 时，`path` 是**相对 App 路由**的，例如 `/state`；
  不要带 `/api/apps/<id>/routes` 前缀。
- 普通浏览器预览时才拼完整路径，`hana-card.js` 已经处理了这个分支。
- 返回体统一 `{ ok: true, ... }`；业务失败用 `{ ok: false, error }`，
  前端 `api()` 会把它抛成 Error，调用方只 catch 一次。

## 7. 安装与自愈

- App 安装后只有自己的目录，仓库外的组件不会被复制过去。
  共用代码要在打包前同步进 App（`sync-hana-patch.mjs`）。
- 安装包里的 `node_modules` 默认不打包；只有本地服务确实需要的依赖
  （语音输入的 `ws`、`opusscript`）才按目录白名单带进去，否则离线装完起不来。
- App 启动时做一次 `patch-if-stale` 自检：标记在、脚本在就跳过，否则重新注入。
  用户手动「停止服务」要写标记文件，重启时不要强行拉起。

## 8. 发布纪律

- 已存在的同名发布包不覆盖。它就是线上 Release 和商店审批引用的资产，
  覆盖会让 `sha256` 对不上。要重发就升版本号。
- 打包前确认仓库工作副本干净，否则包和仓库对不上。
- 安装包不带 `.git`、`.gitignore`、README 配图、测试和文档。
- 凭据不进库，`server-info.json` 这类文件永远在 `.gitignore` 里。

## 9. 排查顺序

用户说「按钮不见了 / 点不了 / 没声音」时，按这个顺序查，不要瞎改代码：

1. `node tools/probe-renderer.mjs` — Hana 是不是升级了？锚点还在不在？
2. `node tools/verify-inject.mjs --check <app>=<marker>` — 注入还在不在？脚本文件在不在？
3. 看 App 是否 `loaded`，本地服务端口是否在监听。
4. 再查业务逻辑（密钥、模型、网络）。

前两步能覆盖大部分「升级后失效」的问题。

## 10. 平台差异

- 主逻辑都是 Node + 网页，跨平台问题主要出在「拉起本地服务」这一步。
- Windows 用 `Start-Process -WindowStyle Hidden`；macOS / Linux 需要各自的
  守护方式，没验证过的平台不要写成「支持」。
- 路径拼接一律用 `path.join`，不要手写分隔符。
- 文件名可能含中文，zip 写入时用 UTF-8 标志位（`0x0800`）。
