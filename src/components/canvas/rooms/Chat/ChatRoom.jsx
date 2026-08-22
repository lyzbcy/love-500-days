import { useRef, useState, useEffect, useMemo, memo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Float } from '@react-three/drei';
import * as THREE from 'three';
import { createPortal } from 'react-dom';
import { useScene } from '../../../../context/SceneContext';
import { useAchievements } from '../../../../context/AchievementsContext';
import { CJK_FONT_URL } from '../../../../utils/cjkFont.js';
import ChatReport from './ChatReport';
import { chatOverview } from '../../../../chatStats.js';

// 漂浮的聊天气泡（3D 装饰）
const ChatBubble = ({ position, color, scale = 1, speed = 1, children, fontSize = 0.14 }) => {
    const ref = useRef();
    useFrame((state) => {
        if (!ref.current) return;
        const t = state.clock.getElapsedTime();
        ref.current.position.y = position[1] + Math.sin(t * speed + position[0] * 2) * 0.12;
        ref.current.rotation.z = Math.sin(t * speed * 0.7 + position[2]) * 0.03;
    });
    return (
        <group ref={ref} position={position} scale={scale}>
            {/* 圆角气泡底 */}
            <mesh>
                <circleGeometry args={[0.42, 24]} />
                <meshBasicMaterial color={color} transparent opacity={0.92} toneMapped={false} />
            </mesh>
            {/* 气泡小尾巴 */}
            <mesh position={[-0.28, -0.38, 0]}>
                <circleGeometry args={[0.08, 12]} />
                <meshBasicMaterial color={color} transparent opacity={0.92} toneMapped={false} />
            </mesh>
            <Text
                font={CJK_FONT_URL}
                fontSize={fontSize}
                color="#1c1c1c"
                anchorX="center"
                anchorY="middle"
                position={[0, 0, 0.01]}
                maxWidth={0.72}
                textAlign="center"
                lineHeight={1.4}
            >
                {children}
            </Text>
        </group>
    );
};

