'use client';

import React, { forwardRef, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

const AFFORDABLE_PATH = new THREE.CubicBezierCurve3(
  new THREE.Vector3(0, 0.075, 1.9),
  new THREE.Vector3(-0.1, 0.075, 0.8),
  new THREE.Vector3(-2.1, 0.075, 1),
  new THREE.Vector3(-2.15, 0.075, -0.35)
);

const PREMIUM_PATH = new THREE.CubicBezierCurve3(
  new THREE.Vector3(0, 0.075, 1.9),
  new THREE.Vector3(0.1, 0.075, 0.8),
  new THREE.Vector3(2.15, 0.075, 1),
  new THREE.Vector3(2.15, 0.075, -0.35)
);

type BuildingSpec = [number, number, number, number, number];

const BUILDINGS: BuildingSpec[] = [
  [-2.65, -1.65, 0.7, 0.62, 0.62],
  [-1.6, -1.65, 1.12, 0.65, 0.65],
  [-0.55, -1.7, 0.8, 0.62, 0.7],
  [0.55, -1.7, 1.45, 0.65, 0.68],
  [1.65, -1.7, 1.8, 0.65, 0.7],
  [2.65, -1.65, 1.05, 0.6, 0.6],
  [-2.6, -0.25, 0.66, 0.7, 0.65],
  [2.6, -0.25, 1.15, 0.72, 0.65],
  [-2.65, 1.3, 0.65, 0.62, 0.65],
  [-1.5, 1.45, 0.9, 0.65, 0.65],
  [1.5, 1.45, 0.7, 0.65, 0.65],
  [2.65, 1.3, 0.9, 0.62, 0.65],
  [-0.75, -0.45, 0.55, 0.5, 0.5],
  [0.6, -0.45, 0.65, 0.5, 0.5],
];

const CAMERA_POSITIONS = [
  [0, 1.2, 6.6],
  [3.5, 3.8, 7.8],
  [4.1, 5.2, 7.6],
  [3.3, 5.8, 7.8],
  [3.5, 3.9, 6.8],
  [0.5, 1.5, 6.4],
  [0, 1.8, 6.5],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

const CAMERA_TARGETS = [
  [0, 0.25, 0],
  [0, 0.1, 0],
  [0, -0.2, 0],
  [0, -0.35, 0],
  [-0.4, -0.05, 0],
  [0, 0.3, 0],
  [0, 0.25, 0],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div
          data-scene-fallback="true"
          className="absolute inset-0 grid place-items-center p-12 text-center text-xs text-[#DAE7C7]"
        >
          <span>
            3D viewing is unavailable on this device.
            <br />
            Use the scene controls to explore the complete walkthrough.
          </span>
        </div>
      );
    }
    return this.props.children;
  }
}

const NeedoraPin = forwardRef<THREE.Group, { scale?: number }>(function NeedoraPin(
  { scale = 1 },
  ref
) {
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.65);
    s.bezierCurveTo(-0.1, -0.55, -0.52, -0.12, -0.52, 0.22);
    s.bezierCurveTo(-0.52, 0.91, 0.52, 0.91, 0.52, 0.22);
    s.bezierCurveTo(0.52, -0.12, 0.1, -0.55, 0, -0.65);
    const hole = new THREE.Path();
    hole.absarc(0, 0.28, 0.195, 0, 2 * Math.PI, true);
    s.holes.push(hole);
    return s;
  }, []);

  return (
    <group ref={ref} scale={scale}>
      <mesh castShadow>
        <extrudeGeometry
          args={[
            shape,
            {
              depth: 0.16,
              bevelEnabled: true,
              bevelSegments: 4,
              steps: 1,
              bevelSize: 0.025,
              bevelThickness: 0.025,
              curveSegments: 32,
            },
          ]}
        />
        <meshPhysicalMaterial
          color="#b6e7be"
          metalness={0.7}
          roughness={0.17}
          clearcoat={1}
          clearcoatRoughness={0.1}
          emissive="#3e9f79"
          emissiveIntensity={0.22}
        />
      </mesh>
      <pointLight color="#9af1c2" intensity={2.2} distance={3} />
    </group>
  );
});

