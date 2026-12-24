/* eslint-disable react-hooks/immutability -- three.js objects are animated by mutating them each frame, outside React state. */
'use client';

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  BUILDING_HEIGHT,
  createAuto,
  createBuilding,
  createLamp,
  createPin,
  createTree,
  disposeObject,
  type BuildingKind,
} from './neighbourhoodKit';

/** Four terraces climbing a hill, so every shopfront faces the visitor. */
const TERRACES = [
  { y: 0, z: 3.1, width: 13.4, x: 0 },
  { y: 1.45, z: 0.3, width: 12.6, x: 0.1 },
  { y: 2.95, z: -2.5, width: 10.2, x: 0.3 },
  { y: 4.5, z: -5.3, width: 7, x: 0.4 },
];

const PLOTS: Array<{ kind: BuildingKind; terrace: number; x: number }> = [
  { kind: 'local', terrace: 0, x: -4.3 },
  { kind: 'food', terrace: 0, x: -1.6 },
  { kind: 'home', terrace: 0, x: 1.25 },
  { kind: 'beauty', terrace: 0, x: 4.1 },
  { kind: 'auto', terrace: 1, x: -4.3 },
  { kind: 'electronics', terrace: 1, x: -1.5 },
  { kind: 'health', terrace: 1, x: 1.4 },
  { kind: 'shopping', terrace: 1, x: 4.2 },
  { kind: 'education', terrace: 2, x: -2.9 },
  { kind: 'travel', terrace: 2, x: 0.2 },
  { kind: 'professional', terrace: 2, x: 3.2 },
  { kind: 'realestate', terrace: 3, x: -1.1 },
  { kind: 'construction', terrace: 3, x: 1.9 },
];

const roofOf = (kind: BuildingKind) => {
  const plot = PLOTS.find((p) => p.kind === kind)!;
  const t = TERRACES[plot.terrace];
  return new THREE.Vector3(plot.x, t.y + BUILDING_HEIGHT[kind] + 0.12, t.z - 0.1);
};

interface SceneProps {
  active: BuildingKind;
  onSelect: (kind: BuildingKind) => void;
  labelRef: RefObject<HTMLDivElement | null>;
  still: boolean;
  wide: boolean;
}

function buildWorld() {
  const world = new THREE.Group();
  const ground = new THREE.MeshStandardMaterial({ color: '#2c7a5f', roughness: 0.95 });
  const wall = new THREE.MeshStandardMaterial({ color: '#c79a72', roughness: 0.9 });
  const road = new THREE.MeshStandardMaterial({ color: '#e9d6b1', roughness: 0.95 });

  TERRACES.forEach((t, i) => {
    const depth = i === 3 ? 3.6 : 3.3;
    const height = i ? TERRACES[i].y - TERRACES[i - 1].y : 0.7;
    const block = new THREE.Mesh(new RoundedBoxGeometry(t.width, height + 0.5, depth, 3, 0.16), wall);
    block.position.set(t.x, t.y - (height + 0.5) / 2 - 0.02, t.z);
    const turf = new THREE.Mesh(new RoundedBoxGeometry(t.width + 0.08, 0.16, depth + 0.08, 2, 0.07), ground);
    turf.position.set(t.x, t.y - 0.07, t.z);
    const lane = new THREE.Mesh(new RoundedBoxGeometry(t.width - 0.5, 0.05, 0.5, 2, 0.02), road);
    lane.position.set(t.x, t.y + 0.015, t.z + 1.28);
    for (const m of [block, turf, lane]) {
      m.castShadow = m !== lane;
      m.receiveShadow = true;
      world.add(m);
    }
    // Steps up to the next terrace.
    if (i < 3) {
      const rise = TERRACES[i + 1].y - t.y;
      for (let s = 0; s < 7; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.62, rise * ((s + 1) / 7), 0.13), road);
        step.position.set([5.75, -5.7, 4.75][i], t.y + (rise * ((s + 1) / 7)) / 2, t.z - 0.4 - s * 0.13);
        step.castShadow = step.receiveShadow = true;
        world.add(step);
      }
    }
  });

  const place = (o: THREE.Object3D, terrace: number, x: number, dz: number) => {
    o.position.set(x, TERRACES[terrace].y, TERRACES[terrace].z + dz);
    world.add(o);
  };
  ([[0, -6.1, 0.3, 1.25], [0, 5.9, 0.9, 1], [1, -5.85, 0.7, 1], [2, -4.6, 0.2, 1.2], [2, 5.05, 0.6, 0.95], [3, -2.75, 0.2, 1.25], [3, 3.55, 0.4, 1.05], [0, -0.2, -0.9, 0.9]] as const)
    .forEach(([t, x, z, s], i) => place(createTree(s, i % 2 === 0), t, x, z));
  ([[0, -2.95, 0.95], [0, 2.7, 0.95], [1, -2.9, 0.95], [1, 2.85, 0.95], [2, -1.25, 0.95], [2, 1.75, 0.95], [3, 0.4, 0.95]] as const)
    .forEach(([t, x, z]) => place(createLamp(), t, x, z));
  return world;
}

