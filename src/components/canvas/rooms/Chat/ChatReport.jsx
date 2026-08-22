import { useEffect, useMemo, useRef, useState } from 'react';
import {
    chatOverview, chatByDay, chatByHour, chatTopDays,
    chatEmoji, chatFacts, chatAnnual
} from '../../../../chatStats.js';
import { buildRelationshipInsights } from '../../../../utils/chatInsights.js';
import './ChatReport.scss';

const fmt = (n) => n.toLocaleString('zh-CN');
const ME_COLOR = '#7fae8f';   // 捞鱼
const HER_COLOR = '#d98aa6';  // 星星布丁
const relationshipInsights = buildRelationshipInsights(chatByDay);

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
const MonthlyChart = ({ months, selectedMonth }) => {
    const max = Math.max(...months.map((month) => month.total), 1);
    const W = 760, H = 220, PL = 8, PB = 34, PT = 16;
    const bw = (W - PL * 2) / months.length;
    // 悬停提示
    const [hover, setHover] = useState(null);
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg monthly-chart-svg" role="img" aria-label="每月消息量对比图">
            <desc>{months.map((month) => `${month.label}：捞鱼 ${month.me} 条，星星布丁 ${month.her} 条`).join('；')}</desc>
            {months.map(({ key, me, her }, i) => {
                const x = PL + i * bw;
                const hMe = (me / max) * (H - PT - PB);
                const hHer = (her / max) * (H - PT - PB);
                return (
                    <g key={key}
                        onMouseEnter={() => setHover({ k: key, me, her })}
                        onMouseLeave={() => setHover(null)}>
                        <rect
                            x={x}
                            y={PT}
                            width={bw}
                            height={H - PT - PB}
                            fill={selectedMonth === key ? 'rgba(217,138,166,0.14)' : hover?.k === key ? 'rgba(0,0,0,0.04)' : 'transparent'}
                        />
                        <rect x={x + bw * 0.12} y={H - PB - hMe} width={bw * 0.34} height={hMe} rx={2} fill={ME_COLOR} />
                        <rect x={x + bw * 0.52} y={H - PB - hHer} width={bw * 0.34} height={hHer} rx={2} fill={HER_COLOR} />
                        {(i % 2 === 0 || months.length <= 14) && (
                            <text x={x + bw / 2} y={H - PB + 14} textAnchor="middle" fontSize="9" fill="#888">
                                {key.slice(2)}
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

const MonthlyDataTable = ({ months, selectedMonth }) => (
    <div className="monthly-data-wrap">
        <table className="monthly-data-table">
            <caption>500 天区间逐月消息数</caption>
            <thead>
                <tr>
                    <th scope="col">月份</th>
                    <th scope="col">总数</th>
                    <th scope="col">捞鱼</th>
                    <th scope="col">星星布丁</th>
                </tr>
            </thead>
            <tbody>
                {months.map((month) => (
                    <tr key={month.key} className={month.key === selectedMonth ? 'is-selected' : undefined}>
                        <th scope="row">{month.label}</th>
                        <td>{fmt(month.total)}</td>
                        <td>{fmt(month.me)}</td>
                        <td>{fmt(month.her)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

const HourDataTable = ({ hours }) => (
    <div className="hourly-data-wrap">
        <table className="hourly-data-table">
            <caption>全量记录逐小时消息数</caption>
            <thead>
                <tr>
                    <th scope="col">时间</th>
                    <th scope="col">消息数</th>
                </tr>
            </thead>
            <tbody>
                {hours.map((value, hour) => (
                    <tr key={hour}>
                        <th scope="row">{String(hour).padStart(2, '0')} 点</th>
                        <td>{fmt(value)} 条消息</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

/* ---------- 24 小时分布（SVG 柱状） ---------- */
const HourChart = () => {
    const hours = useMemo(() => Array.from({ length: 24 }, (_, h) => chatByHour[String(h)] || 0), []);
    const max = Math.max(...hours, 1);
    const W = 760, H = 160, PB = 26, PT = 10;
    const bw = (W - 16) / 24;
    const lateNight = hours[0] + hours[1] + hours[2] + hours[3];
    return (
        <div>
            <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg hourly-chart-svg" role="img" aria-label="24小时聊天分布">
                <desc>{hours.map((value, hour) => `${hour}点：${fmt(value)}条消息`).join('；')}</desc>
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
            <HourDataTable hours={hours} />
            <p className="chart-note">凌晨 0–3 点我们还发了 <strong>{fmt(lateNight)}</strong> 条消息 —— 熬夜也要聊的那种喜欢。</p>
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
const ChatReport = ({ onClose, selectedMonth }) => {
    const panelRef = useRef(null);
    const closeRef = useRef(null);
    const monthSectionRef = useRef(null);
    const previousFocusRef = useRef(null);

    // 模态焦点管理与 ESC：捕获阶段拦截，避免同一次按键退出 3D 房间。
    useEffect(() => {
        previousFocusRef.current = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const focusFrame = requestAnimationFrame(() => closeRef.current?.focus());
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            e.preventDefault();
            e.stopPropagation();
            onClose?.();
        };
        window.addEventListener('keydown', onKey, true);
        return () => {
            cancelAnimationFrame(focusFrame);
            window.removeEventListener('keydown', onKey, true);
            document.body.style.overflow = previousOverflow;
            previousFocusRef.current?.focus?.();
        };
    }, [onClose]);

    const trapFocus = (e) => {
        if (e.key !== 'Tab' || !panelRef.current) return;
        const focusable = [...panelRef.current.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )].filter((element) => !element.disabled);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable.at(-1);
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    };

    const o = chatOverview;
    const topDay = chatTopDays[0] || ['—', 0];
    const months = relationshipInsights.months;
    const selected = months.find((month) => month.key === selectedMonth);

    useEffect(() => {
        if (!selected) return undefined;
        const scrollFrame = requestAnimationFrame(() => {
            monthSectionRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
        });
        return () => cancelAnimationFrame(scrollFrame);
    }, [selected]);

    return (
        <div
            className="chat-report-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-report-title"
            onKeyDown={trapFocus}
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
        >
            <div className="chat-report-panel" ref={panelRef}>
                <button ref={closeRef} className="chat-report-close" onClick={onClose} aria-label="关闭聊天报告">✕</button>
                <header className="chat-report-header">
                    <h2 id="chat-report-title">我们的聊天报告 💬</h2>
                    <p className="chat-report-sub">
                        全量记录 {o.first_date} ~ {o.last_date} · {fmt(o.total)} 条
                    </p>
                    {selected && <p className="chat-report-selection">你从「{selected.label}」走进了这份报告</p>}
                </header>

                <div className="chat-report-scroll" tabIndex="0" aria-label="聊天报告正文">
                    {/* (a) 总量 */}
                    <section className="stat-hero">
                        <div className="stat-big">{fmt(o.total)}</div>
                        <div className="stat-big-label">我们一起发送的消息总数</div>
                        <div className="stat-hero-note">
                            全量记录中共有 {o.active_days} 个日期留下消息，平均每个有记录的日期 {o.avg_per_day} 条消息，
                            最长的一条消息有 {o.longest_len} 个字。
                        </div>
                    </section>

                    <section className="relationship-window" aria-labelledby="relationship-window-title">
                        <h3 id="relationship-window-title">500 天里的聊天年轮</h3>
                        <div className="relationship-window-grid">
                            <div><strong>{fmt(relationshipInsights.total)}</strong><span>500 天区间消息</span></div>
                            <div><strong>{relationshipInsights.activeDays}</strong><span>留下记录的日期</span></div>
                            <div><strong>{relationshipInsights.months.length}</strong><span>沿绳展开的月份</span></div>
                        </div>
                        <p>
                            统计区间为 {relationshipInsights.start} 至 {relationshipInsights.end}，共 {relationshipInsights.calendarDays} 个日历日。
                            唯一没有聊天记录的日期是 {relationshipInsights.missingDates.join('、')}。
                        </p>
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
                    <section ref={monthSectionRef}>
                        <h3>每个月的我们（500 天区间）</h3>
                        <p className="chart-legend"><span style={{ color: ME_COLOR }}>■</span> 捞鱼 <span style={{ color: HER_COLOR }}>■</span> 星星布丁</p>
                        <MonthlyChart months={months} selectedMonth={selectedMonth} />
                        <MonthlyDataTable months={months} selectedMonth={selectedMonth} />
                    </section>

                    {/* 时刻分布 */}
                    <section>
                        <h3>我们在什么时候聊天（全量记录）</h3>
                        <HourChart />
                    </section>

                    {/* (c) 趣味发现 */}
                    <section>
                        <h3>一些全量记录里的发现 ✨</h3>
                        <div className="fact-grid">
                            <div className="fact-card">🏆 最能聊的一天<br /><strong>{topDay[0]}</strong><br />一天 {fmt(topDay[1])} 条消息</div>
                            <div className="fact-card">🌅 每天第一条<br />捞鱼先开口 {o.first_daily_me} 天<br />星星布丁先开口 {o.first_daily_her} 天</div>
                            <div className="fact-card">😴 熬夜冠军区（0-3点）<br />捞鱼 {fmt(o.late_night_me)} 条消息<br />星星布丁 {fmt(o.late_night_her)} 条消息</div>
                            <div className="fact-card">👶 「宝宝」称呼<br />一共出现 {fmt(chatFacts.baobao.me + chatFacts.baobao.her)} 次<br />捞鱼 {fmt(chatFacts.baobao.me)} 次 · 布丁 {fmt(chatFacts.baobao.her)} 次</div>
                            <div className="fact-card">😂 「笑死」与「哈哈」<br />「笑死」出现 {fmt(chatFacts.xiaoSiLe)} 次<br />「哈哈」合计 {fmt(chatFacts.haha_me + chatFacts.haha_her)} 次</div>
                            <div className="fact-card">💗 500 天聊天年轮<br />500 天里有 {relationshipInsights.activeDays} 天留下记录<br />唯一空白是 {relationshipInsights.missingDates[0]}</div>
                        </div>
                    </section>

                    {/* 表情排行 */}
                    <section>
                        <h3>我们的表情包语言（全量记录）</h3>
                        <div className="rank-columns">
                            <RankList title="捞鱼最爱发的表情" items={chatEmoji.me.slice(0, 8)} color={ME_COLOR} />
                            <RankList title="星星布丁最爱发的表情" items={chatEmoji.her.slice(0, 8)} color={HER_COLOR} />
                        </div>
                    </section>

                    {/* ===== 年度报告板块（恋爱后 2025-04-09 起统计） ===== */}

                    {/* 秒回比赛 */}
                    <section>
                        <h3>⚡ 秒回比赛</h3>
                        <p className="chart-note">
                            统计每一次「你一句我一句」的交接：捞鱼中位数 <strong>{chatAnnual.reply.me.median_s} 秒</strong>，
                            星星布丁中位数 <strong>{chatAnnual.reply.her.median_s} 秒</strong>。
                            捞鱼有 <strong>{Math.round(chatAnnual.reply.me.within_1min / chatAnnual.reply.me.n * 100)}%</strong> 的回复在一分钟内发出，
                            星星布丁是 <strong>{Math.round(chatAnnual.reply.her.within_1min / chatAnnual.reply.her.n * 100)}%</strong>。
                            —— 手机永远为你亮着的那种喜欢。
                        </p>
                        <div className="annual-duel">
                            <div className="annual-duel-side me">
                                <div className="duel-name">捞鱼</div>
                                <div className="duel-value">{chatAnnual.reply.me.median_s}s</div>
                                <div className="duel-sub">中位回复时间</div>
                            </div>
                            <div className="annual-duel-vs">VS</div>
                            <div className="annual-duel-side her">
                                <div className="duel-name">星星布丁</div>
                                <div className="duel-value">{chatAnnual.reply.her.median_s}s</div>
                                <div className="duel-sub">中位回复时间</div>
                            </div>
                        </div>
                    </section>

                    {/* 语言年轮：月度热词演变 */}
                    <section>
                        <h3>🗣️ 我们的语言年轮</h3>
                        <p className="chart-note">
                            每个月说得最多的三个词，串起来就是我们的关系史：
                            从刚在一起的「嗯嗯 / 晚安」，慢慢变成了「宝宝 / 嗯嘟 / 早安宝宝」。
                        </p>
                        <ol className="word-timeline">
                            {Object.entries(chatAnnual.monthly_words).map(([month, words]) => (
                                <li key={month} className="word-timeline-item">
                                    <span className="wt-month">{month.replace('-', ' . ')}</span>
                                    <span className="wt-words">
                                        {words.map((w, i) => (
                                            <span key={w} className={`wt-word wt-${i === 0 ? 'hot' : i === 1 ? 'mid' : 'low'}`}>{w}</span>
                                        ))}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </section>

                    {/* 暗语词典 */}
                    <section>
                        <h3>📖 我们的暗语词典</h3>
                        <p className="chart-note">这些词几乎只出现在一个人的输入框里——是各自的口头禅签名。</p>
                        <div className="dict-columns">
                            <div className="dict-card me">
                                <h4>捞鱼方言 🐟</h4>
                                {chatAnnual.exclusive_me.map(([w, n]) => (
                                    <div key={w} className="dict-row"><span className="dict-word">{w}</span><span className="dict-count">×{n}</span></div>
                                ))}
                            </div>
                            <div className="dict-card her">
                                <h4>布丁方言 🍮</h4>
                                {chatAnnual.exclusive_her.map(([w, n]) => (
                                    <div key={w} className="dict-row"><span className="dict-word">{w}</span><span className="dict-count">×{n}</span></div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* 晨昏属性 */}
                    <section>
                        <h3>🌙 晨昏属性鉴定</h3>
                        <p className="chart-note">
                            晚上 22 点到凌晨 2 点：捞鱼 {fmt(chatAnnual.night_me)} 条 vs 星星布丁 {fmt(chatAnnual.night_her)} 条 ——
                            两个人都是<strong>夜猫子体质</strong>，深夜是我们的主场。
                            每天的最后一句，捞鱼说了 <strong>{chatAnnual.last_daily_me}</strong> 天，星星布丁说了 <strong>{chatAnnual.last_daily_her}</strong> 天。
                        </p>
                    </section>

                    {/* 聊天纪录 */}
                    <section>
                        <h3>🏅 聊天纪录保持者</h3>
                        <div className="fact-grid">
                            <div className="fact-card">🎬 对话马拉松<br /><strong>{fmt(chatAnnual.marathon.count)} 条</strong><br />{chatAnnual.marathon.start} 起，连聊 {chatAnnual.marathon.hours} 小时</div>
                            <div className="fact-card">🔥 连续活跃<br /><strong>{chatAnnual.streak_days} 天</strong><br />每天都说线上的话，从未断更</div>
                            <div className="fact-card">🤫 最长沉默<br /><strong>{chatAnnual.silence_hours} 小时</strong><br />{chatAnnual.silence_from} 起（应该是大吵一架或者出远门啦）</div>
                            <div className="fact-card">🌅 晨间担当<br /><strong>捞鱼</strong><br />早 6-9 点发了 {fmt(chatAnnual.morning_me)} 条，比布丁多 {fmt(chatAnnual.morning_me - chatAnnual.morning_her)} 条</div>
                        </div>
                    </section>

                    <footer className="chat-report-footer">
                        以上全部来自我们真实聊天记录的统计分析；全量与 500 天区间已分别标注。<br />
                        消息总量包含微信导出的各类消息；文字长度、称呼与词语统计只分析文本内容，未解析图片和语音内容。<br />
                        —— 写在第 500 天之后 · 捞鱼 💝
                    </footer>
                </div>
            </div>
        </div>
    );
};

export default ChatReport;
