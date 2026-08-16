import { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { heroTitle, heroSubtitle, LOVE_START_DATE, ANNIVERSARY_DAYS } from '../../../content';
import { daysTogether, isAnniversary } from '../../../utils/loveDays.js';
import AnniversaryParticles from './AnniversaryParticles.jsx';

// Local fonts for sketch-style typography (TTF format required by troika)
// LXGW WenKai covers CJK + Latin glyphs (troika has no per-glyph fallback)
import { CJK_FONT_URL } from '../../../utils/cjkFont.js';

// Global flag - draw animation only happens ONCE per page load
let hasPlayedDrawAnimation = false;

/**
 * HeroText Component - Hand-drawn Style with Sketch Fonts
 *
 * - heroTitle chars (splits into letters during scroll)
 * - heroSubtitle + dynamic day counter
 * - 500-day anniversary easter egg (extra line + particles)
 * - RESPONSIVE: scales down on mobile
 */
const HeroText = ({ position = [0, 0.3, 0] }) => {
    const groupRef = useRef();
    const letterRefs = useRef([]);
    const subtitleRef = useRef();
    const { camera } = useThree();

    // Dynamic day content (computed once per mount)
    const days = daysTogether(new Date(), LOVE_START_DATE);
    const anniversary = isAnniversary(new Date(), ANNIVERSARY_DAYS, LOVE_START_DATE);
    const dayLine = `${heroSubtitle} · 今天是在一起的第 ${days} 天`;
    const anniversaryLine = `今天满 ${ANNIVERSARY_DAYS} 天啦！`;

    // Responsive scale based on screen width - FLUID (no breakpoints)
    const [scale, setScale] = useState(1);

    useEffect(() => {
        const updateScale = () => {
            const width = window.innerWidth;
            const minWidth = 320;
            const maxWidth = 1200;
            const minScale = 0.65;
            const maxScale = 1.0;

            const clampedWidth = Math.max(minWidth, Math.min(maxWidth, width));
            const t = (clampedWidth - minWidth) / (maxWidth - minWidth);
            setScale(minScale + t * (maxScale - minScale));
        };

        updateScale();
        window.addEventListener('resize', updateScale);
        return () => window.removeEventListener('resize', updateScale);
    }, []);

    // Split and dodge state
    const splitAmount = useRef(0);
    const targetSplit = useRef(0);
    const floatY = useRef(0);
    // Pre-allocate Vector3 to avoid per-frame garbage collection
    const worldPosVec = useRef(new THREE.Vector3());

    // Letters for title split effect, derived from heroTitle
    const letters = useMemo(() => {
        const chars = [...heroTitle];
        const step = 0.66;
        const total = (chars.length - 1) * step;
        return chars.map((char, i) => {
            const baseX = i * step - total / 2;
            const splitDir = (baseX / (total / 2 || 1)) * 1.8;
            return { char, baseX, splitDir, delay: 0 };
        });
    }, []);

    // Animation loop
    useFrame((state, delta) => {
        if (!groupRef.current) return;

        const time = state.clock.elapsedTime;

        // === SPLIT LOGIC based on camera distance ===
        groupRef.current.getWorldPosition(worldPosVec.current);
        const distance = camera.position.z - worldPosVec.current.z;

        const SPLIT_START = 3;
        const SPLIT_PEAK = 0;
        const SPLIT_END = -2;
        const SPLIT_AMOUNT = 0.9;

        if (distance > SPLIT_PEAK && distance < SPLIT_START) {
            const t = (SPLIT_START - distance) / (SPLIT_START - SPLIT_PEAK);
            targetSplit.current = SPLIT_AMOUNT * easeOutQuad(t);
        } else if (distance <= SPLIT_PEAK && distance > SPLIT_END) {
            const t = (distance - SPLIT_END) / (SPLIT_PEAK - SPLIT_END);
            targetSplit.current = SPLIT_AMOUNT * easeOutQuad(t);
        } else {
            targetSplit.current = 0;
        }

        splitAmount.current = THREE.MathUtils.lerp(splitAmount.current, targetSplit.current, 0.08);

        // Apply split to each letter of heroTitle
        letterRefs.current.forEach((ref, i) => {
            if (ref) {
                // Ensure opacity is 1
                if (ref.material) ref.material.opacity = 1;
                ref.scale.setScalar(1); // Ensure scale is 1, no lingering pop effect

                const letter = letters[i];
                ref.position.x = letter.baseX + letter.splitDir * splitAmount.current;
                ref.position.y = 0.2 + Math.sin(time * 0.7 + i * 0.5) * 0.015;
                ref.rotation.z = Math.sin(time * 0.5 + i) * 0.02 * (1 + splitAmount.current);
            }
        });

        // Gentle float for the subtitle lines
        if (subtitleRef.current) {
            subtitleRef.current.position.y = -0.45 + Math.sin(time * 0.6) * 0.008;
        }

        // === FLOATING ANIMATION ===
        floatY.current = Math.sin(time * 0.5) * 0.02;
        // Don't override Y position entirely, add to base
        groupRef.current.position.y = position[1] + floatY.current;
    });

    return (
        <group ref={groupRef} position={position} scale={[scale, scale, 1]}>
            {/* heroTitle Letters - sketch font with fade-in animation */}
            {letters.map((letter, i) => (
                <Text
                    key={`${letter.char}-${i}`}
                    ref={(el) => (letterRefs.current[i] = el)}
                    position={[letter.baseX, 0.2, 0]}
                    fontSize={0.62}
                    font={CJK_FONT_URL}
                    color="#ffffff"
                    outlineWidth={0.012}
                    outlineColor="#1a1a1a"
                    anchorX="center"
                    anchorY="middle"
                    letterSpacing={0}
                >
                    {letter.char}
                </Text>
            ))}

            {/* Subtitle + dynamic day counter (single centered line) */}
            <group ref={subtitleRef} position={[0, -0.45, 0.3]}>
                <Text
                    fontSize={0.16}
                    font={CJK_FONT_URL}
                    color="#555555"
                    anchorX="center"
                    anchorY="middle"
                    maxWidth={3.6}
                    textAlign="center"
                >
                    {dayLine}
                </Text>

                {/* 500-day anniversary easter egg */}
                {anniversary && (
                    <>
                    <Text
                        position={[0, -0.35, 0]}
                        fontSize={0.22}
                        font={CJK_FONT_URL}
                        color="#ff6b81"
                            anchorX="center"
                            anchorY="middle"
                        >
                            {anniversaryLine}
                        </Text>
                        <AnniversaryParticles count={200} />
                    </>
                )}
            </group>

            {/* Small decorative doodles around title */}
            <SmallStar position={[-1.2, 0.55, 0]} scale={0.07} />
            <SmallStar position={[1.25, 0.45, 0]} scale={0.05} />
            <SmallStar position={[-1.0, -0.6, 0]} scale={0.04} />
            <SmallStar position={[1.1, -0.55, 0]} scale={0.035} />
        </group>
    );
};

// Easing function
const easeOutQuad = (t) => t * (2 - t);

/**
 * Small decorative star - STATIC to avoid useFrame overhead
 * Parent HeroText already handles all animations
 */
const SmallStar = ({ position, scale = 0.1 }) => {
    return (
        <group position={position} scale={scale}>
            {[0, 1, 2, 3].map((i) => (
                <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]}>
                    <planeGeometry args={[1, 0.12]} />
                    <meshBasicMaterial color="#333" transparent opacity={0.6} side={2} />
                </mesh>
            ))}
        </group>
    );
};

export default HeroText;
