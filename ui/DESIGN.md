# Hana 管理卡片设计规范

语音输入、语音朗读两张管理卡片是同一套视觉系统的两个实例。第三张卡片照着做
就能保持统一，不需要重新发明样式。

## 文件分工

```
ui/
├── hana-card.css     共用原语：外壳、顶部、区块、开关、字段、按钮
├── hana-card.js      共用前端工具：路由请求、状态写入、格式化
└── card.html/css/js  各 App 自己的结构与业务样式
```

`hana-card.css` 只放**与业务无关**的结构。方案列表、模型选择、服务面板这类
只属于某个 App 的样式，写在自己的 `card.css` 里，通过后加载覆盖。

## 色彩

所有颜色走 CSS 变量，跟随 Hana 主题，不写死。

| 变量 | 用途 | 回退值 |
|---|---|---|
| `--vi-bg` | 卡片底色 | `#f7f4ee` |
| `--vi-surface` | 输入框、列表项 | `#fffdf9` |
| `--vi-text` | 主文字 | `#292823` |
| `--vi-muted` | 说明文字 | `#7b766b` |
| `--vi-border` | 分隔线、描边 | `#e5dfd3` |
| `--vi-accent` | 主色（墨绿） | `#3d7a5e` |
| `--vi-danger` | 错误 | `#b4514a` |

优先级是 `Hana 变量 → 卡片回退值`，所以浅色、深色主题都能直接用。

## 排版

- 正文 `13.5px / 1.55`，字体栈 `Segoe UI → PingFang SC → 微软雅黑 → system-ui`。
- 等宽只用于模型名、密钥、路径：`Cascadia Mono → SF Mono → Consolas`。
- 卡片最大宽度 `420px`，居中，**最外层不留圆角、边框、阴影**——圆角由宿主卡片壳负责，
  自己再画一圈会出现双层边框。
- 区块内边距 `12px`，区块之间 `10px`，标题与内容之间 `8px`。

## 结构

```html
<main class="card">
  <header class="card-head">
    <div class="identity">          <!-- 图标 + 标题 + 状态点 + 一句话摘要 -->
    <button class="refresh-button"> <!-- 刷新 -->
  </header>
  <div class="card-scroll">
    <p id="banner" class="banner" role="status" hidden></p>
    <section class="block">…</section>
  </div>
</main>
```

固定的 id 约定（`hana-card.js` 依赖它们）：

- `#banner`：顶部横幅，`setBanner` / `notify` 写这里
- `#statusDot`：状态点，`data-tone="ok|bad|busy|idle"`
- `#summary`：标题下的一句话状态
- `#refreshBtn`：刷新按钮

## 交互约定

- 状态点三态：绿=正常、红=异常、灰=检查中。不要用彩色大色块表达状态。
- 危险操作（删除、重置）按钮用 `--vi-danger` 描边，不用填充红底。
- 所有异步按钮走 `setBusy()`：进入禁用 + `aria-busy`，退出还原原文案。
- 提示分两级：顶部 `banner` 放全局结果，字段下方 `hint` 放局部校验。
- 空状态写「还没有…」，不要留空白区块。

## 窄画布

卡片会被拖到很窄的宽度，必须能用：

- `380px` 以下：方案名、模型名不截断成省略号，操作行换行。
- `360px` 以下：试听等次要按钮只留图标。
- `340px` 以下：区块内边距收到 `11px`，表单栅格改单列。

## 图标

- 线性图标，`viewBox="0 0 24 24"`，`stroke-width` 1.8–1.9，圆头圆角。
- 只用 `currentColor`，跟随文字色。
- 应用图标是实心色块 + 单一负形，卡片封面单独设计，不复用图标。

## 反面清单

- 不要堆卡片套卡片。
- 不要给每个字段加独立边框。
- 不要用纯黑纯白，也不要用高饱和渐变。
- 不要在卡片里再放一层标题栏。
- 不要写死 `px` 字号体系，正文只有一档。
