# love-500-days · Agent 工作文档

> 给 AI 子代理 / 未来会话的项目状态入口。人也可以读。

## 项目初心

这是捞鱼送给星星布丁的**恋爱 500 天纪念网站**（2025-04-09 在一起，第 500 天 = 2026-08-21）。
一切打磨的目标只有一个：让星星布丁打开这个网站时觉得「他把我们的日子做成了一个世界」。
质量 > 一切；聊天之门的内容**必须是真实数据，绝不允许占位符**。

## 当前状态（2026-08-22 第三版）

- ✅ 已上线：https://lyzbcy.github.io/love-500-days/
- ✅ 五扇门：游戏(Studio) / 旅行(Gallery) / 告白(Contact) / 聊天(Chat) / 关于(About)
- ✅ 聊天之门：真实微信聊天统计（92,868 条，2024-10-25 ~ 2026-08-22），无占位符
- ⏳ 其它房间（游戏/旅行/告白）内容仍为占位符，等真实素材（照片、文案）后填入 `src/content.ts`

## 目录导览（渐进式披露）

只读你需要的部分：

| 想做什么 | 读哪里 |
|---|---|
| 改文案/门牌/数据 | `src/content.ts`（全站文字入口） |
| 聊天之门数据 | `src/chatStats.js`（自动生成，勿手改）+ `src/components/canvas/rooms/Chat/` |
| 加/改房间 | `src/components/canvas/corridor/`（CorridorSegment 门定义、RoomInterior 挂载、DoorSection 贴图）、`src/components/ui/NavigationUI.jsx`（地图）、`src/hooks/useDocumentMeta.js`（深链）。参考 `doc/房间接入清单.md` |
| 构建部署 | push main → GitHub Actions 自动部署；发版要在 `CHANGELOG.md` 顶部加小节（自动生成 `public/version.json`） |
| 已知待优化项 | `../优化清单.md`（上次审计的 17 项，#2 ESLint 误报未修属已知） |

## 聊天之门数据管线（如何重新生成）

1. 微信 4.x 加密库快照放 `../wechat-job/data/`（Syncthing 从 Windows 同步）
2. `cd ../wechat-job && bash run_mac.sh` → 解密 + 导出 `output/star_chat.json`
   - 已知坑①：WAL 回放需 pgno 上限保护（decrypt_db.py 已修，否则进程被 SIGKILL）
   - 已知坑②：Python sqlite URI 打不开中文路径，用普通 connect（export_chat.py 已修）
   - 已知坑③：同一会话分散在 message_0~3.db，需按 `md5(wxid)` 合并导出
3. 用 `output/analysis.json` 重新生成 `src/chatStats.js`（字段结构看现有文件头部）
4. `npm run build` 验证后 push

## 会话内 待办/未决问题

- 游戏之门 / 旅行之门 / 告白之门 / 关于我们：等真实素材（见 `../素材清单.md`）
- `优化清单.md` 中优先级中/低的打磨项
- og:image（public/og.png）尚未制作，社交分享无缩略图