function BuildingWindows() {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const windows = useMemo(
    () =>
      BUILDINGS.flatMap(([bx, bz, bh, bw, bd], bIndex) =>
        Array.from({ length: Math.max(1, Math.floor(bh / 0.24)) }, (_, floor) =>
          [0, 1].flatMap((col) => [
            {
              x: bx - 0.2 * bw + col * bw * 0.4,
              y: 0.22 + 0.23 * floor,
              z: bz + bd / 2 + 0.008,
              rotation: 0,
              color: (bIndex + floor + col) % 4 === 0 ? '#8fa7d2' : '#dce9bf',
            },
            {
              x: bx + bw / 2 + 0.008,
              y: 0.22 + 0.23 * floor,
              z: bz - 0.2 * bd + col * bd * 0.4,
              rotation: Math.PI / 2,
              color: '#a2d5c5',
            },
          ])
        ).flat()
      ),
    []
  );

  useLayoutEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();
    windows.forEach((win, index) => {
      dummy.position.set(win.x, win.y, win.z);
      dummy.rotation.set(0, win.rotation, 0);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(index, dummy.matrix);
      meshRef.current!.setColorAt(index, new THREE.Color(win.color));
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  }, [windows]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, windows.length]}>
      <planeGeometry args={[0.1, 0.09]} />
      <meshStandardMaterial
        color="white"
        emissive="white"
        emissiveIntensity={0.28}
        roughness={0.3}
      />
    </instancedMesh>
  );
}

function CityBuilding({
  data,
  index,
  stage,
}: {
  data: BuildingSpec;
  index: number;
  stage: number;
}) {
  const [x, z, height, width, depth] = data;
  const highlighted = stage === 4 && index === 6;

  return (
    <group position={[x, 0, z]}>
      <RoundedBox
        args={[width, height, depth]}
        radius={0.035}
        smoothness={2}
        position={[0, height / 2 + 0.08, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color={highlighted ? '#75b493' : index % 3 === 0 ? '#3c5f58' : '#274941'}
          metalness={0.5}
          roughness={0.28}
          clearcoat={0.5}
        />
      </RoundedBox>
      <mesh position={[0, height + 0.095, 0]}>
        <boxGeometry args={[width + 0.035, 0.045, depth + 0.035]} />
        <meshStandardMaterial
          color={highlighted ? '#e3f7c4' : index === 7 ? '#b5afd2' : '#718f81'}
          metalness={0.55}
          roughness={0.3}
          emissive={highlighted ? '#98d9ac' : '#000000'}
          emissiveIntensity={0.35}
        />
      </mesh>
      {(index === 6 || index === 7) && (
        <>
          <mesh position={[0, 0.28, depth / 2 + 0.13]} rotation={[-0.14, 0, 0]}>
            <boxGeometry args={[width + 0.12, 0.07, 0.33]} />
            <meshStandardMaterial
              color={index === 6 ? '#99cfa4' : '#a3a1c3'}
              metalness={0.28}
              roughness={0.35}
            />
          </mesh>
          <mesh position={[0, 0.15, depth / 2 + 0.006]}>
            <planeGeometry args={[0.2, 0.27]} />
            <meshPhysicalMaterial color="#c1d8cd" metalness={0.6} roughness={0.1} />
          </mesh>
        </>
      )}
    </group>
  );
}

function RadarRings({
  active,
  selected,
  reducedMotion,
}: {
  active: boolean;
  selected: boolean;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const elapsedRef = useRef(0);

  useFrame((_, delta) => {
    elapsedRef.current += Math.min(delta, 0.05);
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, idx) => {
      const progress = reducedMotion ? 0.42 : (0.19 * elapsedRef.current + 0.32 * idx) % 1;
      child.scale.setScalar(selected ? 0.35 + 0.75 * progress : 0.3 + 3.3 * progress);
      const mesh = child as THREE.Mesh;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = active ? (1 - progress) * 0.28 : 0;
    });
  });

  return (
    <group ref={groupRef} position={selected ? [-2.6, 0.075, -0.25] : [0, 0.075, 1.65]}>
      {[0, 1, 2].map((idx) => (
        <mesh key={idx} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.96, 1, 80]} />
          <meshBasicMaterial
            color="#b6edc3"
            transparent
            opacity={0}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}

function CityBoard({ stage, reducedMotion }: { stage: number; reducedMotion: boolean }) {
  return (
    <>
      <RoundedBox
        args={[7, 0.16, 5.4]}
        radius={0.15}
        smoothness={3}
        position={[0, -0.12, 0]}
        receiveShadow
      >
        <meshPhysicalMaterial color="#0e2d25" roughness={0.38} metalness={0.42} />
      </RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, 0]}>
        <planeGeometry args={[6.65, 5.05]} />
        <meshStandardMaterial color="#173b30" metalness={0.2} roughness={0.65} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0.65]}>
        <planeGeometry args={[6.5, 0.4]} />
        <meshStandardMaterial color="#071c19" roughness={0.7} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, -0.85]}>
        <planeGeometry args={[6.5, 0.4]} />
        <meshStandardMaterial color="#071c19" roughness={0.7} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        <planeGeometry args={[0.38, 5]} />
        <meshStandardMaterial color="#071c19" roughness={0.7} />
      </mesh>
      {[-3, -2.3, -1.6, -0.9, 0.9, 1.6, 2.3, 3].map((x) => (
        <group key={x}>
          {[0.65, -0.85].map((z) => (
            <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, z]}>
              <planeGeometry args={[0.25, 0.018]} />
              <meshBasicMaterial color="#94b7a1" transparent opacity={0.4} />
            </mesh>
          ))}
        </group>
      ))}
      {BUILDINGS.map((data, index) => (
        <CityBuilding key={index} data={data} index={index} stage={stage} />
      ))}
      <BuildingWindows />
      {[AFFORDABLE_PATH, PREMIUM_PATH].map((curve, idx) => (
        <group key={idx}>
          <mesh>
            <tubeGeometry args={[curve, 64, 0.13, 6, false]} />
            <meshStandardMaterial color="#09251e" roughness={0.8} />
          </mesh>
          <mesh>
            <tubeGeometry args={[curve, 64, 0.018, 8, false]} />
            <meshStandardMaterial
              color={idx === 0 ? '#b4edba' : '#aaa6e3'}
              emissive={idx === 0 ? '#7ac798' : '#9990d0'}
              emissiveIntensity={stage >= 2 ? 1.1 : 0.15}
              roughness={0.3}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.06, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.095, 40]} />
        <meshBasicMaterial color="#e9f7d9" />
      </mesh>
      <RadarRings active={stage === 1 || stage === 4} selected={stage === 4} reducedMotion={reducedMotion} />
    </>
  );
}

