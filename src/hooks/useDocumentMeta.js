import { useEffect, useRef } from 'react';
import { useScene } from '../context/SceneContext';

/**
 * useDocumentMeta — Dynamic Meta Tags & Virtual Routing (History API)
 * 
 * Updates the browser URL, page title, and meta description
 * whenever the user enters/exits a 3D room. Also handles the
 * browser back/forward buttons for seamless navigation.
 */

// TODO(deploy): 部署到 love-500-days 仓库后，将 SITE_ORIGIN 改为最终线上地址（og:url / canonical 用）
const SITE_ORIGIN = 'https://lyzbcy.github.io/love-500-days';

const ROOM_META = {
    null: {
        path: '/',
        title: '我们的 500 天',
        description: '记录我们恋爱 500 天的点滴 —— 游戏之门 · 旅行之门 · 告白之门',
    },
    about: {
        path: '/about',
        title: '关于我们 — 我们的 500 天',
        description: '我们的故事、重要的日子，和这一路走来的点点滴滴。',
    },
    gallery: {
        path: '/gallery',
        title: '旅行之门 · 回忆长廊 — 我们的 500 天',
        description: '我们一起去过的地方，每一张卡片都是一段旅程。',
    },
    studio: {
        path: '/studio',
        title: '游戏之门 · 时光游戏塔 — 我们的 500 天',
        description: '我们一起玩过的游戏，和藏在每一关里的回忆。',
    },
    contact: {
        path: '/contact',
        title: '告白之门 · 写给你的信 — 我们的 500 天',
        description: '在第 500 天，想对你说的话都在这里。',
    },
    chat: {
        path: '/chat',
        title: '聊天之门 · 我们的聊天报告 — 我们的 500 天',
        description: '92,868 条微信消息的浪漫统计：谁说得多、几点还在聊、最爱发的表情。',
    },
};

// 部署基地址（子路径部署如 /love-500-days/ 时自动带上前缀）
// 从当前文档路径推导：/love-500-days/ 或根部署时为 /
const getBaseDir = () => {
    if (typeof window === 'undefined') return '/';
    return window.location.pathname.replace(/[^/]*$/, '') || '/';
};

// Map URL paths back to room IDs for deep linking
const PATH_TO_ROOM = {
    '': null,
    '/about': 'about',
    '/gallery': 'gallery',
    '/studio': 'studio',
    '/contact': 'contact',
    '/chat': 'chat',
};

/**
 * Returns the room ID that the initial URL points to (for deep linking).
 * Call this once at app startup to determine if we need to auto-teleport.
 */
export function getInitialRoomFromUrl() {
    const rel = window.location.pathname.replace(/\/+$/, '').slice(getBaseDir().replace(/\/+$/, '').length);
    if (PATH_TO_ROOM[rel] !== undefined) return PATH_TO_ROOM[rel];
    // 404.html SPA 回退：虚拟路径刷新后会带 ?room=gallery 参数回来
    const roomParam = new URLSearchParams(window.location.search).get('room');
    if (roomParam && PATH_TO_ROOM['/' + roomParam] !== undefined) return PATH_TO_ROOM['/' + roomParam];
    return null;
}

export function useDocumentMeta() {
    const { currentRoom, teleportTo, hasEntered } = useScene();
    const isHandlingPopState = useRef(false);
    const lastPushedRoom = useRef(undefined); // Track what we last pushed to avoid duplicates

    // Update document meta and URL when room changes
    useEffect(() => {
        const roomKey = currentRoom === null ? 'null' : currentRoom;
        const meta = ROOM_META[roomKey] || ROOM_META['null'];

        // Update the page title
        document.title = meta.title;

        // Update meta description
        const descTag = document.querySelector('meta[name="description"]');
        if (descTag) {
            descTag.setAttribute('content', meta.description);
        }

        // Update OG meta tags
        const ogTitle = document.querySelector('meta[property="og:title"]');
        if (ogTitle) ogTitle.setAttribute('content', meta.title);

        const ogDesc = document.querySelector('meta[property="og:description"]');
        if (ogDesc) ogDesc.setAttribute('content', meta.description);

        const ogUrl = document.querySelector('meta[property="og:url"]');
        if (ogUrl) ogUrl.setAttribute('content', `${SITE_ORIGIN}${meta.path}`);

        // Update canonical link to ensure virtual routes are correctly indexable as separate pages
        const canonicalTag = document.querySelector('link[rel="canonical"]');
        if (canonicalTag) {
            canonicalTag.setAttribute('href', `${SITE_ORIGIN}${meta.path}`);
        }

        // Push to browser history (only if not handling a popstate event and room actually changed)
        if (!isHandlingPopState.current && lastPushedRoom.current !== currentRoom) {
            // 拼接部署前缀：走廊 = 基地址本身（/love-500-days/），房间 = 基地址 + 相对路径
            const baseDir = getBaseDir().replace(/\/+$/, '');
            const targetPath = roomKey === 'null' ? `${baseDir}/` : `${baseDir}${meta.path}`;
            // Use replaceState for the very first load, pushState for subsequent navigations
            if (lastPushedRoom.current === undefined) {
                window.history.replaceState({ room: currentRoom }, '', targetPath);
            } else {
                window.history.pushState({ room: currentRoom }, '', targetPath);
            }
            lastPushedRoom.current = currentRoom;
        }

        isHandlingPopState.current = false;
    }, [currentRoom]);

    // Handle browser back/forward buttons
    useEffect(() => {
        const handlePopState = (event) => {
            isHandlingPopState.current = true;
            const targetRoom = event.state?.room ?? null;
            lastPushedRoom.current = targetRoom;

            if (targetRoom === null) {
                // Going back to corridor — we don't teleport, just need to trigger exit
                // The SceneContext requestExit will handle the animation
                // For now, we update meta immediately
                const meta = ROOM_META['null'];
                document.title = meta.title;
            } else if (hasEntered) {
                // Teleport to the target room
                teleportTo(targetRoom);
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [teleportTo, hasEntered]);
}
