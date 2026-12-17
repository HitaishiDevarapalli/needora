'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface Portal3DSceneProps {
  accent?: 'emerald' | 'mint' | 'teal';
  className?: string;
}

function buildNeedoraPinShape(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.78);
  shape.bezierCurveTo(-0.62, -0.12, -0.62, 0.56, 0, 0.78);
  shape.bezierCurveTo(0.62, 0.56, 0.62, -0.12, 0, -0.78);

  const hole = new THREE.Path();
  hole.absarc(0, 0.16, 0.22, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.045,
    bevelSegments: 4,
    curveSegments: 28,
  });
  geom.center();
  return geom;
}

export default function Portal3DScene({ accent = 'emerald', className = '' }: Portal3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [disabled, setDisabled] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisabled(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!gl) {
        setDisabled(true);
        return;
      }
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererName = debugInfo
        ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
        : String(gl.getParameter(gl.RENDERER) || '');
      const isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(rendererName);

      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: isSoftwareGl ? 'default' : 'high-performance',
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
    } catch {
      setDisabled(true);
      return;
    }

    const width = Math.max(container.clientWidth, 160);
    const height = Math.max(container.clientHeight, 120);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(0, 0.25, 4.6);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const palette =
      accent === 'mint'
        ? { main: '#f2d58a', glow: '#d9a441', rim: '#f7e8bf' }
        : accent === 'teal'
          ? { main: '#F4D9A0', glow: '#C8792C', rim: '#f4dfaa' }
          : { main: '#edd082', glow: '#cf9e3c', rim: '#faecc8' };

    scene.add(new THREE.AmbientLight('#f7e8bf', 0.5));
    const key = new THREE.DirectionalLight('#fff8eb', 1.45);
    key.position.set(3, 5, 4);
    const rim = new THREE.PointLight(palette.glow, 2.6, 12);
    rim.position.set(-2.4, 1.5, 2.5);
    scene.add(key, rim);

    const root = new THREE.Group();
    scene.add(root);

    // Sculpted 3D Needora Burnished Gold Pin
    const pinGeo = buildNeedoraPinShape();
    const pinMat = new THREE.MeshPhysicalMaterial({
      color: '#d4a345',
      emissive: '#6e4d12',
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const pinMesh = new THREE.Mesh(pinGeo, pinMat);
    pinMesh.position.y = 0.2;
    root.add(pinMesh);

    // Glowing antique gold radar rings beneath the pin
    const ringGeo1 = new THREE.TorusGeometry(1.15, 0.022, 12, 64);
    const ringGeo2 = new THREE.TorusGeometry(1.62, 0.014, 10, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: palette.main,
      emissive: palette.glow,
      emissiveIntensity: 1.25,
      transparent: true,
      opacity: 0.85,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = -0.82;

    const ring2 = new THREE.Mesh(ringGeo2, ringMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = -0.82;
    root.add(ring1, ring2);

    // Orbiting Royal Prussian Sapphire & Champagne Prisms
    const cubeGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const cubeMat = new THREE.MeshPhysicalMaterial({
      color: '#1e3f78',
      emissive: '#0d1d3b',
      emissiveIntensity: 0.5,
      metalness: 0.55,
      roughness: 0.16,
      clearcoat: 0.95,
    });
    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = 0.12;
    root.add(orbitGroup);

    const cubes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const mesh = new THREE.Mesh(cubeGeo, cubeMat);
      mesh.position.set(
        Math.cos(angle) * 1.48,
        Math.sin(angle * 2) * 0.24,
        Math.sin(angle) * 1.48
      );
      orbitGroup.add(mesh);
      cubes.push(mesh);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 120);
      const h = Math.max(container.clientHeight, 100);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      pinMesh.rotation.y = t * 0.65;
      pinMesh.position.y = 0.2 + Math.sin(t * 1.8) * 0.1;

      orbitGroup.rotation.y = -t * 0.42;
      cubes.forEach((cube, idx) => {
        cube.rotation.x = t * 0.9 + idx;
        cube.rotation.y = t * 1.1 + idx;
      });

      const pulse = 1 + Math.sin(t * 2.2) * 0.06;
      ring1.scale.set(pulse, pulse, 1);
      ring2.scale.set(1.04 - Math.sin(t * 2.2) * 0.04, 1.04 - Math.sin(t * 2.2) * 0.04, 1);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      [pinGeo, ringGeo1, ringGeo2, cubeGeo].forEach((g) => g.dispose());
      [pinMat, ringMat, cubeMat].forEach((m) => m.dispose());
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [accent]);

  if (disabled) return null;

  return <div ref={mountRef} aria-hidden="true" className={`w-full h-full ${className}`} />;
}
