'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Sparkles } from 'lucide-react';
import styles from './DoraWalkingLauncher.module.css';

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    grad.addColorStop(0, 'rgba(16, 35, 71, 0.58)');
    grad.addColorStop(0.55, 'rgba(16, 35, 71, 0.22)');
    grad.addColorStop(1, 'rgba(16, 35, 71, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function detectWebGlCapabilities(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export default function DoraWalkingLauncher({ onOpen }: { onOpen: () => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hoveredRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = stageRef.current;
    if (!container || typeof window === 'undefined') return;

    const { supported, isSoftwareGl } = detectWebGlCapabilities();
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
    let shadowTex: THREE.CanvasTexture | null = null;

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
      renderer.toneMappingExposure = 1.1;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);

      const width = Math.max(container.clientWidth, 280);
      const height = Math.max(container.clientHeight, 158);
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      // Calibrated for 280x158 stage where the 188x48 Ask Dora pill sits at bottom-right
      // (pill center x = +0.82, pill left edge x = -0.86, pill top rim y = -0.15)
      const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 30);
      camera.position.set(0, 0.44, 4.95);
      camera.lookAt(0, 0.44, 0);

      try {
        pmrem = new THREE.PMREMGenerator(renderer);
        envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envTarget.texture;
      } catch {
        // Fallback cleanly to studio directional + hemisphere rig
      }

      const hemiLight = new THREE.HemisphereLight('#fff5de', '#102347', 0.88);
      const keyLight = new THREE.DirectionalLight('#fff6e2', 1.75);
      keyLight.position.set(3.2, 5.2, 4.8);
      const fillLight = new THREE.PointLight('#e8c574', 2.2, 14);
      fillLight.position.set(-3.0, 1.8, 2.8);
      const goldRim = new THREE.PointLight('#f3cf78', 2.8, 12);
      goldRim.position.set(1.6, 2.6, -2.2);
      scene.add(hemiLight, keyLight, fillLight, goldRim);

      // Warm Ivory Pearl, Royal Heritage Blue & Brushed Champagne Gold PBR Materials
      const ceramicMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#faf6ee',
          metalness: 0.16,
          roughness: 0.16,
          clearcoat: 0.95,
          clearcoatRoughness: 0.08,
          reflectivity: 0.9,
        })
      );

      const goldTrimMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#ebc56a',
          metalness: 0.9,
          roughness: 0.18,
          clearcoat: 0.55,
          clearcoatRoughness: 0.12,
        })
      );

      const emeraldArmorMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#153060',
          metalness: 0.58,
          roughness: 0.24,
          clearcoat: 0.65,
          clearcoatRoughness: 0.14,
        })
      );

      const jointMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#1b2640',
          metalness: 0.78,
          roughness: 0.3,
        })
      );

      const visorMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#091428',
          metalness: 0.22,
          roughness: 0.06,
          clearcoat: 0.75,
          clearcoatRoughness: 0.06,
          envMapIntensity: 0.38,
        })
      );

      const eyeGlowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#f7df96',
          emissive: '#d9a032',
          emissiveIntensity: 2.2,
          roughness: 0.15,
          metalness: 0.15,
        })
      );

      const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ffffff' }));

      const goldGlowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#faebb7',
          emissive: '#e6b84c',
          emissiveIntensity: 1.45,
          roughness: 0.18,
          metalness: 0.45,
        })
      );

      const haloMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#f5d47d',
          emissive: '#d8a238',
          emissiveIntensity: 1.35,
          transparent: true,
          opacity: 0.84,
          roughness: 0.16,
          metalness: 0.6,
        })
      );

      shadowTex = createRadialShadowTexture();
      const shadowMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        })
      );

      // Coordinates aligned to the Ask Dora pill inside the 280x158 wrapper
      const PILL_CENTER_X = 0.82;
      const BASE_Y = -0.15;

      // Ground contact shadow flush on top rim of Ask Dora button
      const shadowMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.98, 0.28)), shadowMat);
      shadowMesh.rotation.x = -Math.PI / 2;
      shadowMesh.position.set(PILL_CENTER_X, BASE_Y, 0);
      scene.add(shadowMesh);

      // === ARTICULATED 3D DORA ROBOT RIG ===
      const root = new THREE.Group();
      root.position.set(PILL_CENTER_X, BASE_Y, 0);
      root.scale.setScalar(0.9);
      scene.add(root);

      const bodyRig = new THREE.Group();
      bodyRig.position.set(0, 0.5, 0);
      root.add(bodyRig);

      // --- TORSO ---
      const torsoGroup = new THREE.Group();
      bodyRig.add(torsoGroup);

      const torsoCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 32, 24)), ceramicMat);
      torsoCore.scale.set(0.96, 1.12, 0.84);
      torsoCore.position.y = 0.06;
      torsoGroup.add(torsoCore);

      const waistRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.225, 0.032, 16, 32)),
        goldTrimMat
      );
      waistRing.rotation.x = Math.PI / 2;
      waistRing.position.y = -0.2;
      torsoGroup.add(waistRing);

      const collarRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.195, 0.03, 16, 32)),
        goldTrimMat
      );
      collarRing.rotation.x = Math.PI / 2;
      collarRing.position.y = 0.34;
      torsoGroup.add(collarRing);

      const chestPlate = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.118, 0.118, 0.04, 28)),
        visorMat
      );
      chestPlate.rotation.x = Math.PI / 2;
      chestPlate.position.set(0, 0.08, 0.245);
      torsoGroup.add(chestPlate);

      const chestRim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.118, 0.016, 14, 32)),
        goldTrimMat
      );
      chestRim.position.set(0, 0.08, 0.264);
      torsoGroup.add(chestRim);

      const chestBeacon = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.054, 20, 20)),
        eyeGlowMat
      );
      chestBeacon.scale.set(1, 1.15, 0.6);
      chestBeacon.position.set(0, 0.08, 0.268);
      torsoGroup.add(chestBeacon);

      const backHalo = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.47, 0.016, 14, 48)),
        haloMat
      );
      backHalo.position.set(0, 0.16, -0.14);
      backHalo.rotation.x = 0.35;
      torsoGroup.add(backHalo);

      const neck = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 0.12, 20)),
        jointMat
      );
      neck.position.y = 0.4;
      torsoGroup.add(neck);

      // --- HEAD ASSEMBLY ---
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.47, 0);
      torsoGroup.add(headGroup);

      const helmet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 36, 28)), ceramicMat);
      helmet.scale.set(1.16, 0.92, 0.96);
      helmet.position.y = 0.34;
      headGroup.add(helmet);

      const crownAccent = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.25, 0.025, 14, 32, Math.PI * 0.58)),
        goldTrimMat
      );
      crownAccent.position.set(0, 0.53, -0.02);
      crownAccent.rotation.set(0, Math.PI / 2, Math.PI * 0.21);
      headGroup.add(crownAccent);

      const createEarPod = (side: -1 | 1) => {
        const ear = new THREE.Group();
        ear.position.set(side * 0.49, 0.33, 0);
        const cap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.115, 0.13, 0.09, 24)),
          emeraldArmorMat
        );
        cap.rotation.z = side * (Math.PI / 2);
        ear.add(cap);

        const ring = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.09, 0.017, 12, 28)),
          goldGlowMat
        );
        ring.rotation.y = Math.PI / 2;
        ring.position.x = side * 0.048;
        ear.add(ring);
        return ear;
      };
      headGroup.add(createEarPod(-1), createEarPod(1));

      const visor = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.395, 36, 24)), visorMat);
      visor.scale.set(1.06, 0.72, 0.88);
      visor.position.set(0, 0.33, 0.11);
      headGroup.add(visor);

      const eyeRig = new THREE.Group();
      eyeRig.position.set(0, 0.34, 0.435);
      headGroup.add(eyeRig);

      const normalEyesGroup = new THREE.Group();
      eyeRig.add(normalEyesGroup);

      const buildNormalEye = (xOffset: number) => {
        const g = new THREE.Group();
        g.position.set(xOffset, 0, 0);
        const pill = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.048, 0.056, 10, 16)),
          eyeGlowMat
        );
        pill.scale.set(1, 1, 0.45);
        g.add(pill);
        const glint = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.018, 12, 12)),
          catchlightMat
        );
        glint.position.set(-0.018, 0.032, 0.025);
        g.add(glint);
        return g;
      };
      normalEyesGroup.add(buildNormalEye(-0.145), buildNormalEye(0.145));

      const happyEyesGroup = new THREE.Group();
      happyEyesGroup.visible = false;
      eyeRig.add(happyEyesGroup);

      const buildHappyEye = (xOffset: number) => {
        const arc = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.064, 0.021, 12, 24, Math.PI * 0.85)),
          eyeGlowMat
        );
        arc.position.set(xOffset, -0.015, 0.01);
        arc.rotation.z = Math.PI * 0.075;
        return arc;
      };
      happyEyesGroup.add(buildHappyEye(-0.145), buildHappyEye(0.145));

      // --- ARTICULATED ARMS ---
      const createArticulatedArm = (side: -1 | 1) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(side * 0.34, 0.25, 0.02);

        const shoulderBall = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.072, 18, 18)),
          goldTrimMat
        );
        shoulder.add(shoulderBall);

        const upperArm = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.058, 0.14, 10, 18)),
          ceramicMat
        );
        upperArm.position.y = -0.11;
        shoulder.add(upperArm);

        const elbow = new THREE.Group();
        elbow.position.set(0, -0.22, 0);
        shoulder.add(elbow);

        const elbowJoint = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.052, 16, 16)),
          jointMat
        );
        elbow.add(elbowJoint);

        const forearm = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.052, 0.12, 10, 18)),
          ceramicMat
        );
        forearm.position.y = -0.095;
        elbow.add(forearm);

        const hand = new THREE.Group();
        hand.position.set(0, -0.2, 0);
        elbow.add(hand);

        const palm = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.068, 18, 18)),
          ceramicMat
        );
        palm.scale.set(0.95, 1.15, 0.72);
        hand.add(palm);

        const thumb = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.024, 0.04, 8, 12)),
          ceramicMat
        );
        thumb.position.set(-side * 0.058, 0.01, 0.02);
        thumb.rotation.z = side * 0.65;
        hand.add(thumb);

        const palmGlow = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.026, 12, 12)),
          goldGlowMat
        );
        palmGlow.position.set(0, 0, 0.042);
        palmGlow.scale.set(1, 1, 0.4);
        hand.add(palmGlow);

        return { shoulder, elbow, hand };
      };

      const leftArm = createArticulatedArm(-1);
      const rightArm = createArticulatedArm(1);
      torsoGroup.add(leftArm.shoulder, rightArm.shoulder);

      // --- ARTICULATED LEGS & BOOTS ---
      const createLeg = (side: -1 | 1) => {
        const hip = new THREE.Group();
        hip.position.set(side * 0.135, -0.2, 0);

        const hipJoint = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.06, 16, 16)),
          jointMat
        );
        hip.add(hipJoint);

        const leg = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.062, 0.14, 10, 18)),
          ceramicMat
        );
        leg.position.y = -0.12;
        hip.add(leg);

        const boot = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.072, 0.08, 10, 18)),
          emeraldArmorMat
        );
        boot.rotation.x = Math.PI / 2;
        boot.position.set(0, -0.25, 0.035);
        hip.add(boot);

        const soleTrim = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.068, 0.072, 0.025, 18)),
          goldTrimMat
        );
        soleTrim.scale.set(1, 1, 1.35);
        soleTrim.position.set(0, -0.3, 0.035);
        hip.add(soleTrim);

        return hip;
      };

      const leftLeg = createLeg(-1);
      const rightLeg = createLeg(1);
      bodyRig.add(leftLeg, rightLeg);

      resizeObserver = new ResizeObserver(() => {
        if (!container || !renderer || disposed) return;
        const w = Math.max(container.clientWidth, 200);
        const h = Math.max(container.clientHeight, 120);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
      resizeObserver.observe(container);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setFallback(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

      // === 18s CHOREOGRAPHED ACTING LOOP ===
      // ACT 1: Warm hand wave right on top of the Ask Dora button (no "Hi" text)
      // ACT 2: Walk across the top of the Ask Dora button
      // ACT 3: Curious scan + joyful double-hand hop
      // ACT 4: Duck down behind the button -> SLIDE OUT & PEEK BESIDE the left edge waving -> hide -> pop back on top!
      // ACT 5: Stroll playfully back to center of the button
      const CYCLE = 18.0;
      let elapsed = 0;
      let lastTime = performance.now();
      let blinkTimer = 0;
      let nextBlink = 2.6;

      const cur = {
        x: PILL_CENTER_X,
        y: 0,
        rotY: 0,
        rotZ: 0,
        scaleX: 1,
        scaleY: 1,
        headX: 0,
        headY: 0,
        headZ: 0,
        rShZ: 0.2,
        rShX: 0,
        rElZ: -0.08,
        rElX: 0,
        lShZ: -0.2,
        lShX: 0,
        lElZ: 0.08,
        lElX: 0,
        lLegX: 0,
        rLegX: 0,
        eyeX: 0,
        eyeY: 0,
        haloSpeed: 1.0,
      };

      const activeRenderer = renderer;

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
              timeoutId = window.setTimeout(cb, 75);
            }
          };
          timeoutId = window.setTimeout(poll, 5);
        } else {
          timeoutId = window.setTimeout(cb, 85);
        }
      };

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.08);
        lastTime = now;
        elapsed += dt;
        blinkTimer += dt;

        const t = elapsed % CYCLE;
        const isHovered = hoveredRef.current;

        let tx = cur.x;
        let ty = 0;
        let tRotY = 0;
        let tRotZ = 0;
        let tScaleX = 1;
        let tScaleY = 1;
        let tHeadX = 0;
        let tHeadY = 0;
        let tHeadZ = 0;
        let tRShZ = 0.2;
        let tRShX = 0;
        let tRElZ = -0.1;
        let tRElX = -0.12;
        let tLShZ = -0.2;
        let tLShX = 0;
        let tLElZ = 0.1;
        let tLElX = -0.12;
        let tLLegX = 0;
        let tRLegX = 0;
        let tEyeX = 0;
        let tEyeY = 0;
        let happyMode = false;
        let haloSpin = 1.0;

        if (isHovered) {
          // Joyful interactive hand wave & gaze tracking when hovering the Ask Dora pill
          tx = THREE.MathUtils.clamp(cur.x, PILL_CENTER_X - 0.55, PILL_CENTER_X + 0.55);
          ty = Math.abs(Math.sin(elapsed * 5.2)) * 0.06;
          tRotY = pointerRef.current.x * 0.28;
          tHeadY = pointerRef.current.x * 0.25;
          tHeadX = -pointerRef.current.y * 0.14;
          tHeadZ = 0.14 + Math.sin(elapsed * 4.5) * 0.05;
          tRShZ = 2.42;
          tRShX = -0.24;
          tRElZ = Math.sin(elapsed * 12.5) * 0.5;
          tRElX = -0.18;
          tLShZ = -0.38;
          tLElZ = 0.18;
          tEyeX = pointerRef.current.x * 0.03;
          tEyeY = pointerRef.current.y * 0.02;
          happyMode = true;
          haloSpin = 2.6;
        } else if (t < 2.6) {
          // ACT 1: Immediate friendly hand wave right on top of the Ask Dora button
          const waveEnv = smoothstep(0.0, 0.35, t) * (1 - smoothstep(2.15, 2.6, t));
          tx = PILL_CENTER_X;
          ty = Math.sin(t * 4.0) * 0.02;
          tHeadZ = 0.16 * waveEnv;
          tRShZ = THREE.MathUtils.lerp(0.2, 2.48, waveEnv);
          tRShX = -0.26 * waveEnv;
          tRElZ = Math.sin(t * 11.5) * 0.54 * waveEnv;
          tRElX = -0.2 * waveEnv;
          tLShZ = -0.2 - 0.2 * waveEnv;
          tLElZ = 0.2 * waveEnv;
          happyMode = waveEnv > 0.35;
          haloSpin = 1.9;
        } else if (t < 5.2) {
          // ACT 2: Walk briskly right across the top of the Ask Dora pill
          const lt = t - 2.6;
          const p = smoothstep(0.0, 2.6, lt);
          tx = THREE.MathUtils.lerp(PILL_CENTER_X, PILL_CENTER_X + 0.88, p);
          const stepPhase = lt * 9.5;
          const walkEnv = Math.sin(p * Math.PI);
          ty = Math.abs(Math.sin(stepPhase)) * 0.075 * walkEnv;
          tRotY = 0.36 * walkEnv;
          tHeadY = 0.14 * walkEnv;
          tHeadZ = Math.sin(stepPhase) * 0.05 * walkEnv;
          tLLegX = Math.sin(stepPhase) * 0.62 * walkEnv;
          tRLegX = -Math.sin(stepPhase) * 0.62 * walkEnv;
          tLShX = -Math.sin(stepPhase) * 0.45 * walkEnv;
          tRShX = Math.sin(stepPhase) * 0.45 * walkEnv;
          tEyeX = 0.022 * walkEnv;
        } else if (t < 8.4) {
          // ACT 3: Curious scan gesture + cheerful double-hand joy hop
          const lt = t - 5.2;
          tx = THREE.MathUtils.lerp(PILL_CENTER_X + 0.88, PILL_CENTER_X - 0.15, smoothstep(0.0, 1.0, lt));
          if (lt < 1.45) {
            const lookWave = Math.sin((lt / 1.45) * Math.PI * 2);
            tRotY = lookWave * 0.24;
            tHeadY = lookWave * 0.34;
            tHeadZ = -lookWave * 0.12;
            tEyeX = lookWave * 0.032;
            tLShZ = -0.32;
            tLShX = -0.82;
            tLElX = -1.15;
            tLElZ = 0.55;
            tRShZ = 0.26;
          } else {
            const ht = lt - 1.45;
            if (ht < 0.24) {
              const c = ht / 0.24;
              ty = -0.06 * c;
              tScaleY = 1 - 0.12 * c;
              tScaleX = 1 + 0.09 * c;
              tHeadX = 0.16 * c;
            } else if (ht < 1.05) {
              const hp = (ht - 0.24) / 0.81;
              const arc = Math.sin(hp * Math.PI);
              ty = arc * 0.32;
              tScaleY = 1 + arc * 0.08;
              tScaleX = 1 - arc * 0.05;
              tRShZ = THREE.MathUtils.lerp(0.2, 2.55, arc);
              tLShZ = THREE.MathUtils.lerp(-0.2, -2.55, arc);
              tRElZ = Math.sin(ht * 14) * 0.28 * arc;
              tLElZ = -Math.sin(ht * 14) * 0.28 * arc;
              tLLegX = 0.28 * arc;
              tRLegX = -0.24 * arc;
              tHeadZ = Math.sin(hp * Math.PI * 2) * 0.1;
              happyMode = true;
              haloSpin = 3.6;
            } else {
              const lp = (ht - 1.05) / 0.7;
              const landBounce = Math.sin(lp * Math.PI) * 0.05;
              tScaleY = 1 - landBounce;
              tScaleX = 1 + landBounce * 0.7;
              tHeadX = Math.sin(lp * Math.PI * 3) * 0.15;
              happyMode = true;
            }
          }
        } else if (t < 14.8) {
          // ACT 4: Duck down behind the Ask Dora button -> PEEK OUT BESIDE THE LEFT EDGE waving -> hide -> pop back up!
          const lt = t - 8.4;
          if (lt < 0.75) {
            // Duck completely behind the pill
            const d = smoothstep(0.0, 0.75, lt);
            tx = THREE.MathUtils.lerp(PILL_CENTER_X - 0.15, PILL_CENTER_X - 0.25, d);
            ty = THREE.MathUtils.lerp(0, -1.08, d);
            tScaleY = THREE.MathUtils.lerp(1, 0.72, d);
            tHeadX = 0.18 * d;
          } else if (lt < 3.65) {
            // Slide smoothly BESIDE the left edge of the Ask Dora button & lean out waving!
            const slideOut = smoothstep(0.75, 1.35, lt);
            const holdOut = 1 - smoothstep(3.15, 3.65, lt);
            const besideEnv = slideOut * holdOut;
            tx = THREE.MathUtils.lerp(PILL_CENTER_X - 0.25, -1.32, besideEnv);
            ty = THREE.MathUtils.lerp(-1.08, -0.78, besideEnv);
            tScaleY = THREE.MathUtils.lerp(0.72, 0.96, besideEnv);
            tRotZ = 0.26 * besideEnv; // Lean playfully outward to the left beside the button!
            tRotY = 0.22 * besideEnv; // Turn slightly toward user
            tHeadZ = -0.14 * besideEnv + Math.sin(lt * 3.5) * 0.05 * besideEnv;
            tHeadY = 0.18 * besideEnv;
            // Wave left hand out beside the button so it's 100% clear of the pill!
            const sideWave = smoothstep(1.2, 1.55, lt) * (1 - smoothstep(2.95, 3.35, lt));
            tLShZ = THREE.MathUtils.lerp(-0.2, -2.55, sideWave);
            tLShX = -0.25 * sideWave;
            tLElZ = -Math.sin(lt * 13.0) * 0.52 * sideWave;
            tEyeX = 0.025 * besideEnv;
            happyMode = sideWave > 0.35;
            haloSpin = 2.2;
          } else if (lt < 5.55) {
            // Tuck back behind the pill, then peek eyes & forehead shyly over the top gold rim
            const peekTop = smoothstep(3.85, 4.35, lt) * (1 - smoothstep(5.2, 5.55, lt));
            tx = PILL_CENTER_X + 0.1;
            ty = THREE.MathUtils.lerp(-1.08, -0.72, peekTop);
            tScaleY = THREE.MathUtils.lerp(0.72, 0.92, peekTop);
            const glance = Math.sin((lt - 4.1) * 3.2);
            tHeadY = glance * 0.26 * peekTop;
            tHeadZ = -0.1 * peekTop;
            tEyeX = glance * 0.03 * peekTop;
            tRShZ = THREE.MathUtils.lerp(0.2, 2.55, peekTop);
            tRElZ = Math.sin(lt * 12) * 0.45 * peekTop;
            happyMode = peekTop > 0.5;
          } else {
            // Joyful pop right back onto the top rim of the Ask Dora button!
            const pop = smoothstep(5.55, 6.4, lt);
            const overshoot = Math.sin(pop * Math.PI) * 0.22;
            tx = PILL_CENTER_X + 0.1;
            ty = THREE.MathUtils.lerp(-1.08, 0, pop) + overshoot;
            tScaleY = THREE.MathUtils.lerp(0.75, 1, pop);
            const armArc = Math.sin(pop * Math.PI);
            tRShZ = THREE.MathUtils.lerp(0.2, 2.2, armArc);
            tLShZ = THREE.MathUtils.lerp(-0.2, -2.2, armArc);
            happyMode = true;
            haloSpin = 2.8;
          }
        } else {
          // ACT 5: Walk playfully left toward left rim of pill, then stroll back to pill center
          const lt = t - 14.8;
          if (lt < 1.65) {
            const p = smoothstep(0.0, 1.65, lt);
            tx = THREE.MathUtils.lerp(PILL_CENTER_X + 0.1, PILL_CENTER_X - 0.72, p);
            const stepPhase = lt * 9.5;
            const walkEnv = Math.sin(p * Math.PI);
            ty = Math.abs(Math.sin(stepPhase)) * 0.075 * walkEnv;
            tRotY = -0.35 * walkEnv;
            tHeadY = -0.14 * walkEnv;
            tLLegX = Math.sin(stepPhase) * 0.62 * walkEnv;
            tRLegX = -Math.sin(stepPhase) * 0.62 * walkEnv;
            tLShX = -Math.sin(stepPhase) * 0.45 * walkEnv;
            tRShX = Math.sin(stepPhase) * 0.45 * walkEnv;
            tEyeX = -0.022 * walkEnv;
          } else {
            const p = smoothstep(1.65, 3.2, lt);
            tx = THREE.MathUtils.lerp(PILL_CENTER_X - 0.72, PILL_CENTER_X, p);
            const stepPhase = lt * 9.5;
            const walkEnv = Math.sin(p * Math.PI);
            ty = Math.abs(Math.sin(stepPhase)) * 0.075 * walkEnv;
            tRotY = 0.34 * walkEnv;
            tHeadY = 0.12 * walkEnv;
            tLLegX = Math.sin(stepPhase) * 0.6 * walkEnv;
            tRLegX = -Math.sin(stepPhase) * 0.6 * walkEnv;
            tLShX = -Math.sin(stepPhase) * 0.42 * walkEnv;
            tRShX = Math.sin(stepPhase) * 0.42 * walkEnv;
            tEyeX = 0.02 * walkEnv;
          }
        }

        const k = 1 - Math.exp(-11 * dt);
        const kPos = 1 - Math.exp(-9.5 * dt);
        cur.x = THREE.MathUtils.lerp(cur.x, tx, kPos);
        cur.y = THREE.MathUtils.lerp(cur.y, ty, kPos);
        cur.rotY = THREE.MathUtils.lerp(cur.rotY, tRotY, k);
        cur.rotZ = THREE.MathUtils.lerp(cur.rotZ, tRotZ, k);
        cur.scaleX = THREE.MathUtils.lerp(cur.scaleX, tScaleX, k);
        cur.scaleY = THREE.MathUtils.lerp(cur.scaleY, tScaleY, k);
        cur.headX = THREE.MathUtils.lerp(cur.headX, tHeadX, k);
        cur.headY = THREE.MathUtils.lerp(cur.headY, tHeadY, k);
        cur.headZ = THREE.MathUtils.lerp(cur.headZ, tHeadZ, k);
        cur.rShZ = THREE.MathUtils.lerp(cur.rShZ, tRShZ, k);
        cur.rShX = THREE.MathUtils.lerp(cur.rShX, tRShX, k);
        cur.rElZ = THREE.MathUtils.lerp(cur.rElZ, tRElZ, k);
        cur.rElX = THREE.MathUtils.lerp(cur.rElX, tRElX, k);
        cur.lShZ = THREE.MathUtils.lerp(cur.lShZ, tLShZ, k);
        cur.lShX = THREE.MathUtils.lerp(cur.lShX, tLShX, k);
        cur.lElZ = THREE.MathUtils.lerp(cur.lElZ, tLElZ, k);
        cur.lElX = THREE.MathUtils.lerp(cur.lElX, tLElX, k);
        cur.lLegX = THREE.MathUtils.lerp(cur.lLegX, tLLegX, k);
        cur.rLegX = THREE.MathUtils.lerp(cur.rLegX, tRLegX, k);
        cur.eyeX = THREE.MathUtils.lerp(cur.eyeX, tEyeX, k);
        cur.eyeY = THREE.MathUtils.lerp(cur.eyeY, tEyeY, k);
        cur.haloSpeed = THREE.MathUtils.lerp(cur.haloSpeed, haloSpin, 1 - Math.exp(-5 * dt));

        root.position.x = cur.x;
        root.position.y = BASE_Y + cur.y;
        root.rotation.y = cur.rotY;
        root.rotation.z = cur.rotZ;

        bodyRig.scale.set(cur.scaleX, cur.scaleY, cur.scaleX);
        headGroup.rotation.set(cur.headX, cur.headY, cur.headZ);

        rightArm.shoulder.rotation.set(cur.rShX, 0, cur.rShZ);
        rightArm.elbow.rotation.set(cur.rElX, 0, cur.rElZ);
        leftArm.shoulder.rotation.set(cur.lShX, 0, cur.lShZ);
        leftArm.elbow.rotation.set(cur.lElX, 0, cur.lElZ);

        leftLeg.rotation.x = cur.lLegX;
        rightLeg.rotation.x = cur.rLegX;

        backHalo.rotation.z += dt * 1.15 * cur.haloSpeed;
        backHalo.rotation.x = 0.35 + Math.sin(elapsed * 2.1) * 0.12;
        chestBeacon.scale.setScalar(0.94 + Math.sin(elapsed * 3.6) * 0.1);

        // Contact shadow only shows while Dora is standing/walking on top of the Ask Dora pill
        shadowMesh.position.x = cur.x;
        const onTopPill = cur.x > -0.65 ? 1 : 0;
        const hiddenFade = clamp01(1 + cur.y * 2.1);
        const hopShrink = clamp01(1 - Math.max(0, cur.y) * 0.85);
        shadowMesh.scale.set(hopShrink, hopShrink, 1);
        shadowMat.opacity = 0.8 * onTopPill * hiddenFade * hopShrink;

        let blinkScale = 1;
        if (blinkTimer > nextBlink) {
          const b = blinkTimer - nextBlink;
          if (b < 0.14) {
            blinkScale = Math.max(0.08, Math.abs(Math.cos((b / 0.14) * Math.PI)));
          } else {
            blinkTimer = 0;
            nextBlink = 2.4 + Math.random() * 2.4;
          }
        }

        normalEyesGroup.visible = !happyMode;
        happyEyesGroup.visible = happyMode;
        normalEyesGroup.position.set(cur.eyeX, cur.eyeY, 0);
        normalEyesGroup.scale.y = blinkScale;

        activeRenderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      tick();

      // Verify first WebGL frame actually drew non-empty pixels (protects against silent blank WebGL in sandboxed iframes)
      try {
        const gl = activeRenderer.getContext();
        const cw = activeRenderer.domElement.width;
        const ch = activeRenderer.domElement.height;
        if (cw > 0 && ch > 0) {
          const sample = new Uint8Array(4);
          let hasVisiblePixel = false;
          for (let gx = 1; gx <= 5 && !hasVisiblePixel; gx++) {
            for (let gy = 1; gy <= 5 && !hasVisiblePixel; gy++) {
              const px = Math.floor((cw * gx) / 6);
              const py = Math.floor((ch * gy) / 6);
              gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample);
              if (sample[3] > 10) hasVisiblePixel = true;
            }
          }
          if (!hasVisiblePixel) {
            disposed = true;
            window.cancelAnimationFrame(rafId);
            window.clearTimeout(timeoutId);
            setFallback(true);
          }
        }
      } catch {
        // Ignore readPixels restrictions
      }

      return () => {
        disposed = true;
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(timeoutId);
        resizeObserver?.disconnect();
        activeRenderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        shadowTex?.dispose();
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
        shadowTex?.dispose();
        envTarget?.dispose();
        pmrem?.dispose();
        renderer?.dispose();
      };
    }
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    pointerRef.current = { x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) };
  };

  return (
    <div className={styles.wrapper}>
      {/* Real-time 3D Articulated Dora Robot walking on top, hiding behind, and peeking beside the Ask Dora button */}
      <div className={styles.stage} aria-hidden="true">
        {fallback ? (
          <div className={styles.fallbackWalker}>
            <div className={styles.fallbackBot}>
              <svg
                viewBox="0 0 120 132"
                className={styles.fallbackSvg}
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <radialGradient id="doraPearl" cx="34%" cy="24%" r="74%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="58%" stopColor="#f5efe3" />
                    <stop offset="100%" stopColor="#cfc2ad" />
                  </radialGradient>
                  <linearGradient id="doraGold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fff4cc" />
                    <stop offset="50%" stopColor="#e8c574" />
                    <stop offset="100%" stopColor="#b88424" />
                  </linearGradient>
                  <radialGradient id="doraVisor" cx="50%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#162d57" />
                    <stop offset="100%" stopColor="#091428" />
                  </radialGradient>
                </defs>
                {/* Floating Royal Gold Halo */}
                <ellipse
                  cx="60"
                  cy="76"
                  rx="36"
                  ry="12"
                  stroke="url(#doraGold)"
                  strokeWidth="2.4"
                  strokeOpacity="0.86"
                  className={styles.fallbackHalo}
                />
                {/* Contact Shadow */}
                <ellipse cx="60" cy="126" rx="22" ry="4.5" fill="rgba(16,35,71,0.42)" />
                {/* Legs & Royal Blue-Gold Boots */}
                <g className={styles.fallbackLeftLeg}>
                  <rect x="44" y="96" width="11" height="18" rx="5.5" fill="url(#doraPearl)" />
                  <rect x="41" y="110" width="16" height="10" rx="5" fill="#153060" stroke="url(#doraGold)" strokeWidth="1.6" />
                </g>
                <g className={styles.fallbackRightLeg}>
                  <rect x="65" y="96" width="11" height="18" rx="5.5" fill="url(#doraPearl)" />
                  <rect x="63" y="110" width="16" height="10" rx="5" fill="#153060" stroke="url(#doraGold)" strokeWidth="1.6" />
                </g>
                {/* Left Arm */}
                <g>
                  <circle cx="34" cy="72" r="5" fill="url(#doraGold)" />
                  <rect x="27" y="72" width="11" height="24" rx="5.5" fill="url(#doraPearl)" transform="rotate(14 32 72)" />
                </g>
                {/* Right Waving Arm */}
                <g className={styles.fallbackWaveGroup}>
                  <circle cx="86" cy="72" r="5" fill="url(#doraGold)" />
                  <rect x="81" y="45" width="11" height="28" rx="5.5" fill="url(#doraPearl)" />
                  <circle cx="86.5" cy="43" r="6" fill="url(#doraPearl)" stroke="url(#doraGold)" strokeWidth="1.4" />
                </g>
                {/* Torso & Gold Collar */}
                <rect x="37" y="64" width="46" height="38" rx="19" fill="url(#doraPearl)" stroke="url(#doraGold)" strokeWidth="1.8" />
                <ellipse cx="60" cy="65" rx="18" ry="4.5" fill="url(#doraGold)" />
                <circle cx="60" cy="83" r="9.5" fill="#091428" stroke="url(#doraGold)" strokeWidth="1.8" />
                <circle cx="60" cy="83" r="4.8" fill="#f3d586" />
                {/* Crown Crest & Ear Pods */}
                <rect x="19" y="29" width="9" height="18" rx="4.5" fill="#153060" stroke="url(#doraGold)" strokeWidth="1.6" />
                <rect x="92" y="29" width="9" height="18" rx="4.5" fill="#153060" stroke="url(#doraGold)" strokeWidth="1.6" />
                <path d="M50 11 Q60 4 70 11" stroke="url(#doraGold)" strokeWidth="3" strokeLinecap="round" />
                {/* Pearl Helmet */}
                <rect x="25" y="13" width="70" height="50" rx="25" fill="url(#doraPearl)" stroke="url(#doraGold)" strokeWidth="2" />
                {/* Glossy Royal Obsidian Visor */}
                <rect x="33" y="22" width="54" height="32" rx="16" fill="url(#doraVisor)" stroke="url(#doraGold)" strokeWidth="1.4" />
                {/* Glowing Champagne Gold Eyes + Specular Catchlights */}
                <g className={styles.fallbackEyes}>
                  <rect x="45" y="31" width="8.5" height="13" rx="4.25" fill="#f3d586" />
                  <circle cx="47.8" cy="34.5" r="2" fill="#ffffff" />
                  <rect x="66.5" y="31" width="8.5" height="13" rx="4.25" fill="#f3d586" />
                  <circle cx="69.3" cy="34.5" r="2" fill="#ffffff" />
                </g>
              </svg>
            </div>
          </div>
        ) : (
          <div ref={stageRef} className={styles.canvasHost} />
        )}
      </div>

      {/* Royal Obsidian, Emerald & Champagne Gold "Ask Dora" Button */}
      <button
        type="button"
        onClick={onOpen}
        onMouseEnter={() => {
          hoveredRef.current = true;
        }}
        onMouseLeave={() => {
          hoveredRef.current = false;
          pointerRef.current = { x: 0, y: 0 };
        }}
        onMouseMove={handleMouseMove}
        aria-label="Ask Dora AI"
        className={styles.pill}
      >
        <span className={styles.pillIcon} aria-hidden="true">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <span>Ask Dora</span>
      </button>
    </div>
  );
}
