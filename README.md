# 2026 考研学习进度追踪系统（已支持 LeanCloud 云同步）

## 简介

这是一个轻量的学习进度追踪系统，支持：
- 学习日志（Journal）
- 感想记录（Reflection）
- 学习进度（Progress，按科目）
- 今日计划（TodayPlan）
- 日程（Schedule）
- 目标状态（Goal）

新版已接入 LeanCloud（BaaS），数据会同步到云端，能在多设备间共享（前提是使用相同 LeanCloud 应用配置）。同时保留本地缓存作为离线回退。

## 快速上手

1. 在 `index.html` 中已通过 CDN 引入 LeanCloud SDK，并初始化：



2. 直接在浏览器打开 `index.html`（或部署到 GitHub Pages）。页面加载时会自动从 LeanCloud 同步数据到本地并渲染界面。

3. 常见操作：
- 点击右上角导出 / 导入 可以备份本地数据（JSON）。
- 新增/编辑/删除的操作会同步到云端。

## 数据模型（LeanCloud Class）

- `Journal`: 字段 `date`, `hours`, `content`, `problems`, `mood`
- `Reflection`: 字段 `title`, `content`
- `Progress`: 字段 `subject`, `content`, `percent`, `note`
- `TodayPlan`: 字段 `text`, `done`
- `Schedule`: 字段 `date`, `time`, `title`, `description`
- `Goal`: 字段 `goalId`, `done`

如果你在 LeanCloud 控制台中需要查看或编辑这些数据，可以按上述 Class 名称查找。

## 本地/云端同步说明

- 页面加载时会尝试从云端拉取最新数据（优先使用云端）；若云端访问失败，会回退到本地缓存（LocalStorage）。
- 所有新增/删除/修改操作会先写入云端，成功后更新本地缓存并刷新 UI。
- 若网络不稳定，请留意页面弹窗提示。如果操作失败，页面会显示错误信息并在控制台输出详细错误。

## 常见问题与调试

- 如果页面显示“加载记录失败”，请检查浏览器控制台的网络请求和错误信息。
- 确保 `index.html` 中的 `AV.init` 配置信息（`appId` / `appKey` / `serverURL`）与 LeanCloud 控制台一致。
- 若要在多台设备间共享数据，确保各端使用相同的 LeanCloud 应用配置。

## 开发与扩展建议

- 你可以在 LeanCloud 控制台自定义字段或添加更多 Class。
- 想增加用户账户/鉴权功能，可以使用 LeanCloud 的用户（User）服务来区分不同用户的数据。

## 版权与致谢

本项目为个人学习项目，欢迎自由修改与扩展。若需帮助，我可以继续：

- 把样式进一步提取到 `style.css`；
- 为每条记录添加“编辑”功能；
- 添加用户登录功能以支持多人数据隔离。

祝你考研顺利！
