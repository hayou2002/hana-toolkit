# 只读镜像

本仓库由 GitHub Actions 从 `hayou2002/wf-hana-app` 的 `vendor/hana-toolkit/` 自动同步。

- 源目录：https://github.com/hayou2002/wf-hana-app/tree/main/vendor/hana-toolkit
- 同步流程：`.github/workflows/sync-from-wf-hana-app.yml`
- 触发方式：每天定时一次，或在 Actions 里手动运行 `Sync toolkit from wf-hana-app`
- 请勿直接修改本仓库文件，下次同步会覆盖。
