'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Float, Html, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

interface BuildingSpec {
  id: string;
  pos: [number, number, number];
  width: number;
  depth: number;
  height: number;
  bodyColor: string;
  glassColor: string;
  hasPenthouse?: boolean;
  districtTag?: string;
}

const ARCHITECTURAL_BUILDINGS: BuildingSpec[] = [
  { id: 't1', pos: [-2.35, 0, -1.65], width: 1.08, depth: 1.02, height: 2.1, bodyColor: '#1E293B', glassColor: '#94A3B8', hasPenthouse: true, districtTag: 'Retail District' },
  { id: 't2', pos: [-0.95, 0, -2.15], width: 1.25, depth: 1.1, height: 2.85, bodyColor: '#172033', glassColor: '#CBD5E1', hasPenthouse: true },
  { id: 't3', pos: [1.15, 0, -1.95], width: 1.18, depth: 1.12, height: 3.15, bodyColor: '#1E293B', glassColor: '#A5B4FC', hasPenthouse: true, districtTag: 'Verified Hub' },
  { id: 't4', pos: [2.55, 0, -1.15], width: 0.96, depth: 0.96, height: 1.85, bodyColor: '#162032', glassColor: '#94A3B8', districtTag: 'Services' },
  { id: 't5', pos: [-2.55, 0, 0.55], width: 0.92, depth: 0.92, height: 1.35, bodyColor: '#172033', glassColor: '#64748B' },
  { id: 't6', pos: [-1.15, 0, 1.55], width: 1.05, depth: 0.95, height: 1.55, bodyColor: '#1E293B', glassColor: '#CBD5E1', hasPenthouse: true },
  { id: 't7', pos: [1.35, 0, 1.45], width: 1.02, depth: 1.0, height: 1.65, bodyColor: '#172033', glassColor: '#94A3B8' },
  { id: 't8', pos: [2.6, 0, 0.9], width: 0.88, depth: 0.9, height: 1.25, bodyColor: '#162032', glassColor: '#64748B' },
  { id: 't9', pos: [-2.15, 0, 2.25], width: 0.86, depth: 0.86, height: 1.05, bodyColor: '#1E293B', glassColor: '#94A3B8' },
  { id: 't10', pos: [2.1, 0, -2.75], width: 0.9, depth: 0.9, height: 1.2, bodyColor: '#162032', glassColor: '#64748B' },
];

const SPATIAL_ROUTES = [
  { start: [0, 1.55, 0] as [number, number, number], end: [-2.35, 2.25, -1.65] as [number, number, number], color: '#818CF8', phase: 0.0 },
  { start: [0, 1.55, 0] as [number, number, number], end: [1.15, 3.25, -1.95] as [number, number, number], color: '#2DD4BF', phase: 0.35 },
  { start: [0, 1.55, 0] as [number, number, number], end: [2.55, 1.98, -1.15] as [number, number, number], color: '#818CF8', phase: 0.7 },
];

function ArchitecturalBuilding({ b }: { b: BuildingSpec }) {
  const podiumH = 0.22;
  const mainH = b.height - podiumH;
  const windowRows = Math.max(2, Math.floor(mainH / 0.42));

  return (
    <group position={[b.pos[0], 0.04, b.pos[2]]}>
      {/* Grounded Podium Plinth */}
      <mesh position={[0, podiumH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[b.width + 0.14, podiumH, b.depth + 0.14]} />
        <meshStandardMaterial color="#0F172A" roughness={0.62} metalness={0.35} />
      </mesh>

      {/* Main Architectural Tower */}
      <mesh position={[0, podiumH + mainH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[b.width, mainH, b.depth]} />
        <meshStandardMaterial color={b.bodyColor} roughness={0.38} metalness={0.45} />
      </mesh>

      {/* Horizontal Glazing Ribbon Floors */}
      {Array.from({ length: windowRows }).map((_, idx) => {
        const y = podiumH + 0.28 + idx * 0.42;
        return (
          <mesh key={idx} position={[0, y, 0]}>
            <boxGeometry args={[b.width + 0.015, 0.075, b.depth + 0.015]} />
            <meshStandardMaterial
              color={b.glassColor}
              emissive={b.glassColor}
              emissiveIntensity={idx % 2 === 0 ? 0.35 : 0.16}
              roughness={0.18}
              metalness={0.75}
            />
          </mesh>
        );
      })}

      {/* Stepped Rooftop Crown */}
      {b.hasPenthouse && (
        <mesh position={[0, b.height + 0.11, 0]} castShadow>
          <boxGeometry args={[b.width * 0.58, 0.22, b.depth * 0.58]} />
          <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.55} />
        </mesh>
      )}
    </group>
  );
}

function OpticalSignalArc({
  start,
  end,
  color,
  phase,
}: {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  phase: number;
}) {
  const pulseRef = useRef<THREE.Mesh>(null);

  const { tubeGeom, curve } = useMemo(() => {
    const s = new THREE.Vector3(...start);
    const e = new THREE.Vector3(...end);
    const mid = s.clone().lerp(e, 0.5);
    mid.y += 0.9;
    const c = new THREE.QuadraticBezierCurve3(s, mid, e);
    return {
      tubeGeom: new THREE.TubeGeometry(c, 40, 0.011, 8, false),
      curve: c,
    };
  }, [start, end]);

  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const t = ((clock.getElapsedTime() * 0.28 + phase) % 1 + 1) % 1;
    pulseRef.current.position.copy(curve.getPointAt(t));
  });

  return (
    <group>
      <mesh geometry={tubeGeom}>
        <meshBasicMaterial color={color} transparent opacity={0.28} />
      </mesh>
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.04, 14, 14]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

