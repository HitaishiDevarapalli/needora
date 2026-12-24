/* eslint-disable react-hooks/immutability -- three.js objects are animated by mutating them each frame, outside React state. */
'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createBuilding, createDora, createTree, disposeObject, type BuildingKind } from './neighbourhoodKit';

interface Props {
  /** The kind of place Dora understood from the current request. */
  kind: BuildingKind;
  /** Changes whenever there is a new request to react to. */
  beat: string;
  still: boolean;
}

function Stage({ kind, beat, still }: Props) {
  const invalidate = useThree((s) => s.invalidate);
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / s.size.height);
  // The garden is wider than it is tall, so step back in narrow frames.
  useEffect(() => {
    camera.position.setLength(Math.max(13.9, 18.4 / aspect));
    camera.lookAt(0, -0.05, 0);
    invalidate();
  }, [camera, aspect, invalidate]);
  const dora = useMemo(() => createDora(), []);
  const building = useMemo(() => createBuilding(kind), [kind]);
  const garden = useMemo(() => {
    const g = new THREE.Group();
    const add = (geometry: THREE.BufferGeometry, color: string, y: number) => {
      const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
      m.position.set(0.35, y, 0);
      m.receiveShadow = m.castShadow = true;
      g.add(m);
    };
    add(new RoundedBoxGeometry(6.2, 0.5, 3.6, 3, 0.2), '#c79a72', -0.42);
    add(new RoundedBoxGeometry(6.28, 0.2, 3.68, 3, 0.09), '#2c7a5f', -0.1);
    const palm = createTree(1.25, true);
    palm.position.set(3.0, 0, -1.1);
    g.add(palm);
    return g;
  }, []);
  const eyes = useMemo(() => dora.getObjectByName('eyes')!, [dora]);
  const arm = useMemo(() => dora.getObjectByName('arm')!, [dora]);
  const hop = useRef({ y: 0 });

  useEffect(() => () => [dora, garden].forEach(disposeObject), [dora, garden]);
  useEffect(() => () => disposeObject(building), [building]);

  useEffect(() => {
    if (still) {
      invalidate();
      return;
    }
    const jump = hop.current;
    const tl = gsap.timeline();
    tl.to(jump, { y: 0.45, duration: 0.24, ease: 'power2.out' })
      .to(jump, { y: 0, duration: 0.5, ease: 'bounce.out' })
      .fromTo(arm.rotation, { z: -0.3 }, { z: 0.35, duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0)
      .fromTo(building.scale, { y: 0.02 }, { y: 1, duration: 0.8, ease: 'back.out(1.7)' }, 0.12);
    return () => {
      tl.kill();
      jump.y = 0;
      building.scale.y = 1;
      arm.rotation.z = -0.3;
    };
  }, [beat, building, arm, still, invalidate]);

  useFrame(({ clock, pointer }, delta) => {
    if (still) return;
    const t = clock.elapsedTime;
    const k = 1 - Math.exp(-delta * 6);
    dora.position.y = 0.28 + hop.current.y + Math.sin(t * 1.7) * 0.05;
    dora.rotation.y += (0.28 + pointer.x * 0.4 - dora.rotation.y) * k;
    dora.rotation.x += (-pointer.y * 0.12 - dora.rotation.x) * k;
    eyes.position.x += (pointer.x * 0.06 - eyes.position.x) * k;
    eyes.position.y += (pointer.y * 0.05 - eyes.position.y) * k;
    const blink = t % 4.2;
    eyes.scale.y = blink < 0.14 ? Math.max(0.1, Math.abs(blink - 0.07) / 0.07) : 1;
  });

  return (
    <group rotation={[0, -0.2, 0]} position={[-0.25, -1.45, 0]}>
      <primitive object={garden} />
      <primitive object={dora} position={[-1.2, 0.28, 0.55]} rotation={[0, 0.28, 0]} />
      <primitive object={building} position={[1.5, 0, -0.35]} scale={1} />
    </group>
  );
}

export default function DoraScene({ paused, ...props }: Props & { paused: boolean }) {
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.75]}
      frameloop={paused ? 'never' : props.still ? 'demand' : 'always'}
      camera={{ fov: 24, position: [0, 3.2, 13.5], near: 1, far: 40 }}
      onCreated={({ camera }) => camera.lookAt(0, -0.05, 0)}
      gl={{ antialias: true, alpha: true }}
      style={{ touchAction: 'pan-y' }}
    >
      <hemisphereLight args={['#e6fbf6', '#a8794f', 1.5]} />
      <directionalLight position={[-5, 4, 6]} intensity={0.7} color="#bfeee6" />
      <directionalLight
        position={[5, 7, 6]}
        intensity={2.6}
        color="#ffe0b4"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-normalBias={0.04}
        shadow-radius={4}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-4}
      />
      <Stage {...props} />
    </Canvas>
  );
}
