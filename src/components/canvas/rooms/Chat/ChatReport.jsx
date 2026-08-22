import { useEffect, useMemo, useState } from 'react';
import {
    chatOverview, chatByMonth, chatByDay, chatByHour, chatTopDays,
    chatEmoji, chatFacts
} from '../../../../chatStats.js';
import './ChatReport.scss';

const fmt = (n) => n.toLocaleString('zh-CN');
const ME_COLOR = '#7fae8f';   // 捞鱼
const HER_COLOR = '#d98aa6';  // 星星布丁

/* ---------- 对比条形图（谁发得多） ---------- */
const CompareBar = ({ me, her, label }) => {
    const total = me + her || 1;
    return (
        <div className="cmp-row">
            <div className="cmp-side">{fmt(me)}</div>
            <div className="cmp-bar-wrap">
                <div className="cmp-bar me" style={{ width: `${(me / total) * 100}%` }} />
                <div className="cmp-bar her" style={{ width: `${(her / total) * 100}%` }} />
            </div>
            <div className="cmp-side her">{fmt(her)}</div>
            <div className="cmp-label">{label}</div>
        </div>
    );
};

/* ---------- 月度对比柱状图（SVG） ---------- */
const MonthlyChart = () => {
    const months = useMemo(() => Object.entries(chatByMonth), []);
    const max = Math.max(...months.map(([, v]) => v[0] + v[1]), 1);
    const W = 760, H = 220, PL = 8, PB = 34, PT = 16;
    const bw = (W - PL * 2) / months.length;
    // 悬停提示
    const [hover, setHover] = useState(null);
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label="每月消息量对比图">
            {months.map(([k, [me, her]], i) => {
                const x = PL + i * bw;
                const hMe = (me / max) * (H - PT - PB);
                const hHer = (her / max) * (H - PT - PB);
                return (
                    <g key={k}
                        onMouseEnter={() => setHover({ k, me, her })}
                        onMouseLeave={() => setHover(null)}>
                        <rect x={x} y={PT} width={bw} height={H - PT - PB} fill={hover?.k === k ? 'rgba(0,0,0,0.04)' : 'transparent'} />
                        <rect x={x + bw * 0.12} y={H - PB - hMe} width={bw * 0.34} height={hMe} rx={2} fill={ME_COLOR} />
                        <rect x={x + bw * 0.52} y={H - PB - hHer} width={bw * 0.34} height={hHer} rx={2} fill={HER_COLOR} />
                        {(i % 2 === 0 || months.length <= 14) && (
                            <text x={x + bw / 2} y={H - PB + 14} textAnchor="middle" fontSize="9" fill="#888">
                                {k.slice(2)}
                            </text>
                        )}
                    </g>
                );
            })}
            {/* x 轴线 */}
            <line x1={PL} y1={H - PB} x2={W - PL} y2={H - PB} stroke="#ccc" strokeWidth="1" />
            {hover && (
                <g>
                    <rect x={PL} y={0} width={150} height={44} rx={6} fill="#fffbeF" stroke="#e5d9c6" />
                    <text x={PL + 8} y={16} fontSize="11" fill="#333">{hover.k}</text>
                    <text x={PL + 8} y={30} fontSize="10" fill={ME_COLOR}>捞鱼 {fmt(hover.me)}</text>
                    <text x={PL + 8} y={42} fontSize="10" fill={HER_COLOR}>布丁 {fmt(hover.her)}</text>
                </g>
            )}
        </svg>
    );
};

/* ---------- 24 小时分布（SVG 柱状） ---------- */
const HourChart = () => {
    const hours = useMemo(() => Array.from({ length: 24 }, (_, h) => chatByHour[String(h)] || 0), []);
    const max = Math.max(...hours, 1);
    const W = 760, H = 160, PB = 26, PT = 10;
    const bw = (W - 16) / 24;
    const lateNight = hours[0] + hours[1] + hours[2] + hours[3];
    return (
        <div>
            <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label="24小时聊天分布">
                {hours.map((v, h) => {
                    const bh = (v / max) * (H - PT - PB);
                    const isLate = h <= 3;
                    return (
                        <g key={h}>
                            <rect x={8 + h * bw + 2} y={H - PB - bh} width={bw - 4} height={bh} rx={2}
                                fill={isLate ? '#c98da4' : '#b9c8b0'} />
                            <text x={8 + h * bw + bw / 2} y={H - PB + 14} textAnchor="middle" fontSize="9" fill="#888">{h}</text>
                        </g>
                    );
                })}
                <line x1={8} y1={H - PB} x2={W - 8} y2={H - PB} stroke="#ccc" />
            </svg>
            <p className="chart-note">凌晨 0–3 点我们还聊了 <strong>{fmt(lateNight)}</strong> 句 —— 熬夜也要聊的那种喜欢。</p>
        </div>
    );
};