function ArchitecturalDiorama({ pointerOffset }: { pointerOffset: { x: number; y: number } }) {
  const groupRef = useRef<THREE.Group>(null);
  const scanRingRef = useRef<THREE.Mesh>(null);
  const gimbalRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      const targetRotY = -0.42 + pointerOffset.x * 0.14 + Math.sin(t * 0.18) * 0.03;
      const targetRotX = 0.06 + pointerOffset.y * 0.05;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, Math.min(1, delta * 3));
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, Math.min(1, delta * 3));
    }
    if (gimbalRef.current) {
      gimbalRef.current.rotation.z = t * 0.35;
    }
    if (scanRingRef.current) {
      const pulse = (t * 0.3) % 1;
      const scale = 0.7 + pulse * 3.4;
      scanRingRef.current.scale.set(scale, scale, 1);
      (scanRingRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - pulse) * 0.32);
    }
  });

  return (
    <group ref={groupRef} position={[0.1, -0.95, 0]} rotation={[0.06, -0.42, 0]}>
      {/* Machined Anodized City Plinth */}
      <mesh rotation={[0, 0, 0]} position={[0, -0.06, 0]} receiveShadow>
        <cylinderGeometry args={[4.45, 4.58, 0.2, 72]} />
        <meshStandardMaterial color="#090E1A" roughness={0.55} metalness={0.42} />
      </mesh>
      <mesh rotation={[0, 0, 0]} position={[0, 0.042, 0]}>
        <ringGeometry args={[4.41, 4.46, 72]} />
        <meshBasicMaterial color="#334155" side={THREE.DoubleSide} />
      </mesh>

      {/* Architectural Coordinate Grid */}
      <gridHelper args={[7.4, 18, '#1E293B', '#131C2E']} position={[0, 0.045, 0]} />

      {/* Boulevard Intersections */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.048, -0.35]}>
        <planeGeometry args={[7.1, 0.56]} />
        <meshStandardMaterial color="#111827" roughness={0.85} metalness={0.12} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0.05, 0.049, 0]}>
        <planeGeometry args={[6.8, 0.52]} />
        <meshStandardMaterial color="#111827" roughness={0.85} metalness={0.12} />
      </mesh>

      {/* Crisp Hairline Radar Pulse */}
      <mesh ref={scanRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]}>
        <ringGeometry args={[0.96, 0.99, 72]} />
        <meshBasicMaterial color="#635BFF" transparent opacity={0.28} side={THREE.DoubleSide} />
      </mesh>

      {/* Detailed Multi-Tiered City Buildings */}
      {ARCHITECTURAL_BUILDINGS.map((b) => (
        <ArchitecturalBuilding key={b.id} b={b} />
      ))}

      {/* Central Precision Glass Needora Meridian Core */}
      <Float speed={1.5} rotationIntensity={0.15} floatIntensity={0.18}>
        <group position={[0, 1.55, 0]}>
          <mesh castShadow>
            <octahedronGeometry args={[0.42, 0]} />
            <meshPhysicalMaterial
              color="#E2E8F0"
              emissive="#635BFF"
              emissiveIntensity={0.28}
              roughness={0.08}
              metalness={0.15}
              transmission={0.76}
              ior={1.52}
              thickness={0.95}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.14, 24, 24]} />
            <meshStandardMaterial color="#14B8A6" emissive="#14B8A6" emissiveIntensity={0.9} roughness={0.2} />
          </mesh>
          <mesh ref={gimbalRef} rotation={[Math.PI / 2.5, 0.3, 0]}>
            <torusGeometry args={[0.64, 0.015, 16, 72]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.25} metalness={0.85} />
          </mesh>
        </group>
      </Float>

      {/* Optical Discovery Routes & Micro District Labels */}
      {SPATIAL_ROUTES.map((route, i) => (
        <OpticalSignalArc key={i} start={route.start} end={route.end} color={route.color} phase={route.phase} />
      ))}

      {ARCHITECTURAL_BUILDINGS.filter((b) => b.districtTag).map((b) => (
        <Html key={b.id} distanceFactor={8.5} position={[b.pos[0], b.height + 0.42, b.pos[2]]} center>
          <div className="pointer-events-none select-none whitespace-nowrap rounded-lg border border-white/15 bg-[#090E1A]/90 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-slate-200 shadow-lg backdrop-blur-md">
            {b.districtTag}
          </div>
        </Html>
      ))}
    </group>
  );
}

