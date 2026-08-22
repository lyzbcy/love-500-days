import { useRef, useState, useEffect, useMemo, memo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, PositionalAudio } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { Observer } from 'gsap/all';
import { useScene } from '../../../../context/SceneContext';
import { useAchievements } from '../../../../context/AchievementsContext';
import { useAudio } from '../../../../context/AudioManager';
import { usePaintMaterial } from '../Gallery/usePaintMaterial';
import PaperMaterial from '../Gallery/PaperMaterial';
import GalleryClouds from '../Gallery/GalleryClouds';
import { CJK_FONT_URL } from '../../../../utils/cjkFont.js';
import { chatOverview, chatTopDays, chatEmoji } from '../../../../chatStats.js';

gsap.registerPlugin(Observer);

// ============================================
// 聊天之门 —— 晾着聊天纸条的庭院
// 视觉与交互语言与旅行之门一致：
//   手绘纸张 + 晾衣绳 + 木夹 + 颜料晕染过渡
//   滚轮 / 触摸拖动 横向滚动纸条，点击纸条打开完整报告（DOM 层，Canvas 外渲染）
// ============================================

export const AUDIO_SETTINGS = {
    volume: 0.35,   // 环境音（比旅行之门更轻）
    distance: 2,
    rolloff: 1.5
};

export const CLICK_AUDIO_SETTINGS = {
    volume: 0.6,
    distance: 2,
    rolloff: 2
};

const fmt = (n) => n.toLocaleString('zh-CN');

// 纸条间距与总数（横向滚动的换行宽度）
const GAP = 2.5;

// 纯白画纸纹理（与旅行之门一致的纸底）
const usePaperTexture = () => {
    return useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#f7f2e8';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = 'rgba(0,0,0,0.03)';
        for (let i = 0; i < 256; i += 6) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, 256);
            ctx.stroke();
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
    }, []);
};

// 晾衣绳曲线（比旅行之门更平缓，纸条更贴近视线）
const useRopeCurve = () => {
    return useMemo(() => {
        return new THREE.CatmullRomCurve3([
            new THREE.Vector3(-12, 2.7, -6),
            new THREE.Vector3(-6, 2.1, -4.6),
            new THREE.Vector3(0, 1.9, -4),
            new THREE.Vector3(6, 2.1, -4.6),
            new THREE.Vector3(12, 2.7, -6),
        ]);
    }, []);
};

