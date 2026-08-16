import { useState, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import SkyChunk, { CHUNK_LENGTH, ROOM_Z } from './SkyChunk';
import StoryMilestone from './StoryMilestone';
import { milestones, LOVE_START_DATE } from '../../../../content';
import { CJK_FONT_URL } from '../../../../utils/cjkFont';

// Milestones sorted by date ascending
const SORTED_MILESTONES = [...milestones].sort((a, b) => a.date.localeCompare(b.date));

// First milestone date as "YYYY 年 M 月 D 日" (falls back to LOVE_START_DATE)
const START = new Date(SORTED_MILESTONES[0]?.date ?? LOVE_START_DATE);
const START_LABEL = `从 ${START.getFullYear()} 年 ${START.getMonth() + 1} 月 ${START.getDate()} 日开始`;

// Each story cycle: intro text + milestones, then loops
const STORY_CYCLE_LENGTH = 160;

// Milestones are clipped when too close to the corridor door
// (must match CORRIDOR_CLIP_Z logic in SkyChunk)
const MILESTONE_CORRIDOR_CLIP_Z = -8.0;

// Layout: intro at -15, milestones spread over the rest of the cycle
const INTRO_OFFSET = 15;
const milestoneSpacing = (STORY_CYCLE_LENGTH - INTRO_OFFSET) / Math.max(SORTED_MILESTONES.length, 1);

/**
 * InfiniteSkyManager Component
 *
 * Manages dynamic generation/removal of sky chunks for infinite scroll.
 * World group moves with scroll, chunks stay at fixed positions relative to group.
 * Story milestones (from content.ts) loop with the content.
 */
const InfiniteSkyManager = ({ scrollProgressRef }) => {
    // PRE-CALCULATED FOR scrollProgress = 0
    // currentChunk = floor(0/40) = 0 -> [-1, 0, 1, 2]
    const [activeChunks, setActiveChunks] = useState([-1, 0, 1, 2]);
    // currentStoryCycle = floor(0/160) = 0 -> [-1, 0, 1]
    const [activeStoryCycles, setActiveStoryCycles] = useState([-1, 0, 1]);
    const worldRef = useRef();

    const getCurrentChunk = (worldZ) => Math.floor(worldZ / CHUNK_LENGTH);
    const getCurrentStoryCycle = (worldZ) => Math.floor(worldZ / STORY_CYCLE_LENGTH);

    useFrame(() => {
        if (!worldRef.current) return;

        const scrollProgress = scrollProgressRef?.current || 0;

        // Move world directly
        worldRef.current.position.z = scrollProgress;

        const currentChunk = getCurrentChunk(scrollProgress);
        const shouldBeActiveChunks = [
            currentChunk - 1,
            currentChunk,
            currentChunk + 1,
            currentChunk + 2,
        ];

        const chunksNeedUpdate = shouldBeActiveChunks.some(c => !activeChunks.includes(c)) ||
            activeChunks.some(c => !shouldBeActiveChunks.includes(c));

        if (chunksNeedUpdate) {
            setActiveChunks(shouldBeActiveChunks);
        }

        const currentStoryCycle = getCurrentStoryCycle(scrollProgress);
        const shouldBeActiveCycles = [
            currentStoryCycle - 1,
            currentStoryCycle,
            currentStoryCycle + 1,
        ];

        const cyclesNeedUpdate = shouldBeActiveCycles.some(c => !activeStoryCycles.includes(c)) ||
            activeStoryCycles.some(c => !shouldBeActiveCycles.includes(c));

        if (cyclesNeedUpdate) {
            setActiveStoryCycles(shouldBeActiveCycles);
        }
    });

    return (
        <group ref={worldRef}>
            {/* === SKY CHUNKS WITH CLOUDS === */}
            {activeChunks.map((chunkIndex) => (
                <SkyChunk
                    key={`sky-chunk-${chunkIndex}`}
                    chunkIndex={chunkIndex}
                    seed={42}
                    scrollProgressRef={scrollProgressRef}
                />
            ))}

            {/* === STORY MILESTONES (loop every 160 units) === */}
            {activeStoryCycles.map((cycleIndex) => (
                <group key={`story-cycle-${cycleIndex}`}>
                    {/* === INTRO SKY TITLE === */}
                    <IntroSkyTitle
                        z={-(cycleIndex * STORY_CYCLE_LENGTH + INTRO_OFFSET)}
                        scrollProgressRef={scrollProgressRef}
                    />

                    {/* === LOVE MILESTONES === */}
                    {SORTED_MILESTONES.map((m, i) => (
                        <StoryMilestone
                            key={`ms-${cycleIndex}-${m.date}`}
                            z={-(cycleIndex * STORY_CYCLE_LENGTH + INTRO_OFFSET + (i + 1) * milestoneSpacing)}
                            scrollProgressRef={scrollProgressRef}
                            entry={m}
                        />
                    ))}
                </group>
            ))}
        </group>
    );
};

/**
 * Intro sky title - big neutral text in the sky with a gentle floating spread
 */
const IntroSkyTitle = ({ z, scrollProgressRef }) => {
    const groupRef = useRef();
    const titleRef = useRef();
    const subtitleRef = useRef();

    useFrame((state) => {
        if (!groupRef.current) return;

        const time = state.clock.elapsedTime;

        // Hard clip line (world space)
        const scrollProgress = scrollProgressRef?.current || 0;
        const worldZ = ROOM_Z + scrollProgress + z;
        groupRef.current.visible = worldZ < MILESTONE_CORRIDOR_CLIP_Z;

        if (!groupRef.current.visible) return;

        // Spread apart as the title approaches the camera
        const distanceZ = z + scrollProgress - 55;
        const spreadStart = -70;
        const spreadEnd = -50;
        let spreadFactor = 0;

        if (distanceZ > spreadStart && distanceZ < spreadEnd) {
            spreadFactor = (distanceZ - spreadStart) / (spreadEnd - spreadStart);
            spreadFactor = Math.min(1, Math.max(0, spreadFactor));
            spreadFactor = spreadFactor * spreadFactor;
        } else if (distanceZ >= spreadEnd) {
            spreadFactor = 1;
        }

        if (titleRef.current) {
            titleRef.current.position.x = -spreadFactor * 8;
            titleRef.current.position.y = 5 + Math.sin(time * 0.8) * 0.15;
        }
        if (subtitleRef.current) {
            subtitleRef.current.position.x = spreadFactor * 8;
        }
    });

    return (
        <group ref={groupRef} position={[0, 0, z]}>
            {/* Main title */}
            <Text
                ref={titleRef}
                position={[0, 5, 0.1]}
                fontSize={0.9}
                color="#1a1a1a"
                anchorX="center"
                anchorY="middle"
                font={CJK_FONT_URL}
            >
                我们的故事
            </Text>

            {/* Subtitle */}
            <Text
                ref={subtitleRef}
                position={[0, 4.2, 0.1]}
                fontSize={0.38}
                color="#4a4a4a"
                anchorX="center"
                anchorY="middle"
                font={CJK_FONT_URL}
            >
                {START_LABEL}
            </Text>
        </group>
    );
};

export default InfiniteSkyManager;