export default function HeroCity3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [canWebGL, setCanWebGL] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);

    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!gl) setCanWebGL(false);
    } catch {
      setCanWebGL(false);
    }

    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return () => mq.removeEventListener?.('change', onChange);
    }
    const io = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      mq.removeEventListener?.('change', onChange);
    };
  }, []);

  const showStaticFallback = !canWebGL || reducedMotion;

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden rounded-[26px] border border-[#0F172A]/12 bg-[#090E1A] shadow-[0_30px_70px_-22px_rgba(11,17,32,0.28)]"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        setPointerOffset({ x, y });
      }}
      aria-label="Interactive 3D architectural neighbourhood discovery diorama"
    >
      {showStaticFallback ? (
        <div className="flex h-full min-h-[360px] flex-col justify-between bg-gradient-to-br from-[#090E1A] via-[#111827] to-[#172033] p-8">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
            <span>Spatial Discovery Mesh</span>
            <span className="text-[#14B8A6]">Architectural Mode</span>
          </div>
          <div className="grid grid-cols-3 gap-3 my-auto py-8">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Retail</div>
              <div className="mt-1.5 text-sm font-semibold text-white">Local Stores</div>
            </div>
            <div className="rounded-2xl border border-[#635BFF]/40 bg-[#635BFF]/10 p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">Core</div>
              <div className="mt-1.5 text-sm font-semibold text-white">Dora Intent</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Specialists</div>
              <div className="mt-1.5 text-sm font-semibold text-white">Service Pros</div>
            </div>
          </div>
          <div className="text-[11px] text-slate-400">Illustrative spatial discovery view</div>
        </div>
      ) : (
        <Canvas
          shadows
          dpr={[1, 2]}
          frameloop={inView ? 'always' : 'demand'}
          camera={{ position: [4.6, 4.1, 6.2], fov: 36, near: 0.1, far: 45 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#090E1A']} />
          <fog attach="fog" args={['#090E1A', 9.5, 22]} />
          <ambientLight intensity={0.48} />
          <directionalLight
            position={[6, 9, 5]}
            intensity={1.65}
            color="#F8FAFC"
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />
          <pointLight position={[-4, 3.5, 3]} intensity={0.85} color="#635BFF" />
          <pointLight position={[3, 2.5, -2]} intensity={0.75} color="#14B8A6" />

          <Environment resolution={128}>
            <Lightformer form="rect" intensity={1.8} position={[0, 6, 3]} scale={[8, 2, 1]} color="#F8FAFC" />
            <Lightformer form="circle" intensity={0.9} position={[-6, 2.5, 1]} scale={[3, 3, 1]} color="#818CF8" />
            <Lightformer form="circle" intensity={0.75} position={[5, 2.5, -2]} scale={[3, 3, 1]} color="#2DD4BF" />
          </Environment>

          <ArchitecturalDiorama pointerOffset={pointerOffset} />
          <ContactShadows position={[0, -0.94, 0]} opacity={0.45} scale={12} blur={2.4} far={4} />
        </Canvas>
      )}

      {/* Precision Telemetry Caption Strip */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#090E1A]/85 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-200">
          <span className="h-1.5 w-1.5 rounded-full bg-[#14B8A6]" />
          <span>Interactive Architectural Discovery Map</span>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Illustrative Preview
        </span>
      </div>
    </div>
  );
}
