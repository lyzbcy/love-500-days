/* eslint-disable react/no-unknown-property */
import { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { CJK_FONT_URL } from '../../../../utils/cjkFont.js';
import { confession } from '../../../../content';

const PAPER_WIDTH = 1.51; // Legacy ratio 1197/1340
const PAPER_HEIGHT = 1.7;

const FONT_PATH = CJK_FONT_URL;

// Letter body: split on explicit newlines, then hard-wrap long lines
// so the text stays inside the paper margins.
const wrapLine = (line, maxChars) => {
    if (!line) return [''];
    const lines = [];
    let current = '';
    // Walk by characters (CJK has no spaces), but keep ASCII words together when possible
    const tokens = line.split(/(\s+)/);
    tokens.forEach((token) => {
        if (!token) return;
        if (/^\s+$/.test(token)) {
            current += ' ';
            return;
        }
        if (token.length > maxChars) {
            // Very long token: hard-split by characters
            if (current.trim()) { lines.push(current.trimEnd()); current = ''; }
            for (let i = 0; i < token.length; i += maxChars) {
                lines.push(token.slice(i, i + maxChars));
            }
            return;
        }
        if ((current + token).trimEnd().length > maxChars) {
            lines.push(current.trimEnd());
            current = token;
        } else {
            current += token;
        }
    });
    if (current.trim()) lines.push(current.trimEnd());
    return lines;
};

const MAX_CHARS_PER_LINE = 18;
const MAX_LINES = 14;

const MessagePaper = ({ position = [0, 0.05, 2] }) => {
    const groupRef = useRef();
    const paperRef = useRef();
    const backPaperRef = useRef(); // Back side of paper (white)

    // Load textures lazily via parent Suspense
    const paperTexture = useTexture('./textures/contact/paper_form.webp');

    // Configure textures
    useEffect(() => {
        if (paperTexture) paperTexture.colorSpace = THREE.SRGBColorSpace;
    }, [paperTexture]);

    // Pre-wrap the letter body into display lines
    const bodyLines = useMemo(() => {
        const raw = (confession.letterBody || '').split('\n');
        const wrapped = raw.flatMap((line) => wrapLine(line, MAX_CHARS_PER_LINE));
        const lines = wrapped.filter((line) => line.trim() !== '');
        if (lines.length > MAX_LINES) {
            if (process.env.NODE_ENV !== 'production') {
                console.warn('告白信正文超过最大行数，已截断:', MAX_LINES);
            }
        }
        return lines.slice(0, MAX_LINES);
    }, []);

    // Paper flutter animation
    useFrame((state) => {
        if (!paperRef.current) return;
        const time = state.clock.getElapsedTime();
        paperRef.current.rotation.z = Math.sin(time * 0.5) * 0.005;
    });

    return (
        <group ref={groupRef} position={position}>
            {/* Main Paper Mesh - FRONT (with texture) */}
            <mesh ref={paperRef} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[PAPER_WIDTH, PAPER_HEIGHT, 20, 20]} />
                <meshBasicMaterial color="#e0e0e0"
                    map={paperTexture}
                    transparent
                    alphaTest={0.5}
                    side={THREE.FrontSide}
                />
            </mesh>

            {/* Paper BACK (white) */}
            <mesh ref={backPaperRef} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[PAPER_WIDTH, PAPER_HEIGHT, 20, 20]} />
                <meshBasicMaterial
                    color="#f5f5f0"
                    side={THREE.BackSide}
                />
            </mesh>

            {/* === LETTER TITLE === */}
            <Text
                renderOrder={1}
                position={[0, 0.008, -0.62]}
                rotation={[-Math.PI / 2, 0, 0.02]}
                fontSize={0.075}
                color="#222222"
                font={FONT_PATH}
                anchorX="center"
                anchorY="middle"
                maxWidth={PAPER_WIDTH * 0.85}
            >
                {confession.letterTitle}
            </Text>

            {/* === LETTER BODY (multi-line) === */}
            {bodyLines.length > 0 && (
                <Text
                    renderOrder={1}
                    position={[-0.46, 0.008, -0.38]}
                    rotation={[-Math.PI / 2, 0, 0.02]}
                    fontSize={0.05}
                    color="#333333"
                    font={FONT_PATH}
                    anchorX="left"
                    anchorY="top"
                    maxWidth={PAPER_WIDTH * 0.82}
                    textAlign="left"
                    lineHeight={1.45}
                >
                    {bodyLines.join('\n')}
                </Text>
            )}

            {/* === SIGNATURE === */}
            <Text
                renderOrder={1}
                position={[0.5, 0.008, 0.62]}
                rotation={[-Math.PI / 2, 0, -0.02]}
                fontSize={0.055}
                color="#222222"
                font={FONT_PATH}
                anchorX="right"
                anchorY="middle"
                maxWidth={PAPER_WIDTH * 0.7}
            >
                {confession.signature}
            </Text>
        </group>
    );
};

export default MessagePaper;