const ChatRoom = ({ showRoom, onReady, isExiting, isWarmup }) => {
    const groupRef = useRef();
    const [reportOpen, setReportOpen] = useState(false);
    const { unlockAchievement } = useAchievements();
    const { isTeleporting } = useScene();

    // 就绪信号（等几帧让纹理/着色器编译完）
    const hasSignaledReady = useRef(false);
    const frameCount = useRef(0);
    useFrame(() => {
        if (hasSignaledReady.current) return;
        frameCount.current++;
        if (frameCount.current >= 5) {
            hasSignaledReady.current = true;
            onReady?.();
        }
    });

    // 离开房间 / 传送时收起报告
    useEffect(() => {
        if (isExiting || isTeleporting) setReportOpen(false);
    }, [isExiting, isTeleporting]);

    const handleOpenReport = () => {
        setReportOpen(true);
        if (!isWarmup) unlockAchievement('chat_reader');
    };

    // 上升的心形粒子
    const hearts = useMemo(() => {
        const arr = [];
        for (let i = 0; i < 24; i++) {
            arr.push({
                x: (Math.random() - 0.5) * 14,
                z: -2 - Math.random() * 10,
                y0: -1 + Math.random() * 6,
                speed: 0.15 + Math.random() * 0.25,
                phase: Math.random() * Math.PI * 2,
                size: 0.04 + Math.random() * 0.05,
                color: i % 2 ? '#e8b4c8' : '#f3cfc0',
            });
        }
        return arr;
    }, []);

    const { total, me, her, first_date, last_date, active_days } = chatOverview;
    const fmt = (n) => n.toLocaleString('zh-CN');

    return (
        <group ref={groupRef}>
            <group position={[0, -0.7, -2]}>
                {/* 房间标题 */}
                <Text
                    font={CJK_FONT_URL}
                    fontSize={0.42}
                    color="#1a1a1a"
                    anchorX="center"
                    anchorY="middle"
                    position={[0, 3.1, -3]}
                    maxWidth={6}
                    textAlign="center"
                >
                    聊天之门
                </Text>
                <Text
                    font={CJK_FONT_URL}
                    fontSize={0.16}
                    color="#333333"
                    anchorX="center"
                    anchorY="middle"
                    position={[0, 2.62, -3]}
                    maxWidth={6}
                    textAlign="center"
                >
                    {`${first_date} 到 ${last_date}，我们说了 ${fmt(total)} 句话`}
                </Text>

                {/* 地板 */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]}>
                    <planeGeometry args={[22, 14]} />
                    <meshBasicMaterial color="#f2ede4" side={THREE.DoubleSide} />
                </mesh>
                {/* 背墙 */}
                <mesh position={[0, 3.5, -11]}>
                    <planeGeometry args={[22, 12]} />
                    <meshBasicMaterial color="#f7f3ea" />
                </mesh>
                {/* 侧墙 */}
                <mesh position={[-11, 3.5, -6]} rotation={[0, Math.PI / 2, 0]}>
                    <planeGeometry args={[14, 12]} />
                    <meshBasicMaterial color="#f4efe6" />
                </mesh>
                <mesh position={[11, 3.5, -6]} rotation={[0, -Math.PI / 2, 0]}>
                    <planeGeometry args={[14, 12]} />
                    <meshBasicMaterial color="#f4efe6" />
                </mesh>

                {/* 漂浮统计气泡（真实数据） */}
                <ChatBubble position={[-3.2, 1.6, -4]} color="#dff1e4" speed={0.9}>
                    {`捞鱼\n${fmt(me)} 句`}
                </ChatBubble>
                <ChatBubble position={[3.2, 1.9, -4.5]} color="#fde3ec" speed={1.1}>
                    {`星星布丁\n${fmt(her)} 句`}
                </ChatBubble>
                <ChatBubble position={[-4.5, 0.4, -6]} color="#e8e4f7" speed={0.8} scale={0.9}>
                    {`活跃 ${active_days} 天`}
                </ChatBubble>
                <ChatBubble position={[4.6, 0.5, -6]} color="#fdf3d8" speed={1.0} scale={0.9}>
                    {`日均 ${chatOverview.avg_per_day} 句`}
                </ChatBubble>

                {/* 中央大按钮：打开完整报告 */}
                <Float speed={1.2} rotationIntensity={0.05} floatIntensity={0.25}>
                    <group
                        position={[0, 0.9, -5]}
                        onClick={(e) => { e.stopPropagation(); handleOpenReport(); }}
                        onPointerEnter={() => { document.body.style.cursor = 'pointer'; }}
                        onPointerLeave={() => { document.body.style.cursor = 'auto'; }}
                    >
                        <mesh>
                            <circleGeometry args={[0.75, 32]} />
                            <meshBasicMaterial color="#f3d9e5" toneMapped={false} />
                        </mesh>
                        <mesh position={[0, 0, -0.005]}>
                            <circleGeometry args={[0.82, 32]} />
                            <meshBasicMaterial color="#e7bfcd" toneMapped={false} />
                        </mesh>
                        <Text
                            font={CJK_FONT_URL}
                            fontSize={0.19}
                            color="#5c2b3f"
                            anchorX="center"
                            anchorY="middle"
                            position={[0, 0, 0.01]}
                            maxWidth={1.2}
                            textAlign="center"
                            lineHeight={1.5}
                        >
                            打开我们的{'\n'}聊天报告
                        </Text>
                    </group>
                </Float>

                {/* 提示语 */}
                <Text
                    font={CJK_FONT_URL}
                    fontSize={0.12}
                    color="#666666"
                    anchorX="center"
                    anchorY="middle"
                    position={[0, -0.35, -5]}
                    maxWidth={4}
                    textAlign="center"
                >
                    点击中间的圆，查看我们的聊天数据分析
                </Text>

                {/* 上升的心形粒子 */}
                {hearts.map((h, i) => (
                    <HeartParticle key={i} {...h} />
                ))}
            </group>

            {/* HTML 聊天报告（Portal 到 DOM） */}
            {!isWarmup && reportOpen && createPortal(
                <ChatReport onClose={() => setReportOpen(false)} />,
                document.body
            )}
        </group>
    );
};

// 心形粒子（用两个圆+一个方块拼成）
const HeartParticle = memo(({ x, z, y0, speed, phase, size, color }) => {
    const ref = useRef();
    const matRef = useRef();
    useFrame((state) => {
        if (!ref.current) return;
        const t = state.clock.getElapsedTime();
        const cycle = ((t * speed + phase / (Math.PI * 2)) % 1);
        ref.current.position.y = y0 + cycle * 4;
        ref.current.position.x = x + Math.sin(t * 0.8 + phase) * 0.3;
        if (matRef.current) matRef.current.opacity = cycle < 0.1 ? cycle * 10 : Math.max(0, 1 - Math.max(0, cycle - 0.75) * 4);
    });
    return (
        <group ref={ref} position={[x, y0, z]} scale={size}>
            <mesh position={[0, 0.25, 0]}>
                <circleGeometry args={[0.5, 10]} />
                <meshBasicMaterial ref={matRef} color={color} transparent opacity={0.8} toneMapped={false} />
            </mesh>
            <mesh position={[0.35, 0.35, 0]}>
                <circleGeometry args={[0.32, 10]} />
                <meshBasicMaterial color={color} transparent opacity={0.8} toneMapped={false} />
            </mesh>
            <mesh position={[0.15, 0.35, 0]} rotation={[0, 0, Math.PI / 4]}>
                <planeGeometry args={[0.55, 0.55]} />
                <meshBasicMaterial color={color} transparent opacity={0.8} toneMapped={false} />
            </mesh>
        </group>
    );
});

export default ChatRoom;
