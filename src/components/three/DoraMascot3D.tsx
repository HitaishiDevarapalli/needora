'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

function DoraBotMesh() {
  const headRef = useRef<THREE.Group>(null);
  const handRef = useRef<THREE.Group>(null);
  const orbRef = useRef<THREE.Mesh>(null);
  const eyeLeftRef = useRef<THREE.Mesh>(null);
  const eyeRightRef = useRef<THREE.Mesh>(null);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointerRef.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1,
      };
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (headRef.current) {
      // Friendly subtle head bob + cursor follow
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        pointerRef.current.x * 0.28 + Math.sin(t * 1.2) * 0.08,
        0.07
      );
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        -pointerRef.current.y * 0.14,
        0.07
      );
    }

    if (handRef.current) {
      // Friendly waving right hand
      handRef.current.rotation.z = 0.55 + Math.sin(t * 4.5) * 0.32;
    }

    if (orbRef.current) {
      // Orbiting glowing cyan AI orb
      orbRef.current.position.set(
        1.12 + Math.cos(t * 1.8) * 0.12,
        0.65 + Math.sin(t * 2.5) * 0.16,
        0.35
      );
      orbRef.current.rotation.y = t * 1.4;
    }

    // Periodic realistic blink
    const blinkCycle = t % 3.6;
    const scaleY = blinkCycle > 3.45 ? 0.14 : 1;
    if (eyeLeftRef.current) eyeLeftRef.current.scale.y = scaleY;
    if (eyeRightRef.current) eyeRightRef.current.scale.y = scaleY;
  });

  return (
    <group position={[0, -0.35, 0]}>
      {/* Floating Body Torso */}
      <mesh position={[0, -0.45, 0]}>
        <capsuleGeometry args={[0.48, 0.35, 16, 28]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.22} metalness={0.12} />
      </mesh>
      {/* Glowing Chest Core Badge */}
      <mesh position={[0, -0.32, 0.45]}>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={1.1} />
      </mesh>

      {/* Left Resting Arm */}
      <mesh position={[-0.64, -0.35, 0]} rotation={[0, 0, -0.25]}>
        <capsuleGeometry args={[0.12, 0.35, 10, 16]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.25} />
      </mesh>

      {/* Right Waving Arm */}
      <group ref={handRef} position={[0.64, -0.22, 0.05]}>
        <mesh position={[0.14, 0.2, 0]} rotation={[0, 0, -0.4]}>
          <capsuleGeometry args={[0.12, 0.38, 10, 16]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.22} />
        </mesh>
        <mesh position={[0.25, 0.46, 0]}>
          <sphereGeometry args={[0.14, 16, 16]} />
          <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* Head Group */}
      <group ref={headRef} position={[0, 0.46, 0]}>
        {/* Outer White Helmet */}
        <RoundedBox args={[1.15, 0.88, 0.92]} radius={0.34} smoothness={4}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.18} metalness={0.1} />
        </RoundedBox>

        {/* Blue Side Headphones */}
        <mesh position={[-0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.14, 20]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.25} metalness={0.3} />
        </mesh>
        <mesh position={[0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.14, 20]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.25} metalness={0.3} />
        </mesh>

        {/* Antenna */}
        <mesh position={[0, 0.56, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.24, 12]} />
          <meshStandardMaterial color="#0D1B3E" />
        </mesh>
        <mesh position={[0, 0.72, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial color="#FF6B1A" emissive="#FF6B1A" emissiveIntensity={0.9} />
        </mesh>

        {/* Dark Navy Visor */}
        <RoundedBox args={[0.88, 0.54, 0.15]} position={[0, 0.02, 0.42]} radius={0.16} smoothness={4}>
          <meshStandardMaterial color="#0D1B3E" roughness={0.15} metalness={0.35} />
        </RoundedBox>

        {/* Blinking Cyan Eyes */}
        <mesh ref={eyeLeftRef} position={[-0.2, 0.05, 0.5]}>
          <capsuleGeometry args={[0.055, 0.08, 8, 16]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.6} />
        </mesh>
        <mesh ref={eyeRightRef} position={[0.2, 0.05, 0.5]}>
          <capsuleGeometry args={[0.055, 0.08, 8, 16]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.6} />
        </mesh>

        {/* Happy Smile Arc */}
        <mesh position={[0, -0.09, 0.5]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.1, 0.022, 10, 20, Math.PI]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.3} />
        </mesh>
      </group>

      {/* Glowing Animated AI Orb */}
      <mesh ref={orbRef}>
        <icosahedronGeometry args={[0.19, 1]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#0EA5E9"
          emissiveIntensity={1.35}
          wireframe
        />
      </mesh>
    </group>
  );
}

export default function DoraMascot3D() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (reducedMotion) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-28 h-28 rounded-full bg-white shadow-glass flex items-center justify-center text-4xl">
          🤖
        </div>
      </div>
    );
  }

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.1, 3.6], fov: 40 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
    >
      <ambientLight intensity={1.15} />
      <directionalLight position={[3, 5, 4]} intensity={1.3} color="#FFFFFF" />
      <pointLight position={[-3, 1, 3]} intensity={0.8} color="#38BDF8" />
      <DoraBotMesh />
    </Canvas>
  );
}
