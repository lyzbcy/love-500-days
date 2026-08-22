# love-500-days · Agent 工作文档

> 给 AI 子代理 / 下一任执行者的项目状态入口。人也可以读。
> 接手者请先读本文件和「待办清单.md」，再动手。

## 项目初心

这是捞鱼送给星星布丁的**恋爱 500 天纪念网站**（2025-04-09 在一起，第 500 天 = 2026-08-21）。
一切打磨的目标只有一个：让星星布丁打开这个网站时觉得「他把我们的日子做成了一个世界」。
质量 > 一切；聊天之门的内容**必须是真实数据，绝不允许占位符**。

## 当前状态（2026-08-22 聊天之门完善版）

- ✅ 已上线：https://lyzbcy.github.io/love-500-days/ （`main` 推送后由 GitHub Actions 自动部署）
- ✅ 五扇门：游戏(Studio) / 旅行(Gallery) / 告白(Contact) / 聊天(Chat) / 关于(About)
- ✅ 聊天之门：真实微信聊天统计（92,868 条，2024-10-25 ~ 2026-08-22），无占位符
- ✅ 聊天之门 500 天主线：2025-04-09 ~ 2026-08-21，共 92,698 条；17 个月份纸条；499 个日期有记录，唯一空白为 2026-03-21
- ✅ 聊天之门交互已完成真实 WebGL 桌面/手机回归：地图、滚轮/拖动、纸条点击、报告滚动、两次 Esc 和传送离场均通过
- ⏳ 其它房间（游戏/旅行/告白）内容仍为占位符，等真实素材后填入 `src/content.ts`

## 目录导览（渐进式披露）

| 想做什么 | 读哪里 |
|---|---|
| 改文案/门牌/数据 | `src/content.ts`（全站文字入口） |
| 聊天之门数据 | `src/chatStats.js`（自动生成，勿手改）+ `src/components/canvas/rooms/Chat/` |
| 加/改房间 | `src/components/canvas/corridor/`、`src/components/ui/NavigationUI.jsx`、`src/hooks/useDocumentMeta.js`；参考 `doc/房间接入清单.md` |
| 构建部署 | push main → GitHub Actions 自动部署；发版要在 `CHANGELOG.md` 顶部加小节（自动生成 `public/version.json`） |
| 待办总览 | `doc/待办清单.md` |
| 已知待优化项 | `../优化清单.md` |

## 聊天之门数据管线（如何重新生成）

1. 微信 4.x 加密库快照放 `../wechat-job/data/`（Syncthing 从 Windows 同步）
2. `cd ../wechat-job && bash run_mac.sh` → 解密 + 导出 `output/star_chat.json`
   - WAL 回放需 pgno 上限保护（decrypt_db.py 已修）
   - Python sqlite URI 打不开中文路径，用普通 connect（export_chat.py 已修）
   - 同一会话分散在 message_0~3.db，需按 `md5(wxid)` 跨库合并
3. 用 `output/analysis.json` 重新生成 `src/chatStats.js`
4. `npm run build` 验证后 push

## 聊天之门实现约束

- `chatStats.js` 的 `chatByDay` / `chatByMonth` 数组顺序是 `[星星布丁, 捞鱼]`，统一通过 `src/utils/chatInsights.js` 使用显式字段。
- 房间月份纸条只统计恋爱 500 天区间；完整报告顶部的 92,868 条是全量聊天范围，两种口径必须分别标注。
- 聊天报告必须渲染在 Canvas 外的 `ChatReportHost`；打开/关闭状态统一走 `chatReportStore.js`，不要恢复 R3F 内 DOM Portal 或并行自建状态。
- 报告打开时 Observer 必须卸载；DoorSection 的 Esc 和 UI 退出必须先检查报告是否打开。
- 预热、颜料过渡、离场和传送期间必须禁用月份纸条点击；消息总量统一使用“条消息”。
- 聊天门的三份专属资源不可再复用旅行门：`drzwichat.webp`、`drzwichat_painted.webp`、`map_chat_painted.webp`。
- 回归至少运行 `node --test`、生产构建，并实测桌面/390×844 下的地图、滚动/拖动、纸条点击、报告滚动、两次 Esc 和再次进入。

## 交互一致性基准

其它门的通用语言：手绘纸张贴图、颜料晕染进门过渡、纸张音效、环境音、进门教程提示、悬停指针+放大，滚动用 GSAP Observer（参考 `GalleryRoom.jsx`）。DOM 弹层一律渲染在 Canvas 外。

## 待办/未决问题

- 游戏之门 / 旅行之门 / 告白之门 / 关于我们：等真实素材（见 `../素材清单.md`）
- `优化清单.md` 中优先级中/低的打磨项
- og:image（public/og.png）尚未制作，社交分享无缩略图
