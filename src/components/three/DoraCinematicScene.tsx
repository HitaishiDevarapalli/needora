'use client';

import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

const KEYFRAME_CAMERAS: Array<{ pos: [number, number, number]; look: [number, number, number] }> = [
  { pos: [-2.85, 1.55, 4.55], look: [-4.15, 0.9, 2.35] },
  { pos: [1.55, 1.9, 3.35], look: [0, 1.25, 0] },
  { pos: [4.8, 5.1, 5.4], look: [0.35, 0.55, -0.7] },
  { pos: [1.95, 2.55, 2.45], look: [2.4, 1.25, -1.45] },
  { pos: [0.95, 2.25, 1.35], look: [2.5, 1.35, -1.75] },
  { pos: [0.4, 5.9, 8.8], look: [-0.25, 0.85, 0.35] },
];

const CITY_BLOCKS = [
  { id: 'c1', pos: [2.5, 0, -1.75] as [number, number, number], w: 1.08, d: 1.08, h: 1.85, verified: true, winner: true, label: 'Apex Electric & Hardware', metric: 'Verified · 0.8 km' },
  { id: 'c2', pos: [0.85, 0, -2.5] as [number, number, number], w: 0.98, d: 0.98, h: 1.45, verified: true, winner: false, label: 'Nidamanuru Mart', metric: 'Verified · 1.2 km' },
  { id: 'c3', pos: [3.4, 0, -0.25] as [number, number, number], w: 0.92, d: 0.92, h: 1.15, verified: false, winner: false, label: 'Unverified Listing', metric: 'Pending Check' },
  { id: 'b4', pos: [-2.4, 0, -2.2] as [number, number, number], w: 1.02, d: 1.02, h: 1.55, verified: true, winner: false },
  { id: 'b5', pos: [-3.4, 0, -0.5] as [number, number, number], w: 0.88, d: 0.88, h: 1.1, verified: true, winner: false },
  { id: 'b6', pos: [1.9, 0, 1.6] as [number, number, number], w: 0.92, d: 0.92, h: 0.95, verified: false, winner: false },
  { id: 'b7', pos: [-1.4, 0, 1.8] as [number, number, number], w: 0.88, d: 0.88, h: 1.18, verified: false, winner: false },
  { id: 'b8', pos: [-0.8, 0, -3.5] as [number, number, number], w: 1.15, d: 0.96, h: 1.0, verified: false, winner: false },
];

