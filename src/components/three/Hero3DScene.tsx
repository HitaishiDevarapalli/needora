'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

function ParallaxRig({ children }: { children: React.ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerRef.current = { x: nx, y: ny };
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      pointerRef.current.x * 0.16,
      0.06
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      pointerRef.current.y * 0.1,
      0.06
    );
  });

  return <group ref={groupRef}>{children}</group>;
}

function ShoppingCube3D({ position }: { position: [number, number, number] }) {
  return (
    <Float speed={2.2} rotationIntensity={0.45} floatIntensity={0.9}>
      <group position={position} rotation={[0.25, -0.35, 0.1]}>
        {/* Bag body */}
        <RoundedBox args={[0.72, 0.78, 0.42]} radius={0.1} smoothness={4}>
          <meshStandardMaterial color="#FF6B1A" roughness={0.28} metalness={0.18} />
        </RoundedBox>
        {/* Bag handle torus */}
        <mesh position={[0, 0.48, 0]}>
          <torusGeometry args={[0.18, 0.045, 12, 28, Math.PI]} />
          <meshStandardMaterial color="#0D1B3E" roughness={0.3} metalness={0.3} />
        </mesh>
      </group>
    </Float>
  );
}

function HealthcareCross3D({ position }: { position: [number, number, number] }) {
  return (
    <Float speed={1.9} rotationIntensity={0.5} floatIntensity={0.85}>
      <group position={position} rotation={[0.15, 0.4, -0.15]}>
        <RoundedBox args={[0.72, 0.72, 0.24]} radius={0.16} smoothness={4}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.2} metalness={0.1} />
        </RoundedBox>
        <RoundedBox args={[0.42, 0.14, 0.28]} radius={0.04} smoothness={2}>
          <meshStandardMaterial color="#10B981" roughness={0.25} metalness={0.1} />
        </RoundedBox>
        <RoundedBox args={[0.14, 0.42, 0.28]} radius={0.04} smoothness={2}>
          <meshStandardMaterial color="#10B981" roughness={0.25} metalness={0.1} />
        </RoundedBox>
      </group>
    </Float>
  );
}

function RestaurantDish3D({ position }: { position: [number, number, number] }) {
  return (
    <Float speed={2.4} rotationIntensity={0.4} floatIntensity={0.75}>
      <group position={position} rotation={[0.3, -0.2, 0.08]}>
        {/* Plate base */}
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[0.48, 0.42, 0.08, 32]} />
          <meshStandardMaterial color="#0D1B3E" roughness={0.25} metalness={0.35} />
        </mesh>
        {/* Cloche dome */}
        <mesh position={[0, -0.06, 0]}>
          <sphereGeometry args={[0.36, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.22} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.34, 0]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial color="#FFF7F2" roughness={0.2} metalness={0.4} />
        </mesh>
      </group>
    </Float>
  );
}

function ServicePin3D({ position }: { position: [number, number, number] }) {
  return (
    <Float speed={2.0} rotationIntensity={0.55} floatIntensity={0.8}>
      <group position={position} rotation={[0.1, -0.25, 0.15]}>
        <mesh position={[0, 0.14, 0]}>
          <sphereGeometry args={[0.3, 28, 28]} />
          <meshStandardMaterial color="#0EA5E9" roughness={0.25} metalness={0.25} />
        </mesh>
        <mesh position={[0, -0.22, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.26, 0.44, 24]} />
          <meshStandardMaterial color="#0EA5E9" roughness={0.25} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.14, 0.25]}>
          <sphereGeometry args={[0.11, 20, 20]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.2} />
        </mesh>
      </group>
    </Float>
  );
}

export default function Hero3DScene() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (reducedMotion) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-10" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5.2], fov: 42 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={1.15} />
        <directionalLight position={[4, 6, 5]} intensity={1.4} color="#FFF7ED" />
        <pointLight position={[-4, -2, 3]} intensity={0.7} color="#FF6B1A" />
        <ParallaxRig>
          <ShoppingCube3D position={[-1.75, 1.05, 0.4]} />
          <HealthcareCross3D position={[1.7, 0.95, 0.2]} />
          <RestaurantDish3D position={[-1.45, -1.05, 0.5]} />
          <ServicePin3D position={[1.55, -0.95, 0.6]} />
        </ParallaxRig>
      </Canvas>
    </div>
  );
}
