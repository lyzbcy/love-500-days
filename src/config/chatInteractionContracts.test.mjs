import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (relativePath) => readFile(path.join(root, relativePath), 'utf8');

test('报告与 3D 房间共享状态且 Esc 不穿透到退出房间', async () => {
  const [room, host, door] = await Promise.all([
    read('src/components/canvas/rooms/Chat/ChatRoom.jsx'),
    read('src/components/ui/ChatReportHost.jsx'),
    read('src/components/canvas/corridor/DoorSection.jsx'),
  ]);

  assert.match(room, /useSyncExternalStore\(/);
  assert.match(host, /useSyncExternalStore\(/);
  assert.match(door, /!isChatReportOpen\(\)/);
  assert.match(room, /const interactionDisabled =[^;]*reportOpen[^;]*isTransitioning[^;]*isTeleporting[^;]*isExiting[^;]*isWarmup/s);
});

test('离场、传送和预热阶段不能重新打开聊天报告', async () => {
  const [room, door, overlay] = await Promise.all([
    read('src/components/canvas/rooms/Chat/ChatRoom.jsx'),
    read('src/components/canvas/corridor/DoorSection.jsx'),
    read('src/components/ui/ScreenReaderOverlay.jsx'),
  ]);

  assert.match(room, /const interactionDisabled =[^;]*reportOpen[^;]*isTransitioning[^;]*isTeleporting[^;]*isExiting[^;]*isWarmup[^;]*!showRoom/s);
  assert.match(room, /const handleCardClick = \(month\) => \{\s*if \(interactionDisabled\) return;/);
  assert.match(door, /if \(exitRequested && isChatReportOpen\(\)\) \{\s*clearExitRequest\(\);\s*return;/);
  assert.match(overlay, /if \(isChatReportOpen\(\)\) return;/);
  assert.match(overlay, /const openAccessibleChatReport = \(\) => \{\s*if \(exitRequested \|\| isTeleporting \|\| !isInRoom \|\| currentRoom !== 'chat' \|\| isChatReportOpen\(\)\) return;/);
  assert.match(overlay, /onClick=\{openAccessibleChatReport\}/);
});

test('聊天报告是隔离滚动和样式作用域的模态对话框', async () => {
  const [report, styles] = await Promise.all([
    read('src/components/canvas/rooms/Chat/ChatReport.jsx'),
    read('src/components/canvas/rooms/Chat/ChatReport.scss'),
  ]);

  assert.match(report, /aria-modal="true"/);
  assert.match(report, /document\.body\.style\.overflow = 'hidden'/);
  assert.match(report, /window\.addEventListener\('keydown', onKey, true\)/);
  assert.doesNotMatch(styles, /^section\s*\{/m);
  assert.match(styles, /\.chat-report-scroll > section\s*\{/);
});

test('月份报告会定位所选月份并提供手机和读屏可读的逐月表格', async () => {
  const [report, styles] = await Promise.all([
    read('src/components/canvas/rooms/Chat/ChatReport.jsx'),
    read('src/components/canvas/rooms/Chat/ChatReport.scss'),
  ]);

  assert.match(report, /scrollIntoView\(\{ block: 'start'/);
  assert.match(report, /<table className="monthly-data-table">/);
  assert.match(report, /<caption>500 天区间逐月消息数<\/caption>/);
  assert.match(styles, /\.monthly-chart-svg\s*\{\s*display:\s*none;/s);
});

test('小时报告在手机上隐藏难读的 SVG 并提供逐小时文字表格', async () => {
  const [report, styles] = await Promise.all([
    read('src/components/canvas/rooms/Chat/ChatReport.jsx'),
    read('src/components/canvas/rooms/Chat/ChatReport.scss'),
  ]);

  assert.match(report, /className="chart-svg hourly-chart-svg"/);
  assert.match(report, /<table className="hourly-data-table">/);
  assert.match(report, /<caption>全量记录逐小时消息数<\/caption>/);
  assert.match(styles, /\.hourly-chart-svg\s*\{\s*display:\s*none;/s);
  assert.match(styles, /\.hourly-data-wrap\s*\{[^}]*display:\s*none;/s);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]*\.hourly-data-wrap\s*\{\s*display:\s*block;/);
});

test('聊天数量统一使用“条消息”口径', async () => {
  const [room, report] = await Promise.all([
    read('src/components/canvas/rooms/Chat/ChatRoom.jsx'),
    read('src/components/canvas/rooms/Chat/ChatReport.jsx'),
  ]);

  assert.doesNotMatch(room, /句/);
  assert.doesNotMatch(report, /句/);
  assert.match(report, /消息总量包含微信导出的各类消息/);
});

test('旧版发布文案不再把全量消息误写成仅文本', async () => {
  const changelog = await read('CHANGELOG.md');
  assert.doesNotMatch(changelog, /仅文本，不含图片语音/);
  assert.match(changelog, /消息总量含各类消息；文字分析不含图片语音/);
});

test('小地图聊天与游戏命中区不重叠', async () => {
  const styles = await read('src/styles/NavigationUI.scss');
  const readZone = (name) => {
    const match = styles.match(new RegExp(`\\.${name}\\s*\\{([\\s\\S]*?)\\n\\s*\\}`));
    assert.ok(match, `missing ${name} styles`);
    const block = match[1];
    const value = (property) => Number(block.match(new RegExp(`(?:^|\\n)\\s*${property}:\\s*(\\d+)(?:%|;|$)`))[1]);
    const top = block.includes('top:')
      ? value('top') + (block.includes('margin-top:') ? value('margin-top') : 0)
      : 100 - value('bottom') - value('height') - (block.includes('margin-bottom:') ? value('margin-bottom') : 0);
    const left = block.includes('left:')
      ? value('left') + (block.includes('margin-left:') ? value('margin-left') : 0)
      : 100 - value('right') - value('width') - (block.includes('margin-right:') ? value('margin-right') : 0);
    return { top, left, right: left + value('width'), bottom: top + value('height') };
  };

  const studio = readZone('zone-studio');
  const chat = readZone('zone-chat');
  const separated = chat.left >= studio.right
    || chat.right <= studio.left
    || chat.top >= studio.bottom
    || chat.bottom <= studio.top;
  assert.ok(separated, `chat zone overlaps studio zone: ${JSON.stringify({ studio, chat })}`);
});
