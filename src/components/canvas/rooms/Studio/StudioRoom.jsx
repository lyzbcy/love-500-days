import { useRef, useState, useEffect, useMemo, useCallback, memo, Component, Suspense } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CJK_FONT_URL } from '../../../../utils/cjkFont.js';
import gsap from 'gsap';
import { Text, useTexture } from '@react-three/drei';
import { CONTENT_DATA } from './contentData';
import { useScene } from '../../../../context/SceneContext';
import { useAchievements } from '../../../../context/AchievementsContext';
import FloatingCodeParticles from './FloatingCodeParticles';
import { PositionalAudio } from '@react-three/drei';
import { useAudio } from '../../../../context/AudioManager';
import '../../shaders/RevealMaterial';
import { usePaintMaterial } from '../Gallery/usePaintMaterial';

// ============================================
// PAINT CONFIGURATION - 入场笔刷方向（自上而下）
// ============================================
const STUDIO_PAINT_CONFIG = {
    dirX: 0.0,
    dirY: -1.0,    // 方向：从上到下
    dirZ: 0.0,
    startDist: -10.0,
    endDist: 10.0,
    noiseAxes: 'xz'
};

// ============================================
// AUDIO SETTINGS
// ============================================
export const AUDIO_SETTINGS = {
    volume: 1,
    distance: 2,
    rolloff: 1.0
};

// ============================================
// CONFIG - 游戏卡片塔
// ============================================
const CAMERA_Y_OFFSET = -6;
const CAMERA_ZOOM_DISTANCE = 3;
const CAMERA_PAN_RIGHT = 1;
const TOWER_RADIUS = 2.2;
const CARDS_PER_RING = 4;
const FALL_SPEED = 0.3;
const TOWER_HEIGHT = 12;
const VERTICAL_SPACING = 2.5;
const TOWER_Y_START = -5;
const TOWER_Z_START = -10;

// 卡片尺寸
const CARD_WIDTH = 1.5;
const CARD_HEIGHT = 1.8;
const CARD_DEPTH = 0.12;

// 纹理加载失败的兜底 ErrorBoundary（降级为纯色卡片，不崩溃）
class TextureErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { failed: false };
    }
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch() { /* 静默降级 */ }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