function PhoneScreen({ stage, query }: { stage: number; query: string }) {
  const matRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 540;
    canvas.height = 1100;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  useEffect(() => {
    const canvas = texture.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const roundBox = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      color: string
    ) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
    };

    const drawText = (
      text: string,
      x: number,
      y: number,
      size: number,
      color = '#584632',
      weight = 500
    ) => {
      ctx.fillStyle = color;
      ctx.font = `${weight} ${size}px Arial, sans-serif`;
      ctx.fillText(text, x, y);
    };

    ctx.clearRect(0, 0, 540, 1100);
    const gradient = ctx.createLinearGradient(0, 0, 540, 1100);
    gradient.addColorStop(0, '#f5f8ef');
    gradient.addColorStop(1, '#d8e8ce');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 540, 1100);

    ctx.fillStyle = '#584632';
    ctx.beginPath();
    ctx.arc(65, 130, 13, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(54, 138);
    ctx.lineTo(65, 155);
    ctx.lineTo(76, 138);
    ctx.fill();
    ctx.fillStyle = '#f5f8ef';
    ctx.beginPath();
    ctx.arc(65, 128, 5, 0, 2 * Math.PI);
    ctx.fill();

    drawText('needora', 90, 145, 44, '#584632', 700);
    drawText('YOUR NEIGHBOURHOOD, CONNECTED', 50, 250, 12, '#4e6b52', 600);

    if (stage === 5) {
      drawText('A local connection.', 48, 330, 53, '#584632', 600);
      drawText('Ready for you.', 48, 390, 53, '#584632', 600);
      roundBox(38, 480, 464, 205, 28, '#ffffff');
      drawText('A local match to explore', 65, 535, 25, '#584632', 700);
      drawText('AC repair service near you', 65, 585, 24);
      drawText('Compare details. Connect directly.', 65, 635, 18, '#4e6b52');
    } else {
      drawText('What do you', 48, 330, 59, '#584632', 600);
      drawText('need today?', 48, 395, 59, '#584632', 600);
      roundBox(38, 470, 464, 104, 23, '#ffffff');
      drawText(query + (query.length < 9 ? '|' : ''), 70, 532, 29);
      drawText('→', 435, 532, 30);
      ['Shops', 'Services', 'Nearby'].forEach((label, idx) => {
        const x = 40 + 163 * idx;
        roundBox(x, 645, 137, 135, 22, '#dae7c7');
        drawText(['⌂', '✧', '⌖'][idx], x + 51, 700, 32);
        drawText(label, x + 25, 745, 22);
      });
      [0, 1, 2].forEach((idx) => roundBox(45, 845 + 22 * idx, 440 - 85 * idx, 10, 5, '#c5d6bf'));
    }

    drawText('A LITTLE MORE LOCAL', 143, 1035, 16, '#4e6b52', 500);
    if (matRef.current?.map) {
      matRef.current.map.needsUpdate = true;
    }
  }, [stage, query, texture]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh position={[0, 0, 0.135]}>
      <planeGeometry args={[1.54, 3.14]} />
      <meshBasicMaterial ref={matRef} map={texture} toneMapped={false} />
    </mesh>
  );
}