const ChatRoom = ({ showRoom, onReady, isExiting, isWarmup }) => {
    const { isTeleporting } = useScene();
    const { showTutorial, unlockAchievement, hidePopup } = useAchievements();
    const { globalVolume, isMuted } = useAudio();
    const effectiveVolume = isMuted ? 0 : AUDIO_SETTINGS.volume * globalVolume;

    const audioRef = useRef();
    const paperAudioRef = useRef();
    const groupRef = useRef();

    // ===== 横向滚动状态（与旅行之门同款：目标值 + 每帧 lerp） =====
    const targetScroll = useRef(0);
    const currentScroll = useRef(0);
    const [reportOpen, setReportOpen] = useState(false);

    useEffect(() => {
        if (audioRef.current && audioRef.current.setVolume) {
            audioRef.current.setVolume(effectiveVolume);
        }
    }, [effectiveVolume]);

    // 点击纸条：纸张音效 + 通知 DOM 层打开报告（报告渲染在 Canvas 外，见 ChatReportHost）
    const handleCardClick = () => {
        const vol = isMuted ? 0 : CLICK_AUDIO_SETTINGS.volume * globalVolume;
        if (paperAudioRef.current) {
            paperAudioRef.current.setVolume(vol);
            if (paperAudioRef.current.isPlaying) paperAudioRef.current.stop();
            paperAudioRef.current.play();
        }
        if (!isWarmup) {
            window.dispatchEvent(new CustomEvent('open-chat-report'));
            unlockAchievement('chat_reader');
        }
    };

    // 报告关闭后恢复交互（由 DOM 层广播）
    useEffect(() => {
        const onClose = () => setReportOpen(false);
        window.addEventListener('close-chat-report', onClose);
        return () => window.removeEventListener('close-chat-report', onClose);
    }, []);

    useEffect(() => {
        if (isExiting || isTeleporting) {
            hidePopup();
            window.dispatchEvent(new CustomEvent('close-chat-report-quiet'));
        }
    }, [isExiting, isTeleporting, hidePopup]);

    // ===== PAINT TRANSITION =====（聊天之门在走廊左侧，与旅行之门同向）
    const { onBeforeCompile, animatePaint, resetPaint, uniformsData, updateRoomOrigin } = usePaintMaterial({
        dirX: -1.0,
        dirY: 0.0,
        dirZ: -0.1,
        startDist: -5.0,
        endDist: 55.0,
        noiseAxes: 'yz'
    });

    const [isTransitioning, setIsTransitioning] = useState(false);
    const wasTeleportedRef = useRef(false);
    useEffect(() => {
        if (isTeleporting) wasTeleportedRef.current = true;
    }, [isTeleporting]);

    useEffect(() => {
        if (showRoom && !isWarmup) {
            if (wasTeleportedRef.current || isTeleporting) {
                uniformsData.uPaintProgress.value = 1.0;
                setIsTransitioning(false);
            } else {
                setIsTransitioning(true);
                resetPaint();
                animatePaint(0.2, 2.5);
                setTimeout(() => setIsTransitioning(false), 2700);
            }
        } else {
            uniformsData.uPaintProgress.value = 1.0;
        }
    }, [showRoom, isWarmup, isTeleporting]);

    // 就绪信号
    const hasSignaledReady = useRef(false);
    const frameCount = useRef(0);
    useFrame(() => {
        updateRoomOrigin(groupRef);
        if (!hasSignaledReady.current) {
            frameCount.current++;
            if (frameCount.current >= 5) {
                hasSignaledReady.current = true;
                onReady?.();
                if (!isWarmup) setTimeout(() => showTutorial('chat_reader'), 2000);
            }
        }
    });

    const paperTexture = usePaperTexture();
    useEffect(() => () => { paperTexture.dispose(); }, [paperTexture]);

    const curve = useRopeCurve();
    const ropeGeometry = useMemo(() => {
        return new THREE.TubeGeometry(curve, 64, 0.015, 8, false);
    }, [curve]);

    const { total, me, her, first_date, last_date, active_days, avg_per_day } = chatOverview;
    const topDay = chatTopDays[0] || ['—', 0];

    // 晾着的聊天纸条（真实数据）
    const chatNotes = useMemo(() => ([
        { title: `${fmt(total)} 句话`, sub: `${first_date} 到 ${last_date}`, note: '我们一起发送的消息总数' },
        { title: `捞鱼 ${fmt(me)} 句`, sub: `星星布丁 ${fmt(her)} 句`, note: '谁的话更多？点开看对比' },
        { title: `活跃 ${active_days} 天`, sub: `平均每天 ${avg_per_day} 句`, note: '没有一天断过联' },
        { title: `最能聊的一天`, sub: `${topDay[0]} · ${fmt(topDay[1])} 条`, note: '那天我们说了好多好多' },
        { title: `最爱发的表情`, sub: `都是「偷笑」`, note: `你 ${chatEmoji.me[0]?.[1] || 0} 次 · 她 ${chatEmoji.her[0]?.[1] || 0} 次` },
        { title: `凌晨也在聊`, sub: `0-3 点 ${fmt(chatOverview.late_night_me + chatOverview.late_night_her)} 句`, note: '熬夜也要聊的那种喜欢' },
    ]), [total, me, her, first_date, last_date, active_days, avg_per_day, topDay]);

    // ===== 滚轮 / 触摸拖动 横向滚动（与旅行之门同款 Observer） =====
    const lastTouchX = useRef(0);
    useEffect(() => {
        const scrollObserver = Observer.create({
            target: window,
            type: "wheel,touch,pointer",
            wheelSpeed: -1,
            onWheel: (e) => {
                if (!showRoom || reportOpen || isTransitioning) return;
                const orig = e.event;
                orig.preventDefault();
                targetScroll.current += orig.deltaY * 0.005;
            },
            onPress: (e) => {
                if (!showRoom || reportOpen || isTransitioning) return;
                const orig = e.event;
                if (orig.touches && orig.touches.length === 1) {
                    lastTouchX.current = orig.touches[0].clientX;
                }
            },
            onDrag: (e) => {
                if (!showRoom || reportOpen || isTransitioning) return;
                const orig = e.event;
                if (orig.touches && orig.touches.length === 1) {
                    const deltaX = lastTouchX.current - orig.touches[0].clientX;
                    lastTouchX.current = orig.touches[0].clientX;
                    targetScroll.current += deltaX * 0.008;
                }
            }
        });
        return () => scrollObserver.kill();
    }, [showRoom, reportOpen, isTransitioning]);

    // 滚动平滑
    useFrame((state, delta) => {
        currentScroll.current = THREE.MathUtils.lerp(currentScroll.current, targetScroll.current, Math.min(delta, 0.033) * 5);
    });

    // 响应式
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 1000);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    return (
        <group ref={groupRef}>
            {!isWarmup && (
                <PositionalAudio
                    ref={audioRef}
                    url="./sounds/szummiasta.mp3"
                    distanceModel="exponential"
                    refDistance={AUDIO_SETTINGS.distance}
                    rolloffFactor={AUDIO_SETTINGS.rolloff}
                    loop
                    autoplay
                    volume={effectiveVolume}
                />
            )}
            <group position={[0, -0.7, -2]}>
                {/* 房间标题（与旅行之门同款排版） */}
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
                    position={[0, 2.6, -3]}
                    maxWidth={6}
                    textAlign="center"
                >
                    滚动翻阅晾衣绳上的聊天纸条 · 点击纸条看完整报告
                </Text>

                {/* 庭院地面（手绘地板贴图，同旅行之门） */}
                <ChatFloor onBeforeCompile={onBeforeCompile} />

                {/* 晾衣绳 */}
                <mesh geometry={ropeGeometry}>
                    <meshBasicMaterial color="#666666" onBeforeCompile={onBeforeCompile} transparent={true} needsUpdate={true} />
                </mesh>

                {/* 晾着的聊天纸条（可横向滚动） */}
                {chatNotes.map((note, i) => (
                    <ChatNoteCard
                        key={i}
                        index={i}
                        count={chatNotes.length}
                        note={note}
                        curve={curve}
                        paperTexture={paperTexture}
                        currentScroll={currentScroll}
                        onClick={handleCardClick}
                        paintProgress={uniformsData.uPaintProgress}
                        roomOrigin={uniformsData.uRoomOrigin}
                        isMobile={isMobile}
                        isTransitioning={isTransitioning}
                        interactionDisabled={reportOpen}
                    />
                ))}

                {/* 手绘云朵（与其它房间一致的点缀） */}
                <GalleryClouds count={45} seed={2026} />

                {/* 纸张点击音效 */}
                {!isWarmup && (
                    <PositionalAudio
                        ref={paperAudioRef}
                        url="./sounds/papersound.mp3"
                        distanceModel="exponential"
                        rolloffFactor={CLICK_AUDIO_SETTINGS.rolloff}
                        refDistance={CLICK_AUDIO_SETTINGS.distance}
                        loop={false}
                    />
                )}
            </group>
        </group>
    );
};

