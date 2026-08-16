import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const COLORS = ['#ff6b81', '#ffd93d', '#6bcB77', '#4d96ff', '#c77dff', '#ff9f43'];

/**
 * AnniversaryParticles - lightweight celebration confetti.
 * ~200 colored particles slowly rising around the hero title;
 * reset to the bottom when they float past the top.
 */
const AnniversaryParticles = ({ count = 200 }) => {
    const pointsRef = useRef();
    const speedsRef = useRef([]);

    const { positions, colors } = useMemo(() => {
        const pos = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);
        speedsRef.current = [];
        const color = new THREE.Color();
        for (let i = 0; i < count; i++) {
            pos[i * 3] = (Math.random() - 0.5) * 4.5; // x: spread around title
            pos[i * 3 + 1] = Math.random() * 2.4 - 1.4; // y: around title area
            pos[i * 3 + 2] = (Math.random() - 0.5) * 0.8; // z: slight depth
            color.set(COLORS[i % COLORS.length]);
            col[i * 3] = color.r;
            col[i * 3 + 1] = color.g;
            col[i * 3 + 2] = color.b;
            speedsRef.current.push(0.08 + Math.random() * 0.18); // units/sec
        }
        return { positions: pos, colors: col };
    }, [count]);

    useFrame((state, delta) => {
        const points = pointsRef.current;
        if (!points) return;
        const attr = points.geometry.attributes.position;
        const arr = attr.array;
        const d = Math.min(delta, 0.1); // clamp tab-switch spikes
        for (let i = 0; i < count; i++) {
            arr[i * 3 + 1] += speedsRef.current[i] * d;
            if (arr[i * 3 + 1] > 1.6) {
                arr[i * 3 + 1] = -1.4;
            }
        }
        attr.needsUpdate = true;
    });

    return (
        <points ref={pointsRef} position={[0, 0, 0.4]}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[positions, 3]} />
                <bufferAttribute attach="attributes-color" args={[colors, 3]} />
            </bufferGeometry>
            <pointsMaterial
                size={0.05}
                vertexColors
                transparent
                opacity={0.9}
                sizeAttenuation
                depthWrite={false}
            />
        </points>
    );
};

export default AnniversaryParticles;