function PhoneModel({ stage, query }: { stage: number; query: string }) {
  return (
    <>
      <RoundedBox args={[1.72, 3.4, 0.18]} radius={0.18} smoothness={5} castShadow>
        <meshPhysicalMaterial color="#263932" metalness={0.95} roughness={0.18} clearcoat={1} />
      </RoundedBox>
      <RoundedBox args={[1.6, 3.27, 0.035]} radius={0.15} smoothness={4} position={[0, 0, 0.105]}>
        <meshPhysicalMaterial color="#020d09" metalness={0.18} roughness={0.1} />
      </RoundedBox>
      <mesh position={[0.865, 0.45, 0]}>
        <boxGeometry args={[0.035, 0.44, 0.07]} />
        <meshStandardMaterial color="#a1aea6" metalness={1} roughness={0.2} />
      </mesh>
      <mesh position={[-0.865, 0.65, 0]}>
        <boxGeometry args={[0.035, 0.3, 0.07]} />
        <meshStandardMaterial color="#a1aea6" metalness={1} roughness={0.2} />
      </mesh>
      <PhoneScreen stage={stage} query={query} />
      <mesh position={[0, 1.44, 0.145]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.035, 0.28, 4, 12]} />
        <meshBasicMaterial color="#020807" />
      </mesh>
    </>
  );
}