// 庭院地板：手绘地板贴图 + 颜料过渡
const ChatFloor = ({ onBeforeCompile }) => {
    const floorTexture = useTextureLazy('./textures/gallery/floor.webp');
    const floorShape = useMemo(() => {
        const shape = new THREE.Shape();
        shape.moveTo(-1.1, -2.0);
        shape.lineTo(1.1, -2.0);
        shape.lineTo(9, 5);
        shape.lineTo(-9, 5);
        shape.lineTo(-1.1, -2.0);
        return shape;
    }, []);
    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <shapeGeometry args={[floorShape]} />
            <meshBasicMaterial
                map={floorTexture || undefined}
                color="#e0e0e0"
                side={THREE.DoubleSide}
                transparent={true}
                onBeforeCompile={onBeforeCompile}
            />
        </mesh>
    );
};

// 延迟加载贴图的小包装（失败时退化为纯色）
const useTextureLazy = (url) => {
    const [tex, setTex] = useState(null);
    useEffect(() => {
        let disposed = false;
        const loader = new THREE.TextureLoader();
        loader.load(url, (t) => {
            if (disposed) { t.dispose(); return; }
            t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
            t.repeat.set(0.5, 0.5 * 1.835);
            t.colorSpace = THREE.SRGBColorSpace;
            t.needsUpdate = true;
            setTex(t);
        }, undefined, () => { /* 加载失败保持 null */ });
        return () => { disposed = true; };
    }, [url]);
    return tex;
};

