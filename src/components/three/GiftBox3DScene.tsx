'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';

interface GiftBoxRigProps {
  opened: boolean;
  sequenceKey: number;
}

function ParticleBurst({ active, sequenceKey }: { active: boolean; sequenceKey: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(0);

  const particles = useMemo(() => {
    const colors = ['#FBBF24', '#FF6B1A', '#FFFFFF', '#38BDF8', '#F472B6', '#34D399'];
    return Array.from({ length: 24 }, (_, idx) => {
      const angle = (idx / 24) * Math.PI * 2 + (idx % 3) * 0.2;
      const radius = 1.05 + (idx % 4) * 0.35;
      const height = 0.9 + (idx % 5) * 0.28;
      return {
        id: idx,
        color: colors[idx % colors.length],
        dirX: Math.cos(angle) * radius,
        dirY: height,
        dirZ: Math.sin(angle) * radius * 0.7,
        scale: 0.055 + (idx % 3) * 0.025,
        spinSpeed: (idx % 2 === 0 ? 1 : -1) * (1.8 + (idx % 3) * 0.6),
      };
    });
  }, []);

  useEffect(() => {
    progressRef.current = 0;
  }, [sequenceKey, active]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    if (active) {
      progressRef.current = THREE.MathUtils.lerp(progressRef.current, 1, Math.min(delta * 3.2, 0.14));
    } else {
      progressRef.current = THREE.MathUtils.lerp(progressRef.current, 0, Math.min(delta * 4, 0.2));
    }

    const p = progressRef.current;
    groupRef.current.children.forEach((child, idx) => {
      const data = particles[idx];
      if (!data) return;
      const floatWave = Math.sin(t * 2.2 + idx) * 0.08 * p;
      child.position.set(data.dirX * p, data.dirY * p + floatWave, data.dirZ * p);
      child.rotation.x = t * data.spinSpeed;
      child.rotation.y = t * data.spinSpeed * 0.7;
      const s = data.scale * p;
      child.scale.set(s, s, s);
    });
  });

  return (
    <group ref={groupRef} position={[0, 0.25, 0]}>
      {particles.map((p) => (
        <mesh key={p.id}>
          {p.id % 2 === 0 ? (
            <octahedronGeometry args={[1, 0]} />
          ) : (
            <boxGeometry args={[1.4, 0.9, 0.25]} />
          )}
          <meshStandardMaterial
            color={p.color}
            emissive={p.color}
            emissiveIntensity={0.45}
            roughness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
}

function EmergingPassCards({ active }: { active: boolean }) {
  const passGroupRef = useRef<THREE.Group>(null);
  const emergeRef = useRef(0);

  useFrame((state, delta) => {
    if (!passGroupRef.current) return;
    const target = active ? 1 : 0;
    emergeRef.current = THREE.MathUtils.lerp(emergeRef.current, target, Math.min(delta * 2.6, 0.12));
    const p = emergeRef.current;
    const t = state.clock.elapsedTime;

    passGroupRef.current.position.y = THREE.MathUtils.lerp(-0.15, 0.85, p) + Math.sin(t * 2) * 0.07 * p;
    passGroupRef.current.scale.setScalar(0.15 + p * 0.85);
    passGroupRef.current.visible = p > 0.06;
  });

  return (
    <group ref={passGroupRef}>
      {/* Floating All-Access Event Ticket Card */}
      <group position={[-0.7, 0.1, 0.35]} rotation={[0.05, 0.22, -0.14]}>
        <RoundedBox args={[0.92, 0.44, 0.06]} radius={0.05} smoothness={3}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.25} />
        </RoundedBox>
        <RoundedBox args={[0.82, 0.12, 0.07]} position={[0, 0.08, 0.01]} radius={0.02}>
          <meshStandardMaterial color="#FF6B1A" emissive="#FF6B1A" emissiveIntensity={0.2} />
        </RoundedBox>
        <Text
          position={[0, -0.08, 0.04]}
          fontSize={0.085}
          color="#0D1B3E"
          anchorX="center"
          anchorY="middle"
        >
          ALL ACCESS
        </Text>
      </group>

      {/* Floating Golden Offer Medallion */}
      <group position={[0.75, 0.22, 0.25]} rotation={[0.1, -0.3, 0.18]}>
        <RoundedBox args={[0.78, 0.38, 0.06]} radius={0.05} smoothness={3}>
          <meshStandardMaterial color="#0D1B3E" roughness={0.2} />
        </RoundedBox>
        <Text
          position={[0, 0, 0.04]}
          fontSize={0.09}
          color="#FBBF24"
          anchorX="center"
          anchorY="middle"
        >
          LOCAL VIP
        </Text>
      </group>
    </group>
  );
}

function InteractiveGiftBox({ opened, sequenceKey }: GiftBoxRigProps) {
  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const bowRef = useRef<THREE.Group>(null);
  const glowLightRef = useRef<THREE.PointLight>(null);
  const glowSphereRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (rootRef.current) {
      // Steps 2 & 9: gentle continuous floating + subtle turntable sway
      rootRef.current.position.y = -0.35 + Math.sin(t * 2.1) * 0.11;
      rootRef.current.rotation.y = -0.38 + Math.sin(t * 0.85) * 0.14;
    }

    if (bowRef.current) {
      // Step 3: satin ribbon bow moves gently with float motion
      bowRef.current.rotation.z = Math.sin(t * 2.8) * 0.09;
    }

    if (lidRef.current) {
      // Step 5: smooth hinge rotation to open the lid
      const targetAngle = opened ? -1.18 : 0;
      lidRef.current.rotation.x = THREE.MathUtils.lerp(
        lidRef.current.rotation.x,
        targetAngle,
        Math.min(delta * 3.4, 0.14)
      );
    }

    if (glowLightRef.current) {
      // Step 4 & 6: warm golden light emerges when triggered
      const targetIntensity = opened ? 5.5 + Math.sin(t * 4) * 0.8 : 0.6;
      glowLightRef.current.intensity = THREE.MathUtils.lerp(
        glowLightRef.current.intensity,
        targetIntensity,
        Math.min(delta * 3.5, 0.15)
      );
    }

    if (glowSphereRef.current) {
      const targetScale = opened ? 0.56 + Math.sin(t * 3.5) * 0.05 : 0.05;
      glowSphereRef.current.scale.setScalar(
        THREE.MathUtils.lerp(glowSphereRef.current.scale.x, targetScale, Math.min(delta * 4, 0.18))
      );
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.35, 0]} scale={1.12}>
      {/* Box Base */}
      <RoundedBox args={[1.38, 1.05, 1.38]} radius={0.08} smoothness={4}>
        <meshStandardMaterial color="#FFA73B" roughness={0.32} metalness={0.14} />
      </RoundedBox>

      {/* Vertical Satin Ribbons on Box Base */}
      <RoundedBox args={[0.24, 1.07, 1.41]} radius={0.02}>
        <meshStandardMaterial color="#FF5722" roughness={0.22} metalness={0.2} />
      </RoundedBox>
      <RoundedBox args={[1.41, 1.07, 0.24]} radius={0.02}>
        <meshStandardMaterial color="#FF5722" roughness={0.22} metalness={0.2} />
      </RoundedBox>

      {/* Golden Interior Glow Core */}
      <pointLight ref={glowLightRef} position={[0, 0.55, 0]} color="#FDE047" distance={4.5} intensity={0.6} />
      <mesh ref={glowSphereRef} position={[0, 0.42, 0]}>
        <sphereGeometry args={[0.65, 24, 24]} />
        <meshBasicMaterial color="#FDE047" transparent opacity={0.58} />
      </mesh>

      {/* Hinged Lid (pivot placed cleanly at rear top edge z = -0.72, y = 0.52) */}
      <group ref={lidRef} position={[0, 0.52, -0.72]}>
        <group position={[0, 0.14, 0.72]}>
          <RoundedBox args={[1.5, 0.28, 1.5]} radius={0.07} smoothness={4}>
            <meshStandardMaterial color="#FFB347" roughness={0.28} metalness={0.16} />
          </RoundedBox>
          <RoundedBox args={[0.26, 0.3, 1.53]} radius={0.02}>
            <meshStandardMaterial color="#FF5722" roughness={0.22} metalness={0.2} />
          </RoundedBox>
          <RoundedBox args={[1.53, 0.3, 0.26]} radius={0.02}>
            <meshStandardMaterial color="#FF5722" roughness={0.22} metalness={0.2} />
          </RoundedBox>

          {/* Satin Bow */}
          <group ref={bowRef} position={[0, 0.24, 0]}>
            <mesh position={[-0.22, 0.05, 0]} rotation={[0.25, 0.2, 0.55]}>
              <torusGeometry args={[0.2, 0.055, 14, 28]} />
              <meshStandardMaterial color="#FF4D1A" roughness={0.22} metalness={0.25} />
            </mesh>
            <mesh position={[0.22, 0.05, 0]} rotation={[0.25, -0.2, -0.55]}>
              <torusGeometry args={[0.2, 0.055, 14, 28]} />
              <meshStandardMaterial color="#FF4D1A" roughness={0.22} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <sphereGeometry args={[0.11, 18, 18]} />
              <meshStandardMaterial color="#E63E11" roughness={0.2} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Steps 7 & 8: Stars, Confetti Burst & Emerging Event Pass Cards */}
      <ParticleBurst active={opened} sequenceKey={sequenceKey} />
      <EmergingPassCards active={opened} />
    </group>
  );
}

export default function GiftBox3DScene({ opened, sequenceKey }: GiftBoxRigProps) {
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
        <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-amber-400 to-brand-500 shadow-glow flex items-center justify-center text-white text-4xl">
          🎁
        </div>
      </div>
    );
  }

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.9, 4.3], fov: 38 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 6, 5]} intensity={1.35} color="#FFF7ED" />
      <directionalLight position={[-4, 2, -3]} intensity={0.45} color="#FDE68A" />
      <InteractiveGiftBox opened={opened} sequenceKey={sequenceKey} />
    </Canvas>
  );
}