// 懒加载游戏封面图
const CardImage = ({ url }) => {
    const tex = useTexture(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return (
        <mesh position={[0, 0.3, CARD_DEPTH / 2 + 0.005]}>
            <planeGeometry args={[CARD_WIDTH - 0.16, 0.95]} />
            <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
    );
};

const StudioRoom = ({ showRoom, onReady, isExiting, isWarmup }) => {
    const groupRef = useRef();
    const towerRef = useRef();
    const { camera, size } = useThree();

    // Responsive camera parameters based on PIXEL width
    const responsiveParams = useMemo(() => {
        const isMobile = size.width < 768;
        const isTablet = size.width < 1024 && size.width >= 768;

        return {
            zoomDistance: isMobile ? 2 : isTablet ? 3 : CAMERA_ZOOM_DISTANCE,
            panRight: isMobile ? 0 : isTablet ? 0.5 : Math.max(0.3, (size.width / 1920) * CAMERA_PAN_RIGHT),
            panDown: isMobile ? 9.7 : 0,
            yOffset: isMobile ? 2.5 : isTablet ? -3 : CAMERA_Y_OFFSET,
            towerRadius: isMobile ? 1.5 : (isTablet ? 1.8 : TOWER_RADIUS),
            isMobile,
        };
    }, [size.width]);

    // Store original camera position for reset
    const originalCameraY = useRef(null);
    const originalCameraZ = useRef(null);
    const originalCameraX = useRef(null);

    // State
    const isDraggingRef = useRef(false);
    const lastXRef = useRef(0);
    const dragDistance = useRef(0);

    // Physics
    const rotationVelocity = useRef(0);
    const autoRotationSpeed = useRef(0.12);
    const DRAG_SENSITIVITY = 0.008;
    const FRICTION = 0.98;

    // Vertical Fall Physics
    const fallSpeed = useRef(FALL_SPEED);
    const BASE_FALL_SPEED = FALL_SPEED;
    const SCROLL_SENSITIVITY = 0.006;
    const SWIPE_SENSITIVITY = 0.005;
    const SPEED_DECAY = 0.985;

    // Content State
    const [selectedMonitor, setSelectedMonitor] = useState(null);
    const [isAnimating, setIsAnimating] = useState(false);

    // Global Scene Context for Overlay
    const { openOverlay, overlayContent, isTeleporting } = useScene();

    // Achievements Context
    const { showTutorial, unlockAchievement, hidePopup } = useAchievements();
    const { globalVolume, isMuted } = useAudio();
    const effectiveVolume = isMuted ? 0 : AUDIO_SETTINGS.volume * globalVolume;

    const audioRef = useRef();
    useEffect(() => {
        if (audioRef.current && audioRef.current.setVolume) {
            audioRef.current.setVolume(effectiveVolume);
        }
    }, [effectiveVolume]);

    useEffect(() => {
        if (isExiting || isTeleporting) {
            hidePopup();
        }
    }, [isExiting, isTeleporting, hidePopup]);

    // ===== PAINT TRANSITION (top-to-bottom) =====
    const { onBeforeCompile: paintOnBeforeCompile, animatePaint, resetPaint, uniformsData: paintUniforms, updateRoomOrigin } = usePaintMaterial(STUDIO_PAINT_CONFIG);

    const [isTransitioning, setIsTransitioning] = useState(false);

    const wasTeleportedRef = useRef(false);
    useEffect(() => {
        if (isTeleporting) wasTeleportedRef.current = true;
    }, [isTeleporting]);

    useEffect(() => {
        if (showRoom && !isWarmup) {
            if (wasTeleportedRef.current || isTeleporting) {
                paintUniforms.uPaintProgress.value = 1.0;
                setIsTransitioning(false);
            } else {
                setIsTransitioning(true);
                resetPaint();
                animatePaint(0.2, 2.5);
                setTimeout(() => {
                    setIsTransitioning(false);
                }, 2700);
            }
        } else {
            paintUniforms.uPaintProgress.value = 1.0;
        }
    }, [showRoom, isWarmup, isTeleporting]);

    // Card Y offsets for falling animation (mutable)
    const monitorOffsets = useRef([]);
    // Refs to card meshes for direct position updates
    const monitorRefs = useRef([]);

    // Track tower state for floating particles parallax (REFS not state!)
    const particleTowerRotation = useRef(0);
    const particleFallOffset = useRef(0);

    // Track if we've signaled ready
    const hasSignaledReady = useRef(false);
    const frameCount = useRef(0);
    const FRAMES_TO_WAIT = 5;

    // Real render-based ready detection
    useFrame(() => {
        updateRoomOrigin(groupRef);

        if (hasSignaledReady.current) return;

        frameCount.current++;

        if (frameCount.current >= FRAMES_TO_WAIT) {
            hasSignaledReady.current = true;
            onReady?.();
            if (!isWarmup) setTimeout(() => showTutorial('studio_interact'), 2000);
        }
    });

    // Build cylindrical tower - game cards, shuffled, padded for seamless infinite loop
    const monitorData = useMemo(() => {
        const items = [];

        let shuffledContent = [...CONTENT_DATA].sort(() => 0.5 - Math.random());

        // 确保塔足够高（至少 48 张卡），保证无缝循环边界在视野之外
        if (shuffledContent.length > 0) {
            while (shuffledContent.length < 48) {
                shuffledContent = [...shuffledContent, ...[...CONTENT_DATA].sort(() => 0.5 - Math.random())];
            }
        }

        const totalMonitors = shuffledContent.length;
        const ringsNeeded = Math.ceil(totalMonitors / CARDS_PER_RING);

        let contentIndex = 0;
        const currentRadius = responsiveParams.towerRadius;

        for (let ring = 0; ring < ringsNeeded && contentIndex < shuffledContent.length; ring++) {
            const angleStep = (Math.PI * 2) / CARDS_PER_RING;
            const angleOffset = ring % 2 === 0 ? 0 : angleStep / 2;

            for (let i = 0; i < CARDS_PER_RING && contentIndex < shuffledContent.length; i++) {
                const contentItem = shuffledContent[contentIndex];
                const angle = i * angleStep + angleOffset;

                const x = Math.cos(angle) * currentRadius;
                const z = Math.sin(angle) * currentRadius;

                const baseY = ring * VERTICAL_SPACING;
                const yJitter = (Math.sin(contentIndex * 1.7) + Math.cos(contentIndex * 2.3)) * 0.4;
                const finalY = baseY + yJitter;

                items.push({
                    ...contentItem,
                    index: contentIndex,
                    x,
                    baseY: finalY,
                    z,
                    width: CARD_WIDTH,
                    height: CARD_HEIGHT,
                    depth: CARD_DEPTH,
                    angle,
                    rot: -angle + Math.PI / 2,
                });

                contentIndex++;
            }
        }

        // Initialize offsets
        monitorOffsets.current = items.map(() => 0);

        // Pre-compute totalHeight for seamless loop
        const minBaseY = items.length > 0 ? Math.min(...items.map(m => m.baseY)) : 0;
        const maxBaseY = items.length > 0 ? Math.max(...items.map(m => m.baseY)) : 0;
        const totalHeight = Math.max(VERTICAL_SPACING * 3, maxBaseY - minBaseY + VERTICAL_SPACING);

        return { items, totalHeight };
    }, [responsiveParams.towerRadius]);

    const monitors = monitorData.items;
    const totalHeight = monitorData.totalHeight;

    const lastYRef = useRef(0);

    // --- INTERACTION ---
    const handlePointerDown = (e) => {
        if (isAnimating) return;
        e.stopPropagation();

        isDraggingRef.current = true;
        lastXRef.current = e.clientX;
        lastYRef.current = e.clientY;
        dragDistance.current = 0;
        rotationVelocity.current = 0;

        document.body.style.cursor = 'grabbing';
    };

    const handlePointerUp = useCallback(() => {
        isDraggingRef.current = false;
        document.body.style.cursor = 'auto';
    }, []);

    const handlePointerMove = useCallback((e) => {
        if (!isDraggingRef.current || !towerRef.current || isAnimating) return;

        const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
        const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);

        if (!clientX || !clientY) return;

        const deltaX = clientX - lastXRef.current;
        const deltaY = clientY - lastYRef.current;

        lastXRef.current = clientX;
        lastYRef.current = clientY;

        dragDistance.current += Math.abs(deltaX) + Math.abs(deltaY);

        if (Math.abs(deltaX) > 1) {
            autoRotationSpeed.current = Math.sign(deltaX) * 0.12;
        }
        rotationVelocity.current = deltaX * DRAG_SENSITIVITY;
        towerRef.current.rotation.y += rotationVelocity.current;

        fallSpeed.current += deltaY * SWIPE_SENSITIVITY;

        unlockAchievement('studio_interact');
    }, [isAnimating, unlockAchievement]);

    // Wheel Listener for Desktop
    useEffect(() => {
        const handleWheel = (e) => {
            fallSpeed.current += e.deltaY * SCROLL_SENSITIVITY;
            unlockAchievement('studio_interact');
        };

        window.addEventListener('wheel', handleWheel);
        return () => window.removeEventListener('wheel', handleWheel);
    }, [unlockAchievement]);

    // Global Event Listeners for seamless drag
    useEffect(() => {
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('touchend', handlePointerUp);
        window.addEventListener('touchmove', handlePointerMove);

        return () => {
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('touchend', handlePointerUp);
            window.removeEventListener('touchmove', handlePointerMove);
        };
    }, [handlePointerUp, handlePointerMove]);

    // STEP 1 ONLY: Rotate tower to center the clicked card
    const handleMonitorClick = useCallback((item) => {
        if (dragDistance.current > 5 || isAnimating || !towerRef.current) return;

        setIsAnimating(true);
        setSelectedMonitor(item);
        rotationVelocity.current = 0;

        unlockAchievement('studio_interact');

        const monitorFacingRotation = item.rot;
        let targetRotation = -monitorFacingRotation;

        let currentRotation = towerRef.current.rotation.y % (Math.PI * 2);
        if (currentRotation < 0) currentRotation += Math.PI * 2;

        while (targetRotation < 0) targetRotation += Math.PI * 2;
        targetRotation = targetRotation % (Math.PI * 2);

        let delta = targetRotation - currentRotation;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;

        const finalRotation = towerRef.current.rotation.y + delta;

        gsap.to(towerRef.current.rotation, {
            y: finalRotation,
            duration: 0.8,
            ease: 'power2.inOut',
            onComplete: () => {
                if (originalCameraY.current === null) {
                    originalCameraY.current = camera.position.y;
                }

                const monitorCurrentY = item.baseY + (monitorOffsets.current[item.index] || 0);
                const monitorWorldY = -1.2 + monitorCurrentY + responsiveParams.yOffset;

                if (originalCameraZ.current === null) {
                    originalCameraZ.current = camera.position.z;
                    originalCameraX.current = camera.position.x;
                }

                const forward = new THREE.Vector3();
                camera.getWorldDirection(forward);

                const up = new THREE.Vector3(0, 1, 0);
                const right = new THREE.Vector3();
                right.crossVectors(forward, up).normalize();

                const zoomDist = responsiveParams.zoomDistance;
                const panRight = responsiveParams.panRight;
                const panDown = responsiveParams.panDown;

                const targetX = camera.position.x + forward.x * zoomDist + right.x * panRight;
                const targetZ = camera.position.z + forward.z * zoomDist + right.z * panRight;
                const targetY = monitorWorldY - panDown;

                gsap.to(camera.position, {
                    x: targetX,
                    y: targetY,
                    z: targetZ,
                    duration: 0.5,
                    ease: 'power2.inOut',
                    onComplete: () => {
                        setIsAnimating(false);
                        openOverlay(item);
                    }
                });
            }
        });

    }, [isAnimating, camera, responsiveParams, openOverlay]);

    // Trigger camera return ONLY when overlay is explicitly closed
    const prevOverlayContent = useRef(null);

    useEffect(() => {
        if (prevOverlayContent.current && !overlayContent && selectedMonitor && !isAnimating) {
            handleReturnCamera();
        }
        prevOverlayContent.current = overlayContent;
    }, [overlayContent, selectedMonitor, isAnimating]);

    const handleReturnCamera = useCallback(() => {
        setIsAnimating(true);

        if (originalCameraX.current !== null && originalCameraY.current !== null && originalCameraZ.current !== null) {
            gsap.to(camera.position, {
                x: originalCameraX.current,
                y: originalCameraY.current,
                z: originalCameraZ.current,
                duration: 0.8,
                ease: 'power2.inOut',
                onComplete: () => {
                    setIsAnimating(false);
                    setSelectedMonitor(null);
                }
            });
        } else {
            setIsAnimating(false);
            setSelectedMonitor(null);
        }
    }, [camera]);

    useFrame((state, delta) => {
        if (!towerRef.current) return;

        if (!isDraggingRef.current && !isAnimating && !selectedMonitor) {
            towerRef.current.rotation.y += autoRotationSpeed.current * delta + rotationVelocity.current;
            rotationVelocity.current *= FRICTION;

            const targetDrift = fallSpeed.current > 0 ? BASE_FALL_SPEED : -BASE_FALL_SPEED;
            fallSpeed.current = THREE.MathUtils.lerp(fallSpeed.current, targetDrift, 1.0 - SPEED_DECAY);

            monitors.forEach((monitor, index) => {
                monitorOffsets.current[index] -= fallSpeed.current * delta;

                const currentY = monitor.baseY + monitorOffsets.current[index];

                if (currentY < -10.0 && fallSpeed.current > 0) {
                    monitorOffsets.current[index] += totalHeight;
                } else if (currentY > totalHeight - 10.0 && fallSpeed.current < 0) {
                    monitorOffsets.current[index] -= totalHeight;
                }

                const ref = monitorRefs.current[index];
                if (ref) {
                    ref.position.y = monitor.baseY + monitorOffsets.current[index];
                }
            });

            particleTowerRotation.current = towerRef.current.rotation.y;
            particleFallOffset.current = fallSpeed.current;
        }
    });

    return (
        <group ref={groupRef} position={[0, -1.2, 0]}>
            {!isWarmup && (
                <PositionalAudio
                    ref={audioRef}
                    url="./sounds/szummonitorow.mp3"
                    distanceModel="exponential"
                    refDistance={AUDIO_SETTINGS.distance}
                    rolloffFactor={AUDIO_SETTINGS.rolloff}
                    loop
                    autoplay
                    volume={effectiveVolume}
                />
            )}

            {/* 房间标题：游戏之门 */}
            <Text
                font={CJK_FONT_URL}
                fontSize={0.42}
                color="#1a1a1a"
                anchorX="center"
                anchorY="middle"
                position={[0, 3.6, TOWER_Z_START + 4]}
                maxWidth={6}
                textAlign="center"
            >
                游戏之门
            </Text>
            <Text
                font={CJK_FONT_URL}
                fontSize={0.16}
                color="#333333"
                anchorX="center"
                anchorY="middle"
                position={[0, 3.1, TOWER_Z_START + 4]}
                maxWidth={6}
                textAlign="center"
            >
                拖动旋转 · 滚动翻阅 · 点击查看我们的游戏回忆
            </Text>

            {/* THE INFINITE TOWER */}
            <group
                ref={towerRef}
                position={[0, TOWER_Y_START, TOWER_Z_START]}
                onPointerDown={handlePointerDown}
            >
                {/* Invisible Hit Cylinder for easier drag interaction */}
                <mesh visible={false}>
                    <cylinderGeometry args={[responsiveParams.towerRadius + 0.5, responsiveParams.towerRadius + 0.5, TOWER_HEIGHT * 1.5, 16]} />
                    <meshBasicMaterial color="#e0e0e0" />
                </mesh>

                {monitors.map((item, index) => (
                    <GameCard
                        key={`${item.id}-${index}`}
                        item={item}
                        index={index}
                        meshRef={(el) => { monitorRefs.current[index] = el; }}
                        isSelected={selectedMonitor?.id === item.id}
                        onMonitorClick={handleMonitorClick}
                        disabled={isAnimating}
                        paintOnBeforeCompile={paintOnBeforeCompile}
                        paintUniforms={paintUniforms}
                    />
                ))}
            </group>

            {/* Floating code symbols parallax background */}
            <FloatingCodeParticles
                towerRotationRef={particleTowerRotation}
                fallOffsetRef={particleFallOffset}
            />
        </group>
    );
};

