import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (relativePath) => readFile(path.join(root, relativePath), 'utf8');

test('聊天之门拥有独立于旅行之门的走廊贴图', async () => {
  const source = await read('src/components/canvas/corridor/DoorSection.jsx');

  assert.match(source, /'THE CHAT': '\.\/textures\/corridor\/doors\/drzwichat\.webp'/);
  assert.match(source, /'THE CHAT': '\.\/textures\/corridor\/doors\/drzwichat_painted\.webp'/);
  await access(path.join(root, 'public/textures/corridor/doors/drzwichat.webp'));
  await access(path.join(root, 'public/textures/corridor/doors/drzwichat_painted.webp'));
});

test('小地图为五个房间提供彩色视觉绑定', async () => {
  const navigation = await read('src/components/ui/NavigationUI.jsx');
  const preload = await read('src/config/texturePreloadList.js');

  for (const room of ['about', 'gallery', 'contact', 'studio', 'chat']) {
    assert.match(navigation, new RegExp(`const ${room}PaintedMapRef = useRef\\(\\)`));
    assert.match(navigation, new RegExp(`ref=\\{${room}PaintedMapRef\\}`));
    assert.match(navigation, new RegExp(`map_${room}_painted\\.webp`));
    assert.match(preload, new RegExp(`map_${room}_painted\\.webp`));
  }
  await access(path.join(root, 'public/images/map_chat_painted.webp'));
});
