# Hana 全球市场投稿

市场是审核制：作者发 Release，然后向 `liliMozi/hana-marketplace` 提 PR 登记。
市场仓库不接收源码或安装包上传，只记录「哪个仓库、哪个 tag、哪个 sha256」。

## 1. 用官方打包器

```bash
node <HANA_SERVER>/scripts/extension-pack.mjs \
  --kind app --dir <path-to-app> --publisher "<Publisher>" --out <dist-dir>
```

- `<HANA_SERVER>` 是本机 Hana 的 server 产物目录，里面自带 `scripts/extension-pack.mjs`。
- 目录名必须等于 App id；不等就先复制到 `<tmp>/<app-id>/`。
- 产物：`<kind>-<id>-<version>.zip` + 同名 `.entry.json`。
- 不要用 `Compress-Archive` 或 GitHub 自动生成的源码包代替。

## 2. 发正式 Release

- 同一个 Release 上传 `.entry.json` 和对应 zip。
- 不能是 draft 或 prerelease；tag 只含字母、数字、`.` `_` `+` `-`。
- 市场按 `approvals.json` 里登记的 tag 读取，不会自动选 latest。
- 同版本不要覆盖资产：改了包就升版本。

## 3. 提登记 PR

Fork `liliMozi/hana-marketplace`，同一个 PR 改两个文件，追加、不覆盖：

`registry.json`

```json
{ "kind": "app", "id": "example-app", "repository": "owner/example-app", "publisher": "Example Author" }
```

`approvals.json`

```json
{
  "kind": "app",
  "id": "example-app",
  "tag": "v1.0.0",
  "sha256": "<entry.archive.sha256>",
  "readme": "# 商店介绍\n\n审核后展示的 Markdown，不加载远程图片。"
}
```

- `sha256` 抄 entry 的 `archive.sha256`，不要手算。
- `readme` 是审核版介绍；发布后不再从作者 URL 活取，改介绍也要走 PR。
- 一个 PR 只登记一个扩展。
- 不要改 `index.v2.json`，也不要改市场工作流。

## 4. PR 正文

按市场模板写清：

- 名称、类型 / id、发布者、用途、仓库、Release 链接；
- 图标；有界面就给截图或界面示意，并注明是否实机；
- 自测报告：Hana 版本、系统、测试了哪几件事、未测试项；
- 每项权限的用途；外部服务（没有就写无）。

## 5. 校验与合并

- 市场 CI 会跑 `validate-pr`：下载 Release、核对身份、大小与 SHA-256。
- 只读本地检查可跑市场仓库的 `scripts/extension-market-sync.mjs --check`。
- 分支落后会冲突：rebase 到最新 main 后重放两条记录。
- 清空分支会让 GitHub 自动关闭 PR；必要时重开。
- 没有合并权限就停在 PR，把链接交给作者/用户。

## 6. 常见失败

| 现象 | 原因 |
| --- | --- |
| `validate-pr` 失败在 hash | 登记的是旧包；重新打包后没更新 `sha256` |
| 下载 404 | Release 是 draft / prerelease，或附件名不是 `<kind>-<id>-<version>.zip` |
| 条目找不到 | `id` 与 entry、zip、registry 有一处不一致 |
| 同版本装不上 | 同版本资产被替换；升版本重发 |
