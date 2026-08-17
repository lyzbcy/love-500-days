import { useState } from 'react';
import { useVersionCheck } from '../../utils/versionCheck';
import './VersionBadge.scss';

/**
 * 版本徽标 + 更新日志面板 + 缓存过期提示。
 * - 右下角常驻小按钮，点开可看当前版本与最近更新日志
 * - 检测到浏览器里是旧版 JS 时，顶部出现"一键刷新"提示条
 */
const VersionBadge = () => {
    const { buildVersion, latest, stale, checked } = useVersionCheck();
    const [open, setOpen] = useState(false);
    const [dismissed, setDismissed] = useState(false);

    const hardReload = () => {
        // 带新时间戳跳转，绕过可能缓存的 HTML；浏览器会重新拉取带 hash 的新 JS
        const url = new URL(window.location.href);
        url.searchParams.set('v', Date.now());
        url.searchParams.delete('room');
        window.location.replace(url.toString());
    };

    return (
        <>
            {/* 缓存过期提示条 */}
            {checked && stale && !dismissed && (
                <div className="vb-toast">
                    <span className="vb-toast__text">
                        网站已更新到新版本，建议刷新获取最新内容
                    </span>
                    <button className="vb-toast__btn" onClick={hardReload}>一键刷新</button>
                    <button className="vb-toast__close" aria-label="关闭提示" onClick={() => setDismissed(true)}>×</button>
                </div>
            )}

            {/* 右下角版本徽标 */}
            <button
                className="vb-badge"
                aria-label="版本信息与更新日志"
                title="版本信息与更新日志"
                onClick={() => setOpen(!open)}
            >
                v
            </button>

            {open && (
                <div className="vb-panel" role="dialog" aria-label="版本信息">
                    <div className="vb-panel__head">
                        <span>版本信息</span>
                        <button aria-label="关闭" onClick={() => setOpen(false)}>×</button>
                    </div>
                    <div className="vb-panel__body">
                        <p className="vb-panel__version">
                            当前版本：{stale ? `${buildVersion}（有新版 ${latest?.version}）` : buildVersion}
                        </p>
                        {latest?.title && <p className="vb-panel__title">{latest.title}</p>}
                        <ul className="vb-panel__log">
                            {(latest?.changelog || []).map((item, i) => (
                                <li key={i}>{item}</li>
                            ))}
                        </ul>
                        <div className="vb-panel__tip">
                            静态网页可能会有浏览器缓存问题：如果页面打不开、行为异常或样式不对，
                            建议强制刷新（Mac：Cmd + Shift + R，Windows：Ctrl + F5）。
                        </div>
                        <button className="vb-panel__refresh" onClick={hardReload}>一键刷新页面</button>
                    </div>
                </div>
            )}
        </>
    );
};

export default VersionBadge;