// 晾着的聊天纸条：木夹 + 手绘纸材质 + 微风摆动 + 随滚动沿晾衣绳循环
const ChatNoteCard = memo(({ index, count, note, curve, paperTexture, currentScroll, onClick, paintProgress, roomOrigin, isMobile, isTransitioning, interactionDisabled }) => {
    const cardRef = useRef();
    const [hovered, setHovered] = useState(false);

    // 微摆参数（按索引错开）
    const swaySpeed = useRef(0.25 + (index % 3) * 0.08);
    const swayOffset = useRef(index * 1.7);

    useFrame((state) => {
        if (!cardRef.current) return;
        const t = state.clock.getElapsedTime();

        // --- 横向滚动：displayX 循环映射到晾衣绳曲线（与旅行之门同款换行逻辑） ---
        const totalWidth = count * GAP;
        let rawX = (index * GAP) - currentScroll.current;
        const halfWidth = totalWidth / 2;
        let displayX = ((rawX + halfWidth) % totalWidth + totalWidth) % totalWidth - halfWidth;

        // 曲线 X 范围 -12..12，把 displayX ±(totalWidth/2) 映射到 u 0..1
        const u = THREE.MathUtils.clamp((displayX + halfWidth + 3) / (totalWidth + 6), 0, 1);
        const pointOnCurve = curve.getPointAt(u);
        cardRef.current.position.set(pointOnCurve.x, pointOnCurve.y, pointOnCurve.z);

        // 微风摆动
        cardRef.current.rotation.z = Math.sin(t * swaySpeed.current + swayOffset.current) * 0.05;
        cardRef.current.rotation.x = Math.cos(t * swaySpeed.current * 0.6 + swayOffset.current) * 0.03;

        // 距离越远越小（近大远小的纸条）
        const dist = Math.abs(displayX);
        const scale = THREE.MathUtils.clamp(1 - (dist / 14), 0.7, 1);
        cardRef.current.scale.setScalar(hovered ? scale * 1.08 : scale);
    });

    useEffect(() => {
        document.body.style.cursor = (hovered && !interactionDisabled && !isTransitioning) ? 'pointer' : 'auto';
        return () => { document.body.style.cursor = 'auto'; };
    }, [hovered, interactionDisabled, isTransitioning]);

    return (
        <group
            ref={cardRef}
            onClick={(e) => {
                e.stopPropagation();
                if (!interactionDisabled && !isTransitioning) onClick();
            }}
            onPointerEnter={(e) => {
                if (isMobile || isTransitioning || interactionDisabled) return;
                e.stopPropagation();
                setHovered(true);
            }}
            onPointerLeave={() => setHovered(false)}
        >
            {/* 木夹（与旅行之门同款贴图） */}
            <ChatClothespin />

            {/* 纸条本体（挂在夹子下方） */}
            <group position={[0, -1.05, 0]}>
                <mesh>
                    <planeGeometry args={[1.5, 2, 16, 16]} />
                    <PaperMaterial
                        color="#ffffff"
                        map={paperTexture}
                        mapBack={paperTexture}
                        side={THREE.DoubleSide}
                        roughness={0.6}
                        paintProgress={paintProgress}
                        roomOrigin={roomOrigin}
                    />
                </mesh>

                {/* 手写统计文字 */}
                <Text
                    font={CJK_FONT_URL}
                    fontSize={0.16}
                    color="#1c1c1c"
                    anchorX="center"
                    anchorY="middle"
                    position={[0, 0.45, 0.02]}
                    maxWidth={1.3}
                    textAlign="center"
                    fillOpacity={0.95}
                >
                    {note.title}
                </Text>
                <Text
                    font={CJK_FONT_URL}
                    fontSize={0.1}
                    color="#333333"
                    anchorX="center"
                    anchorY="middle"
                    position={[0, 0.12, 0.02]}
                    maxWidth={1.25}
                    textAlign="center"
                >
                    {note.sub}
                </Text>
                <Text
                    font={CJK_FONT_URL}
                    fontSize={0.085}
                    color="#666666"
                    anchorX="center"
                    anchorY="middle"
                    position={[0, -0.22, 0.02]}
                    maxWidth={1.25}
                    lineHeight={1.5}
                    textAlign="center"
                >
                    {note.note}
                </Text>
            </group>
        </group>
    );
});

// 木夹贴图（加载失败时退化为小色块）
const ChatClothespin = () => {
    const tex = useTextureLazy('./textures/gallery/klamerka.webp');
    return (
        <mesh position={[0, -0.08, 0.15]} rotation={[0, 0, Math.PI]}>
            <planeGeometry args={[0.3, 0.2]} />
            <meshBasicMaterial
                color="#e0e0e0"
                map={tex || undefined}
                transparent={true}
                alphaTest={0.1}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
};

export default ChatRoom;
