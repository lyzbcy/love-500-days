import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { CJK_FONT_URL } from '../../../../utils/cjkFont';
import { ROOM_Z } from './SkyChunk';

// Hard clip line in world space (must match MILESTONE_CORRIDOR_CLIP_Z in InfiniteSkyManager)
const CORRIDOR_CLIP_Z = -8.0;

/**
 * StoryMilestone Component
 *
 * A love milestone (date / title / note) that appears in the sky during flight.
 * Elements float gently and fade away as the camera passes through.
 */
const StoryMilestone = ({ z, entry, scrollProgressRef }) => {
    const groupRef = useRef();
    const dateRef = useRef();
    const titleRef = useRef();
    const noteRef = useRef();

    useFrame((state) => {
        if (!groupRef.current) return;

        const time = state.clock.elapsedTime;

        // Hard clip line (world space)
        const scrollProgress = scrollProgressRef?.current || 0;
        const worldZ = ROOM_Z + scrollProgress + z;
        groupRef.current.visible = worldZ < CORRIDOR_CLIP_Z;

        if (!groupRef.current.visible) return;

        // Gentle float
        const floatY = Math.sin(time * 0.5 + z * 0.1) * 0.15;

        if (dateRef.current) {
            dateRef.current.position.y = 2.4 + Math.sin(time * 0.6 + z * 0.13) * 0.1;
        }
        if (titleRef.current) {
            titleRef.current.position.y = 1.5 + floatY;
        }
        if (noteRef.current) {
            noteRef.current.position.y = 0.6 - floatY * 0.5;
        }
    });

    return (
        <group ref={groupRef} position={[0, 0, z]}>
            {/* Date */}
            <Text
                ref={dateRef}
                position={[0, 2.4, 0.1]}
                fontSize={0.35}
                color="#4a4a4a"
                anchorX="center"
                anchorY="middle"
                font={CJK_FONT_URL}
            >
                {entry.date}
            </Text>

            {/* Title */}
            <Text
                ref={titleRef}
                position={[0, 1.5, 0.1]}
                fontSize={0.75}
                color="#1a1a1a"
                anchorX="center"
                anchorY="middle"
                font={CJK_FONT_URL}
            >
                {entry.title}
            </Text>

            {/* Note */}
            {entry.note && (
                <Text
                    ref={noteRef}
                    position={[0, 0.6, 0.1]}
                    fontSize={0.32}
                    color="#555555"
                    anchorX="center"
                    anchorY="middle"
                    font={CJK_FONT_URL}
                >
                    {entry.note}
                </Text>
            )}
        </group>
    );
};

export default StoryMilestone;