// ===========================================
// GAME CARD COMPONENT
// 纸片风游戏卡片：标题 / 段位 / 回忆文案，image 非空时懒加载封面图
// ===========================================
const GameCard = memo(({ item, meshRef, isSelected, onMonitorClick, disabled, paintOnBeforeCompile, paintUniforms }) => {
    // 卡片材质（应用入场笔刷 shader）
    const bodyMaterial = useMemo(() => {
        const mat = new THREE.MeshBasicMaterial({ color: '#f2ede2' });
        if (paintOnBeforeCompile) {
            mat.onBeforeCompile = paintOnBeforeCompile;
            mat.customProgramCacheKey = () => 'paintOnBeforeCompile_studio_gamecard';
            mat.transparent = true;
            mat.needsUpdate = true;
        }
        return mat;
    }, [paintOnBeforeCompile]);

    // Dispose imperative materials on unmount / paint change (avoids leak across 48 cards)
    useEffect(() => {
        return () => { bodyMaterial.dispose(); };
    }, [bodyMaterial]);

    const sideMaterial = useMemo(() => {
        const mat = new THREE.MeshBasicMaterial({ color: '#d9d2c2' });
        if (paintOnBeforeCompile) {
            mat.onBeforeCompile = paintOnBeforeCompile;
            mat.customProgramCacheKey = () => 'paintOnBeforeCompile_studio_gamecard_side';
            mat.transparent = true;
            mat.needsUpdate = true;
        }
        return mat;
    }, [paintOnBeforeCompile]);

    useEffect(() => {
        return () => { sideMaterial.dispose(); };
    }, [sideMaterial]);

    const hasImage = !!item.image;

    return (
        <group
            ref={meshRef}
            position={[item.x, item.baseY, item.z]}
            rotation={[0, item.rot, 0]}
            onPointerOver={(e) => {
                if (disabled) return;
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
                document.body.style.cursor = 'auto';
            }}
            onPointerUp={(e) => {
                if (disabled) return;
                e.stopPropagation();
                onMonitorClick(item);
            }}
        >
            {/* 卡片主体（纯色兜底，图片失败也不崩溃） */}
            <mesh frustumCulled={false} material={bodyMaterial}>
                <boxGeometry args={[item.width, item.height, item.depth]} />
            </mesh>
            {/* 侧面描边色 */}
            <mesh frustumCulled={false} material={sideMaterial} scale={[1.02, 1.02, 0.9]}>
                <boxGeometry args={[item.width, item.height, item.depth * 0.9]} />
            </mesh>

            {/* 封面图（懒加载 + 失败降级为纯色卡片） */}
            {hasImage && (
                <TextureErrorBoundary>
                    <Suspense fallback={null}>
                        <CardImage url={item.image} />
                    </Suspense>
                </TextureErrorBoundary>
            )}

            {/* 文字区域（troika Text 不支持 emoji，纯文字） */}
            {item.rank && (
                <Text
                    font={CJK_FONT_URL}
                    fontSize={0.11}
                    color="#8a6d1a"
                    anchorX="center"
                    anchorY="middle"
                    position={[0, 0.72, item.depth / 2 + 0.006]}
                    maxWidth={item.width - 0.2}
                    textAlign="center"
                >
                    {`段位 ${item.rank}`}
                </Text>
            )}
            <Text
                font={CJK_FONT_URL}
                fontSize={0.13}
                color="#1a1a1a"
                anchorX="center"
                anchorY="middle"
                position={[0, hasImage ? -0.42 : 0.15, item.depth / 2 + 0.006]}
                maxWidth={item.width - 0.18}
                textAlign="center"
                overflowWrap="normal"
            >
                {item.title}
            </Text>
            <Text
                font={CJK_FONT_URL}
                fontSize={0.085}
                color="#444444"
                anchorX="center"
                anchorY="middle"
                position={[0, hasImage ? -0.68 : -0.3, item.depth / 2 + 0.006]}
                maxWidth={item.width - 0.18}
                textAlign="center"
            >
                {item.note}
            </Text>
        </group>
    );
});

export default StudioRoom;