/* ---------- 排行榜（表情 / 高频词） ---------- */
const RankList = ({ title, items, color }) => (
    <div className="rank-card">
        <h4>{title}</h4>
        {items.length > 0 && (
        <ol>
            {items.map(([name, n]) => (
                <li key={name}>
                    <span className="rank-name" style={{ color }}>{name}</span>
                    <span className="rank-bar-wrap">
                        <span className="rank-bar" style={{ width: `${(n / items[0][1]) * 100}%`, background: color }} />
                    </span>
                    <span className="rank-num">{n}</span>
                </li>
            ))}
        </ol>
        )}
    </div>
);

/* ---------- 主面板 ---------- */
const ChatReport = ({ onClose }) => {
    // ESC 关闭
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const o = chatOverview;
    const topDay = chatTopDays[0] || ['—', 0];
    const months = Object.keys(chatByMonth).length;

    return (
        <div className="chat-report-overlay" role="dialog" aria-label="聊天数据分析报告">
            <div className="chat-report-panel">
                <button className="chat-report-close" onClick={onClose} aria-label="关闭聊天报告">✕</button>
                <header className="chat-report-header">
                    <h2>我们的聊天报告 💬</h2>
                    <p className="chat-report-sub">
                        {o.first_date} ~ {o.last_date} · {months} 个月 · 活跃 {o.active_days} 天
                    </p>
                </header>

                <div className="chat-report-scroll">
                    {/* (a) 总量 */}
                    <section className="stat-hero">
                        <div className="stat-big">{fmt(o.total)}</div>
                        <div className="stat-big-label">我们一起发送的消息总数</div>
                        <div className="stat-hero-note">
                            从 {o.first_date} 到 {o.last_date}，平均每天 {o.avg_per_day} 句，
                            最长的一条消息有 {o.longest_len} 个字。
                        </div>
                    </section>

                    {/* (b) 双方对比 */}
                    <section>
                        <h3>谁的话更多？</h3>
                        <CompareBar me={o.me} her={o.her} label={`全部消息（捞鱼 ${Math.round(o.me / o.total * 100)}% vs 布丁 ${Math.round(o.her / o.total * 100)}%）`} />
                        <CompareBar me={o.text_me} her={o.text_her} label="纯文字消息" />
                        <CompareBar me={chatFacts.zaoan.me + chatFacts.wanan.me} her={chatFacts.zaoan.her + chatFacts.wanan.her} label="早安 + 晚安" />
                        <CompareBar me={chatFacts.woAiNi.me} her={chatFacts.woAiNi.her} label="说「爱你 / 我爱你」" />
                    </section>

                    {/* 月度曲线 */}
                    <section>
                        <h3>每个月的我们</h3>
                        <p className="chart-legend"><span style={{ color: ME_COLOR }}>■</span> 捞鱼　<span style={{ color: HER_COLOR }}>■</span> 星星布丁</p>
                        <MonthlyChart />
                    </section>

                    {/* 时刻分布 */}
                    <section>
                        <h3>我们在什么时候聊天</h3>
                        <HourChart />
                    </section>

                    {/* (c) 趣味发现 */}
                    <section>
                        <h3>一些有趣的发现 ✨</h3>
                        <div className="fact-grid">
                            <div className="fact-card">🏆 最能聊的一天<br /><strong>{topDay[0]}</strong><br />一天 {fmt(topDay[1])} 条消息</div>
                            <div className="fact-card">🌅 每天第一句<br />捞鱼先开口 {o.first_daily_me} 天<br />星星布丁先开口 {o.first_daily_her} 天</div>
                            <div className="fact-card">😴 熬夜冠军区（0-3点）<br />捞鱼 {fmt(o.late_night_me)} 句<br />星星布丁 {fmt(o.late_night_her)} 句</div>
                            <div className="fact-card">👶 「宝宝」称呼<br />一共出现 {fmt(chatFacts.baobao.me + chatFacts.baobao.her)} 次<br />捞鱼 {fmt(chatFacts.baobao.me)} 次 · 布丁 {fmt(chatFacts.baobao.her)} 次</div>
                            <div className="fact-card">😂 「笑死」<br />出现了 {fmt(chatFacts.xiaoSiLe)} 次<br />「哈哈」更是数不清</div>
                            <div className="fact-card">💗 每天都说话<br />{o.active_days} 天里没有一天断过联</div>
                        </div>
                    </section>

                    {/* 表情排行 */}
                    <section>
                        <h3>我们的表情包语言</h3>
                        <div className="rank-columns">
                            <RankList title="捞鱼最爱发的表情" items={chatEmoji.me.slice(0, 8)} color={ME_COLOR} />
                            <RankList title="星星布丁最爱发的表情" items={chatEmoji.her.slice(0, 8)} color={HER_COLOR} />
                        </div>
                    </section>

                    <footer className="chat-report-footer">
                        以上全部来自我们真实聊天记录的统计分析（仅文本，不含图片语音）。<br />
                        —— 写在第 500 天之后 · 捞鱼 💝
                    </footer>
                </div>
            </div>
        </div>
    );
};

export default ChatReport;