function Neighbourhood({ active, onSelect, labelRef, still, wide }: SceneProps) {
  const root = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const world = useMemo(() => buildWorld(), []);
  const buildings = useMemo(() => new Map(PLOTS.map((p) => [p.kind, createBuilding(p.kind)])), []);
  const pin = useMemo(() => createPin(), []);
  const autos = useMemo(() => [createAuto(), createAuto()], []);
  const ring = useRef<THREE.Mesh>(null);
  const pinAt = useRef(roofOf(active));
  const first = useRef(true);
  const settled = useRef(false);

  useEffect(() => () => [world, pin, ...autos, ...buildings.values()].forEach(disposeObject), [world, pin, autos, buildings]);

  // Frame the hill: to the right of the headline on wide screens, centred otherwise.
  useEffect(() => {
    camera.fov = 22;
    const aspect = size.width / size.height;
    // The hill is about 15 units wide and 11 tall; fit whichever is tighter.
    const usable = wide ? aspect * 0.57 : aspect * 0.98;
    const distance = Math.max(34.5, 38.5 / usable);
    const look = new THREE.Vector3(0, 3.75, 0);
    const pitch = 0.36;
    camera.position.set(0, look.y + Math.sin(pitch) * distance, Math.cos(pitch) * distance);
    camera.lookAt(look);
    if (wide) camera.setViewOffset(size.width, size.height, -size.width * 0.205, 0, size.width, size.height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, wide, invalidate]);

  // Entrance: shops rise terrace by terrace, then switch their lights on.
  useEffect(() => {
    const groups = PLOTS.map((p) => buildings.get(p.kind)!);
    const glows = groups.map((g) => (g.children[1] as THREE.Mesh | undefined)?.material as THREE.MeshBasicMaterial | undefined);
    gl.shadowMap.autoUpdate = true;
    if (still) {
      settled.current = true;
      return;
    }
    const tl = gsap.timeline({
      onComplete: () => {
        settled.current = true;
        // Nothing large moves after this, so the shadow map can rest.
        gl.shadowMap.autoUpdate = false;
        gl.shadowMap.needsUpdate = true;
      },
    });
    groups.forEach((g, i) => {
      g.scale.set(1, 0.001, 1);
      glows[i]?.color.setScalar(0.1);
      tl.to(g.scale, { y: 1, duration: 0.85, ease: 'back.out(1.5)' }, 0.15 + i * 0.075);
      if (glows[i]) tl.to(glows[i]!.color, { r: 1, g: 1, b: 1, duration: 0.5, ease: 'power2.out' }, 0.95 + i * 0.07);
    });
    pin.position.y += 6;
    pin.scale.setScalar(0.001);
    tl.to(pin.scale, { x: 1, y: 1, z: 1, duration: 0.3 }, 1.35).to(pinAt.current, { duration: 0.01 }, 1.35);
    return () => {
      tl.kill();
      groups.forEach((g, i) => { g.scale.set(1, 1, 1); glows[i]?.color.setScalar(1); });
      pin.scale.setScalar(1);
      gl.shadowMap.autoUpdate = true;
    };
  }, [buildings, gl, pin, still]);

  // The pin flies in an arc to whatever the visitor is looking for.
  useEffect(() => {
    const to = roofOf(active);
    if (first.current || still) {
      first.current = false;
      pinAt.current.copy(to);
      invalidate();
      return;
    }
    const from = pinAt.current.clone();
    const mid = from.clone().lerp(to, 0.5);
    mid.y = Math.max(from.y, to.y) + 1.4 + from.distanceTo(to) * 0.12;
    mid.z += 1.2;
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    const flight = { t: 0 };
    const building = buildings.get(active)!;
    const tl = gsap
      .timeline()
      .to(flight, { t: 1, duration: 0.95, ease: 'power2.inOut', onUpdate: () => void curve.getPoint(flight.t, pinAt.current) })
      .to(building.scale, { y: 0.93, duration: 0.09, ease: 'power2.out' })
      .to(building.scale, { y: 1, duration: 0.55, ease: 'elastic.out(1.1, 0.45)' });
    return () => {
      tl.kill();
      building.scale.y = 1;
    };
  }, [active, buildings, still, invalidate]);

  const projected = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock, pointer }, delta) => {
    const t = clock.elapsedTime;
    const bob = still ? 0 : Math.sin(t * 2.1) * 0.07;
    pin.position.copy(pinAt.current);
    pin.position.y += bob + 0.06;
    if (root.current && !still) {
      const k = 1 - Math.exp(-delta * 2.6);
      root.current.rotation.y += (-0.13 + pointer.x * 0.07 - root.current.rotation.y) * k;
      root.current.rotation.x += (-pointer.y * 0.018 - root.current.rotation.x) * k;
      autos[0].position.set(-5 + ((t * 0.5) % 10.4), 0.04, 3.1 + 1.28);
      autos[1].position.set(4.6 - ((t * 0.42 + 3) % 9.4), TERRACES[2].y + 0.04, TERRACES[2].z + 1.28);
    }
    if (ring.current) {
      const p = still ? 0.35 : (t * 0.55) % 1;
      ring.current.position.set(pinAt.current.x, pinAt.current.y - 0.04, pinAt.current.z);
      ring.current.scale.setScalar(0.35 + p * 1.5);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.75;
    }
    const label = labelRef.current;
    if (label && root.current) {
      projected.copy(pin.position);
      projected.y += 1.2;
      root.current.localToWorld(projected).project(camera);
      const x = Math.min(size.width - 92, Math.max(92, (projected.x * 0.5 + 0.5) * size.width));
      const y = Math.max(48, (-projected.y * 0.5 + 0.5) * size.height);
      label.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
      label.style.opacity = settled.current ? '1' : '0';
    }
  });

  const pick = (kind: BuildingKind) => (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(kind);
  };
  const cursor = (value: string) => (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    gl.domElement.style.cursor = value;
  };

  return (
    <group ref={root} rotation={[0, -0.13, 0]}>
      <primitive object={world} />
      {PLOTS.map((plot) => (
        <group key={plot.kind} position={[plot.x, TERRACES[plot.terrace].y, TERRACES[plot.terrace].z - 0.1]}>
          <primitive object={buildings.get(plot.kind)!} onClick={pick(plot.kind)} onPointerOver={cursor('pointer')} onPointerOut={cursor('')} />
        </group>
      ))}
      <primitive object={pin} />
      <primitive object={autos[0]} position={[3, 0.04, 4.38]} />
      <primitive object={autos[1]} position={[-1.4, 2.99, -1.22]} rotation={[0, Math.PI, 0]} />
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.44, 0.5, 48]} />
        <meshBasicMaterial color="#ffb627" transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function HeroScene({ paused, onReady, ...props }: SceneProps & { paused: boolean; onReady: () => void }) {
  return (
    <Canvas
      shadows="soft"
      dpr={[1, props.wide ? 1.75 : 1.5]}
      frameloop={paused ? 'never' : props.still ? 'demand' : 'always'}
      camera={{ fov: 22, near: 1, far: 120, position: [0, 13, 28] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.08;
        onReady();
      }}
      style={{ touchAction: 'pan-y' }}
    >
      <hemisphereLight args={['#a9dfe0', '#5b3a2c', 1.25]} />
      <directionalLight position={[-7, 9, 12]} intensity={0.75} color="#9fd8dc" />
      <directionalLight
        position={[10, 11, 9]}
        intensity={2.9}
        color="#ffc98f"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-normalBias={0.04}
        shadow-radius={4}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={11}
        shadow-camera-bottom={-8}
        shadow-camera-far={45}
      />
      <Neighbourhood {...props} />
    </Canvas>
  );
}