function WalkthroughWorld({
  stage,
  reducedMotion,
  query,
}: {
  stage: number;
  reducedMotion: boolean;
  query: string;
}) {
  const cityRef = useRef<THREE.Group | null>(null);
  const phoneRef = useRef<THREE.Group | null>(null);
  const pinPrimaryRef = useRef<THREE.Group | null>(null);
  const pinSecondaryRef = useRef<THREE.Group | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const stageTimeRef = useRef(0);
  const targetRef = useRef(new THREE.Vector3(0, 0.25, 0));
  const scratchVec = useRef(new THREE.Vector3());
  const { camera } = useThree();

  const particlePositions = useMemo(() => {
    const arr = new Float32Array(630);
    for (let i = 0; i < 210; i++) {
      arr[3 * i] = 5.5 * Math.sin(129.2 * i);
      arr[3 * i + 1] = 2.5 * Math.cos(73.8 * i) + 1;
      arr[3 * i + 2] = 4 * Math.sin(93.7 * i);
    }
    return arr;
  }, []);

  useEffect(() => {
    stageTimeRef.current = 0;
  }, [stage]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    stageTimeRef.current += dt;
    const lerpFactor = reducedMotion ? 1 : 1 - Math.exp(-(4.1 * dt));

    camera.position.lerp(CAMERA_POSITIONS[stage], lerpFactor);
    targetRef.current.lerp(CAMERA_TARGETS[stage], lerpFactor);
    camera.lookAt(targetRef.current);

    if (cityRef.current) {
      const targetScale =
        stage === 0 ? 0.001 : stage === 1 ? 0.72 : stage === 5 ? 0.42 : stage === 6 ? 0.64 : 1;
      cityRef.current.scale.lerp(scratchVec.current.setScalar(targetScale), lerpFactor);
      cityRef.current.position.lerp(
        scratchVec.current.set(
          0.55 * (stage === 1 ? 1 : 0),
          stage === 5 ? -1.8 : stage === 6 ? -1.7 : -0.85,
          stage === 5 ? -1 : 0
        ),
        lerpFactor
      );
      cityRef.current.rotation.y = THREE.MathUtils.damp(
        cityRef.current.rotation.y,
        stage === 3 ? -0.12 : 0.04,
        4,
        dt
      );
    }

    if (phoneRef.current) {
      const visible = stage === 0 || stage === 1 || stage === 5;
      const targetScale = stage === 1 ? 0.57 : 1;
      phoneRef.current.scale.lerp(
        scratchVec.current.setScalar(visible ? targetScale : 0.001),
        lerpFactor
      );
      phoneRef.current.position.lerp(
        scratchVec.current.set(stage === 1 ? -2.25 : 0, stage === 1 ? 0.05 : 0.3, stage === 1 ? 0.6 : 0.1),
        lerpFactor
      );
      phoneRef.current.rotation.y = THREE.MathUtils.damp(
        phoneRef.current.rotation.y,
        stage === 1 ? 0.18 : -0.13,
        4,
        dt
      );
      phoneRef.current.rotation.z = THREE.MathUtils.damp(
        phoneRef.current.rotation.z,
        stage === 1 ? -0.06 : -0.055,
        4,
        dt
      );
    }

    if (pinPrimaryRef.current) {
      let pinScale = 0.62;
      if (stage === 0) {
        scratchVec.current.set(0, 1.5, 0.3);
        pinScale = 0.001;
      } else if (stage === 1) {
        scratchVec.current.set(0.4, 1.25, 0.7);
      } else if (stage === 2) {
        AFFORDABLE_PATH.getPoint(
          reducedMotion ? 1 : Math.min(stageTimeRef.current / 4.8, 1),
          scratchVec.current
        );
        scratchVec.current.y += 0.02;
      } else if (stage === 3) {
        scratchVec.current.set(0, 1.3, 0.2);
      } else if (stage === 4) {
        scratchVec.current.set(-2.6, 0.75, -0.25);
      } else if (stage === 5) {
        scratchVec.current.set(0, 1.1, 0.35);
        pinScale = 0.001;
      } else {
        scratchVec.current.set(0, 0.5, 0);
        pinScale = 1.25;
      }
      pinPrimaryRef.current.position.lerp(scratchVec.current, lerpFactor);
      pinPrimaryRef.current.scale.lerp(scratchVec.current.setScalar(pinScale), lerpFactor);
      pinPrimaryRef.current.rotation.y = THREE.MathUtils.damp(
        pinPrimaryRef.current.rotation.y,
        0.4 * (stage >= 2 && stage <= 4 ? 1 : 0),
        4,
        dt
      );
    }

    if (pinSecondaryRef.current) {
      const progress = reducedMotion ? 1 : Math.min(stageTimeRef.current / 4.8, 1);
      PREMIUM_PATH.getPoint(progress, scratchVec.current);
      scratchVec.current.y += 0.02;
      pinSecondaryRef.current.position.lerp(scratchVec.current, lerpFactor);
      pinSecondaryRef.current.scale.lerp(
        scratchVec.current.setScalar(stage === 2 ? 0.62 : 0.001),
        lerpFactor
      );
      pinSecondaryRef.current.rotation.y = 0.4;
    }

    if (particlesRef.current && !reducedMotion) {
      particlesRef.current.rotation.y = 0.012 * state.clock.elapsedTime;
    }
  });

  return (
    <>
      <color attach="background" args={['#061c16']} />
      <fog attach="fog" args={['#061c16', 12, 22]} />
      <ambientLight intensity={0.65} />
      <directionalLight
        position={[3, 7, 5]}
        intensity={3}
        color="#edffe2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0008}
      />
      <pointLight position={[-4, 2, 2]} color="#88dec4" intensity={12} distance={10} />
      <pointLight position={[4, 2, -1]} color="#a39eea" intensity={9} distance={9} />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={3}
          position={[0, 5, -2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={3}
          color="#c0efca"
          position={[-5, 1, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[4, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2}
          color="#a6a2d9"
          position={[5, 2, 1]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[3, 5, 1]}
        />
      </Environment>
      <group ref={cityRef} scale={0.001}>
        <CityBoard stage={stage} reducedMotion={reducedMotion} />
      </group>
      <group ref={phoneRef} position={[0, 0.3, 0.1]} rotation={[0, -0.13, -0.055]}>
        <PhoneModel stage={stage} query={query} />
      </group>
      <NeedoraPin ref={pinPrimaryRef} scale={0.001} />
      <NeedoraPin ref={pinSecondaryRef} scale={0.001} />
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#c2dfcc"
          size={0.017}
          transparent
          opacity={0.36}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.55, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#061c16" roughness={0.4} metalness={0.25} />
      </mesh>
    </>
  );
}

export interface TechnicalSlideshowSceneProps {
  stage: number;
  active: boolean;
  reducedMotion: boolean;
  query: string;
}

export default function TechnicalSlideshowScene({
  stage,
  active,
  reducedMotion,
  query,
}: TechnicalSlideshowSceneProps) {
  return (
    <SceneErrorBoundary>
      <Canvas
        fallback={
          <div
            data-scene-fallback="true"
            className="grid h-full w-full place-items-center p-10 text-center text-xs text-[#DAE7C7]"
          >
            Explore the journey with the scene controls below.
          </div>
        }
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.2, 6.6], fov: 43, near: 0.1, far: 40 }}
        frameloop={active && !reducedMotion ? 'always' : 'demand'}
        gl={{ antialias: true, alpha: false, powerPreference: 'default' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <WalkthroughWorld stage={stage} reducedMotion={reducedMotion} query={query} />
      </Canvas>
    </SceneErrorBoundary>
  );
}
