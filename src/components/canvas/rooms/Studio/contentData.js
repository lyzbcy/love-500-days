/**
 * Studio Room -> "游戏之门" Content Data
 *
 * 所有数据来自站点统一内容文件 src/content.ts。
 * 本文件仅做形状适配（把 games 映射为房间卡片所需字段）。
 */

import { games } from '../../../../content';

export { games };

// 適配为房间内部使用的内容结构
export const CONTENT_DATA = games.map((game, index) => ({
    id: `game-${index}-${game.title}`,
    title: game.title,
    description: game.note,
    note: game.note,
    rank: game.rank || null,
    image: game.image && game.image.trim() !== '' ? game.image : null,
    // GlobalOverlay 会读取 platformConfig.label
    platformConfig: { label: '游戏' },
}));

// 兼容旧结构的最小平台配置（不再展示社交平台，仅保留兜底）
export const PLATFORM_CONFIG = {
    game: {
        color: '#4A90D9',
        accentColor: '#2d6cb5',
        icon: '',
        label: '游戏',
        shape: 'monitor',
    },
};

export const getContentByPlatform = () => CONTENT_DATA;

export const getLatestContent = () => CONTENT_DATA[CONTENT_DATA.length - 1] || null;
