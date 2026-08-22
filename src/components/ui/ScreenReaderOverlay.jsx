import { useScene } from '../../context/SceneContext';
import { travels, games, milestones } from '../../content';
import { chatOverview } from '../../chatStats.js';
import '../../styles/ScreenReaderOverlay.scss';

/**
 * ScreenReaderOverlay — A7 Accessibility
 * 
 * Invisible HTML layer providing screen reader access to 3D canvas content.
 * Contains buttons/links matching interactive 3D elements (doors, rooms).
 * Visually hidden via .sr-only but fully accessible to assistive tech.
 */
const ScreenReaderOverlay = () => {
    const { hasEntered, isInRoom, currentRoom, teleportTo, requestExit } = useScene();
    
    return (
        <div className="sr-overlay" role="complementary" aria-label="3D 纪念站的辅助导航">
            {/* Skip to content link */}
            <a href="#sr-main-nav" className="sr-only sr-focusable">
                跳到辅助导航
            </a>

            {/* Main accessible navigation */}
            <nav id="sr-main-nav" className="sr-only" aria-label="纪念站房间">
                <h1>我们的 500 天</h1>
                <h2>站内导航</h2>

                {!hasEntered && (
                    <p>欢迎来到我们的恋爱 500 天纪念站。点击或按回车键打开一扇门，走进我们的回忆。</p>
                )}

                {hasEntered && !isInRoom && (
                    <>
                        <p>你正在 3D 走廊里。选择一扇门走进去吧：</p>
                        <ul>
                            <li>
                                <button onClick={() => teleportTo('about')} type="button">
                                    关于我们 —— 我们的故事和一路走来的日子
                                </button>
                            </li>
                            <li>
                                <button onClick={() => teleportTo('gallery')} type="button">
                                    旅行之门 —— 我们一起去过的地方
                                </button>
                            </li>
                            <li>
                                <button onClick={() => teleportTo('contact')} type="button">
                                    告白之门 —— 写给你的信
                                </button>
                            </li>
                            <li>
                                <button onClick={() => teleportTo('studio')} type="button">
                                    游戏之门 —— 我们一起玩过的游戏
                                </button>
                            </li>
                            <li>
                                <button onClick={() => teleportTo('chat')} type="button">
                                    聊天之门 —— 我们的聊天数据分析报告
                                </button>
                            </li>
                        </ul>
                    </>
                )}

                {hasEntered && isInRoom && (
                    <>
                        <p>
                            你在{currentRoom === 'about' ? '「关于我们」' :
                                currentRoom === 'gallery' ? '「旅行之门」' :
                                    currentRoom === 'contact' ? '「告白之门」' :
                                        currentRoom === 'studio' ? '「游戏之门」' :
                                            currentRoom === 'chat' ? '「聊天之门」' : currentRoom}房间里。
                        </p>
                        <button onClick={requestExit} type="button">
                            回到 3D 走廊
                        </button>

                        {/* Room-specific content descriptions */}
                        {currentRoom === 'about' && (
                            <div aria-label="关于我们房间内容">
                                <h3>关于我们</h3>
                                <p>这个房间里陈列着我们的故事、重要的日子和一路走来的点点滴滴。</p>

                                {milestones.length > 0 && (
                                    <section>
                                        <h4>我们的里程碑</h4>
                                        <ul>
                                            {milestones.map((m, i) => (
                                                <li key={i}>{m.date} - {m.title}{m.note ? `（${m.note}）` : ''}</li>
                                            ))}
                                        </ul>
                                    </section>
                                )}
                            </div>
                        )}
                        {currentRoom === 'gallery' && (
                            <div aria-label="旅行之门房间内容">
                                <h3>我们一起去过的地方</h3>
                                <p>晾衣绳上的每一张卡片都是一段旅程。点击卡片翻面可以查看回忆。</p>

                                {travels.length > 0 && (
                                    <ul>
                                        {travels.map((t, i) => (
                                            <li key={i}>
                                                <h4>{t.place} · {t.date}</h4>
                                                <p>{t.note}</p>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}
                        {currentRoom === 'contact' && (
                            <div aria-label="告白之门房间内容">
                                <h3>写给你的信</h3>
                                <p>第 500 天，把想说的话都写在这里。</p>
                            </div>
                        )}
                        {currentRoom === 'studio' && (
                            <div aria-label="游戏之门房间内容">
                                <h3>我们一起玩过的游戏</h3>
                                <p>旋转的卡片塔上是我们一起玩过的游戏。点击可以查看每一段游戏回忆。</p>

                                {games.length > 0 && (
                                    <ul>
                                        {games.map((g, i) => (
                                            <li key={i}>
                                                <h4>{g.title}{g.rank ? ` · ${g.rank}` : ''}</h4>
                                                <p>{g.note}</p>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        {currentRoom === 'chat' && (
                            <div aria-label="聊天之门房间内容">
                                <h3>我们的聊天报告</h3>
                                <p>
                                    从 {chatOverview.first_date} 到 {chatOverview.last_date}，
                                    我们一共发送了 {chatOverview.total} 条消息：捞鱼 {chatOverview.me} 条，
                                    星星布丁 {chatOverview.her} 条，活跃天数 {chatOverview.active_days} 天。
                                    进入房间后点击中央的圆按钮，可以查看完整的统计图表。
                                </p>
                            </div>
                        )}

                        {/* Quick navigation to other rooms */}
                        <h3>快速切换</h3>
                        <ul>
                            {currentRoom !== 'about' && (
                                <li><button onClick={() => teleportTo('about')} type="button">去「关于我们」</button></li>
                            )}
                            {currentRoom !== 'gallery' && (
                                <li><button onClick={() => teleportTo('gallery')} type="button">去「旅行之门」</button></li>
                            )}
                            {currentRoom !== 'contact' && (
                                <li><button onClick={() => teleportTo('contact')} type="button">去「告白之门」</button></li>
                            )}
                            {currentRoom !== 'studio' && (
                                <li><button onClick={() => teleportTo('studio')} type="button">去「游戏之门」</button></li>
                            )}
                            {currentRoom !== 'chat' && (
                                <li><button onClick={() => teleportTo('chat')} type="button">去「聊天之门」</button></li>
                            )}
                        </ul>
                    </>
                )}
            </nav>

            {/* Live region for state changes */}
            <div aria-live="polite" aria-atomic="true" className="sr-only">
                {isInRoom && `已进入${currentRoom}房间`}
            </div>
        </div>
    );
};

export default ScreenReaderOverlay;
