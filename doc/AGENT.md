# love-500-days · Agent 工作文档

> 给 AI 子代理 / 下一任执行者（如 GPT-5.6）的项目状态入口。人也可以读。
> **接手者请先读本文件和「待办清单.md」，再动手。**

## 项目初心

这是捞鱼送给星星布丁的**恋爱 500 天纪念网站**（2025-04-09 在一起，第 500 天 = 2026-08-21）。
一切打磨的目标只有一个：让星星布丁打开这个网站时觉得「他把我们的日子做成了一个世界」。
质量 > 一切；聊天之门的内容**必须是真实数据，绝不允许占位符**。

## 当前状态（2026-08-22）

- ✅ 已上线：https://lyzbcy.github.io/love-500-days/ （main 分支，版本 `2026-08-22.dcc84df`）
- ✅ 五扇门：游戏(Studio) / 旅行(Gallery) / 告白(Contact) / 聊天(Chat) / 关于(About)
- ✅ 聊天之门数据：真实微信统计（92,868 条，2024-10-25 ~ 2026-08-22），无占位符
- ⚠️ **聊天之门有两个已知交互 bug，修复代码在 `chat-interaction-fix` 分支，待视觉验证后合并**（见下）

## 🔴 交接中：聊天之门交互修复（给有视觉模型的执行者）

线上（main）现状的两个 bug 与根因分析：

| Bug | 根因 | 修复（已在 `chat-interaction-fix` 分支，commit 25928ec） |
|---|---|---|
| ① 滚轮/拖动不能左右滚动纸条 | 首版没抄旅行之门的 Observer 滚动逻辑 | ChatRoom 加了与 GalleryRoom 同款 Observer（wheel+touch），纸条沿晾衣绳循环滚动 |
| ② 点击纸条卡死 | 在 R3F（自定义 reconciler）组件树里用了 `react-dom` 的 `createPortal`，跨 reconciler 渲染 DOM 导致崩溃 | 报告移到 Canvas 外：新增 `src/components/ui/ChatReportHost.jsx`（App.jsx 挂载），3D↔DOM 用 `open-chat-report` / `close-chat-report` CustomEvent 通信 |

### 接手后怎么做（建议流程）

1. `git checkout chat-interaction-fix`，`npm install && npm run dev`
2. **视觉验证清单**（需要能看截图的模型）：
   - [ ] 进聊天之门：颜料晕染过渡正常，6 张纸条挂在晾衣绳上微微摆动
   - [ ] 滚轮上下滚 → 纸条左右循环移动，平滑无跳动（对照旅行之门的手感）
   - [ ] 触摸屏左右拖动同样可滚
   - [ ] 点击任意纸条 → 纸张音效 + 报告弹出，**页面不卡死**
   - [ ] 报告关闭（✕ / ESC）后 3D 交互恢复，可继续滚动
   - [ ] 手机宽度（<1000px）正常
   - [ ] 传送（地图点聊天之门）进出正常，不残留报告
3. 验证通过 → merge 到 main 并 push（Actions 自动部署）；发现问题就在该分支上继续修
4. 更新本文件和「待办清单.md」的状态

### 自动化测试资产（可复用）

- 无头浏览器 E2E 脚本：`/tmp/webgl-test/chat-door-e2e.js`（puppeteer-core + 无头 Edge + SwiftShader 软渲染 WebGL，已验证能加载出 3D 入口大厅）
- 已跑通的结论：页面加载 OK、无 JS 报错、rAF 心跳正常；**卡在自动点击入口大厅的门进入走廊**——入口 3 扇门在屏幕横向约 20% / 50% / 78%，点击后需等飞入动画，脚本点击未触发进入，需要调试点位或改用「入口直接传送」的调试参数。修好入口步骤后，后面的传送/滚动/点击/报告开关断言都已写好。
- 截图 → 视觉模型分析：本项目环境可用远程图片 URL 做视觉分析，脚本会存 `entrance.png` / `final.png`
- 注意：ZCode 内置浏览器（IAB）**没有 WebGL**，测 3D 必须用上面的无头方案或真机浏览器

## 目录导览（渐进式披露）

只读你需要的部分：

| 想做什么 | 读哪里 |
|---|---|
| 改文案/门牌/数据 | `src/content.ts`（全站文字入口） |
| 聊天之门 | `src/components/canvas/rooms/Chat/`（ChatRoom=3D 场景、ChatReport=HTML 报告）+ `src/components/ui/ChatReportHost.jsx`（报告 DOM 宿主）+ `src/chatStats.js`（数据，勿手改） |
| 加/改房间 | `doc/房间接入清单.md`（15 个注册点清单） |
| 构建部署 | push main → Actions 自动部署；发版要在 `CHANGELOG.md` 顶部加小节（自动生成 `public/version.json`） |
| 已知待优化项 | `../优化清单.md`（上次审计 17 项，#2 ESLint 误报未修属已知） |
| 待办总览 | `doc/待办清单.md` |

## 聊天之门数据管线（如何重新生成）

1. 微信 4.x 加密库快照放 `../wechat-job/data/`（Syncthing 从 Windows 同步，注意等 .tmp 同步完）
2. `cd ../wechat-job && bash run_mac.sh` → 解密 + 导出 `output/star_chat.json`
   - 坑①：WAL 回放需 pgno 上限保护（decrypt_db.py 已修，否则进程被 SIGKILL）
   - 坑②：Python sqlite URI 打不开中文路径，用普通 connect（export_chat.py 已修）
   - 坑③：同一会话分散在 message_0~3.db，需按 `md5(wxid)` 跨库合并（当前导出脚本只取单库，合并脚本见 wechat-job 目录或重跑）
3. 用 `output/analysis.json` 重新生成 `src/chatStats.js`（字段结构照现有文件）
4. `npm run build` 验证后 push

## 交互一致性基准（新功能必须对齐）

其它门的通用语言：手绘纸张贴图、颜料晕染进门过渡（`usePaintMaterial`，注意门在左/右侧决定 dirX）、纸张音效（`sounds/papersound.mp3`）、环境音、进门教程提示（`showTutorial`）、悬停指针+放大、滚动用 GSAP Observer（参考 `GalleryRoom.jsx`）。DOM 弹层一律渲染在 Canvas **外**（App 层），绝不使用 R3F 树内 createPortal。
