// 版本与缓存检测：
// - __BUILD_VERSION__ 在构建时注入到 JS 里（会随 JS 一起被浏览器缓存）
// - public/version.json 每次部署更新，用时间戳参数绕过缓存获取最新版
// - 两者不一致 => 用户浏览器里是旧 JS，提示刷新
import { useState, useEffect } from 'react';

const BUILD_VERSION = typeof __BUILD_VERSION__ !== 'undefined' ? __BUILD_VERSION__ : 'dev';

let cachedInfo = null;

export async function fetchLatestVersion() {
    if (cachedInfo) return cachedInfo;
    try {
        const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
        cachedInfo = await res.json();
        return cachedInfo;
    } catch {
        return null;
    }
}

export function isStale(latest) {
    return !!latest && latest.version !== BUILD_VERSION;
}

export function useVersionCheck() {
    const [state, setState] = useState({ latest: null, stale: false, checked: false });

    useEffect(() => {
        let alive = true;
        fetchLatestVersion().then((latest) => {
            if (!alive) return;
            setState({ latest, stale: isStale(latest), checked: true });
        });
        return () => { alive = false; };
    }, []);

    return { buildVersion: BUILD_VERSION, ...state };
}
