# HANA 应用工具箱

![HANA 应用工具箱：补丁、卡片样式、打包与自检](assets/readme/hero.svg)

给 Hana v2 扩展复用的组件、样式与经验。第一个使用者是语音输入和语音朗读两个 App，
后面新做的扩展直接从这里的组件起步，不用再从头摸索一遍。

做 Hana 扩展最容易踩的坑是「改宿主代码」：Hana 每次升级都重排 chunk、重命名压缩变量，
补丁立刻悬空，表现是整页白屏。这套工具箱的前提是**只往页面里插一行脚本**，
宿主文件一个字节都不动，界面改造由脚本在运行时完成。

## 里面有什么

| 组件 | 用途 |
| --- | --- |
| `patch/` | 智能补丁：按锚点找到聊天页，注入/移除扩展脚本，幂等且可校验 |
| `ui/hana-card.css` | 管理卡片共用样式：外壳、顶部、区块、开关、字段、按钮 |
| `ui/hana-card.js` | 管理卡片共用工具：路由请求、忙碌态、横幅提示、格式化 |
| `tools/verify-inject.mjs` | 检查注入是否还在，Hana 升级后第一个跑它 |
| `tools/probe-renderer.mjs` | 探测渲染器版本、聊天页、可用锚点 |
| `tools/pack-app.mjs` | 打安装包，长路径与中文文件名更稳，拒绝覆盖已发布包 |
| `docs/DEV-NOTES.md` | 开发经验：白屏根因、隔离、发布纪律、排查顺序 |
| `ui/DESIGN.md` | 设计规范：色彩、排版、结构、窄画布、反面清单 |

## 快速上手

**写界面**：引入共用样式，按 `ui/DESIGN.md` 的结构搭 `card-head` + `block`。
颜色全部走 `--vi-*` 变量，自动跟随 Hana 主题。

```html
<link rel="stylesheet" href="./hana-card.css" />
<main class="card">
  <header class="card-head">…</header>
  <div class="card-scroll">
    <p id="banner" class="banner" role="status" hidden></p>
    <section class="block">…</section>
  </div>
</main>
```

**调接口**：

```js
import { createCardKit } from "./hana-card.js";
import { hana } from "./assets/sdk.js";

const kit = createCardKit({
  route: "/api/apps/my-app/routes",
  hana,
  errorText: "无法连接到我的服务",
});

const state = await kit.get("/state");
kit.setBusy(button, true, "保存中…");
kit.notify("已保存", "ok");
```

**打补丁**：

```bash
node patch/inject-script.mjs \
  --app ~/.hanako/apps/my-app \
  --source patch/my-ui.js \
  --script-name my-app-ui.js \
  --marker data-hana-my-app-ui \
  --version 1 \
  --state ~/.hanako/app-data/my-app/patch.json
```

**装完之后自检**：

```bash
node tools/verify-inject.mjs --check my-app=data-hana-my-app-ui
```

## 设计原则

**只插入，不改写。** 宿主代码一行不动，补丁出错也只影响自己。

**按锚点定位，不认文件名。** 渲染器目录按修改时间取最新；聊天页认「有 `</body>`
且有 `assets/main-*.js` 模块入口」，Hana 换 hash、换 chunk 名都不受影响。

**多扩展彻底隔离。** 注入标记、脚本名、状态文件、端口各用各的，
同一台 Hana 装几个扩展也不会互相踩。

**发布不覆盖。** 已存在的同名包就是线上资产，重发请升版本号。

## 目录

```
.
├── assets/readme/hero.svg   仓库首页配图
├── patch/
│   ├── index.mjs            核心：找渲染器、找聊天页、注入/移除
│   ├── inject-script.mjs    命令行入口
│   └── test/                9 项单元测试
├── ui/
│   ├── hana-card.css        共用样式原语
│   ├── hana-card.js         共用前端工具
│   ├── hana-card.test.mjs   9 项单元测试
│   └── DESIGN.md            设计规范
├── tools/
│   ├── verify-inject.mjs
│   ├── probe-renderer.mjs
│   └── pack-app.mjs
└── docs/DEV-NOTES.md        开发经验
```

## 测试

```bash
node --test patch/test/*.test.mjs ui/hana-card.test.mjs
```

## 许可

[MIT](LICENSE)
