'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type DoraMood = 'idle' | 'thinking' | 'listening';

interface DoraMascot3DProps {
  mood?: DoraMood;
  compact?: boolean;
  className?: string;
}

function createPinGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.34);
  shape.bezierCurveTo(-0.26, -0.05, -0.26, 0.24, 0, 0.34);
  shape.bezierCurveTo(0.26, 0.24, 0.26, -0.05, 0, -0.34);

  const hole = new THREE.Path();
  hole.absarc(0, 0.08, 0.085, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 3,
    curveSegments: 24,
  });
  geom.center();
  return geom;
}

function detectWebGl(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return { supported: false, isSoftwareGl: true };
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /swiftshader|llvmpipe|softpipe|software|basic render|mesa/i.test(rendererName);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export default function DoraMascot3D({
  mood = 'idle',
  compact = false,
  className = '',
}: DoraMascot3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const moodRef = useRef<DoraMood>(mood);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    const { supported, isSoftwareGl } = detectWebGl();
    if (!supported) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: isSoftwareGl ? 'default' : 'high-performance',
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);

      const width = Math.max(container.clientWidth, 140);
      const height = Math.max(container.clientHeight, 140);
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
      // Framed cleanly with generous headroom so antenna, head, body & orbiting gold rings never clip
      camera.position.set(0, 0.08, compact ? 4.45 : 4.75);
      camera.lookAt(0, 0.02, 0);

      try {
        pmrem = new THREE.PMREMGenerator(renderer);
        envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envTarget.texture;
      } catch {
        // Fallback cleanly to studio directional + hemisphere lighting
      }

      // Balanced studio lighting so warm ivory pearl ceramic shines against the deep royal visor
      const hemi = new THREE.HemisphereLight('#fff5de', '#102347', 0.78);
      const keyLight = new THREE.DirectionalLight('#fff6e2', 1.48);
      keyLight.position.set(3.2, 4.6, 4.4);
      const rimLight = new THREE.PointLight('#f3cf78', 2.5, 12);
      rimLight.position.set(-2.6, 1.5, 2.2);
      const underGlow = new THREE.PointLight('#d4a345', 1.8, 9);
      underGlow.position.set(0, -2.1, 1.4);
      scene.add(hemi, keyLight, rimLight, underGlow);

      // Warm Ivory Pearl Ceramic, Deep Royal Obsidian Visor, Heritage Blue & Brushed Champagne Gold Materials
      const shellMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#faf6ee',
          metalness: 0.2,
          roughness: 0.2,
          clearcoat: 0.9,
          clearcoatRoughness: 0.12,
        })
      );
      const goldMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#e8bf60',
          metalness: 0.9,
          roughness: 0.2,
          clearcoat: 0.55,
          clearcoatRoughness: 0.12,
        })
      );
      const visorMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#091428',
          metalness: 0.2,
          roughness: 0.08,
          clearcoat: 0.65,
          clearcoatRoughness: 0.08,
          envMapIntensity: 0.38,
        })
      );
      const glowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#f7df96',
          emissive: '#d9a032',
          emissiveIntensity: 2.0,
          roughness: 0.14,
          metalness: 0.15,
        })
      );
      const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      const goldRingMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#fae9b3',
          emissive: '#d8a238',
          emissiveIntensity: 1.05,
          metalness: 0.72,
          roughness: 0.2,
          transparent: true,
          opacity: 0.9,
        })
      );
      const earAccentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#153060',
          metalness: 0.58,
          roughness: 0.24,
        })
      );

      const botRoot = new THREE.Group();
      botRoot.position.y = -0.05;
      scene.add(botRoot);

      // Sculpted floating lower body
      const bodyGroup = new THREE.Group();
      bodyGroup.position.set(0, -0.58, 0);
      botRoot.add(bodyGroup);

      const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.4, 0.26, 16, 28)), shellMat);
      bodyGroup.add(torso);

      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.31, 0.045, 12, 32)), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.27;
      bodyGroup.add(collar);

      const chestMedallion = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 24)),
        visorMat
      );
      chestMedallion.rotation.x = Math.PI / 2;
      chestMedallion.position.set(0, 0.04, 0.37);
      bodyGroup.add(chestMedallion);

      const chestRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.15, 0.02, 12, 28)), goldMat);
      chestRim.position.set(0, 0.04, 0.39);
      bodyGroup.add(chestRim);

      const chestCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 20, 20)), glowMat);
      chestCore.position.set(0, 0.04, 0.4);
      bodyGroup.add(chestCore);

      const thruster = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.024, 10, 32)), goldRingMat);
      thruster.rotation.x = Math.PI / 2;
      thruster.position.y = -0.34;
      bodyGroup.add(thruster);

      // Left arm
      const armGeo = trackGeo(new THREE.CapsuleGeometry(0.095, 0.26, 10, 18));
      const leftArm = new THREE.Mesh(armGeo, shellMat);
      leftArm.position.set(-0.54, 0.05, 0.04);
      leftArm.rotation.z = -0.28;
      bodyGroup.add(leftArm);

      // Right waving arm pivot
      const rightArmPivot = new THREE.Group();
      rightArmPivot.position.set(0.5, 0.14, 0.06);
      bodyGroup.add(rightArmPivot);

      const rightArmMesh = new THREE.Mesh(armGeo, shellMat);
      rightArmMesh.position.set(0.14, 0.13, 0);
      rightArmMesh.rotation.z = -0.5;
      rightArmPivot.add(rightArmMesh);

      const rightHand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 16, 16)), goldMat);
      rightHand.position.set(0.27, 0.31, 0);
      rightArmPivot.add(rightHand);

      // Sculpted Helmet Head Group
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.34, 0);
      botRoot.add(headGroup);

      const helmet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.65, 36, 30)), shellMat);
      helmet.scale.set(1.1, 0.94, 0.96);
      headGroup.add(helmet);

      const earGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.13, 24));
      const earGlowGeo = trackGeo(new THREE.TorusGeometry(0.15, 0.024, 10, 24));
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, earAccentMat);
        ear.rotation.z = Math.PI / 2;
        ear.position.set(side * 0.72, 0, 0);
        headGroup.add(ear);

        const earRing = new THREE.Mesh(earGlowGeo, goldMat);
        earRing.rotation.y = Math.PI / 2;
        earRing.position.set(side * 0.79, 0, 0);
        headGroup.add(earRing);
      }

      const antenna = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.024, 0.032, 0.25, 12)),
        goldMat
      );
      antenna.position.set(0, 0.7, -0.04);
      headGroup.add(antenna);

      const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 20, 20)), glowMat);
      beacon.position.set(0, 0.85, -0.04);
      headGroup.add(beacon);

      // Front-facing Smoked Obsidian Glass Visor (guaranteed forward-facing +Z protrusion!)
      const visor = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.58, 36, 26)), visorMat);
      visor.scale.set(1.06, 0.74, 0.88);
      visor.position.set(0, 0.0, 0.19);
      headGroup.add(visor);

      const bezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.49, 0.032, 14, 40)), goldMat);
      bezel.scale.set(1.14, 0.84, 0.7);
      bezel.position.set(0, 0.0, 0.56);
      headGroup.add(bezel);

      // Expressive glowing emerald eyes + crisp catchlights resting on the dark visor front
      const eyeGeo = trackGeo(new THREE.CapsuleGeometry(0.056, 0.082, 10, 16));
      const leftEye = new THREE.Group();
      leftEye.position.set(-0.22, 0.07, 0.69);
      const leftEyePill = new THREE.Mesh(eyeGeo, glowMat);
      leftEyePill.scale.set(1, 1, 0.5);
      const leftGlint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.02, 12, 12)), catchlightMat);
      leftGlint.position.set(-0.02, 0.038, 0.03);
      leftEye.add(leftEyePill, leftGlint);

      const rightEye = new THREE.Group();
      rightEye.position.set(0.22, 0.07, 0.69);
      const rightEyePill = new THREE.Mesh(eyeGeo, glowMat);
      rightEyePill.scale.set(1, 1, 0.5);
      const rightGlint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.02, 12, 12)), catchlightMat);
      rightGlint.position.set(-0.02, 0.038, 0.03);
      rightEye.add(rightEyePill, rightGlint);
      headGroup.add(leftEye, rightEye);

      // Glowing Needora Pin emblem centered on lower visor
      const pinMesh = new THREE.Mesh(trackGeo(createPinGeometry()), glowMat);
      pinMesh.scale.setScalar(0.36);
      pinMesh.position.set(0, -0.12, 0.7);
      headGroup.add(pinMesh);

      // Dual Orbiting Royal Gold & Emerald Halo Rings
      const outerOrbit = new THREE.Group();
      outerOrbit.position.set(0, 0.14, 0);
      outerOrbit.rotation.set(0.35, 0.2, -0.22);
      botRoot.add(outerOrbit);

      const haloMesh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.16, 0.018, 12, 72)), goldRingMat);
      haloMesh.rotation.x = Math.PI / 2;
      outerOrbit.add(haloMesh);

      const satGeo = trackGeo(new THREE.OctahedronGeometry(0.085, 0));
      const satA = new THREE.Mesh(satGeo, goldMat);
      satA.position.set(1.16, 0, 0);
      const satB = new THREE.Mesh(satGeo, glowMat);
      satB.scale.setScalar(0.65);
      satB.position.set(-1.16, 0, 0);
      outerOrbit.add(satA, satB);

      const innerOrbit = new THREE.Group();
      innerOrbit.position.set(0, 0.14, 0);
      innerOrbit.rotation.set(-0.45, 0, 0.45);
      botRoot.add(innerOrbit);

      const halo2Mesh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.96, 0.013, 10, 64)), goldRingMat);
      halo2Mesh.rotation.x = Math.PI / 2;
      innerOrbit.add(halo2Mesh);

      const pointer = { x: 0, y: 0 };
      const onPointerMove = (e: PointerEvent) => {
        pointer.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
        pointer.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const activeRenderer = renderer;

      resizeObserver = new ResizeObserver(() => {
        if (!container || disposed) return;
        const w = Math.max(container.clientWidth, 100);
        const h = Math.max(container.clientHeight, 100);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        activeRenderer.setSize(w, h, false);
      });
      resizeObserver.observe(container);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setFallback(true);
      };
      activeRenderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

      const startTime = performance.now();

      const afterDraw = (cb: () => void) => {
        if (disposed) return;
        const gl = activeRenderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              timeoutId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              timeoutId = window.setTimeout(cb, 80);
            }
          };
          timeoutId = window.setTimeout(poll, 5);
        } else {
          timeoutId = window.setTimeout(cb, 90);
        }
      };

      const animate = () => {
        if (disposed) return;
        const t = (performance.now() - startTime) / 1000;
        const activeMood = moodRef.current;

        const bobSpeed = activeMood === 'listening' ? 3.8 : activeMood === 'thinking' ? 2.6 : 1.7;
        botRoot.position.y = -0.05 + Math.sin(t * bobSpeed) * 0.08;

        const targetY =
          activeMood === 'thinking'
            ? Math.sin(t * 2.2) * 0.32
            : pointer.x * 0.28 + Math.sin(t * 1.1) * 0.1;
        const targetX =
          activeMood === 'listening'
            ? -0.08 + Math.sin(t * 4) * 0.05
            : -pointer.y * 0.14;
        headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, targetY, 0.08);
        headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, targetX, 0.08);

        rightArmPivot.rotation.z =
          activeMood === 'listening'
            ? 0.45 + Math.sin(t * 7.5) * 0.35
            : 0.32 + Math.sin(t * 3.4) * 0.28;

        const orbitSpeed = activeMood === 'thinking' ? 2.4 : activeMood === 'listening' ? 1.8 : 0.78;
        outerOrbit.rotation.y = t * orbitSpeed;
        innerOrbit.rotation.y = -t * orbitSpeed * 0.8;
        satA.rotation.y = t * 2.1;
        satB.rotation.x = t * 1.9;

        const pulse =
          activeMood === 'listening'
            ? 2.4 + Math.sin(t * 8) * 0.75
            : activeMood === 'thinking'
              ? 2.1 + Math.sin(t * 5) * 0.5
              : 1.9 + Math.sin(t * 2.2) * 0.25;
        glowMat.emissiveIntensity = pulse;
        beacon.scale.setScalar(activeMood === 'listening' ? 1 + Math.sin(t * 8) * 0.18 : 1);

        const blinkCycle = t % 3.8;
        const eyeScaleY = blinkCycle > 3.64 ? 0.12 : 1;
        leftEye.scale.y = eyeScaleY;
        rightEye.scale.y = eyeScaleY;

        activeRenderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(animate);
        } else {
          rafId = window.requestAnimationFrame(animate);
        }
      };

      animate();

      return () => {
        disposed = true;
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(timeoutId);
        window.removeEventListener('pointermove', onPointerMove);
        resizeObserver?.disconnect();
        activeRenderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        envTarget?.dispose();
        pmrem?.dispose();
        activeRenderer.dispose();
        if (activeRenderer.domElement.parentNode === container) {
          container.removeChild(activeRenderer.domElement);
        }
      };
    } catch {
      setFallback(true);
      return () => {
        disposed = true;
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(timeoutId);
        resizeObserver?.disconnect();
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        envTarget?.dispose();
        pmrem?.dispose();
        renderer?.dispose();
      };
    }
  }, [compact]);

  if (fallback) {
    return (
      <div className={`w-full h-full flex items-center justify-center ${className}`}>
        <img
          src="/images/needora-dora.webp"
          alt="Dora AI 3D Assistant"
          className="h-full w-full object-contain animate-float-slow drop-shadow-[0_0_24px_rgba(234,197,108,0.45)]"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`w-full h-full select-none ${className}`}
    />
  );
}