function sampleCamera(progress: number) {
  const scaled = THREE.MathUtils.clamp(progress, 0, 1) * (KEYFRAME_CAMERAS.length - 1);
  const idx = Math.min(KEYFRAME_CAMERAS.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const smooth = localT * localT * (3 - 2 * localT);
  const a = KEYFRAME_CAMERAS[idx];
  const b = KEYFRAME_CAMERAS[idx + 1];
  return {
    pos: new THREE.Vector3().lerpVectors(new THREE.Vector3(...a.pos), new THREE.Vector3(...b.pos), smooth),
    look: new THREE.Vector3().lerpVectors(new THREE.Vector3(...a.look), new THREE.Vector3(...b.look), smooth),
  };
}

function SignalArc({
  start,
  end,
  lift,
  color,
  progressWindow,
  progressRef,
}: {
  start: [number, number, number];
  end: [number, number, number];
  lift: number;
  color: string;
  progressWindow: [number, number];
  progressRef: React.MutableRefObject<number>;
}) {
  const orbRef = useRef<THREE.Mesh>(null);
  const { geom, curve } = useMemo(() => {
    const s = new THREE.Vector3(...start);
    const e = new THREE.Vector3(...end);
    const mid = s.clone().lerp(e, 0.5);
    mid.y += lift;
    const c = new THREE.QuadraticBezierCurve3(s, mid, e);
    return { geom: new THREE.TubeGeometry(c, 42, 0.013, 8, false), curve: c };
  }, [start, end, lift]);

  useFrame(({ clock }) => {
    if (!orbRef.current) return;
    const p = progressRef.current;
    const [wStart, wEnd] = progressWindow;
    const norm = THREE.MathUtils.clamp((p - wStart) / Math.max(0.001, wEnd - wStart), 0, 1);
    const loopT = norm > 0 && norm < 1 ? norm : (clock.getElapsedTime() * 0.32) % 1;
    orbRef.current.position.copy(curve.getPointAt(loopT));
    orbRef.current.visible = p >= wStart - 0.08;
    orbRef.current.scale.setScalar(norm > 0 && norm < 1 ? 1.25 : 0.85);
  });

  return (
    <group>
      <mesh geometry={geom}>
        <meshBasicMaterial color={color} transparent opacity={0.28} />
      </mesh>
      <mesh ref={orbRef}>
        <sphereGeometry args={[0.048, 14, 14]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

function NarrativeStage({
  progressRef,
  activeScene,
}: {
  progressRef: React.MutableRefObject<number>;
  activeScene: number;
}) {
  const lookTargetRef = useRef(new THREE.Vector3(-4.15, 0.9, 2.35));
  const coreGroupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const radarRing1 = useRef<THREE.Mesh>(null);
  const phoneScreenMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ camera, clock }, delta) => {
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const { pos, look } = sampleCamera(p);
    const smoothFactor = 1 - Math.exp(-delta * 5.0);
    camera.position.lerp(pos, smoothFactor);
    lookTargetRef.current.lerp(look, smoothFactor);
    camera.lookAt(lookTargetRef.current);

    const t = clock.getElapsedTime();
    if (coreGroupRef.current) {
      coreGroupRef.current.position.y = 1.28 + Math.sin(t * 1.2) * 0.04;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.35;
      outerRingRef.current.rotation.x = Math.PI / 2.5 + Math.sin(t * 0.3) * 0.08;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y = -t * 0.5;
      innerRingRef.current.rotation.z = Math.PI / 4;
    }
    const radarActive = THREE.MathUtils.smoothstep(p, 0.25, 0.4) * (1 - THREE.MathUtils.smoothstep(p, 0.65, 0.8));
    if (radarRing1.current) {
      const rp = (t * 0.4) % 1;
      const scale = 0.8 + rp * 4.2;
      radarRing1.current.scale.set(scale, scale, 1);
      (radarRing1.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0.05, (1 - rp) * (0.14 + radarActive * 0.26));
    }
    if (phoneScreenMatRef.current) {
      const notifyMix = THREE.MathUtils.smoothstep(p, 0.78, 0.94);
      const col = new THREE.Color('#635BFF').lerp(new THREE.Color('#14B8A6'), notifyMix);
      phoneScreenMatRef.current.emissive.copy(col);
      phoneScreenMatRef.current.emissiveIntensity = 0.8 + notifyMix * 0.45;
    }
  });

  const showValidationCards = activeScene === 3 || activeScene === 4;
  const showNotifyBubble = activeScene === 5;

  return (
    <group>
      {/* Obsidian Studio Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#090E1A" roughness={0.72} metalness={0.28} />
      </mesh>
      <gridHelper args={[18, 28, '#1E293B', '#111827']} position={[0, 0.01, 0]} />

      {/* Boulevard Corridors */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -0.9]}>
        <planeGeometry args={[12, 0.56]} />
        <meshStandardMaterial color="#131C2E" roughness={0.88} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[1.4, 0.02, -0.5]}>
        <planeGeometry args={[10, 0.5]} />
        <meshStandardMaterial color="#131C2E" roughness={0.88} />
      </mesh>

      {/* Hairline Search Radius Ring */}
      <mesh ref={radarRing1} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.96, 0.985, 72]} />
        <meshBasicMaterial color="#818CF8" transparent opacity={0.22} side={THREE.DoubleSide} />
      </mesh>

      {/* SCENE 01: Customer & Device Vignette */}
      <group position={[-4.2, 0, 2.4]} rotation={[0, 0.62, 0]}>
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <cylinderGeometry args={[0.95, 1.05, 0.16, 48]} />
          <meshStandardMaterial color="#131C2E" roughness={0.45} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.68, 0]} castShadow>
          <capsuleGeometry args={[0.24, 0.62, 16, 32]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.32} metalness={0.18} />
        </mesh>
        <mesh position={[0, 1.32, 0]} castShadow>
          <sphereGeometry args={[0.19, 32, 32]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.28} metalness={0.1} />
        </mesh>
        <group position={[0.28, 0.88, 0.34]} rotation={[-0.38, -0.25, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.44, 0.032]} />
            <meshStandardMaterial color="#1E293B" roughness={0.2} metalness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <planeGeometry args={[0.2, 0.38]} />
            <meshStandardMaterial ref={phoneScreenMatRef} color="#E2E8F0" emissive="#635BFF" emissiveIntensity={0.8} roughness={0.12} />
          </mesh>
        </group>

        {showNotifyBubble && (
          <Html distanceFactor={8} position={[0.45, 1.45, 0.3]} center>
            <div className="pointer-events-none w-52 rounded-2xl border border-white/15 bg-[#090E1A]/95 p-3 text-left text-white shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-teal-400">
                <span>Needora Match</span>
                <span>Sample</span>
              </div>
              <p className="mt-1 text-xs font-bold text-white">Apex Electric · 0.8 km</p>
              <p className="mt-0.5 text-[10px] text-slate-400">Verified store · Transparent pricing</p>
            </div>
          </Html>
        )}
      </group>

      {/* SCENE 02: Optical Glass Dora Intelligence Core */}
      <group ref={coreGroupRef} position={[0, 1.28, 0]}>
        <mesh castShadow>
          <icosahedronGeometry args={[0.52, 2]} />
          <meshPhysicalMaterial
            color="#E2E8F0"
            emissive="#4F46E5"
            emissiveIntensity={0.22}
            roughness={0.06}
            metalness={0.1}
            transmission={0.78}
            ior={1.52}
            thickness={1.1}
          />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color="#14B8A6" emissive="#14B8A6" emissiveIntensity={0.9} roughness={0.2} />
        </mesh>
        <mesh ref={outerRingRef}>
          <torusGeometry args={[0.85, 0.016, 16, 72]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.25} metalness={0.85} />
        </mesh>
        <mesh ref={innerRingRef}>
          <torusGeometry args={[0.68, 0.014, 16, 64]} />
          <meshStandardMaterial color="#635BFF" emissive="#635BFF" emissiveIntensity={0.45} roughness={0.25} />
        </mesh>
      </group>

      {/* SCENES 03-05: Multi-Tier Architectural City Buildings */}
      {CITY_BLOCKS.map((b) => {
        const isHighlighted = b.winner && activeScene >= 3;
        const isMuted = activeScene === 4 && !b.winner;
        const glassColor = b.winner ? '#2DD4BF' : b.verified ? '#818CF8' : '#475569';
        const bodyColor = isMuted ? '#0F172A' : '#1E293B';

        return (
          <group key={b.id} position={b.pos}>
            <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
              <boxGeometry args={[b.w + 0.12, 0.2, b.d + 0.12]} />
              <meshStandardMaterial color="#0F172A" roughness={0.6} metalness={0.35} />
            </mesh>
            <mesh position={[0, 0.2 + (b.h - 0.2) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[b.w, b.h - 0.2, b.d]} />
              <meshStandardMaterial
                color={bodyColor}
                roughness={0.38}
                metalness={0.45}
                emissive={isHighlighted ? '#14B8A6' : '#000000'}
                emissiveIntensity={isHighlighted ? 0.1 : 0}
              />
            </mesh>
            {/* Mid-height architectural glass band */}
            <mesh position={[0, b.h * 0.55, 0]}>
              <boxGeometry args={[b.w + 0.015, 0.075, b.d + 0.015]} />
              <meshStandardMaterial color={glassColor} emissive={glassColor} emissiveIntensity={isMuted ? 0.1 : 0.4} roughness={0.18} metalness={0.75} />
            </mesh>
            {/* Rooftop crown trim */}
            <mesh position={[0, b.h + 0.04, 0]} castShadow>
              <boxGeometry args={[b.w * 0.65, 0.08, b.d * 0.65]} />
              <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.6} />
            </mesh>

            {showValidationCards && b.label && (
              <Html distanceFactor={8} position={[0, b.h + 0.42, 0]} center>
                <div
                  className={`pointer-events-none whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-left shadow-xl backdrop-blur-md transition-all ${
                    b.winner
                      ? 'border-teal-400/70 bg-[#090E1A]/95 text-white'
                      : b.verified
                        ? 'border-indigo-400/50 bg-[#090E1A]/90 text-slate-100'
                        : 'border-slate-600/60 bg-[#111827]/90 text-slate-400'
                  }`}
                >
                  <div className="text-[10px] font-bold">{b.label}</div>
                  <div className="text-[9px] font-medium opacity-80">{b.metric}</div>
                </div>
              </Html>
            )}
          </group>
        );
      })}

      <SignalArc start={[-3.9, 1.0, 2.6]} end={[0, 1.28, 0]} lift={1.35} color="#818CF8" progressWindow={[0.04, 0.24]} progressRef={progressRef} />
      <SignalArc start={[0, 1.28, 0]} end={[2.5, 1.85, -1.75]} lift={1.25} color="#2DD4BF" progressWindow={[0.32, 0.56]} progressRef={progressRef} />
      <SignalArc start={[2.5, 1.85, -1.75]} end={[-3.9, 1.0, 2.6]} lift={2.2} color="#2DD4BF" progressWindow={[0.78, 0.96]} progressRef={progressRef} />

      <ContactShadows position={[0, 0, 0]} opacity={0.42} scale={16} blur={2.4} far={4} />
    </group>
  );
}

export default function DoraCinematicScene({
  progressRef,
  activeScene,
}: {
  progressRef: React.MutableRefObject<number>;
  activeScene: number;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [-2.85, 1.55, 4.55], fov: 40, near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#090E1A']} />
      <fog attach="fog" args={['#090E1A', 12, 24]} />
      <ambientLight intensity={0.48} />
      <directionalLight position={[6, 9, 6]} intensity={1.55} color="#F8FAFC" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <pointLight position={[-4, 3, 2]} intensity={0.85} color="#635BFF" />
      <pointLight position={[3, 3, -2]} intensity={0.75} color="#14B8A6" />

      <Environment resolution={128}>
        <Lightformer form="rect" intensity={1.8} position={[0, 6, 3]} scale={[8, 2, 1]} color="#F8FAFC" />
        <Lightformer form="circle" intensity={0.9} position={[-6, 3, 2]} scale={[3, 3, 1]} color="#818CF8" />
        <Lightformer form="circle" intensity={0.8} position={[6, 3, -2]} scale={[3, 3, 1]} color="#2DD4BF" />
      </Environment>

      <NarrativeStage progressRef={progressRef} activeScene={activeScene} />
    </Canvas>
  );
}
