# 本地安装说明（2026-12-02）

- 来源：https://github.com/nexu-io/openmotion，commit `6db5886`
- 安装方式：手动 sparse-clone 后复制 `skills/openmotion*` 到 `.agents/skills/`（等价于 README 的
  `npx skills add nexu-io/openmotion --skill ...`，因为本工作区只扫描 `.agents/skills`，不扫描 `.claude/skills`）
- 已装 9 个 skill：openmotion（入口）、director、production、recreate、template-to-video、
  video-to-template、media、design、game

## 重要：只装 Skill 还不能用

上游明确说明：Skills CLI 只复制指令，不安装运行时、不注册 MCP。真正执行需要在 agent 里连接
OpenMotion Cloud 的 **Streamable HTTP `/mcp`**（OAuth 2.1，或用 `om_pat_*` PAT），或者安装
legacy 本地 npm 应用（Node 26.11.1）。

当前 DSH 环境里没有 openmotion 的 MCP 配置，无法在 shell 内完成 OAuth 回调，所以这些 skill
现在处于"已安装、未连接"状态。连接方式见本目录 `INSTALL.md`（上游 docs/install.md）。
